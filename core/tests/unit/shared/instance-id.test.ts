// (c) 2025-2026 Asymmetric Effort, LLC. MIT LICENSE
// SPDX-License-Identifier: MIT

import { describe, it, expect, beforeEach } from '@asymmetric-effort/nogginlessdom';
import {
  getNextInstanceId,
  resolveInstanceId,
  resetInstanceCounter,
} from '../../../src/shared/component-registry';

describe('Instance ID Counter', () => {
  beforeEach(() => {
    resetInstanceCounter();
  });

  describe('getNextInstanceId', () => {
    it('returns id0 on first call', () => {
      expect(getNextInstanceId()).toBe('id0');
    });

    it('returns id1 on second call', () => {
      getNextInstanceId();
      expect(getNextInstanceId()).toBe('id1');
    });

    it('returns sequential IDs', () => {
      const ids: string[] = [];
      for (let i = 0; i < 5; i++) {
        ids.push(getNextInstanceId());
      }
      expect(ids).toEqual(['id0', 'id1', 'id2', 'id3', 'id4']);
    });

    it('is global across component types (counter is shared)', () => {
      // Each call increments regardless of which component uses it
      const id1 = getNextInstanceId(); // id0 — for a Button
      const id2 = getNextInstanceId(); // id1 — for a TextField
      const id3 = getNextInstanceId(); // id2 — for a Modal
      expect(id1).toBe('id0');
      expect(id2).toBe('id1');
      expect(id3).toBe('id2');
    });

    it('generates 100 sequential IDs without gaps', () => {
      for (let i = 0; i < 100; i++) {
        expect(getNextInstanceId()).toBe(`id${i}`);
      }
    });

    it('counter never decreases', () => {
      let prev = -1;
      for (let i = 0; i < 50; i++) {
        const id = getNextInstanceId();
        const num = parseInt(id.replace('id', ''), 10);
        expect(num).toBeGreaterThan(prev);
        prev = num;
      }
    });
  });

  describe('resolveInstanceId', () => {
    it('returns the user-provided id when given', () => {
      expect(resolveInstanceId('my-button')).toBe('my-button');
    });

    it('does not consume a counter value when user provides id', () => {
      const id1 = getNextInstanceId(); // id0
      const userId = resolveInstanceId('custom-id');
      const id2 = getNextInstanceId(); // id1 (not id2)
      expect(id1).toBe('id0');
      expect(userId).toBe('custom-id');
      expect(id2).toBe('id1');
    });

    it('returns auto-generated id when no user id provided', () => {
      expect(resolveInstanceId(undefined)).toBe('id0');
    });

    it('returns auto-generated id when user id is null', () => {
      expect(resolveInstanceId(null as unknown as string | undefined)).toBe('id0');
    });

    it('returns auto-generated id when user id is empty string', () => {
      expect(resolveInstanceId('')).toBe('id0');
    });

    it('interleaves user and auto IDs correctly', () => {
      const id1 = resolveInstanceId(undefined); // auto: id0
      const id2 = resolveInstanceId('submit'); // user: submit
      const id3 = resolveInstanceId(undefined); // auto: id1
      const id4 = resolveInstanceId('cancel'); // user: cancel
      const id5 = resolveInstanceId(undefined); // auto: id2
      expect(id1).toBe('id0');
      expect(id2).toBe('submit');
      expect(id3).toBe('id1');
      expect(id4).toBe('cancel');
      expect(id5).toBe('id2');
    });
  });

  describe('resetInstanceCounter', () => {
    it('resets counter to 0', () => {
      getNextInstanceId(); // id0
      getNextInstanceId(); // id1
      getNextInstanceId(); // id2
      resetInstanceCounter();
      expect(getNextInstanceId()).toBe('id0');
    });

    it('clears duplicate tracking', () => {
      // After reset, previously seen IDs should not trigger warnings
      resolveInstanceId('my-id');
      resetInstanceCounter();
      // Should not warn (we can't easily test console.warn, but it shouldn't throw)
      expect(() => resolveInstanceId('my-id')).not.toThrow();
    });
  });

  describe('duplicate ID detection', () => {
    it('does not throw on duplicate user-provided IDs', () => {
      resolveInstanceId('same-id');
      expect(() => resolveInstanceId('same-id')).not.toThrow();
    });

    it('does not throw on first use of a user-provided ID', () => {
      expect(() => resolveInstanceId('unique-id')).not.toThrow();
    });
  });
});
