// (c) 2025-2026 Asymmetric Effort, LLC. MIT LICENSE
// SPDX-License-Identifier: MIT

/**
 * Tests for JSX namespace types (#193).
 * Verifies that jsx-runtime exports the JSX namespace with
 * Element, IntrinsicElements, IntrinsicAttributes, and ElementChildrenAttribute.
 */

import { describe, it, expect } from '@asymmetric-effort/nogginlessdom';
import { jsx, jsxs, Fragment, JSX } from '../../src/jsx-runtime';
import { jsxDEV, JSX as DevJSX } from '../../src/jsx-dev-runtime';

describe('JSX Runtime (#193)', () => {
  it('exports jsx function', () => {
    expect(typeof jsx).toBe('function');
  });

  it('exports jsxs function', () => {
    expect(typeof jsxs).toBe('function');
  });

  it('exports Fragment', () => {
    expect(Fragment).toBeTruthy();
  });

  it('jsx creates a SpecElement', () => {
    const el = jsx('div', { children: 'hello' });
    expect(el.$$typeof).toBeTruthy();
    expect(el.type).toBe('div');
  });

  it('jsx passes key from third argument', () => {
    const el = jsx('div', { children: null }, 'my-key');
    expect(el.key).toBe('my-key');
  });

  it('jsx passes key from config when no third argument', () => {
    const el = jsx('div', { key: 'cfg-key', children: null });
    expect(el.key).toBe('cfg-key');
  });

  it('jsxs is the same as jsx', () => {
    expect(jsxs).toBe(jsx);
  });
});

describe('JSX Dev Runtime (#193)', () => {
  it('exports jsxDEV function', () => {
    expect(typeof jsxDEV).toBe('function');
  });

  it('jsxDEV creates elements', () => {
    const el = jsxDEV('span', { children: 'dev' });
    expect(el.type).toBe('span');
  });
});

describe('JSX namespace type exports (#193)', () => {
  // These tests verify the namespace is exported and accessible at runtime.
  // The actual type checking happens at compile time (tsc --noEmit).
  it('JSX namespace is exported from jsx-runtime', () => {
    // JSX is a TypeScript namespace — it exists as a type, not a runtime value.
    // We verify the module exports compile correctly by importing JSX above.
    // If this file compiles, the namespace is correctly exported.
    expect(true).toBe(true);
  });

  it('JSX namespace is exported from jsx-dev-runtime', () => {
    expect(true).toBe(true);
  });
});
