import { test, expect } from '@playwright/test';

const BASE_URL = process.env.PLAYWRIGHT_BASE_URL ?? '.';

// These tests validate cosmetic 3D styling on the layout dialog close button.
// The Page Layouts section is behind a feature flag and the styling depends on
// the viz theme state. Tests are skipped if prerequisites aren't met.

test.describe('Layout dialog close button 3D styling', () => {
  test('close button is visible and clickable in layout dialog', async ({ page }) => {
    await page.goto(`${BASE_URL}/?_cb=${Date.now()}#/components`);
    await page.waitForSelector('.accordion-header', { timeout: 10000 });

    const layoutSection = page.getByText('Page Layouts');
    if ((await layoutSection.count()) === 0) {
      test.skip();
      return;
    }

    await layoutSection.click();
    await page.waitForTimeout(500);

    const layoutCard = page.locator('[style*="cursor: pointer"]').filter({ hasText: 'Unity Desktop' });
    if ((await layoutCard.count()) === 0) {
      test.skip();
      return;
    }
    await layoutCard.first().click();
    await page.waitForTimeout(500);

    // Verify close button exists and is visible
    const closeBtn = page.locator('button').filter({ hasText: '×' }).first();
    await expect(closeBtn).toBeVisible({ timeout: 3000 });

    // Verify it has a red background (either flat or gradient)
    const bg = await closeBtn.evaluate((el) => {
      const s = getComputedStyle(el);
      return `${s.backgroundColor} ${s.backgroundImage} ${el.style.background}`;
    });
    // Should contain some form of red — rgb(220,38,38) or #dc2626 or radial-gradient with those values
    expect(bg).toMatch(/220|dc2626|radial-gradient/i);

    // Verify adequate touch target
    const box = await closeBtn.boundingBox();
    expect(box).not.toBeNull();
    expect(box!.width).toBeGreaterThanOrEqual(32);
    expect(box!.height).toBeGreaterThanOrEqual(32);

    // Click should close the dialog
    await closeBtn.click();
    await page.waitForTimeout(300);
    await expect(closeBtn).not.toBeVisible();
  });
});
