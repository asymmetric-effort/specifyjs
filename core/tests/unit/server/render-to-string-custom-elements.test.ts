// (c) 2025-2026 Asymmetric Effort, LLC. MIT LICENSE
// SPDX-License-Identifier: MIT

/**
 * Tests for SSR custom element output (#254).
 */
import { describe, it, expect, beforeEach } from '@asymmetric-effort/nogginlessdom';
import { renderToString, renderToStaticMarkup } from '../../../src/server/render-to-string';
import { createElement, Fragment } from '../../../src/index';
import { Component } from '../../../src/components/component';
import { resetInstanceCounter } from '../../../src/shared/component-registry';

beforeEach(() => {
  resetInstanceCounter();
});

describe('SSR custom element output (#254)', () => {
  describe('renderToString', () => {
    it('emits custom element tag for function component', () => {
      function Button() {
        return createElement('button', { type: 'button' }, 'Click');
      }
      const html = renderToString(createElement(Button, null));
      expect(html).toContain('<sjs-button');
      expect(html).toContain('</sjs-button>');
      expect(html).toContain('<button type="button">Click</button>');
    });

    it('emits custom element tag for class component', () => {
      class Panel extends Component {
        render() {
          return createElement('div', { className: 'panel' }, 'content');
        }
      }
      const html = renderToString(createElement(Panel, null));
      expect(html).toContain('<sjs-panel');
      expect(html).toContain('</sjs-panel>');
      expect(html).toContain('<div class="panel">content</div>');
    });

    it('includes auto-generated id attribute', () => {
      function Button() {
        return createElement('button', null, 'Click');
      }
      const html = renderToString(createElement(Button, null));
      expect(html).toContain('id="id0"');
    });

    it('uses user-provided id when present', () => {
      function Button(props: { id?: string }) {
        return createElement('button', null, 'Click');
      }
      const html = renderToString(createElement(Button, { id: 'submit-btn' }));
      expect(html).toContain('id="submit-btn"');
      expect(html).not.toContain('id="id');
    });

    it('user-provided id does not consume counter', () => {
      function Button(props: { id?: string }) {
        return createElement('button', null, 'btn');
      }
      function TextField() {
        return createElement('input', { type: 'text' });
      }
      const html = renderToString(
        createElement(
          'div',
          null,
          createElement(Button, null), // id0
          createElement(Button, { id: 'custom' }), // custom
          createElement(TextField, null), // id1
        ),
      );
      expect(html).toContain('id="id0"');
      expect(html).toContain('id="custom"');
      expect(html).toContain('id="id1"');
      expect(html).not.toContain('id="id2"');
    });

    it('emits nested custom elements', () => {
      function Inner() {
        return createElement('span', null, 'inner');
      }
      function Outer() {
        return createElement('div', null, createElement(Inner, null));
      }
      const html = renderToString(createElement(Outer, null));
      expect(html).toContain('<sjs-outer');
      expect(html).toContain('<sjs-inner');
      expect(html).toContain('</sjs-inner>');
      expect(html).toContain('</sjs-outer>');
    });

    it('emits sequential IDs across components', () => {
      function A() {
        return createElement('span', null, 'a');
      }
      function B() {
        return createElement('span', null, 'b');
      }
      function C() {
        return createElement('span', null, 'c');
      }
      const html = renderToString(
        createElement(
          'div',
          null,
          createElement(A, null),
          createElement(B, null),
          createElement(C, null),
        ),
      );
      expect(html).toContain('id="id0"');
      expect(html).toContain('id="id1"');
      expect(html).toContain('id="id2"');
    });

    it('emits paired tags (never self-closing) for custom elements', () => {
      function Empty() {
        return createElement('br', null);
      }
      const html = renderToString(createElement(Empty, null));
      // Custom element must be paired, even if child is void
      expect(html).toContain('<sjs-empty');
      expect(html).toContain('</sjs-empty>');
    });

    it('omits complex props from custom element attributes', () => {
      function Grid(props: { columns: unknown[]; onSort: () => void }) {
        return createElement('div', null, 'grid');
      }
      const html = renderToString(
        createElement(Grid, {
          columns: [{ name: 'A' }, { name: 'B' }],
          onSort: () => {},
        }),
      );
      // Complex props should NOT appear as attributes
      expect(html).not.toContain('columns=');
      expect(html).not.toContain('onsort=');
    });

    it('omits function props from custom element attributes', () => {
      function Button(props: { onClick?: () => void }) {
        return createElement('button', null, 'Click');
      }
      const html = renderToString(createElement(Button, { onClick: () => {} }));
      expect(html).not.toContain('onclick=');
      expect(html).not.toContain('onClick=');
    });

    it('includes primitive props as attributes on custom element', () => {
      function Widget(props: { title: string; count: number; active: boolean }) {
        return createElement('div', null, props.title);
      }
      const html = renderToString(
        createElement(Widget, { title: 'Test', count: 42, active: true }),
      );
      // Primitive props should appear on the custom element wrapper
      expect(html).toContain('title="Test"');
      expect(html).toContain('count="42"');
      expect(html).toContain(' active');
    });
  });

  describe('renderToStaticMarkup', () => {
    it('emits custom element tags', () => {
      function Button() {
        return createElement('button', null, 'Click');
      }
      const html = renderToStaticMarkup(createElement(Button, null));
      expect(html).toContain('<sjs-button');
      expect(html).toContain('</sjs-button>');
    });
  });

  describe('Fragment handling', () => {
    it('does not wrap Fragment in a custom element', () => {
      const html = renderToString(createElement(Fragment, null, 'text'));
      expect(html).not.toContain('sjs-');
      expect(html).toBe('text');
    });
  });
});
