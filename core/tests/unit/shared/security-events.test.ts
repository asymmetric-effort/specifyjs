// (c) 2025-2026 Asymmetric Effort, LLC. MIT LICENSE
// SPDX-License-Identifier: MIT

import { describe, it, expect, beforeEach } from '@asymmetric-effort/nogginlessdom';
import {
  setSecurityEventReporter,
  reportSecurityEvent,
  resetSecurityEventReporter,
  type SecurityEvent,
} from '../../../src/shared/security-events';

describe('security-events', () => {
  beforeEach(() => {
    resetSecurityEventReporter();
  });

  describe('reportSecurityEvent', () => {
    it('calls the registered reporter callback', () => {
      const events: SecurityEvent[] = [];
      setSecurityEventReporter((event) => events.push(event));

      reportSecurityEvent({ type: 'blocked-uri', detail: 'javascript: URI blocked' });

      expect(events).toHaveLength(1);
      expect(events[0].type).toBe('blocked-uri');
      expect(events[0].detail).toBe('javascript: URI blocked');
    });

    it('does not throw when no reporter is set', () => {
      expect(() =>
        reportSecurityEvent({ type: 'blocked-uri', detail: 'no reporter set' }),
      ).not.toThrow();
    });

    it('passes element and attribute fields when provided', () => {
      const events: SecurityEvent[] = [];
      setSecurityEventReporter((event) => events.push(event));

      reportSecurityEvent({
        type: 'blocked-uri',
        detail: 'javascript: URI blocked on href',
        element: 'a',
        attribute: 'href',
      });

      expect(events[0].element).toBe('a');
      expect(events[0].attribute).toBe('href');
    });

    it('passes events without optional element/attribute fields', () => {
      const events: SecurityEvent[] = [];
      setSecurityEventReporter((event) => events.push(event));

      reportSecurityEvent({ type: 'blocked-css', detail: 'dangerous CSS expression blocked' });

      expect(events[0].element).toBeUndefined();
      expect(events[0].attribute).toBeUndefined();
    });

    it('fires for every event independently (not deduplicated)', () => {
      const events: SecurityEvent[] = [];
      setSecurityEventReporter((event) => events.push(event));

      reportSecurityEvent({ type: 'blocked-uri', detail: 'first' });
      reportSecurityEvent({ type: 'blocked-uri', detail: 'first' });
      reportSecurityEvent({ type: 'blocked-uri', detail: 'first' });

      expect(events).toHaveLength(3);
    });

    it('works regardless of NODE_ENV (not suppressed in production)', () => {
      const originalEnv = process.env.NODE_ENV;
      process.env.NODE_ENV = 'production';

      const events: SecurityEvent[] = [];
      setSecurityEventReporter((event) => events.push(event));

      reportSecurityEvent({ type: 'blocked-uri', detail: 'production event' });

      expect(events).toHaveLength(1);

      process.env.NODE_ENV = originalEnv;
    });

    it('fires multiple different event types independently', () => {
      const events: SecurityEvent[] = [];
      setSecurityEventReporter((event) => events.push(event));

      reportSecurityEvent({
        type: 'blocked-uri',
        detail: 'href blocked',
        element: 'a',
        attribute: 'href',
      });
      reportSecurityEvent({ type: 'blocked-css', detail: 'expression() blocked', element: 'div' });
      reportSecurityEvent({
        type: 'blocked-uri',
        detail: 'src blocked',
        element: 'img',
        attribute: 'src',
      });

      expect(events).toHaveLength(3);
      expect(events[0].type).toBe('blocked-uri');
      expect(events[1].type).toBe('blocked-css');
      expect(events[2].attribute).toBe('src');
    });
  });

  describe('setSecurityEventReporter', () => {
    it('replaces a previous reporter with a new one', () => {
      const firstEvents: SecurityEvent[] = [];
      const secondEvents: SecurityEvent[] = [];

      setSecurityEventReporter((event) => firstEvents.push(event));
      setSecurityEventReporter((event) => secondEvents.push(event));

      reportSecurityEvent({ type: 'blocked-uri', detail: 'test' });

      expect(firstEvents).toHaveLength(0);
      expect(secondEvents).toHaveLength(1);
    });
  });

  describe('resetSecurityEventReporter', () => {
    it('clears the reporter so subsequent events are silently dropped', () => {
      const events: SecurityEvent[] = [];
      setSecurityEventReporter((event) => events.push(event));
      resetSecurityEventReporter();

      reportSecurityEvent({ type: 'blocked-uri', detail: 'after reset' });

      expect(events).toHaveLength(0);
    });

    it('does not throw when called with no reporter set', () => {
      expect(() => resetSecurityEventReporter()).not.toThrow();
    });
  });
});
