// (c) 2025-2026 Asymmetric Effort, LLC. MIT LICENSE
// SPDX-License-Identifier: MIT

/**
 * Tests for the color token system (#196).
 */

import { describe, it, expect } from "@asymmetric-effort/nogginlessdom";
import {
  lightPalette,
  tokensToCSSProperties,
  cssVar,
} from "../src/ColorTokens";
import { ColorThemeProvider } from "../src/ColorThemeProvider";
import { createElement } from "specifyjs";
import { createRoot } from "../../../core/src/dom/create-root";

describe("ColorTokens", () => {
  describe("lightPalette", () => {
    it("has all required token keys", () => {
      const required = [
        "surface",
        "surfaceRaised",
        "surfaceSunken",
        "surfaceSubtle",
        "text",
        "textMuted",
        "textOnPrimary",
        "textDisabled",
        "border",
        "borderFocus",
        "borderError",
        "primary",
        "primaryHover",
        "accent",
        "danger",
        "dangerText",
        "success",
        "warning",
        "selection",
        "hover",
        "active",
        "focusRing",
        "overlay",
        "shadow",
      ];
      for (const key of required) {
        expect((lightPalette as Record<string, unknown>)[key]).toBeTruthy();
      }
    });

    it("surface is white", () => {
      expect(lightPalette.surface).toBe("#ffffff");
    });

    it("primary is blue", () => {
      expect(lightPalette.primary).toBe("#3b82f6");
    });

    it("danger is red", () => {
      expect(lightPalette.danger).toBe("#ef4444");
    });
  });

  describe("tokensToCSSProperties", () => {
    it("converts camelCase keys to --specifyjs-kebab-case", () => {
      const css = tokensToCSSProperties(lightPalette);
      expect(css["--specifyjs-surface"]).toBe("#ffffff");
      expect(css["--specifyjs-surface-raised"]).toBe("#ffffff");
      expect(css["--specifyjs-text-muted"]).toBe("#6b7280");
      expect(css["--specifyjs-border-focus"]).toBe("#3b82f6");
    });

    it("includes all tokens", () => {
      const css = tokensToCSSProperties(lightPalette);
      const keys = Object.keys(css);
      expect(keys.length).toBe(Object.keys(lightPalette).length);
    });
  });

  describe("cssVar", () => {
    it("generates var() with fallback for simple token", () => {
      const result = cssVar("surface");
      expect(result).toBe("var(--specifyjs-surface, #ffffff)");
    });

    it("generates var() with kebab-case for camelCase token", () => {
      const result = cssVar("surfaceRaised");
      expect(result).toBe("var(--specifyjs-surface-raised, #ffffff)");
    });

    it("generates var() for primary", () => {
      const result = cssVar("primary");
      expect(result).toBe("var(--specifyjs-primary, #3b82f6)");
    });

    it("generates var() for textMuted", () => {
      const result = cssVar("textMuted");
      expect(result).toBe("var(--specifyjs-text-muted, #6b7280)");
    });
  });
});

describe("ColorThemeProvider", () => {
  it("renders a wrapper div with CSS custom properties", () => {
    const container = document.createElement("div");
    document.body.appendChild(container);
    const root = createRoot(container);
    root.render(
      createElement(
        ColorThemeProvider,
        null,
        createElement("span", null, "hello"),
      ),
    );
    const wrapper = container.querySelector("div") as HTMLElement;
    expect(wrapper).toBeTruthy();
    expect(wrapper.style.getPropertyValue("--specifyjs-surface")).toBe(
      "#ffffff",
    );
    expect(wrapper.style.getPropertyValue("--specifyjs-primary")).toBe(
      "#3b82f6",
    );
    document.body.removeChild(container);
  });

  it("applies custom palette overrides", () => {
    const container = document.createElement("div");
    document.body.appendChild(container);
    const root = createRoot(container);
    root.render(
      createElement(
        ColorThemeProvider,
        {
          palette: { surface: "#1a1a2e", text: "#e0e0e0", primary: "#c9a227" },
        },
        createElement("span", null, "dark"),
      ),
    );
    const wrapper = container.querySelector("div") as HTMLElement;
    expect(wrapper.style.getPropertyValue("--specifyjs-surface")).toBe(
      "#1a1a2e",
    );
    expect(wrapper.style.getPropertyValue("--specifyjs-text")).toBe("#e0e0e0");
    expect(wrapper.style.getPropertyValue("--specifyjs-primary")).toBe(
      "#c9a227",
    );
    // Non-overridden tokens keep defaults
    expect(wrapper.style.getPropertyValue("--specifyjs-danger")).toBe(
      "#ef4444",
    );
    document.body.removeChild(container);
  });

  it("renders children inside the wrapper", () => {
    const container = document.createElement("div");
    document.body.appendChild(container);
    const root = createRoot(container);
    root.render(
      createElement(
        ColorThemeProvider,
        null,
        createElement("p", null, "content"),
      ),
    );
    expect(container.querySelector("p")?.textContent).toBe("content");
    document.body.removeChild(container);
  });
});
