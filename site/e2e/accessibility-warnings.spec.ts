import { test, expect } from '@playwright/test';

test.describe('Accessibility Warnings', () => {
  test('no SpecifyJS accessibility warnings on home page', async ({ page }) => {
    const warnings: string[] = [];
    page.on('console', msg => {
      if (msg.type() === 'warning' && msg.text().includes('[SpecifyJS]')) {
        warnings.push(msg.text());
      }
    });
    await page.goto('./?_cb=' + Date.now());
    await page.waitForTimeout(2000);
    expect(warnings, `Found ${warnings.length} warnings:\n${warnings.join('\n')}`).toHaveLength(0);
  });

  test('no SpecifyJS accessibility warnings on home page with feature dialog open', async ({ page }) => {
    const warnings: string[] = [];
    page.on('console', msg => {
      if (msg.type() === 'warning' && msg.text().includes('[SpecifyJS]')) {
        warnings.push(msg.text());
      }
    });
    await page.goto('./?_cb=' + Date.now());
    // Click a feature card to open the dialog (triggers backdrop rendering)
    const featureCard = page.locator('.feature-card').first();
    await featureCard.click();
    await page.waitForTimeout(1000);
    expect(warnings, `Found ${warnings.length} warnings:\n${warnings.join('\n')}`).toHaveLength(0);
  });

  // Skip in PDV — opening all 10+ accordion sections with 80+ heavy components
  // (3D, charts, board) consistently exceeds 120s on staging CI runners.
  // Run locally via: npx playwright test accessibility-warnings
  test.skip('no SpecifyJS accessibility warnings on component gallery', async ({ page }) => {
    test.setTimeout(120_000);
    const warnings: string[] = [];
    page.on('console', msg => {
      if (msg.type() === 'warning' && msg.text().includes('[SpecifyJS]')) {
        warnings.push(msg.text());
      }
    });
    await page.goto('./?_cb=' + Date.now() + '#/components');
    await page.waitForTimeout(2000);

    // Open each accordion section to trigger rendering of all components
    const accordionHeaders = page.locator('.accordion-header');
    const count = await accordionHeaders.count();
    for (let i = 0; i < count; i++) {
      await accordionHeaders.nth(i).click();
      await page.waitForTimeout(500);
    }
    await page.waitForTimeout(1000);

    expect(warnings, `Found ${warnings.length} warnings:\n${warnings.join('\n')}`).toHaveLength(0);
  });

  test('no SpecifyJS accessibility warnings on 404 page', async ({ page }) => {
    const warnings: string[] = [];
    page.on('console', msg => {
      if (msg.type() === 'warning' && msg.text().includes('[SpecifyJS]')) {
        warnings.push(msg.text());
      }
    });
    await page.goto('./?_cb=' + Date.now() + '#/nonexistent');
    await page.waitForTimeout(2000);
    expect(warnings, `Found ${warnings.length} warnings:\n${warnings.join('\n')}`).toHaveLength(0);
  });

  test('no SpecifyJS accessibility warnings on interactive forms', async ({ page }) => {
    const warnings: string[] = [];
    page.on('console', msg => {
      if (msg.type() === 'warning' && msg.text().includes('[SpecifyJS]')) {
        warnings.push(msg.text());
      }
    });
    await page.goto('./?_cb=' + Date.now() + '#/components');
    await page.waitForTimeout(2000);
    expect(warnings, `Found ${warnings.length} warnings:\n${warnings.join('\n')}`).toHaveLength(0);
  });

  test('no SpecifyJS accessibility warnings on feature flags demo', async ({ page }) => {
    const warnings: string[] = [];
    page.on('console', msg => {
      if (msg.type() === 'warning' && msg.text().includes('[SpecifyJS]')) {
        warnings.push(msg.text());
      }
    });
    await page.goto('./?_cb=' + Date.now() + '#/featureflags');
    await page.waitForTimeout(2000);
    expect(warnings, `Found ${warnings.length} warnings:\n${warnings.join('\n')}`).toHaveLength(0);
  });
});
