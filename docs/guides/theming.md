<!-- (c) 2025-2026 Asymmetric Effort, LLC. MIT LICENSE -->
<!-- SPDX-License-Identifier: MIT -->

# Theming

SpecifyJS provides two complementary theming layers:

1. **VizTheme** — controls structural appearance (typography, spacing, borders, animation) for visualization and form components.
2. **Color tokens** — controls the color palette for all non-viz components via CSS custom properties.

Both layers are independent. You can use one or both depending on your needs.

---

## VizTheme System

The VizTheme system ships two built-in themes:

| Theme    | Description                                                                                                                                                                                                        |
| -------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `casual` | Friendly and rounded. Rounded line caps, generous padding, rounded borders, larger fonts, no tick marks, 300 ms animations. This is the default.                                                                   |
| `crisp`  | Scientific and precise. Thinner lines, butt line caps, tighter padding, no border radius, tick marks on axes, minor gridlines, smaller monospace-friendly fonts, no animation. Adds 3D effects to form components. |

### VizThemeProvider

Wrap your application (or a subtree) in `VizThemeProvider` to set the theme for all descendant components:

```typescript
import { createElement } from "specifyjs";
import { VizThemeProvider } from "specifyjs/components/viz/theme";

function App() {
  return createElement(
    VizThemeProvider,
    { theme: "crisp" },
    createElement(MyDashboard, null),
  );
}
```

When no `VizThemeProvider` is present, components default to the **casual** theme.

### Reading the Theme

Use the `useVizTheme()` hook inside any component:

```typescript
import { useVizTheme } from "specifyjs/components/viz/theme";

function CustomChart() {
  const theme = useVizTheme();
  // theme.fontFamily, theme.border.radius, theme.animation.duration, etc.
}
```

### Crisp Theme 3D Effects

When the crisp theme is active, form components detect it via `theme.lineCap === 'butt'` and apply 3D styling:

| Component         | 3D Effect                                                               |
| ----------------- | ----------------------------------------------------------------------- |
| **Button**        | Outset gradient with elevated `box-shadow` (except ghost variant)       |
| **Toggle**        | Inset `box-shadow` on the track; radial-gradient highlight on the thumb |
| **Radio**         | Inset `box-shadow` on the radio circle; inner glow when selected        |
| **Checkbox**      | Inset `box-shadow` on the checkbox box                                  |
| **TextField**     | Inset `box-shadow` on the input field                                   |
| **Select**        | Outset gradient and elevated `box-shadow` on the trigger                |
| **Slider**        | Outset gradient on the track; radial-gradient on the thumb              |
| **NumberSpinner** | Outset gradient on the spinner buttons; inset shadow on the input       |
| **ColorPicker**   | Elevated `box-shadow` on the swatch and popover                         |
| **Gauge**         | Drop-shadow filter on the gauge arc; inset shadow on the value well     |

These effects are automatic: switching the VizThemeProvider to `'crisp'` applies them, and switching back to `'casual'` removes them.

---

## Color Token System

The color token system provides 32 semantic color tokens that every SpecifyJS component reads through CSS custom properties.

### ColorTokens Interface

```typescript
import type { ColorTokens } from "specifyjs/components/theme";
```

The 32 tokens are grouped into seven categories:

#### Surfaces

| Token           | CSS Custom Property          | Light Palette Default |
| --------------- | ---------------------------- | --------------------- |
| `surface`       | `--specifyjs-surface`        | `#ffffff`             |
| `surfaceRaised` | `--specifyjs-surface-raised` | `#ffffff`             |
| `surfaceSunken` | `--specifyjs-surface-sunken` | `#f9fafb`             |
| `surfaceSubtle` | `--specifyjs-surface-subtle` | `#f8fafc`             |

#### Text

| Token           | CSS Custom Property           | Light Palette Default |
| --------------- | ----------------------------- | --------------------- |
| `text`          | `--specifyjs-text`            | `#1f2937`             |
| `textMuted`     | `--specifyjs-text-muted`      | `#6b7280`             |
| `textOnPrimary` | `--specifyjs-text-on-primary` | `#ffffff`             |
| `textDisabled`  | `--specifyjs-text-disabled`   | `#9ca3af`             |

#### Borders

| Token         | CSS Custom Property        | Light Palette Default |
| ------------- | -------------------------- | --------------------- |
| `border`      | `--specifyjs-border`       | `#d1d5db`             |
| `borderFocus` | `--specifyjs-border-focus` | `#3b82f6`             |
| `borderError` | `--specifyjs-border-error` | `#ef4444`             |

#### Brand / Action

| Token          | CSS Custom Property         | Light Palette Default |
| -------------- | --------------------------- | --------------------- |
| `primary`      | `--specifyjs-primary`       | `#3b82f6`             |
| `primaryHover` | `--specifyjs-primary-hover` | `#2563eb`             |
| `accent`       | `--specifyjs-accent`        | `#8b5cf6`             |

#### Status

| Token        | CSS Custom Property       | Light Palette Default |
| ------------ | ------------------------- | --------------------- |
| `danger`     | `--specifyjs-danger`      | `#ef4444`             |
| `dangerText` | `--specifyjs-danger-text` | `#ffffff`             |
| `success`    | `--specifyjs-success`     | `#22c55e`             |
| `warning`    | `--specifyjs-warning`     | `#f59e0b`             |

#### Interactive

| Token       | CSS Custom Property      | Light Palette Default      |
| ----------- | ------------------------ | -------------------------- |
| `selection` | `--specifyjs-selection`  | `#eff6ff`                  |
| `hover`     | `--specifyjs-hover`      | `#f3f4f6`                  |
| `active`    | `--specifyjs-active`     | `#e5e7eb`                  |
| `focusRing` | `--specifyjs-focus-ring` | `rgba(59, 130, 246, 0.13)` |

#### Semantic Feedback

Eight tokens for info, success, warning, and danger feedback patterns. These
power the `Alert` component and other semantic feedback surfaces.

| Token           | CSS Custom Property           | Light Palette Default |
| --------------- | ----------------------------- | --------------------- |
| `infoBg`        | `--specifyjs-info-bg`         | `#eff6ff`             |
| `infoText`      | `--specifyjs-info-text`       | `#1d4ed8`             |
| `successBg`     | `--specifyjs-success-bg`      | `#f0fdf4`             |
| `successText`   | `--specifyjs-success-text`    | `#15803d`             |
| `warningBg`     | `--specifyjs-warning-bg`      | `#fffbeb`             |
| `warningText`   | `--specifyjs-warning-text`    | `#b45309`             |
| `dangerBg`      | `--specifyjs-danger-bg`       | `#fef2f2`             |
| `dangerTextAlt` | `--specifyjs-danger-text-alt` | `#b91c1c`             |

#### Overlay

| Token     | CSS Custom Property   | Light Palette Default |
| --------- | --------------------- | --------------------- |
| `overlay` | `--specifyjs-overlay` | `rgba(0, 0, 0, 0.5)`  |
| `shadow`  | `--specifyjs-shadow`  | `rgba(0, 0, 0, 0.1)`  |

### ColorThemeProvider

`ColorThemeProvider` wraps descendant components in a `<div>` that sets `--specifyjs-*` CSS variables. All SpecifyJS components read their colors from these variables (with fallbacks to the light palette).

```typescript
import { createElement } from "specifyjs";
import { ColorThemeProvider } from "specifyjs/components/theme";

function App() {
  return createElement(
    ColorThemeProvider,
    { palette: myPalette },
    createElement(MyContent, null),
  );
}
```

The `palette` prop accepts `Partial<ColorTokens>` -- any tokens you omit fall back to the `lightPalette` defaults.

### lightPalette

The built-in light palette is exported for reference or as a base for overrides:

```typescript
import { lightPalette } from "specifyjs/components/theme";
```

### cssVar() Helper

The `cssVar()` function returns a `var(--specifyjs-<token>, <fallback>)` reference for use in inline styles:

```typescript
import { cssVar } from "specifyjs/components/theme";

const style = {
  color: cssVar("text"), // "var(--specifyjs-text, #1f2937)"
  borderColor: cssVar("border"), // "var(--specifyjs-border, #d1d5db)"
};
```

The fallback value is always the corresponding `lightPalette` default, so components render correctly even without a `ColorThemeProvider`.

---

## Examples

### Creating a Dark Palette

Override the tokens that differ from the light palette:

```typescript
import type { ColorTokens } from "specifyjs/components/theme";

const darkPalette: Partial<ColorTokens> = {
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

  selection: "rgba(59, 130, 246, 0.2)",
  hover: "#1e293b",
  active: "#334155",
  focusRing: "rgba(96, 165, 250, 0.2)",

  overlay: "rgba(0, 0, 0, 0.7)",
  shadow: "rgba(0, 0, 0, 0.4)",
};
```

Then wrap your app:

```typescript
createElement(ColorThemeProvider, { palette: darkPalette }, children);
```

### Creating a Branded Palette (University Colors)

Supply only the brand-specific tokens and let the rest fall back to `lightPalette`:

```typescript
const universityPalette: Partial<ColorTokens> = {
  primary: "#8C1D40", // university maroon
  primaryHover: "#6B1530",
  accent: "#FFC627", // university gold
  borderFocus: "#8C1D40",
  focusRing: "rgba(140, 29, 64, 0.15)",
  selection: "rgba(140, 29, 64, 0.08)",
};
```

Because `ColorThemeProvider` merges partial palettes with `lightPalette`, only the tokens you specify change.

### Combining Both Theme Layers

Use both providers to control structure and color independently:

```typescript
import { createElement } from "specifyjs";
import { VizThemeProvider } from "specifyjs/components/viz/theme";
import { ColorThemeProvider } from "specifyjs/components/theme";

function App() {
  return createElement(
    VizThemeProvider,
    { theme: "crisp" },
    createElement(
      ColorThemeProvider,
      { palette: darkPalette },
      createElement(Dashboard, null),
    ),
  );
}
```

### Using Tokens in Plain CSS

If you prefer external stylesheets, set the custom properties on `:root` or any container element:

```css
:root {
  --specifyjs-surface: #0f172a;
  --specifyjs-text: #f1f5f9;
  --specifyjs-primary: #3b82f6;
  /* ... remaining tokens ... */
}
```

Components will pick up the values automatically because they reference these properties via `var()` with light-palette fallbacks.
