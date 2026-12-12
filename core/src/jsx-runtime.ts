// ============================================================================
// SpecifyJS JSX Runtime (automatic transform)
// ============================================================================
// (c) 2025-2026 Asymmetric Effort, LLC. MIT LICENSE
// SPDX-License-Identifier: MIT

import { createElement } from './core/create-element';
import { Fragment } from './core/fragment';
import type { Props, Key, ComponentType, SpecElement, SpecNode } from './shared/types';
import type { IntrinsicElements as _IntrinsicElements } from './jsx-types';

export { Fragment };

export function jsx<P extends Props>(
  type: ComponentType<P>,
  config: P & { key?: Key },
  maybeKey?: Key,
): SpecElement<P> {
  const key = maybeKey !== undefined ? maybeKey : config.key !== undefined ? config.key : null;
  const { key: _key, ...props } = config;
  const configWithKey = key !== null ? { ...props, key } : props;
  return createElement(type, configWithKey as unknown as P);
}

export { jsx as jsxs };

// ---------------------------------------------------------------------------
// JSX namespace — required by TypeScript for .tsx type checking
// with "jsx": "react-jsx" and "jsxImportSource": "@asymmetric-effort/specifyjs"
// ---------------------------------------------------------------------------

export namespace JSX {
  export type Element = SpecElement;
  export type ElementType = ComponentType | keyof _IntrinsicElements;
  export interface ElementChildrenAttribute {
    children: object;
  }
  export interface IntrinsicAttributes {
    key?: Key;
  }
  export interface IntrinsicElements extends _IntrinsicElements {}
  export type ElementClass = { render(): SpecNode };
}
