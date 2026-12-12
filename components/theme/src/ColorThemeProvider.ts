// (c) 2025-2026 Asymmetric Effort, LLC. MIT LICENSE
// SPDX-License-Identifier: MIT

/**
 * ColorThemeProvider — Injects semantic color tokens as CSS custom properties.
 *
 * Wraps descendant components with a <div> that sets --specifyjs-* CSS
 * variables. All SpecifyJS components read their colors from these
 * variables (with fallbacks to the light palette), so setting the
 * provider once themes the entire subtree.
 *
 * Usage:
 *   createElement(ColorThemeProvider, { palette: darkPalette }, children)
 */

import { createElement } from "specifyjs";
import type { SpecNode } from "../../../core/src/shared/types";
import {
  type ColorTokens,
  lightPalette,
  tokensToCSSProperties,
} from "./ColorTokens";

export interface ColorThemeProviderProps {
  /** Color palette — partial overrides are merged with lightPalette defaults */
  palette?: Partial<ColorTokens>;
  /** Children */
  children?: SpecNode;
}

export function ColorThemeProvider(props: ColorThemeProviderProps): SpecNode {
  const { palette, children } = props;

  const merged: ColorTokens = palette
    ? { ...lightPalette, ...palette }
    : lightPalette;
  const cssProps = tokensToCSSProperties(merged);

  return createElement(
    "div",
    { style: cssProps as unknown as Record<string, string> },
    children,
  );
}
