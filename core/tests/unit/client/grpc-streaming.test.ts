// ============================================================================
// gRPC-Web server-streaming tests (#232)
// ============================================================================

import { describe, it, expect } from '@asymmetric-effort/nogginlessdom';
import { defineMessage, encodeGrpcWebFrame, parseGrpcTrailers } from '../../../src/client/protobuf';
import type { FieldMap, StreamHandlers } from '../../../src/client/protobuf';

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

const PongFields: FieldMap = {
  ack: { tag: 1, type: 'uint32' },
  message: { tag: 2, type: 'string' },
};
const PongMsg = defineMessage<{ ack: number; message: string }>('Pong', PongFields);

/** Build a multi-frame gRPC-Web response body from messages + trailers. */
function buildStreamResponse(
  messages: { ack: number; message: string }[],
  status: number = 0,
): Uint8Array {
  const frames: Uint8Array[] = [];
  for (const msg of messages) {
    frames.push(encodeGrpcWebFrame(PongMsg.encode(msg)));
  }
  // Trailers frame
  const trailerText = `grpc-status:${status}\r\n`;
  frames.push(encodeGrpcWebFrame(new TextEncoder().encode(trailerText), 0x80));

  const total = frames.reduce((n, f) => n + f.length, 0);
  const result = new Uint8Array(total);
  let offset = 0;
  for (const f of frames) {
    result.set(f, offset);
    offset += f.length;
  }
  return result;
}

// ---------------------------------------------------------------------------
// StreamHandlers interface
// ---------------------------------------------------------------------------

describe('StreamHandlers type (#232)', () => {
  it('StreamHandlers has onMessage, onEnd, onError', () => {
    const handlers: StreamHandlers<{ ack: number; message: string }> = {
      onMessage: (_msg) => {},
      onEnd: (_status, _metadata) => {},
      onError: (_err) => {},
    };
    expect(typeof handlers.onMessage).toBe('function');
    expect(typeof handlers.onEnd).toBe('function');
    expect(typeof handlers.onError).toBe('function');
  });
});

// ---------------------------------------------------------------------------
// parseGrpcTrailers from stream
// ---------------------------------------------------------------------------

describe('Stream trailer parsing (#232)', () => {
  it('extracts grpc-status from trailer frame', () => {
    const trailerText = 'grpc-status:0\r\ngrpc-message:\r\n';
    const bytes = new TextEncoder().encode(trailerText);
    const result = parseGrpcTrailers(bytes);
    expect(result['grpc-status']).toBe('0');
  });

  it('extracts non-zero grpc-status', () => {
    const trailerText = 'grpc-status:14\r\ngrpc-message:unavailable\r\n';
    const bytes = new TextEncoder().encode(trailerText);
    const result = parseGrpcTrailers(bytes);
    expect(result['grpc-status']).toBe('14');
    expect(result['grpc-message']).toBe('unavailable');
  });
});

// ---------------------------------------------------------------------------
// Multi-frame decoding
// ---------------------------------------------------------------------------

describe('Multi-frame stream decoding (#232)', () => {
  it('buildStreamResponse creates valid multi-frame bytes', () => {
    const msgs = [
      { ack: 1, message: 'one' },
      { ack: 2, message: 'two' },
    ];
    const bytes = buildStreamResponse(msgs);
    expect(bytes.length).toBeGreaterThan(0);

    // Decode frames manually
    let offset = 0;
    const decoded: { ack: number; message: string }[] = [];
    while (offset < bytes.length) {
      const flags = bytes[offset]!;
      const dv = new DataView(bytes.buffer, bytes.byteOffset + offset + 1, 4);
      const len = dv.getUint32(0, false);
      const data = bytes.slice(offset + 5, offset + 5 + len);
      offset += 5 + len;

      if ((flags & 0x80) === 0) {
        decoded.push(PongMsg.decode(data));
      }
    }
    expect(decoded.length).toBe(2);
    expect(decoded[0].message).toBe('one');
    expect(decoded[1].message).toBe('two');
  });

  it('five messages decode in order', () => {
    const msgs = Array.from({ length: 5 }, (_, i) => ({
      ack: i + 1,
      message: `msg-${i + 1}`,
    }));
    const bytes = buildStreamResponse(msgs);

    let offset = 0;
    const decoded: { ack: number; message: string }[] = [];
    while (offset < bytes.length) {
      const flags = bytes[offset]!;
      const dv = new DataView(bytes.buffer, bytes.byteOffset + offset + 1, 4);
      const len = dv.getUint32(0, false);
      const data = bytes.slice(offset + 5, offset + 5 + len);
      offset += 5 + len;

      if ((flags & 0x80) === 0) {
        decoded.push(PongMsg.decode(data));
      }
    }
    expect(decoded.length).toBe(5);
    for (let i = 0; i < 5; i++) {
      expect(decoded[i].ack).toBe(i + 1);
    }
  });
});
