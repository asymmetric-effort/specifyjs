// (c) 2025-2026 Asymmetric Effort, LLC. MIT LICENSE
// SPDX-License-Identifier: MIT

/**
 * PDV Fixtures — shared utilities for post-deployment verification tests.
 *
 * Provides cache-busting page navigation that appends a unique timestamp
 * to every URL, defeating GitHub Pages CDN caching (which ignores
 * client Cache-Control headers and serves max-age=600).
 */

import { test as base, expect } from '@playwright/test';
import { readFileSync } from 'fs';
import { resolve, dirname } from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

/** Expected version from core/package.json */
export function getExpectedVersion(): string {
  const pkgPath = resolve(__dirname, '../../core/package.json');
  const pkg = JSON.parse(readFileSync(pkgPath, 'utf-8'));
  return pkg.version as string;
}

/**
 * Cache-busted page.goto — appends _cb=timestamp to the URL.
 * Use this instead of page.goto in PDV tests.
 */
export async function gotoCacheBusted(
  page: import('@playwright/test').Page,
  path: string,
  options?: { waitUntil?: 'load' | 'domcontentloaded' | 'networkidle'; timeout?: number },
) {
  const separator = path.includes('?') ? '&' : '?';
  const busted = `${path}${separator}_cb=${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  await page.goto(busted, {
    waitUntil: options?.waitUntil ?? 'domcontentloaded',
    timeout: options?.timeout ?? 30000,
  });
}

/**
 * Verify the deployed page is serving the expected version.
 * Call at the start of any PDV test that depends on new features.
 */
export async function verifyDeployedVersion(page: import('@playwright/test').Page) {
  const expected = getExpectedVersion();
  const meta = await page.locator('meta[name="specifyjs-version"]').getAttribute('content');
  if (meta !== expected) {
    throw new Error(
      `Deployed version "${meta}" does not match expected "${expected}". ` +
      `CDN may be serving stale content.`,
    );
  }
}

export { base as test, expect };
