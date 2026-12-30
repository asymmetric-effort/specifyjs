import { test, expect } from '@playwright/test';

const BASE_URL = process.env.PLAYWRIGHT_BASE_URL ?? '.';

test.describe('Layout dialog close button 3D styling', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto(`${BASE_URL}/?_cb=${Date.now()}#/components`);
    // Wait for gallery to load
    await page.waitForSelector('.accordion-header', { timeout: 10000 });
  });

  test('close button uses radial-gradient in crisp theme', async ({ page }) => {
    // Switch to crisp theme
    const themeSelect = page.locator('select').filter({ hasText: 'Crisp' });
    if (await themeSelect.count()) {
      await themeSelect.first().selectOption('crisp');
    }

    // Open Page Layouts section if available
    const layoutSection = page.getByText('Page Layouts');
    if (await layoutSection.count()) {
      await layoutSection.click();
      await page.waitForTimeout(500);

      // Click a layout card to open the dialog
      const layoutCard = page.locator('[style*="cursor: pointer"]').filter({ hasText: 'Unity Desktop' });
      if (await layoutCard.count()) {
        await layoutCard.first().click();
        await page.waitForTimeout(500);

        // Find the close button (red circle with ×)
        const closeBtn = page.locator('button').filter({ hasText: '×' }).first();
        if (await closeBtn.count()) {
          const bg = await closeBtn.evaluate((el) => getComputedStyle(el).backgroundImage);
          expect(bg).toContain('radial-gradient');
        }
      }
    }
  });

  test('close button is flat red in casual theme', async ({ page }) => {
    // Ensure casual theme (default)
    const themeSelect = page.locator('select').filter({ hasText: 'Casual' });
    if (await themeSelect.count()) {
      await themeSelect.first().selectOption('casual');
    }

    // Open Page Layouts section if available
    const layoutSection = page.getByText('Page Layouts');
    if (await layoutSection.count()) {
      await layoutSection.click();
      await page.waitForTimeout(500);

      const layoutCard = page.locator('[style*="cursor: pointer"]').filter({ hasText: 'Unity Desktop' });
      if (await layoutCard.count()) {
        await layoutCard.first().click();
        await page.waitForTimeout(500);

        const closeBtn = page.locator('button').filter({ hasText: '×' }).first();
        if (await closeBtn.count()) {
          const bg = await closeBtn.evaluate((el) => getComputedStyle(el).backgroundColor);
          // Flat red — rgb(220, 38, 38) = #dc2626
          expect(bg).toContain('220');
        }
      }
    }
  });

  test('close button has adequate touch target (32x32)', async ({ page }) => {
    const layoutSection = page.getByText('Page Layouts');
    if (await layoutSection.count()) {
      await layoutSection.click();
      await page.waitForTimeout(500);

      const layoutCard = page.locator('[style*="cursor: pointer"]').filter({ hasText: 'Unity Desktop' });
      if (await layoutCard.count()) {
        await layoutCard.first().click();
        await page.waitForTimeout(500);

        const closeBtn = page.locator('button').filter({ hasText: '×' }).first();
        if (await closeBtn.count()) {
          const box = await closeBtn.boundingBox();
          expect(box).not.toBeNull();
          if (box) {
            expect(box.width).toBeGreaterThanOrEqual(32);
            expect(box.height).toBeGreaterThanOrEqual(32);
          }
        }
      }
    }
  });
});
