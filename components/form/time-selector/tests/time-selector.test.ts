// (c) 2025-2026 Asymmetric Effort, LLC. MIT LICENSE
// SPDX-License-Identifier: MIT

/**
 * TimeSelector tests — TDD: written before implementation.
 */

import {
  describe,
  it,
  expect,
  vi,
  afterEach,
} from "@asymmetric-effort/nogginlessdom";
import { createElement } from "specifyjs";
import { createRoot } from "specifyjs/dom";
import * as hooks from "specifyjs/hooks";
import { TimeSelector } from "../src/index";

const containers: HTMLElement[] = [];

function render(vnode: unknown): HTMLElement {
  const container = document.createElement("div");
  document.body.appendChild(container);
  containers.push(container);
  const root = createRoot(container);
  root.render(vnode as ReturnType<typeof createElement>);
  return container;
}

afterEach(() => {
  while (containers.length) {
    const c = containers.pop()!;
    if (c.parentNode) c.parentNode.removeChild(c);
  }
});

const SAMPLE_AVAILABILITY = {
  "2026-12-20": ["09:00", "09:30", "10:00"],
  "2026-12-21": [],
  "2026-12-22": ["14:00", "14:15", "14:30"],
};

describe("TimeSelector", () => {
  // ── Happy paths ──────────────────────────────────────────────────

  describe("happy paths", () => {
    it("renders day headers for each date", () => {
      const el = render(
        createElement(TimeSelector, {
          availability: SAMPLE_AVAILABILITY,
          value: "",
          onChange: vi.fn(),
        }),
      );
      const text = el.textContent || "";
      // Should contain locale-formatted dates for all 3 days
      expect(text).toMatch(/Dec.*20|12\/20/);
      expect(text).toMatch(/Dec.*22|12\/22/);
    });

    it("renders time buttons for each available time", () => {
      const el = render(
        createElement(TimeSelector, {
          availability: SAMPLE_AVAILABILITY,
          value: "",
          onChange: vi.fn(),
        }),
      );
      const buttons = el.querySelectorAll("button");
      // 3 times on Dec 20 + 3 times on Dec 22 = 6 buttons
      expect(buttons.length).toBe(6);
    });

    it("displays times in 24h format by default", () => {
      const el = render(
        createElement(TimeSelector, {
          availability: { "2026-12-20": ["14:30"] },
          value: "",
          onChange: vi.fn(),
        }),
      );
      const btn = el.querySelector("button");
      expect(btn?.textContent).toBe("14:30");
    });

    it("displays times in 12h format when format='12h'", () => {
      const el = render(
        createElement(TimeSelector, {
          availability: { "2026-12-20": ["14:30"] },
          value: "",
          onChange: vi.fn(),
          format: "12h",
        }),
      );
      const btn = el.querySelector("button");
      expect(btn?.textContent).toMatch(/2:30\s*PM/i);
    });

    it("shows 'No available times' for empty days", () => {
      const el = render(
        createElement(TimeSelector, {
          availability: { "2026-12-21": [] },
          value: "",
          onChange: vi.fn(),
        }),
      );
      expect(el.textContent).toContain("No available times");
    });

    it("renders label via FormFieldWrapper", () => {
      const el = render(
        createElement(TimeSelector, {
          availability: SAMPLE_AVAILABILITY,
          value: "",
          onChange: vi.fn(),
          label: "Select a time",
        }),
      );
      expect(el.textContent).toContain("Select a time");
    });

    it("renders error message", () => {
      const el = render(
        createElement(TimeSelector, {
          availability: SAMPLE_AVAILABILITY,
          value: "",
          onChange: vi.fn(),
          error: "Required",
        }),
      );
      const error = el.querySelector(".form-field__error");
      expect(error).toBeTruthy();
      expect(error!.textContent).toBe("Required");
    });

    it("renders help text", () => {
      const el = render(
        createElement(TimeSelector, {
          availability: SAMPLE_AVAILABILITY,
          value: "",
          onChange: vi.fn(),
          helpText: "Pick your preferred time",
        }),
      );
      expect(el.textContent).toContain("Pick your preferred time");
    });
  });

  // ── Single select ────────────────────────────────────────────────

  describe("single select", () => {
    it("clicking a time calls onChange with ISO datetime", () => {
      const handler = vi.fn();
      const el = render(
        createElement(TimeSelector, {
          availability: { "2026-12-20": ["09:00"] },
          value: "",
          onChange: handler,
        }),
      );
      const btn = el.querySelector("button") as HTMLElement;
      btn.click();
      expect(handler).toHaveBeenCalledWith("2026-12-20T09:00");
    });

    it("clicking a time calls onSelect callback", () => {
      const onSelect = vi.fn();
      const el = render(
        createElement(TimeSelector, {
          availability: { "2026-12-20": ["09:00"] },
          value: "",
          onChange: vi.fn(),
          onSelect,
        }),
      );
      const btn = el.querySelector("button") as HTMLElement;
      btn.click();
      expect(onSelect).toHaveBeenCalledWith("2026-12-20T09:00");
    });

    it("selecting a new time deselects the old one", () => {
      const onChange = vi.fn();
      const onDeselect = vi.fn();
      const onSelect = vi.fn();
      const el = render(
        createElement(TimeSelector, {
          availability: { "2026-12-20": ["09:00", "10:00"] },
          value: "2026-12-20T09:00",
          onChange,
          onSelect,
          onDeselect,
        }),
      );
      const buttons = el.querySelectorAll("button");
      (buttons[1] as HTMLElement).click(); // Click 10:00
      expect(onDeselect).toHaveBeenCalledWith("2026-12-20T09:00");
      expect(onSelect).toHaveBeenCalledWith("2026-12-20T10:00");
      expect(onChange).toHaveBeenCalledWith("2026-12-20T10:00");
    });

    it("selected button has visual distinction", () => {
      const el = render(
        createElement(TimeSelector, {
          availability: { "2026-12-20": ["09:00", "10:00"] },
          value: "2026-12-20T09:00",
          onChange: vi.fn(),
        }),
      );
      const btn = el.querySelector("button") as HTMLElement;
      expect(btn.getAttribute("aria-pressed")).toBe("true");
    });
  });

  // ── Multi select ─────────────────────────────────────────────────

  describe("multi select", () => {
    it("clicking adds to selection", () => {
      const handler = vi.fn();
      const el = render(
        createElement(TimeSelector, {
          availability: { "2026-12-20": ["09:00", "10:00"] },
          value: ["2026-12-20T09:00"],
          onChange: handler,
          multiple: true,
        }),
      );
      const buttons = el.querySelectorAll("button");
      (buttons[1] as HTMLElement).click(); // Click 10:00
      expect(handler).toHaveBeenCalledWith([
        "2026-12-20T09:00",
        "2026-12-20T10:00",
      ]);
    });

    it("clicking selected time removes it", () => {
      const handler = vi.fn();
      const onDeselect = vi.fn();
      const el = render(
        createElement(TimeSelector, {
          availability: { "2026-12-20": ["09:00", "10:00"] },
          value: ["2026-12-20T09:00", "2026-12-20T10:00"],
          onChange: handler,
          onDeselect,
          multiple: true,
        }),
      );
      const buttons = el.querySelectorAll("button");
      (buttons[0] as HTMLElement).click(); // Deselect 09:00
      expect(onDeselect).toHaveBeenCalledWith("2026-12-20T09:00");
      expect(handler).toHaveBeenCalledWith(["2026-12-20T10:00"]);
    });
  });

  // ── Sad paths ────────────────────────────────────────────────────

  describe("sad paths", () => {
    it("renders with empty availability", () => {
      const el = render(
        createElement(TimeSelector, {
          availability: {},
          value: "",
          onChange: vi.fn(),
        }),
      );
      expect(el.querySelector("button")).toBeNull();
    });

    it("disabled state prevents interaction", () => {
      const handler = vi.fn();
      const el = render(
        createElement(TimeSelector, {
          availability: { "2026-12-20": ["09:00"] },
          value: "",
          onChange: handler,
          disabled: true,
        }),
      );
      const btn = el.querySelector("button") as HTMLElement;
      btn.click();
      expect(handler).not.toHaveBeenCalled();
    });

    it("sorts times chronologically within each day", () => {
      const el = render(
        createElement(TimeSelector, {
          availability: { "2026-12-20": ["14:00", "09:00", "11:30"] },
          value: "",
          onChange: vi.fn(),
        }),
      );
      const buttons = el.querySelectorAll("button");
      expect(buttons[0]?.textContent).toBe("09:00");
      expect(buttons[1]?.textContent).toBe("11:30");
      expect(buttons[2]?.textContent).toBe("14:00");
    });

    it("sorts days chronologically", () => {
      const el = render(
        createElement(TimeSelector, {
          availability: {
            "2026-12-25": ["10:00"],
            "2026-12-20": ["09:00"],
          },
          value: "",
          onChange: vi.fn(),
        }),
      );
      const text = el.textContent || "";
      const idx20 = text.indexOf("20");
      const idx25 = text.indexOf("25");
      expect(idx20).toBeLessThan(idx25);
    });
  });

  // ── WCAG accessibility ───────────────────────────────────────────

  describe("accessibility", () => {
    it("time buttons have aria-label with full datetime", () => {
      const el = render(
        createElement(TimeSelector, {
          availability: { "2026-12-20": ["09:00"] },
          value: "",
          onChange: vi.fn(),
        }),
      );
      const btn = el.querySelector("button");
      const label = btn?.getAttribute("aria-label") || "";
      expect(label).toContain("2026-12-20");
      expect(label).toContain("09:00");
    });

    it("selected button has aria-pressed=true", () => {
      const el = render(
        createElement(TimeSelector, {
          availability: { "2026-12-20": ["09:00"] },
          value: "2026-12-20T09:00",
          onChange: vi.fn(),
        }),
      );
      const btn = el.querySelector("button");
      expect(btn?.getAttribute("aria-pressed")).toBe("true");
    });

    it("unselected button has aria-pressed=false", () => {
      const el = render(
        createElement(TimeSelector, {
          availability: { "2026-12-20": ["09:00"] },
          value: "",
          onChange: vi.fn(),
        }),
      );
      const btn = el.querySelector("button");
      expect(btn?.getAttribute("aria-pressed")).toBe("false");
    });

    it("day sections have role=group", () => {
      const el = render(
        createElement(TimeSelector, {
          availability: { "2026-12-20": ["09:00"] },
          value: "",
          onChange: vi.fn(),
        }),
      );
      const group = el.querySelector('[role="group"]');
      expect(group).toBeTruthy();
    });
  });
});
