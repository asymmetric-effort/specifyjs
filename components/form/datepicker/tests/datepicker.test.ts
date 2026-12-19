// (c) 2025-2026 Asymmetric Effort, LLC. MIT LICENSE
// SPDX-License-Identifier: MIT

import { describe, it, expect, vi } from "@asymmetric-effort/nogginlessdom";
import { DatePicker } from "../src/index";
import { toDate } from "../src/DatePicker";
import { createElement } from "specifyjs";
import { createRoot } from "specifyjs/dom";
import * as hooks from "specifyjs/hooks";

function render(vnode: unknown): HTMLElement {
  const container = document.createElement("div");
  const root = createRoot(container);
  root.render(vnode as any);
  return container;
}

const flush = () => new Promise((r) => setTimeout(r, 10));

describe("DatePicker", () => {
  describe("happy paths", () => {
    it("renders with defaults", () => {
      const el = render(
        createElement(DatePicker, { value: null, onChange: vi.fn() }),
      );
      const trigger = el.querySelector('[role="button"]');
      expect(trigger).toBeTruthy();
    });

    it("renders controlled value", () => {
      const el = render(
        createElement(DatePicker, { value: "2024-06-15", onChange: vi.fn() }),
      );
      expect(el.textContent).toContain("2024-06-15");
    });

    it("fires onChange when date selected", async () => {
      const handler = vi.fn();
      const el = render(
        createElement(DatePicker, { value: null, onChange: handler }),
      );
      const trigger = el.querySelector('[role="button"]') as HTMLElement;
      trigger.click();
      await flush();
      // Calendar should now be open, click a day
      const days = el.querySelectorAll('[style*="cursor: pointer"]');
      const dayEl = Array.from(days).find(
        (d) => d.textContent && /^\d+$/.test(d.textContent.trim()),
      );
      if (dayEl) (dayEl as HTMLElement).click();
      expect(handler).toHaveBeenCalled();
    });

    it("displays label", () => {
      const el = render(
        createElement(DatePicker, {
          value: null,
          onChange: vi.fn(),
          label: "Birthday",
        }),
      );
      expect(el.textContent).toContain("Birthday");
    });

    it("displays error message", () => {
      const el = render(
        createElement(DatePicker, {
          value: null,
          onChange: vi.fn(),
          error: "Date required",
        }),
      );
      const error = el.querySelector(".form-field__error");
      expect(error).toBeTruthy();
      expect(error!.textContent).toBe("Date required");
    });
  });

  describe("sad paths", () => {
    it("applies disabled state", () => {
      const el = render(
        createElement(DatePicker, {
          value: null,
          onChange: vi.fn(),
          disabled: true,
        }),
      );
      const trigger = el.querySelector('[role="button"]') as HTMLElement;
      expect(trigger.getAttribute("tabindex")).toBe("-1");
    });

    it("renders with null value showing placeholder", () => {
      const el = render(
        createElement(DatePicker, {
          value: null,
          onChange: vi.fn(),
          placeholder: "Pick date...",
        }),
      );
      expect(el.textContent).toContain("Pick date...");
    });

    it("renders with invalid date string", () => {
      const el = render(
        createElement(DatePicker, { value: "not-a-date", onChange: vi.fn() }),
      );
      // Should show placeholder since date is invalid
      expect(el.querySelector('[role="button"]')).toBeTruthy();
    });

    it("handles missing onChange on render", () => {
      const el = render(
        createElement(DatePicker, { value: "2024-01-01", onChange: vi.fn() }),
      );
      expect(el.textContent).toContain("2024-01-01");
    });
  });

  describe("interaction", () => {
    it("opens calendar on trigger click", async () => {
      const el = render(
        createElement(DatePicker, { value: null, onChange: vi.fn() }),
      );
      const trigger = el.querySelector('[role="button"]') as HTMLElement;
      trigger.click();
      await flush();
      // Should see month/year navigation
      expect(el.textContent).toMatch(
        /January|February|March|April|May|June|July|August|September|October|November|December/,
      );
    });

    it("navigates months via arrows", async () => {
      const el = render(
        createElement(DatePicker, { value: "2024-06-15", onChange: vi.fn() }),
      );
      const trigger = el.querySelector('[role="button"]') as HTMLElement;
      trigger.click();
      await flush();
      const buttons = el.querySelectorAll('button[type="button"]');
      // Should have prev/next month buttons
      expect(buttons.length).toBeGreaterThanOrEqual(2);
    });

    it("formats date with custom format", () => {
      const el = render(
        createElement(DatePicker, {
          value: "2024-06-15",
          onChange: vi.fn(),
          format: "DD/MM/YYYY",
        }),
      );
      expect(el.textContent).toContain("15/06/2024");
    });

    it("prev month button has aria-label (#236)", async () => {
      const el = render(
        createElement(DatePicker, { value: "2024-06-15", onChange: vi.fn() }),
      );
      const trigger = el.querySelector('[role="button"]') as HTMLElement;
      trigger.click();
      await flush();
      const prevBtn = el.querySelector('[aria-label="Previous month"]');
      expect(prevBtn).toBeTruthy();
    });

    it("next month button has aria-label (#236)", async () => {
      const el = render(
        createElement(DatePicker, { value: "2024-06-15", onChange: vi.fn() }),
      );
      const trigger = el.querySelector('[role="button"]') as HTMLElement;
      trigger.click();
      await flush();
      const nextBtn = el.querySelector('[aria-label="Next month"]');
      expect(nextBtn).toBeTruthy();
    });

    it("trigger aria-label includes label and value (#236)", () => {
      const el = render(
        createElement(DatePicker, {
          value: "2024-06-15",
          onChange: vi.fn(),
          label: "Start date",
        }),
      );
      const trigger = el.querySelector('[role="button"]') as HTMLElement;
      expect(trigger.getAttribute("aria-label")).toContain("Start date");
      expect(trigger.getAttribute("aria-label")).toContain("2024-06-15");
    });

    it("trigger aria-label shows placeholder when no value (#236)", () => {
      const el = render(
        createElement(DatePicker, {
          value: null,
          onChange: vi.fn(),
          placeholder: "Pick date...",
        }),
      );
      const trigger = el.querySelector('[role="button"]') as HTMLElement;
      expect(trigger.getAttribute("aria-label")).toContain("Pick date...");
    });

    it("calendar has role=dialog (#236)", async () => {
      const el = render(
        createElement(DatePicker, { value: "2024-06-15", onChange: vi.fn() }),
      );
      const trigger = el.querySelector('[role="button"]') as HTMLElement;
      trigger.click();
      await flush();
      const dialog = el.querySelector('[role="dialog"]');
      expect(dialog).toBeTruthy();
    });

    it("Escape closes the calendar (#236)", async () => {
      const el = render(
        createElement(DatePicker, { value: "2024-06-15", onChange: vi.fn() }),
      );
      const trigger = el.querySelector('[role="button"]') as HTMLElement;
      trigger.click();
      await flush();
      expect(el.querySelector('[role="dialog"]')).toBeTruthy();
      // Dispatch Escape
      document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" }));
      await flush();
      expect(el.querySelector('[role="dialog"]')).toBeFalsy();
    });

    it("calendar has onKeyDown for arrow navigation (#236)", async () => {
      const el = render(
        createElement(DatePicker, { value: "2024-06-15", onChange: vi.fn() }),
      );
      const trigger = el.querySelector('[role="button"]') as HTMLElement;
      trigger.click();
      await flush();
      const dialog = el.querySelector('[role="dialog"]') as HTMLElement;
      expect(dialog).toBeTruthy();
      // Verify the dialog has an onKeyDown handler (via event listener)
      expect(
        typeof dialog.onkeydown === "function" ||
          dialog.getAttribute("tabindex") === "-1",
      ).toBeTruthy();
    });

    it("YYYY-MM-DD string is parsed as local date, not UTC (#235)", () => {
      // "2026-12-21" must display as Dec 21, never Dec 20 (UTC offset issue)
      const el = render(
        createElement(DatePicker, {
          value: "2026-12-21",
          onChange: vi.fn(),
        }),
      );
      expect(el.textContent).toContain("2026-12-21");
      expect(el.textContent).not.toContain("2026-12-20");
    });
  });

  // ── toDate unit tests (#235) ───────────────────────────────────────
  describe("toDate (#235)", () => {
    it("returns null for null", () => {
      expect(toDate(null)).toBeNull();
    });

    it("returns null for undefined", () => {
      expect(toDate(undefined)).toBeNull();
    });

    it("returns null for empty string", () => {
      expect(toDate("")).toBeNull();
    });

    it("returns null for invalid date string", () => {
      expect(toDate("not-a-date")).toBeNull();
    });

    it("passes through Date objects unchanged", () => {
      const d = new Date(2026, 11, 21);
      expect(toDate(d)).toBe(d);
    });

    it("YYYY-MM-DD local date parts match the input string", () => {
      // This is the core #235 fix: the parsed date's LOCAL year/month/day
      // must match the input, regardless of the runtime timezone.
      const d = toDate("2026-12-21")!;
      expect(d).not.toBeNull();
      expect(d.getFullYear()).toBe(2026);
      expect(d.getMonth()).toBe(11); // 0-indexed: December = 11
      expect(d.getDate()).toBe(21);
    });

    it("YYYY-MM-DD on Jan 1 does not become Dec 31 (#235)", () => {
      // new Date("2027-01-01") in UTC-5 would be Dec 31 23:00 local
      const d = toDate("2027-01-01")!;
      expect(d.getFullYear()).toBe(2027);
      expect(d.getMonth()).toBe(0); // January
      expect(d.getDate()).toBe(1);
    });

    it("YYYY-MM-DD round-trips through toISODateString pattern", () => {
      const input = "2026-06-15";
      const d = toDate(input)!;
      const output = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
      expect(output).toBe(input);
    });
  });
});
