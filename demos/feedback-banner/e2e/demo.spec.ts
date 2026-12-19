import { test, expect } from '@playwright/test';

test.describe('Banner Demo', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('http://localhost:5173');
  });

  test('renders the demo', async ({ page }) => {
    await expect(page.locator('body')).not.toBeEmpty();
  });

  test('displays the page title', async ({ page }) => {
    await expect(page.locator('h1')).toHaveText('Banner Demo');
  });

  test('shows all 4 variant banners', async ({ page }) => {
    await expect(page.locator('[role="region"][aria-label="Announcement"]')).toHaveCount(4);
  });

  test('info banner has title and message', async ({ page }) => {
    const banner = page.locator('[role="region"]').first();
    await expect(banner).toContainText('Info Banner');
  });

  test('dismiss button removes banner', async ({ page }) => {
    const banners = page.locator('[role="region"][aria-label="Announcement"]');
    const initialCount = await banners.count();
    await page.locator('[aria-label="Dismiss announcement"]').first().click();
    await expect(banners).toHaveCount(initialCount - 1);
  });

  test('reset button restores all banners', async ({ page }) => {
    // Dismiss one first
    await page.locator('[aria-label="Dismiss announcement"]').first().click();
    await page.getByText('Reset All Banners').click();
    await expect(page.locator('[role="region"][aria-label="Announcement"]')).toHaveCount(4);
  });

  test('banner without dismiss has no dismiss button', async ({ page }) => {
    const noDismiss = page.getByText('This banner cannot be dismissed.');
    await expect(noDismiss).toBeVisible();
    const banner = noDismiss.locator('..');
    await expect(banner.locator('[aria-label="Dismiss announcement"]')).toHaveCount(0);
  });

  test('long message banner is visible', async ({ page }) => {
    await expect(page.getByText('This is a very long banner message')).toBeVisible();
  });

  test('banner has role=region', async ({ page }) => {
    const banner = page.locator('[role="region"]').first();
    await expect(banner).toBeVisible();
  });

  test('banner has status live region', async ({ page }) => {
    const status = page.locator('[role="region"] [role="status"]').first();
    await expect(status).toBeVisible();
  });

  test('custom aria-label banner', async ({ page }) => {
    await expect(page.locator('[aria-label="Internal announcements"]')).toBeVisible();
  });
});
