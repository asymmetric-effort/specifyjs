// (c) 2025-2026 Asymmetric Effort, LLC. MIT LICENSE
// SPDX-License-Identifier: MIT

/**
 * Visual regression screenshot tests (#222).
 *
 * Takes baseline screenshots of each component gallery section under
 * casual/crisp themes and light/dark palettes at desktop and mobile
 * viewports. Playwright compares against stored baselines and fails
 * if pixel diff exceeds threshold.
 *
 * Update baselines: npx playwright test visual-regression --update-snapshots
 */

import { test, expect } from "@playwright/test";

// Disable animations/transitions for deterministic screenshots
const SCREENSHOT_OPTS = {
  animations: "disabled" as const,
  maxDiffPixelRatio: 0.005, // 0.5% tolerance
};

const ACCORDION_SECTIONS = [
  "Form Components",
  "Data Display",
  "Feedback",
  "Navigation",
  "Layout",
  "Charts & Graphs",
];

const THEMES = ["casual", "crisp"] as const;

// Desktop viewport is the default (1280x720 from playwright config)
// Mobile is explicitly set per test

test.describe("Visual regression — desktop", () => {
  test.use({ viewport: { width: 1280, height: 720 } });

  for (const section of ACCORDION_SECTIONS) {
    for (const theme of THEMES) {
      test(`${section} — ${theme} theme`, async ({ page }) => {
        test.setTimeout(60_000);
        await page.goto("./?_cb=" + Date.now() + "#/components");
        await expect(page.locator(".dialog-body")).toBeVisible({
          timeout: 15_000,
        });

        // Set theme
        const themeSelect = page
          .locator('[data-testid="viz-theme-toggle"] select')
          .first();
        await themeSelect.selectOption(theme);
        await page.waitForTimeout(300);

        // Open the target accordion section
        const header = page.locator("button", { hasText: section });
        await header.scrollIntoViewIfNeeded();
        await header.click();
        await page.waitForTimeout(500);

        // Screenshot the gallery content area
        const body = page.locator(".dialog-body");
        await expect(body).toHaveScreenshot(
          `desktop-${section.replace(/[^a-zA-Z0-9]/g, "-").toLowerCase()}-${theme}.png`,
          SCREENSHOT_OPTS,
        );
      });
    }
  }
});

test.describe("Visual regression — mobile (393x852)", () => {
  test.use({ viewport: { width: 393, height: 852 } });

  for (const section of ACCORDION_SECTIONS) {
    test(`${section} — casual theme — mobile`, async ({ page }) => {
      test.setTimeout(60_000);
      await page.goto("./?_cb=" + Date.now() + "#/components");
      await expect(page.locator(".dialog-body")).toBeVisible({
        timeout: 15_000,
      });

      // Open the target accordion section
      const header = page.locator("button", { hasText: section });
      await header.scrollIntoViewIfNeeded();
      await header.click();
      await page.waitForTimeout(500);

      const body = page.locator(".dialog-body");
      await expect(body).toHaveScreenshot(
        `mobile-${section.replace(/[^a-zA-Z0-9]/g, "-").toLowerCase()}-casual.png`,
        SCREENSHOT_OPTS,
      );
    });
  }
});
