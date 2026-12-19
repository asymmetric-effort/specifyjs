// (c) 2025-2026 Asymmetric Effort, LLC. MIT LICENSE
// SPDX-License-Identifier: MIT

import {
  describe,
  it,
  expect,
  vi,
  beforeEach,
  afterEach,
} from "@asymmetric-effort/nogginlessdom";
import { Banner } from "../src/index";
import {
  installMockDispatcher,
  teardownMockDispatcher,
} from "../../../_test-helpers/mock-dispatcher";

beforeEach(() => installMockDispatcher());
afterEach(() => teardownMockDispatcher());

function getChildren(el: any): any[] {
  if (!el) return [];
  return Array.isArray(el.props.children)
    ? el.props.children
    : [el.props.children];
}

// ---------------------------------------------------------------------------
// Rendering per variant
// ---------------------------------------------------------------------------

describe("Banner — variant rendering", () => {
  it("renders with info variant (default)", () => {
    const el = Banner({ message: "Info message" });
    expect(el).not.toBeNull();
  });

  it("renders with success variant", () => {
    const el = Banner({ variant: "success", message: "Success" });
    expect(el).not.toBeNull();
  });

  it("renders with warning variant", () => {
    const el = Banner({ variant: "warning", message: "Warning" });
    expect(el).not.toBeNull();
  });

  it("renders with danger variant", () => {
    const el = Banner({ variant: "danger", message: "Danger" });
    expect(el).not.toBeNull();
  });
});

// ---------------------------------------------------------------------------
// Accessibility — role, aria-label, aria-live
// ---------------------------------------------------------------------------

describe("Banner — accessibility", () => {
  it('has role="region"', () => {
    const el = Banner({ message: "Test" });
    expect(el.props.role).toBe("region");
  });

  it('has default aria-label="Announcement"', () => {
    const el = Banner({ message: "Test" });
    expect(el.props["aria-label"]).toBe("Announcement");
  });

  it("accepts custom ariaLabel", () => {
    const el = Banner({ message: "Test", ariaLabel: "Internal notices" });
    expect(el.props["aria-label"]).toBe("Internal notices");
  });

  it('message content is in a role="status" live region', () => {
    const el = Banner({ message: "Test" });
    const children = getChildren(el);
    // children[1] is the content div
    const content = children[1];
    expect(content.props.role).toBe("status");
  });

  it("dismiss button has aria-label", () => {
    const el = Banner({ message: "Test", dismissible: true, onDismiss: vi.fn() });
    const children = getChildren(el);
    const btn = children[2];
    expect(btn.props["aria-label"]).toBe("Dismiss announcement");
  });

  it("icon has aria-hidden", () => {
    const el = Banner({ message: "Test" });
    const children = getChildren(el);
    const icon = children[0];
    expect(icon.props["aria-hidden"]).toBe("true");
  });
});

// ---------------------------------------------------------------------------
// Title and message
// ---------------------------------------------------------------------------

describe("Banner — title and message", () => {
  it("renders message text", () => {
    const el = Banner({ message: "Hello world" });
    const children = getChildren(el);
    const content = children[1];
    const contentChildren = Array.isArray(content.props.children)
      ? content.props.children
      : [content.props.children];
    expect(contentChildren).toContain("Hello world");
  });

  it("renders title as bold text", () => {
    const el = Banner({ title: "Alert", message: "Details here" });
    const children = getChildren(el);
    const content = children[1];
    const contentChildren = Array.isArray(content.props.children)
      ? content.props.children
      : [content.props.children];
    const strong = contentChildren[0];
    expect(strong.type).toBe("strong");
  });

  it("renders without title", () => {
    const el = Banner({ message: "No title" });
    const children = getChildren(el);
    const content = children[1];
    const contentChildren = Array.isArray(content.props.children)
      ? content.props.children
      : [content.props.children];
    expect(contentChildren).toContain("No title");
  });

  it("long message has tooltip via title attribute", () => {
    const longMsg = "A".repeat(500);
    const el = Banner({ message: longMsg });
    const children = getChildren(el);
    const content = children[1];
    expect(content.props.title).toBe(longMsg);
  });

  it("content has text-overflow ellipsis", () => {
    const el = Banner({ message: "Test" });
    const children = getChildren(el);
    const content = children[1];
    expect(content.props.style.textOverflow).toBe("ellipsis");
    expect(content.props.style.overflow).toBe("hidden");
    expect(content.props.style.whiteSpace).toBe("nowrap");
  });
});

// ---------------------------------------------------------------------------
// Dismiss button
// ---------------------------------------------------------------------------

describe("Banner — dismiss", () => {
  it("shows dismiss button when dismissible=true", () => {
    const el = Banner({ message: "Test", dismissible: true, onDismiss: vi.fn() });
    const children = getChildren(el);
    const btn = children[2];
    expect(btn).not.toBeNull();
    expect(btn.type).toBe("button");
  });

  it("hides dismiss button when dismissible=false (default)", () => {
    const el = Banner({ message: "Test" });
    const children = getChildren(el);
    const btn = children[2];
    expect(btn).toBeNull();
  });

  it("dismiss button has onClick handler", () => {
    const onDismiss = vi.fn();
    const el = Banner({ message: "Test", dismissible: true, onDismiss });
    const children = getChildren(el);
    const btn = children[2];
    expect(typeof btn.props.onClick).toBe("function");
  });

  it("dismiss button displays × character", () => {
    const el = Banner({ message: "Test", dismissible: true, onDismiss: vi.fn() });
    const children = getChildren(el);
    const btn = children[2];
    const btnChildren = Array.isArray(btn.props.children)
      ? btn.props.children
      : [btn.props.children];
    expect(btnChildren).toContain("\u00D7");
  });
});

// ---------------------------------------------------------------------------
// Layout
// ---------------------------------------------------------------------------

describe("Banner — layout", () => {
  it("has position: relative (in document flow)", () => {
    const el = Banner({ message: "Test" });
    expect(el.props.style.position).toBe("relative");
  });

  it("uses flexbox", () => {
    const el = Banner({ message: "Test" });
    expect(el.props.style.display).toBe("flex");
  });

  it("has full width", () => {
    const el = Banner({ message: "Test" });
    expect(el.props.style.width).toBe("100%");
  });

  it("aligns items center", () => {
    const el = Banner({ message: "Test" });
    expect(el.props.style.alignItems).toBe("center");
  });
});

// ---------------------------------------------------------------------------
// Colors use cssVar tokens (no hardcoded hex)
// ---------------------------------------------------------------------------

describe("Banner — color tokens (#228)", () => {
  it("info bg uses cssVar token", () => {
    const el = Banner({ variant: "info", message: "Test" });
    expect(el.props.style.backgroundColor).toContain("var(--specifyjs-");
  });

  it("success bg uses cssVar token", () => {
    const el = Banner({ variant: "success", message: "Test" });
    expect(el.props.style.backgroundColor).toContain("var(--specifyjs-");
  });

  it("warning bg uses cssVar token", () => {
    const el = Banner({ variant: "warning", message: "Test" });
    expect(el.props.style.backgroundColor).toContain("var(--specifyjs-");
  });

  it("danger bg uses cssVar token", () => {
    const el = Banner({ variant: "danger", message: "Test" });
    expect(el.props.style.backgroundColor).toContain("var(--specifyjs-");
  });

  it("message text color uses cssVar token", () => {
    const el = Banner({ variant: "info", message: "Test" });
    const children = getChildren(el);
    const content = children[1];
    expect(content.props.style.color).toContain("var(--specifyjs-");
  });
});

// ---------------------------------------------------------------------------
// Edge cases
// ---------------------------------------------------------------------------

describe("Banner — edge cases", () => {
  it("unknown variant falls back to info theme", () => {
    const el = Banner({ variant: "custom" as any, message: "Test" });
    expect(el).not.toBeNull();
    expect(el.props.style.backgroundColor).toContain("var(--specifyjs-");
  });

  it("accepts custom style overrides", () => {
    const el = Banner({ message: "Test", style: { maxWidth: "800px" } });
    expect(el.props.style.maxWidth).toBe("800px");
  });

  it("empty message renders", () => {
    const el = Banner({ message: "" });
    expect(el).not.toBeNull();
  });
});
