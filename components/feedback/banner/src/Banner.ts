// (c) 2025-2026 Asymmetric Effort, LLC. MIT LICENSE
// SPDX-License-Identifier: MIT

/**
 * Banner -- Full-width announcement bar for site-wide notifications.
 *
 * Takes its place in the document flow (not fixed/absolute — does not
 * cover content). Three-column layout: severity icon, title+message,
 * and optional dismiss button. All colors from cssVar() tokens.
 */

import { createElement } from "specifyjs";
import { useMemo, useCallback } from "specifyjs/hooks";
import { cssVar } from "../../../theme/src/ColorTokens";

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export type BannerVariant = "info" | "success" | "warning" | "danger";

export interface BannerProps {
  /** Announcement title (rendered bold) */
  title?: string;
  /** Announcement message body */
  message: string;
  /** Visual variant (default: "info") */
  variant?: BannerVariant;
  /** Whether the banner can be dismissed */
  dismissible?: boolean;
  /** Called when the dismiss button is clicked */
  onDismiss?: () => void;
  /** Accessible name for the region landmark (default: "Announcement") */
  ariaLabel?: string;
  /** Custom inline styles */
  style?: Record<string, string>;
}

// ---------------------------------------------------------------------------
// Theme mapping — all values from cssVar() tokens
// ---------------------------------------------------------------------------

interface VariantTheme {
  bg: string;
  border: string;
  text: string;
  icon: string;
}

const VARIANT_THEMES: Record<BannerVariant, VariantTheme> = {
  info: {
    bg: cssVar("infoBg"),
    border: cssVar("primary"),
    text: cssVar("infoText"),
    icon: "\u2139\uFE0F",
  },
  success: {
    bg: cssVar("successBg"),
    border: cssVar("success"),
    text: cssVar("successText"),
    icon: "\u2705",
  },
  warning: {
    bg: cssVar("warningBg"),
    border: cssVar("warning"),
    text: cssVar("warningText"),
    icon: "\u26A0\uFE0F",
  },
  danger: {
    bg: cssVar("dangerBg"),
    border: cssVar("danger"),
    text: cssVar("dangerTextAlt"),
    icon: "\u274C",
  },
};

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------

export function Banner(props: BannerProps) {
  const {
    title,
    message,
    variant = "info",
    dismissible = false,
    onDismiss,
    ariaLabel = "Announcement",
    style: customStyle,
  } = props;

  const theme = VARIANT_THEMES[variant] ?? VARIANT_THEMES.info;

  const handleDismiss = useCallback(() => {
    if (onDismiss) onDismiss();
  }, [onDismiss]);

  const containerStyle = useMemo<Record<string, string>>(
    () => ({
      display: "flex",
      alignItems: "center",
      position: "relative",
      width: "100%",
      boxSizing: "border-box",
      padding: "12px 16px",
      backgroundColor: theme.bg,
      borderBottom: `1px solid ${theme.border}`,
      fontFamily: "inherit",
      ...(customStyle ?? {}),
    }),
    [theme, customStyle],
  );

  const iconStyle: Record<string, string> = {
    flexShrink: "0",
    fontSize: "20px",
    lineHeight: "1",
    marginRight: "12px",
  };

  const contentStyle: Record<string, string> = {
    flex: "1",
    minWidth: "0",
    fontSize: "14px",
    color: theme.text,
    lineHeight: "1.5",
    overflow: "hidden",
    textOverflow: "ellipsis",
    whiteSpace: "nowrap",
  };

  const titleStyle: Record<string, string> = {
    fontWeight: "600",
    marginRight: "6px",
  };

  const dismissStyle: Record<string, string> = {
    flexShrink: "0",
    marginLeft: "12px",
    padding: "4px 8px",
    border: "none",
    borderRadius: "4px",
    backgroundColor: "transparent",
    cursor: "pointer",
    fontSize: "18px",
    lineHeight: "1",
    color: theme.text,
  };

  const contentChildren: unknown[] = [];
  if (title) {
    contentChildren.push(
      createElement("strong", { style: titleStyle }, title),
    );
  }
  contentChildren.push(message);

  return createElement(
    "div",
    {
      role: "region",
      "aria-label": ariaLabel,
      style: containerStyle,
    },
    // Icon
    createElement("span", { style: iconStyle, "aria-hidden": "true" }, theme.icon),
    // Content (title + message) with status live region
    createElement(
      "div",
      { role: "status", style: contentStyle, title: message },
      ...contentChildren,
    ),
    // Dismiss button
    dismissible
      ? createElement(
          "button",
          {
            "aria-label": "Dismiss announcement",
            onClick: handleDismiss,
            style: dismissStyle,
          },
          "\u00D7",
        )
      : null,
  );
}
