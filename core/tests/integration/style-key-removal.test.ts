// (c) 2025-2026 Asymmetric Effort, LLC. MIT LICENSE
// SPDX-License-Identifier: MIT

/**
 * Integration tests for issue #195:
 * Style keys removed from a style object must be cleared on update.
 */

import { describe, it, expect } from '@asymmetric-effort/nogginlessdom';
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

describe('Style key removal on update (#195)', () => {
  it('clears style properties removed in next render', () => {
    const c = setup();
    const root = createRoot(c);

    // First render: color + fontSize
    root.render(createElement('div', { id: 'p', style: { color: 'red', fontSize: '20px' } }));
    const div = c.querySelector('#p') as HTMLElement;
    expect(window.getComputedStyle(div).color).toBe('red');
    expect(window.getComputedStyle(div).fontSize).toBe('20px');

    // Second render: only left — color and fontSize should be cleared
    root.render(createElement('div', { id: 'p', style: { left: '5px' } }));
    expect(window.getComputedStyle(div).left).toBe('5px');
    expect(window.getComputedStyle(div).color).toBe('');
    expect(window.getComputedStyle(div).fontSize).toBe('');

    teardown();
  });

  it('keeps properties that remain in both old and new style', () => {
    const c = setup();
    const root = createRoot(c);

    root.render(createElement('div', { id: 'p', style: { color: 'red', margin: '10px' } }));
    const div = c.querySelector('#p') as HTMLElement;
    expect(window.getComputedStyle(div).color).toBe('red');

    root.render(createElement('div', { id: 'p', style: { color: 'blue', padding: '5px' } }));
    expect(window.getComputedStyle(div).color).toBe('blue');
    expect(window.getComputedStyle(div).padding).toBe('5px');
    expect(window.getComputedStyle(div).margin).toBe('');

    teardown();
  });

  it('clears all styles when style prop is removed entirely', () => {
    const c = setup();
    const root = createRoot(c);

    root.render(createElement('div', { id: 'p', style: { color: 'red' } }));
    const div = c.querySelector('#p') as HTMLElement;
    expect(window.getComputedStyle(div).color).toBe('red');

    // Remove style prop entirely
    root.render(createElement('div', { id: 'p' }));
    expect(div.getAttribute('style')).toBeFalsy();

    teardown();
  });

  it('clears all styles when style changes from object to null', () => {
    const c = setup();
    const root = createRoot(c);

    root.render(createElement('div', { id: 'p', style: { fontWeight: 'bold' } }));
    const div = c.querySelector('#p') as HTMLElement;
    expect(window.getComputedStyle(div).fontWeight).toBe('bold');

    root.render(createElement('div', { id: 'p', style: null }));
    expect(window.getComputedStyle(div).fontWeight).toBe('');

    teardown();
  });

  it('handles update from no style to style', () => {
    const c = setup();
    const root = createRoot(c);

    root.render(createElement('div', { id: 'p' }));
    const div = c.querySelector('#p') as HTMLElement;

    root.render(createElement('div', { id: 'p', style: { color: 'green' } }));
    expect(window.getComputedStyle(div).color).toBe('green');

    teardown();
  });

  it('CSS custom properties set via setProperty (#241)', () => {
    const c = setup();
    const root = createRoot(c);

    root.render(createElement('div', { id: 'cp', style: { '--my-color': '#ff0000' } }));
    const div = c.querySelector('#cp') as HTMLElement;
    expect(div.style.getPropertyValue('--my-color')).toBe('#ff0000');

    teardown();
  });

  it('CSS custom properties cleared via removeProperty (#241)', () => {
    const c = setup();
    const root = createRoot(c);

    root.render(
      createElement('div', { id: 'cp', style: { '--my-color': '#ff0000', color: 'red' } }),
    );
    const div = c.querySelector('#cp') as HTMLElement;
    expect(div.style.getPropertyValue('--my-color')).toBe('#ff0000');

    root.render(createElement('div', { id: 'cp', style: { color: 'blue' } }));
    expect(div.style.getPropertyValue('--my-color')).toBe('');

    teardown();
  });

  it('CSS custom properties update value (#241)', () => {
    const c = setup();
    const root = createRoot(c);

    root.render(createElement('div', { id: 'cp', style: { '--theme-bg': '#fff' } }));
    const div = c.querySelector('#cp') as HTMLElement;
    expect(div.style.getPropertyValue('--theme-bg')).toBe('#fff');

    root.render(createElement('div', { id: 'cp', style: { '--theme-bg': '#000' } }));
    expect(div.style.getPropertyValue('--theme-bg')).toBe('#000');

    teardown();
  });
});
