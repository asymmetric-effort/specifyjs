// (c) 2025-2026 Asymmetric Effort, LLC. MIT LICENSE
// SPDX-License-Identifier: MIT

import {
  describe,
  it,
  expect,
  vi,
  afterEach,
} from "@asymmetric-effort/nogginlessdom";
import { Checkbox } from "../src/index";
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

describe("Checkbox", () => {
  describe("happy paths", () => {
    it("renders with defaults", () => {
      const el = render(
        createElement(Checkbox, { checked: false, onChange: vi.fn() }),
      );
      const checkbox = el.querySelector('[role="checkbox"]');
      expect(checkbox).toBeTruthy();
    });

    it("renders checked state", () => {
      const el = render(
        createElement(Checkbox, { checked: true, onChange: vi.fn() }),
      );
      const checkbox = el.querySelector('[role="checkbox"]');
      expect(checkbox!.getAttribute("aria-checked")).toBe("true");
    });

    it("fires onChange on click", () => {
      const handler = vi.fn();
      const el = render(
        createElement(Checkbox, { checked: false, onChange: handler }),
      );
      const checkbox = el.querySelector('[role="checkbox"]') as HTMLElement;
      checkbox.click();
      expect(handler).toHaveBeenCalledWith(true);
    });

    it("displays label", () => {
      const el = render(
        createElement(Checkbox, {
          checked: false,
          onChange: vi.fn(),
          label: "Accept terms",
        }),
      );
      expect(el.textContent).toContain("Accept terms");
    });

    it("displays error message", () => {
      const el = render(
        createElement(Checkbox, {
          checked: false,
          onChange: vi.fn(),
          error: "Must accept",
        }),
      );
      const error = el.querySelector(".form-field__error");
      expect(error).toBeTruthy();
      expect(error!.textContent).toBe("Must accept");
    });
  });

  describe("sad paths", () => {
    it("applies disabled state", () => {
      const handler = vi.fn();
      const el = render(
        createElement(Checkbox, {
          checked: false,
          onChange: handler,
          disabled: true,
        }),
      );
      const checkbox = el.querySelector('[role="checkbox"]') as HTMLElement;
      checkbox.click();
      expect(handler).not.toHaveBeenCalled();
    });

    it("renders unchecked by default", () => {
      const el = render(
        createElement(Checkbox, { checked: false, onChange: vi.fn() }),
      );
      const checkbox = el.querySelector('[role="checkbox"]');
      expect(checkbox!.getAttribute("aria-checked")).toBe("false");
    });

    it("shows indeterminate state", () => {
      const el = render(
        createElement(Checkbox, {
          checked: false,
          onChange: vi.fn(),
          indeterminate: true,
        }),
      );
      const checkbox = el.querySelector('[role="checkbox"]');
      expect(checkbox!.getAttribute("aria-checked")).toBe("mixed");
    });

    it("sets aria-disabled when disabled", () => {
      const el = render(
        createElement(Checkbox, {
          checked: false,
          onChange: vi.fn(),
          disabled: true,
        }),
      );
      const checkbox = el.querySelector('[role="checkbox"]');
      expect(checkbox!.getAttribute("aria-disabled")).toBe("true");
    });
  });

  describe("interaction", () => {
    it("toggles checked state via click", () => {
      const handler = vi.fn();
      const el = render(
        createElement(Checkbox, { checked: true, onChange: handler }),
      );
      const checkbox = el.querySelector('[role="checkbox"]') as HTMLElement;
      checkbox.click();
      expect(handler).toHaveBeenCalledWith(false);
    });

    it("responds to Space key", () => {
      const handler = vi.fn();
      const el = render(
        createElement(Checkbox, { checked: false, onChange: handler }),
      );
      const checkbox = el.querySelector('[role="checkbox"]') as HTMLElement;
      checkbox.dispatchEvent(
        new KeyboardEvent("keydown", { key: " ", bubbles: true }),
      );
      expect(handler).toHaveBeenCalledWith(true);
    });

    it("responds to Enter key", () => {
      const handler = vi.fn();
      const el = render(
        createElement(Checkbox, { checked: false, onChange: handler }),
      );
      const checkbox = el.querySelector('[role="checkbox"]') as HTMLElement;
      checkbox.dispatchEvent(
        new KeyboardEvent("keydown", { key: "Enter", bubbles: true }),
      );
      expect(handler).toHaveBeenCalledWith(true);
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

    it("applies inset box-shadow to checkbox box in crisp theme", () => {
      const el = renderCrisp(
        createElement(Checkbox, { checked: false, onChange: vi.fn() }),
      );
      const checkbox = el.querySelector('[role="checkbox"]');
      // The box div is after the hidden input
      const divs = checkbox?.querySelectorAll("div");
      const box = divs?.[0] as HTMLElement;
      expect(box).toBeTruthy();
      expect(window.getComputedStyle(box).boxShadow).toContain("inset");
    });

    it("does not apply inset in casual theme", () => {
      const el = render(
        createElement(Checkbox, { checked: false, onChange: vi.fn() }),
      );
      const checkbox = el.querySelector('[role="checkbox"]');
      const divs = checkbox?.querySelectorAll("div");
      const box = divs?.[0] as HTMLElement;
      expect(window.getComputedStyle(box).boxShadow || "").not.toContain(
        "inset",
      );
    });
  });

  describe("WCAG nested-interactive (#201)", () => {
    it("hidden input uses display:none to prevent AT focus", () => {
      const el = render(
        createElement(Checkbox, { checked: false, onChange: vi.fn() }),
      );
      const input = el.querySelector('input[type="checkbox"]') as HTMLElement;
      expect(input).toBeTruthy();
      expect(window.getComputedStyle(input).display).toBe("none");
    });
  });
});
