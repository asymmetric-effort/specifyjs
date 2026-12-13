// (c) 2025-2026 Asymmetric Effort, LLC. MIT LICENSE
// SPDX-License-Identifier: MIT

import { describe, it, expect, vi, afterEach } from "@asymmetric-effort/nogginlessdom";
import { Toggle } from "../src/index";
import { createElement } from "specifyjs";
import { createRoot } from "specifyjs/dom";
import * as hooks from "specifyjs/hooks";
import { VizThemeProvider } from "../../../viz/theme/src/index";

const containers: HTMLElement[] = [];

function render(vnode: unknown): HTMLElement {
  const container = document.createElement("div");
  document.body.appendChild(container);
  containers.push(container);
  const root = createRoot(container);
  root.render(vnode as any);
  return container;
}

afterEach(() => {
  while (containers.length) {
    const c = containers.pop()!;
    if (c.parentNode) c.parentNode.removeChild(c);
  }
});

describe("Toggle", () => {
  describe("happy paths", () => {
    it("renders with defaults", () => {
      const el = render(
        createElement(Toggle, { checked: false, onChange: vi.fn() }),
      );
      const toggle = el.querySelector('[role="switch"]');
      expect(toggle).toBeTruthy();
    });

    it("renders checked state", () => {
      const el = render(
        createElement(Toggle, { checked: true, onChange: vi.fn() }),
      );
      const toggle = el.querySelector('[role="switch"]');
      expect(toggle!.getAttribute("aria-checked")).toBe("true");
    });

    it("fires onChange on click", () => {
      const handler = vi.fn();
      const el = render(
        createElement(Toggle, { checked: false, onChange: handler }),
      );
      const toggle = el.querySelector('[role="switch"]') as HTMLElement;
      toggle.click();
      expect(handler).toHaveBeenCalledWith(true);
    });

    it("displays label", () => {
      const el = render(
        createElement(Toggle, {
          checked: false,
          onChange: vi.fn(),
          label: "Dark Mode",
        }),
      );
      expect(el.textContent).toContain("Dark Mode");
    });
  });

  describe("sad paths", () => {
    it("applies disabled state", () => {
      const handler = vi.fn();
      const el = render(
        createElement(Toggle, {
          checked: false,
          onChange: handler,
          disabled: true,
        }),
      );
      const toggle = el.querySelector('[role="switch"]') as HTMLElement;
      toggle.click();
      expect(handler).not.toHaveBeenCalled();
    });

    it("renders unchecked by default", () => {
      const el = render(
        createElement(Toggle, { checked: false, onChange: vi.fn() }),
      );
      const toggle = el.querySelector('[role="switch"]');
      expect(toggle!.getAttribute("aria-checked")).toBe("false");
    });

    it("renders without label gracefully", () => {
      const el = render(
        createElement(Toggle, { checked: false, onChange: vi.fn() }),
      );
      expect(el.querySelector('[role="switch"]')).toBeTruthy();
    });

    it("sets aria-disabled when disabled", () => {
      const el = render(
        createElement(Toggle, {
          checked: false,
          onChange: vi.fn(),
          disabled: true,
        }),
      );
      const toggle = el.querySelector('[role="switch"]');
      expect(toggle!.getAttribute("aria-disabled")).toBe("true");
    });
  });

  describe("crisp theme 3D styling", () => {
    function renderCrisp(vnode: unknown): HTMLElement {
      const container = document.createElement("div");
      document.body.appendChild(container);
      containers.push(container);
      const root = createRoot(container);
      root.render(
        createElement(VizThemeProvider, { theme: "crisp" }, vnode) as any,
      );
      return container;
    }

    it("applies inset box-shadow to track in crisp theme", () => {
      const el = renderCrisp(
        createElement(Toggle, { checked: false, onChange: vi.fn() }),
      );
      const track = el.querySelector('[role="switch"]')
        ?.firstChild as HTMLElement;
      expect(track).toBeTruthy();
      expect(window.getComputedStyle(track).boxShadow).toContain("inset");
    });

    it("applies radial-gradient to thumb in crisp theme", () => {
      const el = renderCrisp(
        createElement(Toggle, { checked: false, onChange: vi.fn() }),
      );
      const thumb = el.querySelector('[role="switch"]')?.firstChild
        ?.firstChild as HTMLElement;
      expect(thumb).toBeTruthy();
      expect(window.getComputedStyle(thumb).background).toContain("radial-gradient");
    });

    it("does not apply 3D styles in casual theme", () => {
      const el = render(
        createElement(Toggle, { checked: false, onChange: vi.fn() }),
      );
      const track = el.querySelector('[role="switch"]')
        ?.firstChild as HTMLElement;
      const thumb = track?.firstChild as HTMLElement;
      expect(window.getComputedStyle(track).boxShadow).not.toContain("inset");
      expect(window.getComputedStyle(thumb).background || "").not.toContain("radial-gradient");
    });
  });

  describe("interaction", () => {
    it("toggles off when clicked while checked", () => {
      const handler = vi.fn();
      const el = render(
        createElement(Toggle, { checked: true, onChange: handler }),
      );
      const toggle = el.querySelector('[role="switch"]') as HTMLElement;
      toggle.click();
      expect(handler).toHaveBeenCalledWith(false);
    });

    it("responds to Space key", () => {
      const handler = vi.fn();
      const el = render(
        createElement(Toggle, { checked: false, onChange: handler }),
      );
      const toggle = el.querySelector('[role="switch"]') as HTMLElement;
      toggle.dispatchEvent(
        new KeyboardEvent("keydown", { key: " ", bubbles: true }),
      );
      expect(handler).toHaveBeenCalledWith(true);
    });

    it("supports different sizes", () => {
      const el = render(
        createElement(Toggle, {
          checked: false,
          onChange: vi.fn(),
          size: "lg",
        }),
      );
      const toggle = el.querySelector('[role="switch"]');
      expect(toggle).toBeTruthy();
    });
  });
});
