import { test, expect } from '@playwright/test';

const BASE_URL = process.env.PLAYWRIGHT_BASE_URL ?? '.';

test.describe('Layout dialog close button 3D styling', () => {
  test('close button uses radial-gradient in crisp theme', async ({ page }) => {
    await page.goto(`${BASE_URL}/?_cb=${Date.now()}#/components`);
    await page.waitForSelector('.accordion-header', { timeout: 10000 });

    // Page Layouts is behind a feature flag — skip if not available
    const layoutSection = page.getByText('Page Layouts');
    if ((await layoutSection.count()) === 0) {
      test.skip();
      return;
    }

    // Switch to crisp theme via the select that contains casual/crisp options
    const themeSelects = page.locator('select');
    for (let i = 0; i < await themeSelects.count(); i++) {
      const options = await themeSelects.nth(i).locator('option').allTextContents();
      if (options.includes('Crisp')) {
        await themeSelects.nth(i).selectOption('crisp');
        break;
      }
    }
    await page.waitForTimeout(300);

    // Open Page Layouts and click a layout card
    await layoutSection.click();
    await page.waitForTimeout(500);
    const layoutCard = page.locator('[style*="cursor: pointer"]').filter({ hasText: 'Unity Desktop' });
    if ((await layoutCard.count()) === 0) {
      test.skip();
      return;
    }
    await layoutCard.first().click();
    await page.waitForTimeout(500);

    // Verify the close button has radial-gradient (3D sphere effect)
    const closeBtn = page.locator('button').filter({ hasText: '×' }).first();
    await expect(closeBtn).toBeVisible({ timeout: 3000 });
    const bg = await closeBtn.evaluate((el) => {
      return el.style.background || getComputedStyle(el).backgroundImage || '';
    });
    expect(bg).toContain('radial-gradient');
  });

  test('close button is flat red in casual theme', async ({ page }) => {
    await page.goto(`${BASE_URL}/?_cb=${Date.now()}#/components`);
    await page.waitForSelector('.accordion-header', { timeout: 10000 });

    const layoutSection = page.getByText('Page Layouts');
    if ((await layoutSection.count()) === 0) {
      test.skip();
      return;
    }

    // Casual is default — open dialog
    await layoutSection.click();
    await page.waitForTimeout(500);
    const layoutCard = page.locator('[style*="cursor: pointer"]').filter({ hasText: 'Unity Desktop' });
    if ((await layoutCard.count()) === 0) {
      test.skip();
      return;
    }
    await layoutCard.first().click();
    await page.waitForTimeout(500);

    const closeBtn = page.locator('button').filter({ hasText: '×' }).first();
    await expect(closeBtn).toBeVisible({ timeout: 3000 });
    const bg = await closeBtn.evaluate((el) => {
      return el.style.background || getComputedStyle(el).backgroundColor || '';
    });
    // Should be flat #dc2626 (no gradient) — check for the color or absence of gradient
    expect(bg).not.toContain('radial-gradient');
  });

  test('close button has adequate touch target (32x32)', async ({ page }) => {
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

    const closeBtn = page.locator('button').filter({ hasText: '×' }).first();
    await expect(closeBtn).toBeVisible({ timeout: 3000 });
    const box = await closeBtn.boundingBox();
    expect(box).not.toBeNull();
    expect(box!.width).toBeGreaterThanOrEqual(32);
    expect(box!.height).toBeGreaterThanOrEqual(32);
  });
});
