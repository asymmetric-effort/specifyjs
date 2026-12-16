import { defineConfig } from '@playwright/test';

/**
 * E2E config for running tests against the steamroller production build (#219).
 * Uses a simple static file server to serve dist/.
 *
 * Usage: npx playwright test --config=playwright.steamroller-build.config.ts
 */
export default defineConfig({
  testDir: './e2e',
  testIgnore: ['**/visual-regression*', '**/gallery-source-links*'],
  fullyParallel: true,
  retries: process.env.CI ? 2 : 0,
  timeout: 45000,
  use: {
    baseURL: 'http://localhost:19878',
    trace: 'on-first-retry',
  },
  webServer: {
    command: 'node preview-steamroller.mjs',
    url: 'http://localhost:19878',
    reuseExistingServer: false,
    timeout: 60000,
  },
});
