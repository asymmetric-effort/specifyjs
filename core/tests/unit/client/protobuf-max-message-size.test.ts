// ============================================================================
// GHSA-ppmq-wjhv-fpcr — Protobuf decoder max message size limit tests
// ============================================================================

import { describe, it, expect, vi, beforeEach, afterEach } from '@asymmetric-effort/nogginlessdom';
import {
  decodeGrpcWebFrame,
  encodeGrpcWebFrame,
  createGrpcWebClient,
  defineMessage,
  DEFAULT_MAX_MESSAGE_SIZE,
} from '../../../src/client/protobuf';

// ---------------------------------------------------------------------------
// Message types
// ---------------------------------------------------------------------------

interface Pong {
  ack: number;
  message: string;
}

const PongMsg = defineMessage<Pong>('Pong', {
  ack: { tag: 1, type: 'uint32' },
  message: { tag: 2, type: 'string' },
});

interface Ping {
  seq: number;
}

const PingMsg = defineMessage<Ping>('Ping', {
  seq: { tag: 1, type: 'uint32' },
});

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

/** Build a full valid gRPC-Web response (data frame + trailer frame). */
function buildGrpcResponse(payload: Uint8Array, grpcStatus = 0): Uint8Array {
  const dataFrame = encodeGrpcWebFrame(payload, 0);
  const trailerText = `grpc-status:${grpcStatus}\r\n`;
  const trailerFrame = encodeGrpcWebFrame(new TextEncoder().encode(trailerText), 0x80);
  const combined = new Uint8Array(dataFrame.length + trailerFrame.length);
  combined.set(dataFrame, 0);
  combined.set(trailerFrame, dataFrame.length);
  return combined;
}

/** Build a mock Response object (like the existing tests in protobuf-gaps.test.ts). */
function mockResponse(body: Uint8Array, grpcStatus: string = '0', withBody = false) {
  const h = new Headers();
  h.set('grpc-status', grpcStatus);
  const base = {
    ok: true,
    headers: h,
    arrayBuffer: () => Promise.resolve(body.buffer as ArrayBuffer),
  };
  if (withBody) {
    // Provide ReadableStream for serverStream tests
    const stream = new ReadableStream<Uint8Array>({
      start(controller) {
        controller.enqueue(body);
        controller.close();
      },
    });
    return { ...base, body: stream };
  }
  return base;
}

// ---------------------------------------------------------------------------
// DEFAULT_MAX_MESSAGE_SIZE constant
// ---------------------------------------------------------------------------

describe('DEFAULT_MAX_MESSAGE_SIZE', () => {
  it('is 4 MB (4 * 1024 * 1024)', () => {
    expect(DEFAULT_MAX_MESSAGE_SIZE).toBe(4 * 1024 * 1024);
  });
});

// ---------------------------------------------------------------------------
// decodeGrpcWebFrame — maxMessageSize parameter
// ---------------------------------------------------------------------------

describe('decodeGrpcWebFrame maxMessageSize', () => {
  it('accepts a frame within the default limit', () => {
    const data = new Uint8Array(16);
    const frame = encodeGrpcWebFrame(data);
    expect(() => decodeGrpcWebFrame(frame)).not.toThrow();
  });

  it('accepts a frame exactly at maxMessageSize', () => {
    const data = new Uint8Array(100);
    const frame = encodeGrpcWebFrame(data);
    expect(() => decodeGrpcWebFrame(frame, 100)).not.toThrow();
  });

  it('throws when frame length exceeds custom maxMessageSize', () => {
    const data = new Uint8Array(101);
    const frame = encodeGrpcWebFrame(data);
    expect(() => decodeGrpcWebFrame(frame, 100)).toThrow(/exceeds maxMessageSize/);
  });

  it('throws when frame length exceeds default maxMessageSize (via crafted header)', () => {
    // Build a 5-byte frame header announcing a size > DEFAULT_MAX_MESSAGE_SIZE.
    // The size check runs before the "data incomplete" check.
    const oversized = DEFAULT_MAX_MESSAGE_SIZE + 1;
    const header = new Uint8Array(5);
    const dv = new DataView(header.buffer);
    dv.setUint32(1, oversized, false); // big-endian length
    expect(() => decodeGrpcWebFrame(header)).toThrow(/exceeds maxMessageSize/);
  });

  it('error message includes both actual size and limit', () => {
    const data = new Uint8Array(200);
    const frame = encodeGrpcWebFrame(data);
    let errorMsg = '';
    try {
      decodeGrpcWebFrame(frame, 50);
    } catch (e) {
      errorMsg = (e as Error).message;
    }
    expect(errorMsg).toContain('200');
    expect(errorMsg).toContain('50');
  });

  it('uses DEFAULT_MAX_MESSAGE_SIZE when second argument is omitted — exact boundary passes', () => {
    // A frame with length = DEFAULT_MAX_MESSAGE_SIZE should NOT throw.
    // We build a full valid buffer of that size.
    const data = new Uint8Array(DEFAULT_MAX_MESSAGE_SIZE);
    const frame = encodeGrpcWebFrame(data);
    // Should not throw on the size check
    expect(() => decodeGrpcWebFrame(frame)).not.toThrow();
  });

  it('rounds-trips a small message with explicit maxMessageSize', () => {
    const data = new Uint8Array([1, 2, 3]);
    const frame = encodeGrpcWebFrame(data);
    const [flags, decoded, consumed] = decodeGrpcWebFrame(frame, 1024);
    expect(flags).toBe(0);
    expect(decoded).toEqual(data);
    expect(consumed).toBe(5 + 3);
  });
});

// ---------------------------------------------------------------------------
// unary — total response size check
// ---------------------------------------------------------------------------

describe('unary maxMessageSize enforcement', () => {
  let fetchMock: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('defaults to DEFAULT_MAX_MESSAGE_SIZE when not specified', async () => {
    const payload = PongMsg.encode({ ack: 1, message: 'ok' });
    const responseBody = buildGrpcResponse(payload);

    fetchMock.mockResolvedValue(mockResponse(responseBody));

    const client = createGrpcWebClient({ baseURL: 'https://api.example.com' });
    const result = await client.unary('svc', 'Method', PingMsg, PongMsg, { seq: 1 });
    expect(result.ack).toBe(1);
  });

  it('allows specifying a custom maxMessageSize larger than response', async () => {
    const payload = PongMsg.encode({ ack: 2, message: 'hi' });
    const responseBody = buildGrpcResponse(payload);

    fetchMock.mockResolvedValue(mockResponse(responseBody));

    const client = createGrpcWebClient({
      baseURL: 'https://api.example.com',
      maxMessageSize: 1024 * 1024, // 1 MB
    });
    const result = await client.unary('svc', 'Method', PingMsg, PongMsg, { seq: 1 });
    expect(result.ack).toBe(2);
  });

  it('throws when total response body exceeds maxMessageSize', async () => {
    // Build a response body that is larger than our small limit
    const payload = new Uint8Array(200).fill(0xab);
    const responseBody = buildGrpcResponse(payload);

    // Use a response without grpc-status header (it comes in trailer),
    // so we let the arrayBuffer path be reached.
    fetchMock.mockResolvedValue({
      ok: true,
      headers: new Headers(), // no grpc-status header
      arrayBuffer: () => Promise.resolve(responseBody.buffer as ArrayBuffer),
    });

    const client = createGrpcWebClient({
      baseURL: 'https://api.example.com',
      maxMessageSize: 10, // very small
    });

    await expect(client.unary('svc', 'Method', PingMsg, PongMsg, { seq: 1 })).rejects.toThrow(
      /exceeds maxMessageSize/,
    );
  });

  it('allows response whose total body equals maxMessageSize exactly', async () => {
    const payload = PongMsg.encode({ ack: 42, message: '' });
    const responseBody = buildGrpcResponse(payload);

    fetchMock.mockResolvedValue({
      ok: true,
      headers: new Headers(), // grpc-status comes via trailer in body
      arrayBuffer: () => Promise.resolve(responseBody.buffer as ArrayBuffer),
    });

    const client = createGrpcWebClient({
      baseURL: 'https://api.example.com',
      maxMessageSize: responseBody.length, // exactly the response size
    });

    const result = await client.unary('svc', 'Method', PingMsg, PongMsg, { seq: 1 });
    expect(result.ack).toBe(42);
  });

  it('throws when individual frame size exceeds maxMessageSize (via decodeGrpcWebFrame)', async () => {
    // Build a response whose total body is under maxMessageSize but each frame length
    // announcement exceeds maxMessageSize.
    // We simulate this by passing a valid response body but with a very small limit
    // set smaller than the frame payload.
    const payload = PongMsg.encode({ ack: 5, message: 'hello world' });
    const responseBody = buildGrpcResponse(payload);

    // maxMessageSize is larger than body but smaller than the data frame's length field
    // → the frame size check in decodeGrpcWebFrame should fire.
    // payload is encoded protobuf bytes; its length is small but > 1 byte.
    const dataFrameLen = payload.length; // The inner frame payload size

    fetchMock.mockResolvedValue({
      ok: true,
      headers: new Headers(),
      arrayBuffer: () => Promise.resolve(responseBody.buffer as ArrayBuffer),
    });

    const client = createGrpcWebClient({
      baseURL: 'https://api.example.com',
      // Set maxMessageSize to allow the total body but smaller than the frame payload
      maxMessageSize: responseBody.length, // body passes, but frame check uses same limit
    });

    // This should succeed because dataFrameLen < responseBody.length
    // so let's use a tighter limit that blocks the inner frame
    const tightClient = createGrpcWebClient({
      baseURL: 'https://api.example.com',
      maxMessageSize: dataFrameLen - 1, // just under the frame's data length
    });

    fetchMock.mockResolvedValue({
      ok: true,
      headers: new Headers(),
      arrayBuffer: () => Promise.resolve(responseBody.buffer as ArrayBuffer),
    });

    await expect(tightClient.unary('svc', 'Method', PingMsg, PongMsg, { seq: 1 })).rejects.toThrow(
      /exceeds maxMessageSize/,
    );
  });
});

// ---------------------------------------------------------------------------
// serverStream — streaming buffer size check
// ---------------------------------------------------------------------------

describe('serverStream maxMessageSize enforcement', () => {
  let fetchMock: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('calls onError when streaming buffer exceeds maxMessageSize', async () => {
    // Build many message frames that together exceed maxMessageSize=10
    const msgFrame = encodeGrpcWebFrame(PongMsg.encode({ ack: 1, message: 'x'.repeat(50) }));
    const trailerFrame = encodeGrpcWebFrame(new TextEncoder().encode('grpc-status:0\r\n'), 0x80);

    // Combined: several messages + trailer
    const frames: Uint8Array[] = [msgFrame, msgFrame, msgFrame, trailerFrame];
    const total = frames.reduce((n, f) => n + f.length, 0);
    const responseBody = new Uint8Array(total);
    let off = 0;
    for (const f of frames) {
      responseBody.set(f, off);
      off += f.length;
    }

    fetchMock.mockResolvedValue(mockResponse(responseBody, '0', true));

    const client = createGrpcWebClient({
      baseURL: 'https://api.example.com',
      maxMessageSize: 10, // smaller than a single message frame
    });

    const errors: Error[] = [];
    await new Promise<void>((resolve) => {
      client.serverStream(
        'svc',
        'Method',
        PingMsg,
        PongMsg,
        { seq: 1 },
        {
          onMessage: () => {},
          onEnd: () => resolve(),
          onError: (err) => {
            errors.push(err);
            resolve();
          },
        },
      );
    });

    expect(errors.length).toBeGreaterThan(0);
    expect(errors[0]!.message).toMatch(/exceeds maxMessageSize/);
  });

  it('succeeds for a stream within maxMessageSize', async () => {
    const msgFrame = encodeGrpcWebFrame(PongMsg.encode({ ack: 7, message: 'ok' }));
    const trailerFrame = encodeGrpcWebFrame(new TextEncoder().encode('grpc-status:0\r\n'), 0x80);
    const responseBody = new Uint8Array(msgFrame.length + trailerFrame.length);
    responseBody.set(msgFrame, 0);
    responseBody.set(trailerFrame, msgFrame.length);

    fetchMock.mockResolvedValue(mockResponse(responseBody, '0', true));

    const client = createGrpcWebClient({
      baseURL: 'https://api.example.com',
      maxMessageSize: 1024 * 1024, // 1 MB, plenty of room
    });

    const received: Pong[] = [];
    let streamEnded = false;

    await new Promise<void>((resolve) => {
      client.serverStream(
        'svc',
        'Method',
        PingMsg,
        PongMsg,
        { seq: 1 },
        {
          onMessage: (msg) => received.push(msg),
          onEnd: () => {
            streamEnded = true;
            resolve();
          },
          onError: () => resolve(),
        },
      );
    });

    expect(streamEnded).toBe(true);
    expect(received.length).toBe(1);
    expect(received[0]!.ack).toBe(7);
  });

  it('uses DEFAULT_MAX_MESSAGE_SIZE when no maxMessageSize is configured', async () => {
    // A normal small response should pass through fine with the default
    const msgFrame = encodeGrpcWebFrame(PongMsg.encode({ ack: 3, message: 'default' }));
    const trailerFrame = encodeGrpcWebFrame(new TextEncoder().encode('grpc-status:0\r\n'), 0x80);
    const responseBody = new Uint8Array(msgFrame.length + trailerFrame.length);
    responseBody.set(msgFrame, 0);
    responseBody.set(trailerFrame, msgFrame.length);

    fetchMock.mockResolvedValue(mockResponse(responseBody, '0', true));

    const client = createGrpcWebClient({ baseURL: 'https://api.example.com' });

    const received: Pong[] = [];
    let streamEnded = false;

    await new Promise<void>((resolve) => {
      client.serverStream(
        'svc',
        'Method',
        PingMsg,
        PongMsg,
        { seq: 1 },
        {
          onMessage: (msg) => received.push(msg),
          onEnd: () => {
            streamEnded = true;
            resolve();
          },
          onError: () => resolve(),
        },
      );
    });

    expect(streamEnded).toBe(true);
    expect(received[0]!.ack).toBe(3);
  });
});
