// (c) 2025-2026 Asymmetric Effort, LLC. MIT LICENSE
// SPDX-License-Identifier: MIT

/**
 * Tests for custom element rendering in the DOM work loop (#252).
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

describe('Custom element rendering (#252)', () => {
  describe('component wrapper elements', () => {
    it('wraps function component output in a custom element', () => {
      function Button() {
        return createElement('button', null, 'Click me');
      }
      const root = createRoot(container);
      root.render(createElement(Button, null));
      const wrapper = container.firstElementChild;
      expect(wrapper).toBeDefined();
      expect(wrapper!.tagName.toLowerCase()).toBe('sjs-button');
    });

    it('wraps class component output in a custom element', () => {
      class MyPanel extends Component {
        render() {
          return createElement('div', null, 'Panel content');
        }
      }
      const root = createRoot(container);
      root.render(createElement(MyPanel, null));
      const wrapper = container.firstElementChild;
      expect(wrapper).toBeDefined();
      // Class component name is derived from constructor name
      expect(wrapper!.tagName.toLowerCase()).toBe('sjs-my-panel');
    });

    it('wraps anonymous component with sjs-anonymous tag', () => {
      const root = createRoot(container);
      root.render(createElement(() => createElement('span', null, 'anon'), null));
      const wrapper = container.firstElementChild;
      expect(wrapper).toBeDefined();
      expect(wrapper!.tagName.toLowerCase()).toBe('sjs-anonymous');
    });

    it('preserves the native element inside the wrapper', () => {
      function Button() {
        return createElement('button', { type: 'button' }, 'Submit');
      }
      const root = createRoot(container);
      root.render(createElement(Button, null));
      const wrapper = container.firstElementChild!;
      expect(wrapper.tagName.toLowerCase()).toBe('sjs-button');
      const nativeButton = wrapper.firstElementChild;
      expect(nativeButton).toBeDefined();
      expect(nativeButton!.tagName.toLowerCase()).toBe('button');
      expect(nativeButton!.textContent).toBe('Submit');
    });
  });

  describe('instance IDs', () => {
    it('assigns auto-generated id to component wrapper', () => {
      function Button() {
        return createElement('button', null, 'Click');
      }
      const root = createRoot(container);
      root.render(createElement(Button, null));
      const wrapper = container.firstElementChild!;
      expect(wrapper.getAttribute('id')).toBe('id0');
    });

    it('assigns sequential IDs to multiple components', () => {
      function Button() {
        return createElement('button', null, 'Click');
      }
      function TextField() {
        return createElement('input', { type: 'text' });
      }
      const root = createRoot(container);
      root.render(
        createElement('div', null, createElement(Button, null), createElement(TextField, null)),
      );
      const div = container.firstElementChild!;
      const btn = div.children[0];
      const tf = div.children[1];
      expect(btn!.getAttribute('id')).toBe('id0');
      expect(tf!.getAttribute('id')).toBe('id1');
    });

    it('uses user-provided id when present', () => {
      function Button(props: { id?: string; children?: unknown }) {
        return createElement('button', null, props.children);
      }
      const root = createRoot(container);
      root.render(createElement(Button, { id: 'submit-btn' }));
      const wrapper = container.firstElementChild!;
      expect(wrapper.getAttribute('id')).toBe('submit-btn');
    });

    it('user-provided id does not consume counter', () => {
      function Button(props: { id?: string }) {
        return createElement('button', null, 'btn');
      }
      function TextField() {
        return createElement('input', { type: 'text' });
      }
      const root = createRoot(container);
      root.render(
        createElement(
          'div',
          null,
          createElement(Button, null), // id0
          createElement(Button, { id: 'custom' }), // custom (no counter increment)
          createElement(TextField, null), // id1
        ),
      );
      const div = container.firstElementChild!;
      expect(div.children[0]!.getAttribute('id')).toBe('id0');
      expect(div.children[1]!.getAttribute('id')).toBe('custom');
      expect(div.children[2]!.getAttribute('id')).toBe('id1');
    });
  });

  describe('nested components', () => {
    it('renders nested components as nested custom elements', () => {
      function Inner() {
        return createElement('span', null, 'inner');
      }
      function Outer() {
        return createElement('div', null, createElement(Inner, null));
      }
      const root = createRoot(container);
      root.render(createElement(Outer, null));
      // container > sjs-outer > div > sjs-inner > span
      const outerWrapper = container.firstElementChild!;
      expect(outerWrapper.tagName.toLowerCase()).toBe('sjs-outer');
      const div = outerWrapper.firstElementChild!;
      expect(div.tagName.toLowerCase()).toBe('div');
      const innerWrapper = div.firstElementChild!;
      expect(innerWrapper.tagName.toLowerCase()).toBe('sjs-inner');
      const span = innerWrapper.firstElementChild!;
      expect(span.tagName.toLowerCase()).toBe('span');
      expect(span.textContent).toBe('inner');
    });

    it('assigns independent IDs to nested components', () => {
      function Inner() {
        return createElement('span', null, 'inner');
      }
      function Outer() {
        return createElement('div', null, createElement(Inner, null));
      }
      const root = createRoot(container);
      root.render(createElement(Outer, null));
      const outerWrapper = container.firstElementChild!;
      // Bottom-up completion: Inner completes first (id0), Outer completes second (id1)
      expect(outerWrapper.getAttribute('id')).toBe('id1');
      // Inner wrapper is inside the div inside outer wrapper
      const innerWrapper = outerWrapper.querySelector('sjs-inner');
      expect(innerWrapper).toBeDefined();
      expect(innerWrapper!.getAttribute('id')).toBe('id0');
    });

    it('renders 3+ levels of nesting', () => {
      function DeepInner() {
        return createElement('em', null, 'deep');
      }
      function Middle() {
        return createElement('div', null, createElement(DeepInner, null));
      }
      function Top() {
        return createElement('section', null, createElement(Middle, null));
      }
      const root = createRoot(container);
      root.render(createElement(Top, null));
      // container > sjs-top > section > sjs-middle > div > sjs-deep-inner > em
      // Bottom-up: DeepInner=id0, Middle=id1, Top=id2
      const topWrapper = container.firstElementChild!;
      expect(topWrapper.tagName.toLowerCase()).toBe('sjs-top');
      expect(topWrapper.getAttribute('id')).toBe('id2');
      const middleWrapper = topWrapper.querySelector('sjs-middle');
      expect(middleWrapper).toBeDefined();
      expect(middleWrapper!.getAttribute('id')).toBe('id1');
      const deepWrapper = topWrapper.querySelector('sjs-deep-inner');
      expect(deepWrapper).toBeDefined();
      expect(deepWrapper!.getAttribute('id')).toBe('id0');
    });
  });

  describe('class/className preservation', () => {
    it('class prop still works on host elements inside wrapper', () => {
      function Button() {
        return createElement('button', { className: 'danger' }, 'Delete');
      }
      const root = createRoot(container);
      root.render(createElement(Button, null));
      const wrapper = container.firstElementChild!;
      const button = wrapper.firstElementChild!;
      expect(button.getAttribute('class')).toBe('danger');
    });
  });

  describe('data-cid attribute', () => {
    it('still sets data-cid on the first host child', () => {
      function Button() {
        return createElement('button', null, 'Click');
      }
      const root = createRoot(container);
      root.render(createElement(Button, null));
      const wrapper = container.firstElementChild!;
      const button = wrapper.firstElementChild!;
      // data-cid should still be set for backward compatibility
      expect(button.hasAttribute('data-cid')).toBe(true);
    });
  });
});
