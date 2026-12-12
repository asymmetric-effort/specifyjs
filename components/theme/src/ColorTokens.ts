// (c) 2025-2026 Asymmetric Effort, LLC. MIT LICENSE
// SPDX-License-Identifier: MIT

/**
 * ColorTokens — Semantic color tokens for the SpecifyJS component palette.
 *
 * Every non-viz component reads its colors from these tokens instead of
 * hard-coded literals. Applications set the whole palette in one place
 * (ColorThemeProvider or CSS custom properties) and every component follows.
 *
 * Token names are prefixed with --specifyjs- in CSS custom properties.
 */

export interface ColorTokens {
  // ── Surfaces ────────────────────────────────────────────────────────
  /** Main page/app background */
  surface: string;
  /** Raised surfaces: cards, modals, popovers, dropdowns */
  surfaceRaised: string;
  /** Sunken/inset areas: input fields, wells */
  surfaceSunken: string;
  /** Subtle surface variant: table stripes, hover rows */
  surfaceSubtle: string;

  // ── Text ────────────────────────────────────────────────────────────
  /** Primary text */
  text: string;
  /** Secondary / muted text */
  textMuted: string;
  /** Text on primary-colored backgrounds */
  textOnPrimary: string;
  /** Disabled text */
  textDisabled: string;

  // ── Borders ─────────────────────────────────────────────────────────
  /** Default border */
  border: string;
  /** Focused element border */
  borderFocus: string;
  /** Error border */
  borderError: string;

  // ── Brand / action ──────────────────────────────────────────────────
  /** Primary action color (buttons, links, selections) */
  primary: string;
  /** Primary hover state */
  primaryHover: string;
  /** Accent / highlight color */
  accent: string;

  // ── Status ──────────────────────────────────────────────────────────
  /** Danger / error */
  danger: string;
  /** Danger text (on danger bg) */
  dangerText: string;
  /** Success */
  success: string;
  /** Warning */
  warning: string;

  // ── Interactive ─────────────────────────────────────────────────────
  /** Selected item background */
  selection: string;
  /** Hover background */
  hover: string;
  /** Active/pressed background */
  active: string;
  /** Focus ring color (box-shadow / outline) */
  focusRing: string;

  // ── Overlay ─────────────────────────────────────────────────────────
  /** Modal/drawer backdrop */
  overlay: string;
  /** Shadow color */
  shadow: string;
}

/** Default light palette — reproduces the current hard-coded look. */
export const lightPalette: ColorTokens = {
  surface: "#ffffff",
  surfaceRaised: "#ffffff",
  surfaceSunken: "#f9fafb",
  surfaceSubtle: "#f8fafc",

  text: "#1f2937",
  textMuted: "#6b7280",
  textOnPrimary: "#ffffff",
  textDisabled: "#9ca3af",

  border: "#d1d5db",
  borderFocus: "#3b82f6",
  borderError: "#ef4444",

  primary: "#3b82f6",
  primaryHover: "#2563eb",
  accent: "#8b5cf6",

  danger: "#ef4444",
  dangerText: "#ffffff",
  success: "#22c55e",
  warning: "#f59e0b",

  selection: "#eff6ff",
  hover: "#f3f4f6",
  active: "#e5e7eb",
  focusRing: "rgba(59, 130, 246, 0.13)",

  overlay: "rgba(0, 0, 0, 0.5)",
  shadow: "rgba(0, 0, 0, 0.1)",
};

/**
 * Map a ColorTokens object to CSS custom property names.
 * Each token becomes --specifyjs-<kebab-case-name>.
 */
export function tokensToCSSProperties(
  tokens: ColorTokens,
): Record<string, string> {
  const result: Record<string, string> = {};
  for (const key of Object.keys(tokens) as Array<keyof ColorTokens>) {
    const cssName = `--specifyjs-${key.replace(/[A-Z]/g, (m) => "-" + m.toLowerCase())}`;
    result[cssName] = tokens[key];
  }
  return result;
}

/**
 * CSS variable reference with fallback for a given token.
 * Usage: `color: cssVar('text')` → `var(--specifyjs-text, #1f2937)`
 */
export function cssVar(token: keyof ColorTokens): string {
  return `var(--specifyjs-${token.replace(/[A-Z]/g, (m) => "-" + m.toLowerCase())}, ${lightPalette[token]})`;
}
