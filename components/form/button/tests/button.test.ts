// (c) 2025-2026 Asymmetric Effort, LLC. MIT LICENSE
// SPDX-License-Identifier: MIT

import {
  describe,
  it,
  expect,
  beforeEach,
  afterEach,
} from "@asymmetric-effort/nogginlessdom";
import { createElement } from "specifyjs";
import { createRoot } from "specifyjs/dom";
import {
  installMockDispatcher,
  teardownMockDispatcher,
} from "../../../_test-helpers/mock-dispatcher";
import { Button } from "../src/index";
import { VizThemeProvider } from "../../../viz/theme/src/index";

const containers: HTMLElement[] = [];

beforeEach(() => {
  installMockDispatcher();
});
afterEach(() => {
  teardownMockDispatcher();
  while (containers.length) {
    const c = containers.pop()!;
    if (c.parentNode) c.parentNode.removeChild(c);
  }
});

describe("Button", () => {
  it("renders with text children", () => {
    const el = Button({ children: "Click me" });
    expect(el).not.toBeNull();
    expect(el.props.type).toBe("button");
  });

  it("renders with primary variant", () => {
    const el = Button({ children: "Primary", variant: "primary" });
    expect(el).not.toBeNull();
    expect(el.props.style.backgroundColor).toBe("#3b82f6");
    expect(el.props.style.color).toBe("white");
  });

  it("renders with danger variant", () => {
    const el = Button({ children: "Delete", variant: "danger" });
    expect(el.props.style.backgroundColor).toBe("#ef4444");
  });

  it("renders disabled", () => {
    const el = Button({ children: "Disabled", disabled: true });
    expect(el.props.disabled).toBe(true);
    expect(el.props.style.opacity).toBe("0.5");
  });

  it("renders small size", () => {
    const el = Button({ children: "Small", size: "sm" });
    expect(el.props.style.fontSize).toBe("12px");
  });

  it("renders large size", () => {
    const el = Button({ children: "Large", size: "lg" });
    expect(el.props.style.fontSize).toBe("15px");
  });

  it("renders full width", () => {
    const el = Button({ children: "Full", fullWidth: true });
    expect(el.props.style.width).toBe("100%");
  });

  it("renders active state", () => {
    const el = Button({ children: "Active", active: true });
    expect(el.props.style.backgroundColor).toBe("#3b82f6");
    expect(el.props.style.color).toBe("white");
    expect(el.props["aria-pressed"]).toBe("true");
  });

  it("renders with ariaLabel", () => {
    const el = Button({ children: "X", ariaLabel: "Close" });
    expect(el.props["aria-label"]).toBe("Close");
  });

  it("defaults to secondary variant and md size", () => {
    const el = Button({ children: "Default" });
    expect(el.props.style.fontSize).toBe("13px");
  });

  it("applies custom style overrides", () => {
    const el = Button({ children: "Custom", style: { marginTop: "8px" } });
    expect(el.props.style.marginTop).toBe("8px");
  });

  it("renders submit type", () => {
    const el = Button({ children: "Submit", type: "submit" });
    expect(el.props.type).toBe("submit");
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

    function renderCasual(vnode: unknown): HTMLElement {
      const container = document.createElement("div");
      document.body.appendChild(container);
      containers.push(container);
      const root = createRoot(container);
      root.render(vnode as any);
      return container;
    }

    it("applies outset gradient to button in crisp theme", () => {
      const el = renderCrisp(createElement(Button, null, "Click"));
      const btn = el.querySelector("button") as HTMLElement;
      expect(window.getComputedStyle(btn).backgroundImage).toContain("linear-gradient");
    });

    it("applies elevated box-shadow in crisp theme", () => {
      const el = renderCrisp(createElement(Button, null, "Click"));
      const btn = el.querySelector("button") as HTMLElement;
      expect(window.getComputedStyle(btn).boxShadow).toContain("rgba");
    });

    it("does not apply gradient in casual theme", () => {
      const el = renderCasual(createElement(Button, null, "Click"));
      const btn = el.querySelector("button") as HTMLElement;
      expect(window.getComputedStyle(btn).backgroundImage || "").not.toContain("linear-gradient");
    });

    it("does not apply gradient to ghost variant", () => {
      const el = renderCrisp(
        createElement(Button, { variant: "ghost" }, "Click"),
      );
      const btn = el.querySelector("button") as HTMLElement;
      expect(window.getComputedStyle(btn).backgroundImage || "").not.toContain("linear-gradient");
    });
  });

  describe("pressed and event props (#205)", () => {
    it("sets aria-pressed=true when pressed=true", () => {
      const el = renderCasual(
        createElement(Button, { pressed: true }, "Toggle"),
      );
      const btn = el.querySelector("button") as HTMLElement;
      expect(btn.getAttribute("aria-pressed")).toBe("true");
    });

    it("sets aria-pressed=false when pressed=false", () => {
      const el = renderCasual(
        createElement(Button, { pressed: false }, "Toggle"),
      );
      const btn = el.querySelector("button") as HTMLElement;
      expect(btn.getAttribute("aria-pressed")).toBe("false");
    });

    it("pressed overrides active for aria-pressed", () => {
      const el = renderCasual(
        createElement(Button, { active: true, pressed: false }, "Toggle"),
      );
      const btn = el.querySelector("button") as HTMLElement;
      expect(btn.getAttribute("aria-pressed")).toBe("false");
    });

    it("passes onContextMenu to button element", () => {
      const handler = vi.fn();
      const el = renderCasual(
        createElement(Button, { onContextMenu: handler }, "Ctx"),
      );
      const btn = el.querySelector("button") as HTMLElement;
      btn.dispatchEvent(new MouseEvent("contextmenu", { bubbles: true }));
      expect(handler).toHaveBeenCalled();
    });

    it("passes onKeyDown to button element", () => {
      const handler = vi.fn();
      const el = renderCasual(
        createElement(Button, { onKeyDown: handler }, "Key"),
      );
      const btn = el.querySelector("button") as HTMLElement;
      btn.dispatchEvent(
        new KeyboardEvent("keydown", { key: "F10", bubbles: true }),
      );
      expect(handler).toHaveBeenCalled();
    });
  });
});
