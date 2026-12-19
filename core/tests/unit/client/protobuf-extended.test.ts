// ============================================================================
// Extended protobuf field types tests (#233)
// ============================================================================

import { describe, it, expect } from '@asymmetric-effort/nogginlessdom';
import { defineMessage } from '../../../src/client/protobuf';
import type { FieldMap } from '../../../src/client/protobuf';

// ---------------------------------------------------------------------------
// 64-bit integer types
// ---------------------------------------------------------------------------

describe('defineMessage — 64-bit integers (#233)', () => {
  it('int64 round-trips a positive value as bigint', () => {
    const fields: FieldMap = { ts: { tag: 1, type: 'int64' } };
    const msg = defineMessage<{ ts: bigint }>('Ts', fields);
    const encoded = msg.encode({ ts: 1234567890123n });
    const decoded = msg.decode(encoded);
    expect(decoded.ts).toBe(1234567890123n);
  });

  it('uint64 round-trips max value as bigint', () => {
    const fields: FieldMap = { id: { tag: 1, type: 'uint64' } };
    const msg = defineMessage<{ id: bigint }>('Id', fields);
    const max = 18446744073709551615n;
    const encoded = msg.encode({ id: max });
    const decoded = msg.decode(encoded);
    expect(decoded.id).toBe(max);
  });

  it('int64 round-trips minimum value', () => {
    const fields: FieldMap = { v: { tag: 1, type: 'int64' } };
    const msg = defineMessage<{ v: bigint }>('Min', fields);
    const min = -9223372036854775808n;
    const encoded = msg.encode({ v: min });
    const decoded = msg.decode(encoded);
    expect(decoded.v).toBe(min);
  });

  it('int64 above 2^53 preserves precision (no Number rounding)', () => {
    const fields: FieldMap = { v: { tag: 1, type: 'int64' } };
    const msg = defineMessage<{ v: bigint }>('Big', fields);
    const val = 9007199254740993n; // 2^53 + 1
    const encoded = msg.encode({ v: val });
    const decoded = msg.decode(encoded);
    expect(decoded.v).toBe(val);
  });

  it('sint64 round-trips negative value', () => {
    const fields: FieldMap = { v: { tag: 1, type: 'sint64' } };
    const msg = defineMessage<{ v: bigint }>('Signed', fields);
    const encoded = msg.encode({ v: -42n });
    const decoded = msg.decode(encoded);
    expect(decoded.v).toBe(-42n);
  });
});

// ---------------------------------------------------------------------------
// Nested message fields
// ---------------------------------------------------------------------------

describe('defineMessage — nested messages (#233)', () => {
  it('nested message round-trips', () => {
    const innerFields: FieldMap = { name: { tag: 1, type: 'string' } };
    const inner = defineMessage<{ name: string }>('Inner', innerFields);

    const outerFields: FieldMap = {
      id: { tag: 1, type: 'uint32' },
      child: { tag: 2, type: 'message', messageType: inner },
    };
    const outer = defineMessage<{ id: number; child: { name: string } }>('Outer', outerFields);

    const encoded = outer.encode({ id: 42, child: { name: 'test' } });
    const decoded = outer.decode(encoded);
    expect(decoded.id).toBe(42);
    expect(decoded.child.name).toBe('test');
  });

  it('two levels deep nesting round-trips', () => {
    const level2 = defineMessage<{ val: number }>('L2', {
      val: { tag: 1, type: 'uint32' },
    });
    const level1 = defineMessage<{ sub: { val: number } }>('L1', {
      sub: { tag: 1, type: 'message', messageType: level2 },
    });
    const root = defineMessage<{ nested: { sub: { val: number } } }>('Root', {
      nested: { tag: 1, type: 'message', messageType: level1 },
    });

    const encoded = root.encode({ nested: { sub: { val: 99 } } });
    const decoded = root.decode(encoded);
    expect(decoded.nested.sub.val).toBe(99);
  });
});

// ---------------------------------------------------------------------------
// Repeated fields
// ---------------------------------------------------------------------------

describe('defineMessage — repeated fields (#233)', () => {
  it('repeated uint32 round-trips', () => {
    const fields: FieldMap = { ids: { tag: 1, type: 'uint32', repeated: true } };
    const msg = defineMessage<{ ids: number[] }>('Ids', fields);
    const encoded = msg.encode({ ids: [1, 2, 3, 4, 5] });
    const decoded = msg.decode(encoded);
    expect(decoded.ids).toEqual([1, 2, 3, 4, 5]);
  });

  it('repeated string round-trips', () => {
    const fields: FieldMap = { names: { tag: 1, type: 'string', repeated: true } };
    const msg = defineMessage<{ names: string[] }>('Names', fields);
    const encoded = msg.encode({ names: ['alice', 'bob'] });
    const decoded = msg.decode(encoded);
    expect(decoded.names).toEqual(['alice', 'bob']);
  });

  it('repeated nested message round-trips', () => {
    const item = defineMessage<{ name: string }>('Item', {
      name: { tag: 1, type: 'string' },
    });
    const list = defineMessage<{ items: { name: string }[] }>('List', {
      items: { tag: 1, type: 'message', messageType: item, repeated: true },
    });
    const encoded = list.encode({ items: [{ name: 'a' }, { name: 'b' }] });
    const decoded = list.decode(encoded);
    expect(decoded.items.length).toBe(2);
    expect(decoded.items[0].name).toBe('a');
    expect(decoded.items[1].name).toBe('b');
  });

  it('empty repeated field round-trips as empty array', () => {
    const fields: FieldMap = { ids: { tag: 1, type: 'uint32', repeated: true } };
    const msg = defineMessage<{ ids: number[] }>('Empty', fields);
    const encoded = msg.encode({ ids: [] });
    const decoded = msg.decode(encoded);
    expect(decoded.ids).toEqual([]);
  });
});

// ---------------------------------------------------------------------------
// Map fields
// ---------------------------------------------------------------------------

describe('defineMessage — map fields (#233)', () => {
  it('map<string, string> round-trips', () => {
    const fields: FieldMap = {
      labels: { tag: 1, type: 'map', mapKeyType: 'string', mapValueType: 'string' },
    };
    const msg = defineMessage<{ labels: Record<string, string> }>('Labels', fields);
    const encoded = msg.encode({ labels: { env: 'prod', region: 'us-east' } });
    const decoded = msg.decode(encoded);
    expect(decoded.labels.env).toBe('prod');
    expect(decoded.labels.region).toBe('us-east');
  });

  it('map<string, uint32> round-trips', () => {
    const fields: FieldMap = {
      counts: { tag: 1, type: 'map', mapKeyType: 'string', mapValueType: 'uint32' },
    };
    const msg = defineMessage<{ counts: Record<string, number> }>('Counts', fields);
    const encoded = msg.encode({ counts: { a: 10, b: 20 } });
    const decoded = msg.decode(encoded);
    expect(decoded.counts.a).toBe(10);
    expect(decoded.counts.b).toBe(20);
  });

  it('map<uint32, string> round-trips with integer keys', () => {
    const fields: FieldMap = {
      lookup: { tag: 1, type: 'map', mapKeyType: 'uint32', mapValueType: 'string' },
    };
    const msg = defineMessage<{ lookup: Record<string, string> }>('Lookup', fields);
    const encoded = msg.encode({ lookup: { '1': 'one', '42': 'forty-two' } });
    const decoded = msg.decode(encoded);
    expect(decoded.lookup['1']).toBe('one');
    expect(decoded.lookup['42']).toBe('forty-two');
  });

  it('empty map round-trips as empty object', () => {
    const fields: FieldMap = {
      m: { tag: 1, type: 'map', mapKeyType: 'string', mapValueType: 'string' },
    };
    const msg = defineMessage<{ m: Record<string, string> }>('EmptyMap', fields);
    const encoded = msg.encode({ m: {} });
    const decoded = msg.decode(encoded);
    expect(Object.keys(decoded.m).length).toBe(0);
  });
});

// ---------------------------------------------------------------------------
// Unknown fields skipped
// ---------------------------------------------------------------------------

describe('defineMessage — unknown fields (#233)', () => {
  it('unknown field numbers are skipped without error', () => {
    const full = defineMessage<{ a: number; b: string }>('Full', {
      a: { tag: 1, type: 'uint32' },
      b: { tag: 2, type: 'string' },
    });
    const partial = defineMessage<{ a: number }>('Partial', {
      a: { tag: 1, type: 'uint32' },
    });
    const encoded = full.encode({ a: 42, b: 'hello' });
    const decoded = partial.decode(encoded);
    expect(decoded.a).toBe(42);
  });
});
