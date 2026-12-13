// (c) 2025-2026 Asymmetric Effort, LLC. MIT LICENSE
// SPDX-License-Identifier: MIT

/**
 * Integration tests for issue #194:
 * String style props should be applied via cssText and emit a dev warning.
 */

import { describe, it, expect, vi } from '@asymmetric-effort/nogginlessdom';
import { createElement } from '../../src/index';
import { createRoot } from '../../src/dom/create-root';

let container: HTMLDivElement;

function setup(): HTMLDivElement {
  container = document.createElement('div');
  document.body.appendChild(container);
  return container;
}

function teardown(): void {
  document.body.removeChild(container);
}

describe('String style prop (#194)', () => {
  it('applies a string style prop via cssText', () => {
    const c = setup();
    createRoot(c).render(createElement('div', { style: 'color: red; font-size: 14px' }));
    const div = c.querySelector('div') as HTMLElement;
    expect(div).toBeTruthy();
    expect(div.style.cssText).toContain('color');
    teardown();
  });

  it('still applies object style props normally', () => {
    const c = setup();
    createRoot(c).render(createElement('div', { style: { color: 'blue', fontSize: '16px' } }));
    const div = c.querySelector('div') as HTMLElement;
    expect(window.getComputedStyle(div).color).toBe('blue');
    teardown();
  });

  it('emits a dev warning for string style prop', () => {
    const c = setup();
    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});
    createRoot(c).render(createElement('div', { style: 'left: 10px' }));
    const warnings = warnSpy.mock.calls.map((call) => String(call[0]));
    const styleWarning = warnings.find((w) => w.includes('style') && w.includes('string'));
    expect(styleWarning).toBeTruthy();
    warnSpy.mockRestore();
    teardown();
  });

  it('does not warn for object style prop', () => {
    const c = setup();
    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});
    createRoot(c).render(createElement('div', { style: { left: '10px' } }));
    const warnings = warnSpy.mock.calls.map((call) => String(call[0]));
    const styleWarning = warnings.find((w) => w.includes('style') && w.includes('string'));
    expect(styleWarning).toBeFalsy();
    warnSpy.mockRestore();
    teardown();
  });

  it('applies string style on update (not just mount)', () => {
    const c = setup();
    const root = createRoot(c);
    root.render(createElement('div', { style: { color: 'blue' } }));
    const div = c.querySelector('div') as HTMLElement;
    expect(window.getComputedStyle(div).color).toBe('blue');
    // Update with string style
    root.render(createElement('div', { style: 'color: green' }));
    expect(div.style.cssText).toContain('color');
    teardown();
  });
});
