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

    // Switch to crisp theme
    const themeSelect = page.locator('select').filter({ hasText: 'Crisp' });
    if (await themeSelect.count()) {
      await themeSelect.first().selectOption('crisp');
    }

    // Open Page Layouts and click a layout card
    await layoutSection.click();
    await page.waitForTimeout(500);
    const layoutCard = page.locator('[style*="cursor: pointer"]').filter({ hasText: 'Unity Desktop' });
    test.skip((await layoutCard.count()) === 0, 'Unity Desktop layout not found');
    await layoutCard.first().click();
    await page.waitForTimeout(500);

    // Verify the close button has radial-gradient (3D sphere effect)
    const closeBtn = page.locator('button').filter({ hasText: '×' }).first();
    await expect(closeBtn).toBeVisible({ timeout: 3000 });
    const bg = await closeBtn.evaluate((el) => getComputedStyle(el).backgroundImage);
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
    test.skip((await layoutCard.count()) === 0, 'Unity Desktop layout not found');
    await layoutCard.first().click();
    await page.waitForTimeout(500);

    const closeBtn = page.locator('button').filter({ hasText: '×' }).first();
    await expect(closeBtn).toBeVisible({ timeout: 3000 });
    const bg = await closeBtn.evaluate((el) => getComputedStyle(el).backgroundColor);
    // Flat red — rgb(220, 38, 38) = #dc2626
    expect(bg).toContain('220');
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
    test.skip((await layoutCard.count()) === 0, 'Unity Desktop layout not found');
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
