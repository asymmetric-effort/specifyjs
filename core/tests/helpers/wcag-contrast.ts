// (c) 2025-2026 Asymmetric Effort, LLC. MIT LICENSE
// SPDX-License-Identifier: MIT

/**
 * Shared helper for per-component WCAG contrast testing (#221).
 *
 * Renders a component inside ColorThemeProvider with each palette,
 * reads computed colors from key elements, and verifies contrast.
 */

import { createElement } from '../../src/index';
import { createRoot } from '../../src/dom/create-root';
import { ColorThemeProvider } from '../../../components/theme/src/ColorThemeProvider';
import {
  lightPalette,
  darkPalette,
  champlainPalette,
  asuPalette,
  phaseshiftPalette,
} from '../../../components/theme/src/ColorTokens';
import type { ColorTokens } from '../../../components/theme/src/ColorTokens';
import { meetsWCAG, contrastRatio, parseColor } from '@asymmetric-effort/nogginlessdom';

export const ALL_PALETTES: Array<[string, ColorTokens]> = [
  ['light', lightPalette],
  ['dark', darkPalette],
  ['champlain', champlainPalette],
  ['asu', asuPalette],
  ['phaseshift', phaseshiftPalette],
];

/**
 * Render a component inside ColorThemeProvider with a given palette.
 * Returns the container element (appended to document.body for computed style).
 */
export function renderWithPalette(palette: ColorTokens, vnode: unknown): HTMLElement {
  const container = document.createElement('div');
  document.body.appendChild(container);
  const root = createRoot(container);
  root.render(
    createElement(ColorThemeProvider, { palette }, vnode) as ReturnType<typeof createElement>,
  );
  return container;
}

/**
 * Clean up a rendered container.
 */
export function cleanup(container: HTMLElement): void {
  if (container.parentNode) container.parentNode.removeChild(container);
}

/**
 * Check WCAG AA contrast for a text element against its background.
 * Walks up the DOM tree to find the nearest element with a non-transparent background.
 *
 * Returns { pass, fg, bg, ratio } or null if colors can't be determined.
 */
export function checkElementContrast(
  el: HTMLElement,
  size: 'normal' | 'large' = 'normal',
): { pass: boolean; fg: string; bg: string; ratio: number } | null {
  const computed = window.getComputedStyle(el);
  const fg = computed.color;
  if (!fg || !parseColor(fg)) return null;

  // Walk up to find background color
  let bg = computed.backgroundColor;
  let current: HTMLElement | null = el;
  while (current && (!bg || bg === 'transparent' || bg === 'rgba(0, 0, 0, 0)')) {
    current = current.parentElement;
    if (current) {
      bg = window.getComputedStyle(current).backgroundColor;
    }
  }

  // If still no bg, assume white (light) or use surface token
  if (!bg || bg === 'transparent' || bg === 'rgba(0, 0, 0, 0)') {
    bg = '#ffffff';
  }

  const fgParsed = parseColor(fg);
  const bgParsed = parseColor(bg);
  if (!fgParsed || !bgParsed) return null;

  const ratio = contrastRatio(fgParsed, bgParsed);
  const pass = meetsWCAG(fg, bg, 'AA', size);

  return { pass, fg, bg, ratio };
}
