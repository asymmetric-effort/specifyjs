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

  // ── Alert / status backgrounds ──────────────────────────────────────
  /** Info alert background (subtle variant) */
  infoBg: string;
  /** Info alert text */
  infoText: string;
  /** Success alert background (subtle variant) */
  successBg: string;
  /** Success alert text */
  successText: string;
  /** Warning alert background (subtle variant) */
  warningBg: string;
  /** Warning alert text */
  warningText: string;
  /** Danger/error alert background (subtle variant) */
  dangerBg: string;
  /** Danger/error alert text */
  dangerTextAlt: string;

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

  infoBg: "#eff6ff",
  infoText: "#1e40af",
  successBg: "#f0fdf4",
  successText: "#166534",
  warningBg: "#fffbeb",
  warningText: "#92400e",
  dangerBg: "#fef2f2",
  dangerTextAlt: "#991b1b",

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

/** Canonical dark palette — WCAG AA compliant dark mode. */
export const darkPalette: ColorTokens = {
  surface: "#0f172a",
  surfaceRaised: "#1e293b",
  surfaceSunken: "#020617",
  surfaceSubtle: "#1e293b",

  text: "#f1f5f9",
  textMuted: "#94a3b8",
  textOnPrimary: "#ffffff",
  textDisabled: "#475569",

  border: "#334155",
  borderFocus: "#60a5fa",
  borderError: "#f87171",

  primary: "#3b82f6",
  primaryHover: "#60a5fa",
  accent: "#a78bfa",

  danger: "#ef4444",
  dangerText: "#ffffff",
  success: "#4ade80",
  warning: "#fbbf24",

  selection: "#1e3a5f",
  hover: "#1e293b",
  active: "#334155",
  focusRing: "rgba(96, 165, 250, 0.2)",

  infoBg: "#1e3a5f",
  infoText: "#93c5fd",
  successBg: "#14532d",
  successText: "#86efac",
  warningBg: "#451a03",
  warningText: "#fcd34d",
  dangerBg: "#450a0a",
  dangerTextAlt: "#fca5a5",

  overlay: "rgba(0, 0, 0, 0.7)",
  shadow: "rgba(0, 0, 0, 0.4)",
};

/** Champlain College palette — purple and gold. */
export const champlainPalette: ColorTokens = {
  surface: "#ffffff",
  surfaceRaised: "#ffffff",
  surfaceSunken: "#f5f3f7",
  surfaceSubtle: "#faf8fc",

  text: "#1a1025",
  textMuted: "#6b5b7b",
  textOnPrimary: "#ffffff",
  textDisabled: "#a098ab",

  border: "#d4cade",
  borderFocus: "#5c2d91",
  borderError: "#c0392b",

  primary: "#5c2d91",
  primaryHover: "#4a2275",
  accent: "#c5a02e",

  danger: "#c0392b",
  dangerText: "#ffffff",
  success: "#27ae60",
  warning: "#c5a02e",

  selection: "#ede7f6",
  hover: "#f3eff7",
  active: "#e1d5ed",
  focusRing: "rgba(92, 45, 145, 0.15)",

  infoBg: "#ede7f6",
  infoText: "#4a2275",
  successBg: "#e8f5e9",
  successText: "#1b5e20",
  warningBg: "#fff8e1",
  warningText: "#8d6e14",
  dangerBg: "#fce4ec",
  dangerTextAlt: "#8e1c1c",

  overlay: "rgba(0, 0, 0, 0.5)",
  shadow: "rgba(0, 0, 0, 0.1)",
};

/** Angelo State University palette — blue and gold (San Angelo, Texas). */
export const asuPalette: ColorTokens = {
  surface: "#ffffff",
  surfaceRaised: "#ffffff",
  surfaceSunken: "#f0f4f8",
  surfaceSubtle: "#f7f9fc",

  text: "#0a1929",
  textMuted: "#4a6785",
  textOnPrimary: "#ffffff",
  textDisabled: "#90a4b8",

  border: "#b0c4d8",
  borderFocus: "#003366",
  borderError: "#cc3333",

  primary: "#003366",
  primaryHover: "#002244",
  accent: "#c8a415",

  danger: "#cc3333",
  dangerText: "#ffffff",
  success: "#1b7a3d",
  warning: "#c8a415",

  selection: "#e6eef6",
  hover: "#edf2f7",
  active: "#d4e0ed",
  focusRing: "rgba(0, 51, 102, 0.15)",

  infoBg: "#e6eef6",
  infoText: "#002244",
  successBg: "#e8f5e9",
  successText: "#145a2a",
  warningBg: "#fff8e1",
  warningText: "#8a7012",
  dangerBg: "#fce4ec",
  dangerTextAlt: "#8e1c1c",

  overlay: "rgba(0, 0, 0, 0.5)",
  shadow: "rgba(0, 0, 0, 0.1)",
};

/** Phaseshift Data palette — cyan on dark (industrial operations). */
export const phaseshiftPalette: ColorTokens = {
  surface: "#0a0a1a",
  surfaceRaised: "#12122a",
  surfaceSunken: "#050510",
  surfaceSubtle: "#16163a",

  text: "#e0f0ff",
  textMuted: "#7aa0c0",
  textOnPrimary: "#0a0a1a",
  textDisabled: "#3a5570",

  border: "#1a3a5a",
  borderFocus: "#00e5ff",
  borderError: "#ff4c6a",

  primary: "#00e5ff",
  primaryHover: "#00b8d4",
  accent: "#7c4dff",

  danger: "#ff4c6a",
  dangerText: "#ffffff",
  success: "#00e676",
  warning: "#ffab00",

  selection: "#0a2a4a",
  hover: "#16163a",
  active: "#1a3a5a",
  focusRing: "rgba(0, 229, 255, 0.2)",

  infoBg: "#0a2a4a",
  infoText: "#80d8ff",
  successBg: "#003d1a",
  successText: "#69f0ae",
  warningBg: "#3e2800",
  warningText: "#ffd54f",
  dangerBg: "#3d0a14",
  dangerTextAlt: "#ff8a80",

  overlay: "rgba(0, 0, 0, 0.8)",
  shadow: "rgba(0, 0, 0, 0.5)",
};

/**
 * CSS variable reference with fallback for a given token.
 * Usage: `color: cssVar('text')` → `var(--specifyjs-text, #1f2937)`
 */
export function cssVar(token: keyof ColorTokens): string {
  return `var(--specifyjs-${token.replace(/[A-Z]/g, (m) => "-" + m.toLowerCase())}, ${lightPalette[token]})`;
}
