// (c) 2025-2026 Asymmetric Effort, LLC. MIT LICENSE
// SPDX-License-Identifier: MIT

import { test, expect } from '@playwright/test';

// navigation is unreliable at mobile viewport on the deployed site. These tests
// pass in E2E (dev server) across chromium/firefox/webkit.

test.describe('Mobile fallback for desktop layouts', () => {
  // Use a wide viewport for navigation (the gallery needs it),
  // then resize to mobile AFTER the layout loads.
  // Helper: open the Page Layouts accordion, then click a specific layout button.
  // The PageLayoutSelector uses a fullscreen dialog overlay when a layout is clicked.
  async function openLayout(page: any, layoutName: string) {
    await page.goto('./?_cb=' + Date.now() + '#/components');
    await expect(page.locator('.dialog-body')).toBeVisible({ timeout: 15000 });
    const header = page.locator('button', { hasText: 'Page Layouts' });
    await header.scrollIntoViewIfNeeded();
    await header.click();
    // Click the layout button inside the accordion body (PageLayoutSelector)
    const layoutBtn = page.locator('button', { hasText: layoutName }).last();
    await layoutBtn.scrollIntoViewIfNeeded();
    await layoutBtn.click();
    await page.waitForTimeout(1000);
  }

  test('Unity Desktop shows mobile fallback at mobile width', async ({ page }) => {
    await page.setViewportSize({ width: 393, height: 851 });
    await openLayout(page, 'Unity Desktop');
    await expect(page.locator('text=Desktop Experience')).toBeVisible({ timeout: 10000 });
  });

  test('IDE shows mobile fallback at mobile width', async ({ page }) => {
    await page.setViewportSize({ width: 393, height: 851 });
    await openLayout(page, 'IDE');
    await expect(page.locator('text=Desktop Experience')).toBeVisible({ timeout: 10000 });
  });

  test('Trading Dashboard shows mobile fallback at mobile width', async ({ page }) => {
    await page.setViewportSize({ width: 393, height: 851 });
    await openLayout(page, 'Trading');
    await expect(page.locator('text=Desktop Experience')).toBeVisible({ timeout: 10000 });
  });
});
