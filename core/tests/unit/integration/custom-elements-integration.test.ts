// (c) 2025-2026 Asymmetric Effort, LLC. MIT LICENSE
// SPDX-License-Identifier: MIT

/**
 * Comprehensive integration tests for semantic custom elements (#256).
 * Covers cross-cutting concerns: nested components, complex props,
 * SSR/DOM consistency, and performance.
 */
import { describe, it, expect, beforeEach } from '@asymmetric-effort/nogginlessdom';
import { createElement, Fragment } from '../../../src/index';
import { createRoot } from '../../../src/dom/create-root';
import { Component } from '../../../src/components/component';
import { renderToString } from '../../../src/server/render-to-string';
import {
  getTagName,
  generateRegistrationScript,
  registerAllElements,
  getAllComponentNames,
  scanForUsedTags,
  generateTreeShakenScript,
  injectRegistrationScript,
} from '../../../src/shared/element-registry';
import {
  getNextInstanceId,
  resolveInstanceId,
  resetInstanceCounter,
  resetComponentRegistry,
  setComponentIdsEnabled,
} from '../../../src/shared/component-registry';

let container: HTMLDivElement;

beforeEach(() => {
  container = document.createElement('div');
  document.body.appendChild(container);
  resetComponentRegistry();
  resetInstanceCounter();
  setComponentIdsEnabled(true);
  return () => {
    document.body.removeChild(container);
  };
});

// ─── Element Registry comprehensive ──────────────────────────────────
describe('Element Registry — comprehensive (#256)', () => {
  it('all component names produce valid custom element tags', () => {
    const names = getAllComponentNames();
    for (const name of names) {
      const tag = getTagName(name);
      // Must start with sjs-
      expect(tag.startsWith('sjs-')).toBe(true);
      // Must contain a hyphen (required for custom elements)
      expect(tag.includes('-')).toBe(true);
      // Must be lowercase
      expect(tag).toBe(tag.toLowerCase());
      // Must not contain spaces or uppercase
      expect(/^[a-z0-9-]+$/.test(tag)).toBe(true);
    }
  });

  it('no two component names produce the same tag', () => {
    const names = getAllComponentNames();
    const tags = names.map(getTagName);
    const uniqueTags = new Set(tags);
    // If sizes differ, there are collisions
    expect(uniqueTags.size).toBe(tags.length);
  });

  it('getTagName is deterministic across many calls', () => {
    for (let i = 0; i < 100; i++) {
      expect(getTagName('NumberSpinner')).toBe('sjs-number-spinner');
    }
  });
});

// ─── Instance ID Counter comprehensive ───────────────────────────────
describe('Instance ID Counter — comprehensive (#256)', () => {
  it('generates 1000 sequential IDs', () => {
    for (let i = 0; i < 1000; i++) {
      expect(getNextInstanceId()).toBe(`id${i}`);
    }
  });

  it('resolveInstanceId handles mixed auto/user IDs correctly', () => {
    const results: string[] = [];
    // Simulate a complex component tree
    results.push(resolveInstanceId(undefined)); // id0
    results.push(resolveInstanceId('header')); // header
    results.push(resolveInstanceId(undefined)); // id1
    results.push(resolveInstanceId(undefined)); // id2
    results.push(resolveInstanceId('nav')); // nav
    results.push(resolveInstanceId(undefined)); // id3
    results.push(resolveInstanceId('footer')); // footer
    results.push(resolveInstanceId(undefined)); // id4

    expect(results).toEqual(['id0', 'header', 'id1', 'id2', 'nav', 'id3', 'footer', 'id4']);
  });
});

// ─── DOM rendering integration ───────────────────────────────────────
describe('DOM rendering integration (#256)', () => {
  it('component renders with correct tag, ID, and content', () => {
    function Alert(props: { type?: string }) {
      return createElement('div', { className: `alert alert-${props.type || 'info'}` }, 'Message');
    }
    const root = createRoot(container);
    root.render(createElement(Alert, { type: 'warning' }));
    const wrapper = container.firstElementChild!;
    expect(wrapper.tagName.toLowerCase()).toBe('sjs-alert');
    expect(wrapper.getAttribute('id')).toBeTruthy();
    const div = wrapper.firstElementChild!;
    expect(div.getAttribute('class')).toBe('alert alert-warning');
    expect(div.textContent).toBe('Message');
  });

  it('re-render preserves custom element wrapper', () => {
    let setText: (v: string) => void;
    function Dynamic() {
      const [text, _setText] = [/* simulated state */ 'initial'];
      setText = _setText as unknown as (v: string) => void;
      return createElement('span', null, text);
    }
    const root = createRoot(container);
    root.render(createElement(Dynamic, null));
    const wrapper1 = container.firstElementChild!;
    expect(wrapper1.tagName.toLowerCase()).toBe('sjs-dynamic');

    // Re-render with different props
    root.render(createElement(Dynamic, null));
    const wrapper2 = container.firstElementChild!;
    expect(wrapper2.tagName.toLowerCase()).toBe('sjs-dynamic');
    // Same wrapper element should be reused
    expect(wrapper1).toBe(wrapper2);
  });

  it('unmount removes custom element wrapper', () => {
    function Widget() {
      return createElement('div', null, 'widget');
    }
    const root = createRoot(container);
    root.render(createElement(Widget, null));
    expect(container.firstElementChild).toBeTruthy();

    root.render(null);
    expect(container.firstElementChild).toBeNull();
  });

  it('sibling components render as sibling custom elements', () => {
    function A() {
      return createElement('span', null, 'a');
    }
    function B() {
      return createElement('span', null, 'b');
    }
    function C() {
      return createElement('span', null, 'c');
    }
    const root = createRoot(container);
    root.render(
      createElement(
        'div',
        null,
        createElement(A, null),
        createElement(B, null),
        createElement(C, null),
      ),
    );
    const div = container.firstElementChild!;
    expect(div.children.length).toBe(3);
    expect(div.children[0]!.tagName.toLowerCase()).toBe('sjs-a');
    expect(div.children[1]!.tagName.toLowerCase()).toBe('sjs-b');
    expect(div.children[2]!.tagName.toLowerCase()).toBe('sjs-c');
  });

  it('deeply nested components (5 levels) all get wrappers', () => {
    function L5() {
      return createElement('em', null, 'leaf');
    }
    function L4() {
      return createElement('div', null, createElement(L5, null));
    }
    function L3() {
      return createElement('div', null, createElement(L4, null));
    }
    function L2() {
      return createElement('div', null, createElement(L3, null));
    }
    function L1() {
      return createElement('div', null, createElement(L2, null));
    }
    const root = createRoot(container);
    root.render(createElement(L1, null));

    // Walk down the tree verifying wrappers
    let el: Element | null = container.firstElementChild;
    expect(el!.tagName.toLowerCase()).toBe('sjs-l1');
    el = el!.firstElementChild; // div
    el = el!.firstElementChild; // sjs-l2
    expect(el!.tagName.toLowerCase()).toBe('sjs-l2');
    el = el!.firstElementChild; // div
    el = el!.firstElementChild; // sjs-l3
    expect(el!.tagName.toLowerCase()).toBe('sjs-l3');
    el = el!.firstElementChild; // div
    el = el!.firstElementChild; // sjs-l4
    expect(el!.tagName.toLowerCase()).toBe('sjs-l4');
    el = el!.firstElementChild; // div
    el = el!.firstElementChild; // sjs-l5
    expect(el!.tagName.toLowerCase()).toBe('sjs-l5');
    el = el!.firstElementChild; // em
    expect(el!.tagName.toLowerCase()).toBe('em');
    expect(el!.textContent).toBe('leaf');
  });
});

// ─── SSR integration ─────────────────────────────────────────────────
describe('SSR integration (#256)', () => {
  it('SSR output contains correct custom element structure', () => {
    function Card(props: { title: string }) {
      return createElement(
        'div',
        { className: 'card' },
        createElement('h2', null, props.title),
        createElement('p', null, 'Body text'),
      );
    }
    const html = renderToString(createElement(Card, { title: 'Hello' }));
    expect(html).toContain('<sjs-card');
    expect(html).toContain('title="Hello"');
    expect(html).toContain('<h2>Hello</h2>');
    expect(html).toContain('<p>Body text</p>');
    expect(html).toContain('</sjs-card>');
  });

  it('SSR and DOM produce matching tag structures', () => {
    function Badge() {
      return createElement('span', { className: 'badge' }, '5');
    }
    // SSR
    resetInstanceCounter();
    const ssrHtml = renderToString(createElement(Badge, null));
    expect(ssrHtml).toContain('<sjs-badge');
    expect(ssrHtml).toContain('<span class="badge">5</span>');

    // DOM
    resetInstanceCounter();
    const root = createRoot(container);
    root.render(createElement(Badge, null));
    const wrapper = container.firstElementChild!;
    expect(wrapper.tagName.toLowerCase()).toBe('sjs-badge');
    const span = wrapper.firstElementChild!;
    expect(span.tagName.toLowerCase()).toBe('span');
    expect(span.getAttribute('class')).toBe('badge');
    expect(span.textContent).toBe('5');
  });
});

// ─── Registration script integration ─────────────────────────────────
describe('Registration script integration (#256)', () => {
  it('generated script from SSR output registers correct tags', () => {
    function App() {
      return createElement(
        'div',
        null,
        createElement(function Button() {
          return createElement('button', null, 'OK');
        }, null),
        createElement(function Toggle() {
          return createElement('input', { type: 'checkbox' });
        }, null),
      );
    }
    const ssrHtml = renderToString(createElement(App, null));
    const script = generateTreeShakenScript(ssrHtml);
    expect(script).toContain("r('sjs-button')");
    expect(script).toContain("r('sjs-toggle')");
    expect(script).toContain("r('sjs-app')");
    // Should NOT include unrelated components
    expect(script).not.toContain("r('sjs-modal')");
  });

  it('injectRegistrationScript produces valid HTML document', () => {
    function MyApp() {
      return createElement('div', null, 'Hello World');
    }
    const bodyHtml = renderToString(createElement(MyApp, null));
    const fullHtml = `<!DOCTYPE html><html><head><title>Test</title></head><body>${bodyHtml}</body></html>`;
    const result = injectRegistrationScript(fullHtml);

    // Should have the registration script in head
    expect(result).toContain('<head>');
    expect(result).toContain('customElements.define');
    expect(result).toContain("r('sjs-my-app')");
    // Should preserve original content
    expect(result).toContain('<title>Test</title>');
    expect(result).toContain('Hello World');
  });
});

// ─── Performance ─────────────────────────────────────────────────────
describe('Performance (#256)', () => {
  it('registerAllElements completes in under 50ms', () => {
    const start = performance.now();
    registerAllElements();
    const elapsed = performance.now() - start;
    expect(elapsed).toBeLessThan(50);
  });

  it('getTagName for 10000 lookups completes in under 100ms', () => {
    const start = performance.now();
    for (let i = 0; i < 10000; i++) {
      getTagName('NumberSpinner');
    }
    const elapsed = performance.now() - start;
    expect(elapsed).toBeLessThan(100);
  });

  it('generateRegistrationScript completes in under 10ms', () => {
    const start = performance.now();
    generateRegistrationScript();
    const elapsed = performance.now() - start;
    expect(elapsed).toBeLessThan(10);
  });
});
