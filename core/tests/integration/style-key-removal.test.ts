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

  it('blocks expression() in style values (GHSA-q2m3-68v8-9ch4)', () => {
    const c = setup();
    const root = createRoot(c);

    root.render(createElement('div', { id: 'xss', style: { width: 'expression(alert(1))' } }));
    const div = c.querySelector('#xss') as HTMLElement;
    expect(div.style.width).toBe('');

    teardown();
  });

  it('blocks javascript: in style values (GHSA-q2m3-68v8-9ch4)', () => {
    const c = setup();
    const root = createRoot(c);

    root.render(
      createElement('div', { id: 'xss2', style: { background: 'url(javascript:alert(1))' } }),
    );
    const div = c.querySelector('#xss2') as HTMLElement;
    expect(div.style.background).toBe('');

    teardown();
  });

  it('blocks CSS unicode-escaped expression (GHSA-q2m3-68v8-9ch4)', () => {
    const c = setup();
    const root = createRoot(c);

    root.render(createElement('div', { id: 'xss3', style: { width: '\\65xpression(alert(1))' } }));
    const div = c.querySelector('#xss3') as HTMLElement;
    expect(div.style.width).toBe('');

    teardown();
  });

  it('blocks javascript: URI on href (GHSA-2f4m-gfw7-5r35)', () => {
    const c = setup();
    const root = createRoot(c);

    root.render(createElement('a', { id: 'xss-link', href: 'javascript:alert(1)' }));
    const a = c.querySelector('#xss-link') as HTMLAnchorElement;
    expect(a.getAttribute('href')).toBeNull();

    teardown();
  });

  it('blocks vbscript: URI on href (GHSA-2f4m-gfw7-5r35)', () => {
    const c = setup();
    const root = createRoot(c);

    root.render(createElement('a', { id: 'xss-vb', href: 'vbscript:MsgBox(1)' }));
    const a = c.querySelector('#xss-vb') as HTMLAnchorElement;
    expect(a.getAttribute('href')).toBeNull();

    teardown();
  });

  it('blocks data:text/html URI on src (GHSA-2f4m-gfw7-5r35)', () => {
    const c = setup();
    const root = createRoot(c);

    root.render(
      createElement('iframe', { id: 'xss-data', src: 'data:text/html,<script>alert(1)</script>' }),
    );
    const iframe = c.querySelector('#xss-data') as HTMLIFrameElement;
    expect(iframe.getAttribute('src')).toBeNull();

    teardown();
  });

  it('allows safe https href (GHSA-2f4m-gfw7-5r35)', () => {
    const c = setup();
    const root = createRoot(c);

    root.render(createElement('a', { id: 'safe', href: 'https://example.com' }));
    const a = c.querySelector('#safe') as HTMLAnchorElement;
    expect(a.getAttribute('href')).toBe('https://example.com');

    teardown();
  });
});
