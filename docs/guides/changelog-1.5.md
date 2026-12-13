<!-- (c) 2025-2026 Asymmetric Effort, LLC. MIT LICENSE -->
<!-- SPDX-License-Identifier: MIT -->

# Changelog: v1.5.0 / v1.5.1

## v1.5.0

### New Features

- **Color token system** ([#196](https://github.com/nickolashkraus/specifyjs/issues/196)) -- Added the `ColorTokens` interface with 24 semantic color tokens, `ColorThemeProvider` for injecting palettes via CSS custom properties (`--specifyjs-*`), the `cssVar()` helper for inline style references, and the `lightPalette` default palette. See the [Theming Guide](./theming.md) for full details.

- **JSX namespace types** ([#193](https://github.com/nickolashkraus/specifyjs/issues/193)) -- Added `JSX.IntrinsicElements` type definitions covering all HTML and SVG elements with fully typed attributes, event handlers, and ARIA props. Enables `.tsx` files with `"jsx": "react-jsx"` and `"jsxImportSource": "@asymmetric-effort/specifyjs"`. See the [JSX Setup Guide](./jsx-setup.md).

### Bug Fixes

- **Ref timing** ([#192](https://github.com/nickolashkraus/specifyjs/issues/192)) -- Fixed a race condition where `ref.current` could be stale for one render cycle after a component mount. Refs are now assigned synchronously during the commit phase before `useLayoutEffect` callbacks fire.

- **String style props** ([#194](https://github.com/nickolashkraus/specifyjs/issues/194)) -- Fixed an issue where passing a CSS string to the `style` prop (e.g., `style="color: red"`) would be silently ignored. String values are now applied as the element's `style.cssText`.

- **Stale style key removal** ([#195](https://github.com/nickolashkraus/specifyjs/issues/195)) -- Fixed a bug where removing a style property between renders (setting it to `undefined`) would leave the old value on the DOM element. The reconciler now explicitly removes stale keys from `element.style`.

## v1.5.1

### Bug Fixes

- **NumberSpinner clamping** ([#200](https://github.com/nickolashkraus/specifyjs/issues/200)) -- Fixed the NumberSpinner not clamping values to `min`/`max` when the user typed a value directly into the input field. Manual input is now clamped on blur and on Enter key.

- **Checkbox WCAG compliance** ([#201](https://github.com/nickolashkraus/specifyjs/issues/201)) -- Added missing `aria-checked` attribute and keyboard support (`Space` to toggle) to the Checkbox component, bringing it into compliance with WAI-ARIA checkbox pattern.

- **TimePicker WCAG compliance** ([#202](https://github.com/nickolashkraus/specifyjs/issues/202)) -- Added `aria-label`, `aria-valuemin`, `aria-valuemax`, and `aria-valuenow` to the TimePicker spinbuttons, and added keyboard support (`ArrowUp`/`ArrowDown` to increment/decrement).

- **Select and TextField fixes** ([#203](https://github.com/nickolashkraus/specifyjs/issues/203)) -- Fixed Select dropdown not closing on outside click when rendered inside a portal. Fixed TextField not applying the `disabled` visual style when the `disabled` prop changed after initial render.
