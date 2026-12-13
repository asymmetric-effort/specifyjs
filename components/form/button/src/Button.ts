// (c) 2025-2026 Asymmetric Effort, LLC. MIT LICENSE
// SPDX-License-Identifier: MIT

/**
 * Button — A configurable, accessible button component.
 * Supports variants (primary, secondary, outline, ghost, danger),
 * sizes (sm, md, lg), disabled state, and full-width mode.
 */

import { createElement } from "specifyjs";
import { useMemo } from "specifyjs/hooks";
import { useVizTheme } from "../../../viz/theme/src/index";
import { cssVar } from "../../../theme/src/ColorTokens";

export interface ButtonProps {
  /** Button label / children */
  children?: unknown;
  /** Click handler */
  onClick?: (e: Event) => void;
  /** Context menu handler */
  onContextMenu?: (e: Event) => void;
  /** Keydown handler */
  onKeyDown?: (e: Event) => void;
  /** Visual variant */
  variant?: "primary" | "secondary" | "outline" | "ghost" | "danger";
  /** Size */
  size?: "sm" | "md" | "lg";
  /** Disabled state */
  disabled?: boolean;
  /** Full width */
  fullWidth?: boolean;
  /** HTML type attribute */
  type?: "button" | "submit" | "reset";
  /** Custom className */
  className?: string;
  /** Custom inline style overrides */
  style?: Record<string, string>;
  /** Accessible label (when children is an icon) */
  ariaLabel?: string;
  /** Whether button is in active/toggled state (visual styling) */
  active?: boolean;
  /** Toggle pressed state (aria-pressed). When set, overrides active for aria-pressed. */
  pressed?: boolean;
}

const SIZE_MAP: Record<
  string,
  { padding: string; fontSize: string; borderRadius: string }
> = {
  sm: { padding: "3px 10px", fontSize: "12px", borderRadius: "4px" },
  md: { padding: "6px 14px", fontSize: "13px", borderRadius: "6px" },
  lg: { padding: "8px 20px", fontSize: "15px", borderRadius: "6px" },
};

const VARIANT_COLORS: Record<
  string,
  { bg: string; color: string; border: string }
> = {
  primary: {
    bg: cssVar("primary"),
    color: cssVar("textOnPrimary"),
    border: cssVar("primary"),
  },
  secondary: {
    bg: cssVar("surfaceSubtle"),
    color: cssVar("text"),
    border: cssVar("border"),
  },
  outline: {
    bg: "transparent",
    color: cssVar("text"),
    border: cssVar("border"),
  },
  ghost: { bg: "transparent", color: cssVar("text"), border: "transparent" },
  danger: {
    bg: cssVar("danger"),
    color: cssVar("dangerText"),
    border: cssVar("danger"),
  },
};

export function Button(props: ButtonProps) {
  const {
    children,
    onClick,
    onContextMenu,
    onKeyDown,
    variant = "secondary",
    size = "md",
    disabled = false,
    fullWidth = false,
    type = "button",
    className,
    style: customStyle,
    ariaLabel,
    active = false,
    pressed,
  } = props;

  const theme = useVizTheme();
  const isCrisp = theme.lineCap === "butt";

  const computedStyle = useMemo(() => {
    const sizeStyle = SIZE_MAP[size] ?? SIZE_MAP.md;
    const variantStyle = VARIANT_COLORS[variant] ?? VARIANT_COLORS.secondary;

    const base: Record<string, string> = {
      padding: sizeStyle.padding,
      fontSize: sizeStyle.fontSize,
      borderRadius: sizeStyle.borderRadius,
      border: `1px solid ${variantStyle.border}`,
      backgroundColor: active ? "#3b82f6" : variantStyle.bg,
      color: active ? cssVar("textOnPrimary") : variantStyle.color,
      cursor: disabled ? "default" : "pointer",
      fontFamily: "inherit",
      lineHeight: "1.4",
      display: "inline-flex",
      alignItems: "center",
      justifyContent: "center",
      gap: "4px",
      transition: "background-color 0.15s, opacity 0.15s",
      opacity: disabled ? "0.5" : "1",
    };

    if (fullWidth) {
      base.width = "100%";
    }

    // Crisp: outset 3D button with Partition-style gradients
    if (isCrisp && variant !== "ghost") {
      base.backgroundImage = [
        "linear-gradient(to bottom, rgba(255,255,255,0.25) 0%, rgba(255,255,255,0.08) 8%, transparent 92%, rgba(0,0,0,0.12) 100%)",
        "linear-gradient(to right, rgba(255,255,255,0.20) 0%, rgba(255,255,255,0.05) 6%, transparent 94%, rgba(0,0,0,0.08) 100%)",
      ].join(", ");
      base.boxShadow = "0 1px 3px rgba(0,0,0,0.15), 0 1px 2px rgba(0,0,0,0.1)";
    }

    if (customStyle) {
      Object.assign(base, customStyle);
    }

    return base;
  }, [variant, size, disabled, fullWidth, active, customStyle, isCrisp]);

  // pressed prop takes precedence over active for aria-pressed
  const ariaPressed =
    pressed !== undefined
      ? pressed
        ? "true"
        : "false"
      : active
        ? "true"
        : undefined;

  return createElement(
    "button",
    {
      type,
      onClick: disabled ? undefined : onClick,
      onContextMenu: disabled ? undefined : onContextMenu,
      onKeyDown: disabled ? undefined : onKeyDown,
      disabled,
      className,
      style: computedStyle,
      "aria-label": ariaLabel,
      "aria-pressed": ariaPressed,
    },
    children,
  );
}
