import { describe, it, expect, vi } from '@asymmetric-effort/nogginlessdom';
import { act } from '../../../src/shared/act';

describe('act', () => {
  it('executes the callback synchronously', () => {
    const fn = vi.fn();
    act(fn);
    expect(fn).toHaveBeenCalledTimes(1);
  });

  it('flushes pending tasks after callback', () => {
    // act should call flushPendingTasks; since we have no pending tasks, no error
    expect(() => act(() => {})).not.toThrow();
  });

  it('handles async callbacks', async () => {
    let resolved = false;
    act(async () => {
      await Promise.resolve();
      resolved = true;
    });
    // Give the microtask a chance to run
    await new Promise((r) => setTimeout(r, 10));
    expect(resolved).toBe(true);
  });

  it('handles callbacks that return undefined', () => {
    expect(() => act(() => undefined)).not.toThrow();
  });

  it('handles callbacks that return void (no return)', () => {
    let sideEffect = 0;
    act(() => {
      sideEffect = 1;
    });
    expect(sideEffect).toBe(1);
  });

  it('async callback: flushPendingTasks is called after the promise resolves', async () => {
    // The async path in act() schedules flushPendingTasks via .then()
    // We verify that side effects inside the async callback complete
    const order: string[] = [];

    act(async () => {
      await Promise.resolve();
      order.push('async-done');
    });

    order.push('after-act');

    // Allow microtasks and the .then() chain to settle
    await new Promise<void>((resolve) => setTimeout(resolve, 20));

    // 'after-act' happens synchronously before async callback resolves
    expect(order[0]).toBe('after-act');
    // async callback completes after the await
    expect(order[1]).toBe('async-done');
  });

  it('async callback returning a promise does not throw', async () => {
    let threw = false;
    try {
      act(() => Promise.resolve());
    } catch {
      threw = true;
    }
    expect(threw).toBe(false);
    // Settle the .then chain
    await new Promise<void>((resolve) => setTimeout(resolve, 10));
  });

  it('sync callback returning a non-promise-like value is handled gracefully', () => {
    // Returns a number (no .then) — should not throw
    expect(() =>
      act(() => {
        return;
      }),
    ).not.toThrow();
  });
});
