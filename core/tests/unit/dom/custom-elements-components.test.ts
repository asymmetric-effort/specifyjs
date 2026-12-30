// (c) 2025-2026 Asymmetric Effort, LLC. MIT LICENSE
// SPDX-License-Identifier: MIT

/**
 * Tests that the framework-level custom element wrapping (#253) works
 * for all component patterns — no per-component changes needed.
 */
import { describe, it, expect, beforeEach } from '@asymmetric-effort/nogginlessdom';
import { createElement } from '../../../src/index';
import { createRoot } from '../../../src/dom/create-root';
import { Component } from '../../../src/components/component';
import {
  resetComponentRegistry,
  setComponentIdsEnabled,
  resetInstanceCounter,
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

describe('Framework-level custom element wrapping (#253)', () => {
  describe('div-root components', () => {
    it('wraps a div-root component in a custom element', () => {
      function Card() {
        return createElement('div', { className: 'card' }, 'Card content');
      }
      const root = createRoot(container);
      root.render(createElement(Card, null));
      const wrapper = container.firstElementChild!;
      expect(wrapper.tagName.toLowerCase()).toBe('sjs-card');
      expect(wrapper.firstElementChild!.tagName.toLowerCase()).toBe('div');
      expect(wrapper.firstElementChild!.getAttribute('class')).toBe('card');
    });
  });

  describe('native element wrappers', () => {
    it('wraps a button-root component', () => {
      function Button() {
        return createElement('button', { type: 'submit' }, 'Go');
      }
      const root = createRoot(container);
      root.render(createElement(Button, null));
      const wrapper = container.firstElementChild!;
      expect(wrapper.tagName.toLowerCase()).toBe('sjs-button');
      const btn = wrapper.firstElementChild!;
      expect(btn.tagName.toLowerCase()).toBe('button');
      expect(btn.getAttribute('type')).toBe('submit');
      expect(btn.textContent).toBe('Go');
    });

    it('wraps an input-root component', () => {
      function TextField() {
        return createElement('input', { type: 'text', placeholder: 'Name' });
      }
      const root = createRoot(container);
      root.render(createElement(TextField, null));
      const wrapper = container.firstElementChild!;
      expect(wrapper.tagName.toLowerCase()).toBe('sjs-text-field');
      const input = wrapper.firstElementChild!;
      expect(input.tagName.toLowerCase()).toBe('input');
    });

    it('wraps a select-root component', () => {
      function Select() {
        return createElement(
          'select',
          null,
          createElement('option', { value: 'a' }, 'A'),
          createElement('option', { value: 'b' }, 'B'),
        );
      }
      const root = createRoot(container);
      root.render(createElement(Select, null));
      const wrapper = container.firstElementChild!;
      expect(wrapper.tagName.toLowerCase()).toBe('sjs-select');
      expect(wrapper.firstElementChild!.tagName.toLowerCase()).toBe('select');
    });
  });

  describe('semantic HTML root components', () => {
    it('wraps a nav-root component', () => {
      function Sidebar() {
        return createElement('nav', null, createElement('a', { href: '/' }, 'Home'));
      }
      const root = createRoot(container);
      root.render(createElement(Sidebar, null));
      const wrapper = container.firstElementChild!;
      expect(wrapper.tagName.toLowerCase()).toBe('sjs-sidebar');
      expect(wrapper.firstElementChild!.tagName.toLowerCase()).toBe('nav');
    });

    it('wraps a footer-root component', () => {
      function Footer() {
        return createElement('footer', null, 'Copyright 2026');
      }
      const root = createRoot(container);
      root.render(createElement(Footer, null));
      const wrapper = container.firstElementChild!;
      expect(wrapper.tagName.toLowerCase()).toBe('sjs-footer');
      expect(wrapper.firstElementChild!.tagName.toLowerCase()).toBe('footer');
    });

    it('wraps a section-root component', () => {
      function Panel() {
        return createElement('section', null, 'Panel body');
      }
      const root = createRoot(container);
      root.render(createElement(Panel, null));
      const wrapper = container.firstElementChild!;
      expect(wrapper.tagName.toLowerCase()).toBe('sjs-panel');
      expect(wrapper.firstElementChild!.tagName.toLowerCase()).toBe('section');
    });
  });

  describe('class components', () => {
    it('wraps class component output', () => {
      class DataGrid extends Component {
        render() {
          return createElement('table', null, createElement('tbody', null));
        }
      }
      const root = createRoot(container);
      root.render(createElement(DataGrid, null));
      const wrapper = container.firstElementChild!;
      expect(wrapper.tagName.toLowerCase()).toBe('sjs-data-grid');
      expect(wrapper.firstElementChild!.tagName.toLowerCase()).toBe('table');
    });
  });

  describe('composition and nesting', () => {
    it('handles component returning another component', () => {
      function Inner() {
        return createElement('span', null, 'inner');
      }
      function Outer() {
        return createElement(Inner, null);
      }
      const root = createRoot(container);
      root.render(createElement(Outer, null));
      // container > sjs-outer > sjs-inner > span
      const outer = container.firstElementChild!;
      expect(outer.tagName.toLowerCase()).toBe('sjs-outer');
      const inner = outer.firstElementChild!;
      expect(inner.tagName.toLowerCase()).toBe('sjs-inner');
      expect(inner.firstElementChild!.tagName.toLowerCase()).toBe('span');
    });

    it('handles component returning Fragment children', () => {
      function List() {
        return createElement(
          'ul',
          null,
          createElement('li', null, 'one'),
          createElement('li', null, 'two'),
        );
      }
      const root = createRoot(container);
      root.render(createElement(List, null));
      const wrapper = container.firstElementChild!;
      expect(wrapper.tagName.toLowerCase()).toBe('sjs-list');
      const ul = wrapper.firstElementChild!;
      expect(ul.tagName.toLowerCase()).toBe('ul');
      expect(ul.children.length).toBe(2);
    });
  });

  describe('all components get custom element wrapping', () => {
    it('every function component gets a wrapper regardless of root element type', () => {
      const components = [
        { name: 'DivComp', tag: 'div' },
        { name: 'SpanComp', tag: 'span' },
        { name: 'ArticleComp', tag: 'article' },
        { name: 'MainComp', tag: 'main' },
      ];

      for (const { name, tag } of components) {
        const fn = function () {
          return createElement(tag, null, 'content');
        };
        // Set the function name
        Object.defineProperty(fn, 'name', { value: name });

        const testContainer = document.createElement('div');
        document.body.appendChild(testContainer);
        const root = createRoot(testContainer);
        root.render(createElement(fn, null));
        const wrapper = testContainer.firstElementChild!;
        expect(wrapper.tagName.toLowerCase().startsWith('sjs-')).toBe(true);
        expect(wrapper.firstElementChild!.tagName.toLowerCase()).toBe(tag);
        document.body.removeChild(testContainer);
      }
    });
  });
});
