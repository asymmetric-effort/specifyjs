// ============================================================================
// useProtoStream — maxMessages sliding-window tests (GHSA-7q22-x458-xqx2)
// ============================================================================

import { describe, it, expect, vi, afterEach } from '@asymmetric-effort/nogginlessdom';
import { defineMessage, useProtoStream } from '../../../src/client/protobuf';
import type { GrpcWebClient, StreamHandlers, StreamHandle } from '../../../src/client/protobuf';
import { __setDispatcher } from '../../../src/hooks/index';

// ---------------------------------------------------------------------------
// Minimal message type
// ---------------------------------------------------------------------------

interface Evt {
  id: number;
}

const EvtMsg = defineMessage<Evt>('Evt', {
  id: { tag: 1, type: 'uint32' },
});

// ---------------------------------------------------------------------------
// Test dispatcher (mirrors the pattern in protobuf-gaps.test.ts)
// ---------------------------------------------------------------------------

function createTestDispatcher() {
  type Setter<T> = (action: T | ((prev: T) => T)) => void;
  const states: unknown[] = [];
  const setters: Setter<unknown>[] = [];
  let stateIndex = 0;

  const effects: Array<{ create: () => void | (() => void); deps?: readonly unknown[] }> = [];
  const callbacks: Map<(...args: unknown[]) => unknown, (...args: unknown[]) => unknown> =
    new Map();
  const refs: Array<{ current: unknown }> = [];
  let refIndex = 0;

  function useState<T>(initialState: T | (() => T)): [T, (action: T | ((prev: T) => T)) => void] {
    const idx = stateIndex++;
    if (states[idx] === undefined) {
      states[idx] = typeof initialState === 'function' ? (initialState as () => T)() : initialState;
      setters[idx] = (action) => {
        states[idx] =
          typeof action === 'function'
            ? (action as (prev: unknown) => unknown)(states[idx])
            : action;
      };
    }
    return [states[idx] as T, setters[idx] as Setter<T>];
  }

  function useEffect(create: () => void | (() => void), _deps?: readonly unknown[]): void {
    effects.push({ create, deps: _deps });
  }

  function useCallback<T extends (...args: unknown[]) => unknown>(
    callback: T,
    _deps: readonly unknown[],
  ): T {
    if (!callbacks.has(callback)) {
      callbacks.set(callback, callback);
    }
    return callbacks.get(callback) as T;
  }

  function useRef<T>(initialValue?: T): { current: T | undefined } {
    const idx = refIndex++;
    if (refs[idx] === undefined) {
      refs[idx] = { current: initialValue };
    }
    return refs[idx] as { current: T | undefined };
  }

  function runEffects() {
    for (const effect of effects) {
      effect.create();
    }
  }

  const dispatcher = {
    useState,
    useEffect,
    useContext: vi.fn(),
    useReducer: vi.fn(),
    useCallback,
    useMemo: vi.fn(),
    useRef,
    useImperativeHandle: vi.fn(),
    useLayoutEffect: vi.fn(),
    useDebugValue: vi.fn(),
    useId: vi.fn(),
    useDeferredValue: vi.fn(),
    useTransition: vi.fn(),
    useSyncExternalStore: vi.fn(),
    useInsertionEffect: vi.fn(),
  };

  return { dispatcher, runEffects, states };
}

// ---------------------------------------------------------------------------
// Helper: build a mock GrpcWebClient whose serverStream fires messages
// synchronously when run() is called.
// ---------------------------------------------------------------------------

function makeStreamClient(messagesToSend: Evt[]): {
  client: GrpcWebClient;
  fireMessages: () => void;
  capturedHandlers: () => StreamHandlers<Evt>;
} {
  let captured: StreamHandlers<Evt> | null = null;

  const client: GrpcWebClient = {
    unary: vi.fn(),
    serverStream: vi.fn(
      (
        _service: string,
        _method: string,
        _reqType: unknown,
        _resType: unknown,
        _request: unknown,
        handlers: StreamHandlers<Evt>,
      ): StreamHandle => {
        captured = handlers;
        return { cancel: vi.fn() };
      },
    ),
  };

  function fireMessages() {
    if (!captured) throw new Error('serverStream not called yet');
    for (const msg of messagesToSend) {
      captured.onMessage(msg);
    }
  }

  function capturedHandlers() {
    if (!captured) throw new Error('serverStream not called yet');
    return captured;
  }

  return { client, fireMessages, capturedHandlers };
}

// ---------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------

afterEach(() => {
  __setDispatcher(null);
});

describe('useProtoStream — maxMessages sliding window (GHSA-7q22-x458-xqx2)', () => {
  it('keeps only the last maxMessages messages when more arrive', () => {
    const { dispatcher, runEffects, states } = createTestDispatcher();
    __setDispatcher(dispatcher);

    const messages5: Evt[] = [{ id: 1 }, { id: 2 }, { id: 3 }, { id: 4 }, { id: 5 }];

    const { client, fireMessages } = makeStreamClient(messages5);

    useProtoStream(client, 'Svc', 'Watch', EvtMsg, EvtMsg, { id: 0 }, { maxMessages: 3 });
    runEffects();
    fireMessages();

    // states[0] is the messages array
    const kept = states[0] as Evt[];
    expect(kept).toHaveLength(3);
    expect(kept.map((m) => m.id)).toEqual([3, 4, 5]);
  });

  it('accumulates normally when messages count is below maxMessages', () => {
    const { dispatcher, runEffects, states } = createTestDispatcher();
    __setDispatcher(dispatcher);

    const messages2: Evt[] = [{ id: 10 }, { id: 20 }];

    const { client, fireMessages } = makeStreamClient(messages2);

    useProtoStream(client, 'Svc', 'Watch', EvtMsg, EvtMsg, { id: 0 }, { maxMessages: 5 });
    runEffects();
    fireMessages();

    const kept = states[0] as Evt[];
    expect(kept).toHaveLength(2);
    expect(kept.map((m) => m.id)).toEqual([10, 20]);
  });

  it('accumulates without bound when maxMessages is not set', () => {
    const { dispatcher, runEffects, states } = createTestDispatcher();
    __setDispatcher(dispatcher);

    const messages5: Evt[] = [{ id: 1 }, { id: 2 }, { id: 3 }, { id: 4 }, { id: 5 }];

    const { client, fireMessages } = makeStreamClient(messages5);

    useProtoStream(client, 'Svc', 'Watch', EvtMsg, EvtMsg, { id: 0 });
    runEffects();
    fireMessages();

    const kept = states[0] as Evt[];
    expect(kept).toHaveLength(5);
  });

  it('accumulates without bound when maxMessages is 0', () => {
    const { dispatcher, runEffects, states } = createTestDispatcher();
    __setDispatcher(dispatcher);

    const messages3: Evt[] = [{ id: 1 }, { id: 2 }, { id: 3 }];

    const { client, fireMessages } = makeStreamClient(messages3);

    useProtoStream(client, 'Svc', 'Watch', EvtMsg, EvtMsg, { id: 0 }, { maxMessages: 0 });
    runEffects();
    fireMessages();

    // maxMessages=0 is falsy, treated as unlimited
    const kept = states[0] as Evt[];
    expect(kept).toHaveLength(3);
  });
});
