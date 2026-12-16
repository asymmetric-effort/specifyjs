import { defineConfig } from '@playwright/test';

/**
 * E2E config for running tests against the steamroller dev server (#220).
 * Validates the dev server produces functionally correct output.
 *
 * Usage: npx playwright test --config=playwright.steamroller-dev.config.ts
 */
export default defineConfig({
  testDir: './e2e',
  testIgnore: ['**/visual-regression*', '**/gallery-source-links*'],
  fullyParallel: true,
  retries: process.env.CI ? 2 : 0,
  timeout: 45000,
  use: {
    baseURL: 'http://localhost:5173',
    trace: 'on-first-retry',
  },
  webServer: {
    command: 'node dev-server.mjs',
    url: 'http://localhost:5173',
    reuseExistingServer: false,
    timeout: 30000,
  },
});
