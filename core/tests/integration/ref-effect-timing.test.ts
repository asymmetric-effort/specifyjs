// (c) 2025-2026 Asymmetric Effort, LLC. MIT LICENSE
// SPDX-License-Identifier: MIT

/**
 * Integration tests for issue #192:
 * useRef refs must be attached before useEffect/componentDidMount runs
 * on the commit that mounts the element.
 */

import { describe, it, expect, vi } from '@asymmetric-effort/nogginlessdom';
import { createElement, Component } from '../../src/index';
import { useState, useEffect, useRef, useLayoutEffect } from '../../src/hooks/index';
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

const flushMicrotasks = () => new Promise<void>((r) => setTimeout(r, 10));

describe('Ref-effect timing (#192)', () => {
  describe('useEffect sees ref.current on mount', () => {
    it('ref on a direct child host element is non-null in useEffect', async () => {
      const c = setup();
      const seen: Array<boolean> = [];

      function App() {
        const divRef = useRef<HTMLElement>(null);
        useEffect(() => {
          seen.push(divRef.current !== null);
        }, []);
        return createElement('div', { ref: divRef }, 'hello');
      }

      createRoot(c).render(createElement(App, null));
      await flushMicrotasks();

      expect(seen).toEqual([true]);
      teardown();
    });

    it('ref on a deeply nested host element is non-null in useEffect', async () => {
      const c = setup();
      const seen: Array<boolean> = [];

      function App() {
        const innerRef = useRef<HTMLElement>(null);
        useEffect(() => {
          seen.push(innerRef.current !== null);
        }, []);
        return createElement(
          'div',
          null,
          createElement('form', null, createElement('input', { ref: innerRef, type: 'text' })),
        );
      }

      createRoot(c).render(createElement(App, null));
      await flushMicrotasks();

      expect(seen).toEqual([true]);
      teardown();
    });

    it('multiple refs are all non-null in useEffect', async () => {
      const c = setup();
      const seen: Array<string> = [];

      function App() {
        const outerRef = useRef<HTMLElement>(null);
        const innerRef = useRef<HTMLElement>(null);
        useEffect(() => {
          seen.push(`outer=${outerRef.current !== null} inner=${innerRef.current !== null}`);
        }, []);
        return createElement(
          'div',
          { ref: outerRef },
          createElement('span', { ref: innerRef }, 'text'),
        );
      }

      createRoot(c).render(createElement(App, null));
      await flushMicrotasks();

      expect(seen).toEqual(['outer=true inner=true']);
      teardown();
    });

    it('ref is non-null after conditional mount (state change)', async () => {
      const c = setup();
      const seen: Array<boolean> = [];

      function App() {
        const [show, setShow] = useState(false);
        const divRef = useRef<HTMLElement>(null);
        useEffect(() => {
          setShow(true);
        }, []);
        useEffect(() => {
          if (show) seen.push(divRef.current !== null);
        }, [show]);
        return show
          ? createElement('div', { ref: divRef }, 'mounted')
          : createElement('p', null, 'loading');
      }

      createRoot(c).render(createElement(App, null));
      await flushMicrotasks();

      expect(seen).toEqual([true]);
      teardown();
    });
  });

  describe('useLayoutEffect sees ref.current on mount', () => {
    it('ref is non-null in useLayoutEffect', async () => {
      const c = setup();
      const seen: Array<boolean> = [];

      function App() {
        const divRef = useRef<HTMLElement>(null);
        useLayoutEffect(() => {
          seen.push(divRef.current !== null);
        }, []);
        return createElement('div', { ref: divRef }, 'hello');
      }

      createRoot(c).render(createElement(App, null));
      await flushMicrotasks();

      expect(seen).toEqual([true]);
      teardown();
    });
  });

  describe('post-order: child effects run before parent effects', () => {
    it('child useEffect runs before parent useEffect', async () => {
      const c = setup();
      const order: string[] = [];

      function Child() {
        useEffect(() => {
          order.push('child');
        }, []);
        return createElement('span', null, 'child');
      }

      function Parent() {
        useEffect(() => {
          order.push('parent');
        }, []);
        return createElement('div', null, createElement(Child, null));
      }

      createRoot(c).render(createElement(Parent, null));
      await flushMicrotasks();

      expect(order).toEqual(['child', 'parent']);
      teardown();
    });

    it('parent effect can read ref set by child render', async () => {
      const c = setup();
      const seen: Array<boolean> = [];

      function Child(props: { innerRef: { current: unknown } }) {
        return createElement('input', { ref: props.innerRef, type: 'text' });
      }

      function Parent() {
        const inputRef = useRef<HTMLElement>(null);
        useEffect(() => {
          seen.push(inputRef.current !== null);
        }, []);
        return createElement('div', null, createElement(Child, { innerRef: inputRef }));
      }

      createRoot(c).render(createElement(Parent, null));
      await flushMicrotasks();

      expect(seen).toEqual([true]);
      teardown();
    });
  });

  describe('class component componentDidMount sees refs', () => {
    it('ref is non-null in componentDidMount', async () => {
      const c = setup();
      const seen: Array<boolean> = [];

      class App extends Component {
        private divRef = { current: null as HTMLElement | null };
        componentDidMount() {
          seen.push(this.divRef.current !== null);
        }
        render() {
          return createElement('div', { ref: this.divRef }, 'hello');
        }
      }

      createRoot(c).render(createElement(App, null));
      await flushMicrotasks();

      expect(seen).toEqual([true]);
      teardown();
    });
  });
});
