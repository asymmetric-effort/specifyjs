// (c) 2025-2026 Asymmetric Effort, LLC. MIT LICENSE
// SPDX-License-Identifier: MIT

/**
 * Site build validation — TDD tests for steamroller production build (#219).
 *
 * Verifies the site build produces all required artifacts:
 * - dist/index.html with meta tags, scripts, noscript content
 * - dist/404.html (copy of index.html for GitHub Pages SPA)
 * - dist/assets/*.js entry + chunk files with banner
 * - dist/assets/*.css bundled stylesheet with banner
 * - dist/sitemap.xml, dist/robots.txt
 * - dist/version.txt, favicon.png, favicon.svg, logo.png, logo.webp from public/
 * - __SPECIFYJS_VERSION__ replaced in output
 *
 * Run: node site/tests/site-build-validation.test.mjs
 */

import { execSync } from 'child_process';
import { readFileSync, existsSync, readdirSync, statSync } from 'fs';
import { join, resolve, dirname } from 'path';
import { fileURLToPath } from 'url';
import assert from 'assert';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const SITE_DIR = resolve(__dirname, '..');
const DIST = join(SITE_DIR, 'dist');
const CORE_DIR = resolve(SITE_DIR, '../core');

const corePkg = JSON.parse(readFileSync(join(CORE_DIR, 'package.json'), 'utf-8'));
const VERSION = corePkg.version;
const BANNER = '/* (c) 2025-2026 Asymmetric Effort, LLC. MIT LICENSE */';

let passed = 0;
let failed = 0;

function test(name, fn) {
  try {
    fn();
    passed++;
    console.log(`  ✓ ${name}`);
  } catch (err) {
    failed++;
    console.log(`  ✗ ${name}`);
    console.log(`    ${err.message}`);
  }
}

// ── Build ────────────────────────────────────────────────────────────

console.log('Running site build (steamroller)...');
try {
  execSync('node build.mjs', { cwd: SITE_DIR, stdio: 'pipe' });
  console.log('Build completed.\n');
} catch (err) {
  console.error('Build failed:');
  console.error(err.stderr?.toString()?.slice(0, 500) || err.message);
  process.exit(1);
}

// ── HTML files ───────────────────────────────────────────────────────

console.log('HTML files:');

test('dist/index.html exists', () => {
  assert.ok(existsSync(join(DIST, 'index.html')));
});

if (existsSync(join(DIST, 'index.html'))) {
  const html = readFileSync(join(DIST, 'index.html'), 'utf-8');

  test('index.html has specifyjs-version meta tag', () => {
    assert.ok(html.includes(`specifyjs-version" content="${VERSION}"`), 'Missing version meta tag');
  });

  test('index.html references JS bundle', () => {
    assert.ok(html.includes('.js"') || html.includes(".js'"), 'No JS bundle reference');
  });

  test('index.html has noscript content', () => {
    assert.ok(html.includes('<noscript>'), 'Missing noscript fallback');
  });
}

test('dist/404.html exists (SPA fallback for GitHub Pages)', () => {
  assert.ok(existsSync(join(DIST, '404.html')));
});

// ── JS bundles ───────────────────────────────────────────────────────

console.log('\nJS bundles:');

const assetsDir = join(DIST, 'assets');
test('dist/assets/ directory exists', () => {
  assert.ok(existsSync(assetsDir));
});

if (existsSync(assetsDir)) {
  const jsFiles = readdirSync(assetsDir).filter(f => f.endsWith('.js'));

  test('at least 1 JS bundle in assets/', () => {
    assert.ok(jsFiles.length >= 1, `Found ${jsFiles.length} JS files`);
  });

  test('JS bundles have copyright banner', () => {
    const missing = jsFiles.filter(f => {
      const content = readFileSync(join(assetsDir, f), 'utf-8');
      return !content.startsWith(BANNER);
    });
    assert.ok(missing.length === 0, `Missing banner: ${missing.join(', ')}`);
  });

  test('no __SPECIFYJS_VERSION__ in JS output (must be replaced)', () => {
    const unreplaced = jsFiles.filter(f => {
      const content = readFileSync(join(assetsDir, f), 'utf-8');
      return content.includes('__SPECIFYJS_VERSION__');
    });
    assert.ok(unreplaced.length === 0, `Unreplaced define in: ${unreplaced.join(', ')}`);
  });

  test('JS bundles are minified (no multi-line function declarations)', () => {
    const entry = jsFiles.find(f => f.startsWith('index-'));
    if (entry) {
      const content = readFileSync(join(assetsDir, entry), 'utf-8');
      const lines = content.split('\n').length;
      // Minified output should have very few lines relative to size
      assert.ok(lines < content.length / 100, `${entry} has ${lines} lines — may not be minified`);
    }
  });
}

// ── CSS bundles ──────────────────────────────────────────────────────

console.log('\nCSS bundles:');

if (existsSync(assetsDir)) {
  const cssFiles = readdirSync(assetsDir).filter(f => f.endsWith('.css'));

  test('at least 1 CSS bundle in assets/', () => {
    assert.ok(cssFiles.length >= 1, `Found ${cssFiles.length} CSS files`);
  });

  if (cssFiles.length > 0) {
    test('CSS bundle has copyright banner', () => {
      const content = readFileSync(join(assetsDir, cssFiles[0]), 'utf-8');
      assert.ok(content.startsWith(BANNER), 'Missing CSS banner');
    });
  }
}

// ── SEO files ────────────────────────────────────────────────────────

console.log('\nSEO files:');

test('dist/sitemap.xml exists', () => {
  assert.ok(existsSync(join(DIST, 'sitemap.xml')));
});

test('dist/robots.txt exists', () => {
  assert.ok(existsSync(join(DIST, 'robots.txt')));
});

if (existsSync(join(DIST, 'sitemap.xml'))) {
  test('sitemap.xml is valid XML', () => {
    const content = readFileSync(join(DIST, 'sitemap.xml'), 'utf-8');
    assert.ok(content.includes('<?xml'), 'Missing XML declaration');
    assert.ok(content.includes('<urlset'), 'Missing urlset element');
  });
}

// ── Static files from public/ ────────────────────────────────────────

console.log('\nStatic files:');

const staticFiles = ['version.txt', 'favicon.png', 'favicon.svg', 'logo.png', 'logo.webp'];
for (const file of staticFiles) {
  test(`dist/${file} exists`, () => {
    assert.ok(existsSync(join(DIST, file)), `Missing: ${file}`);
  });
}

if (existsSync(join(DIST, 'version.txt'))) {
  test('version.txt matches package version', () => {
    const content = readFileSync(join(DIST, 'version.txt'), 'utf-8').trim();
    assert.strictEqual(content, `v${VERSION}`);
  });
}

// ── Size checks ──────────────────────────────────────────────────────

console.log('\nSize checks:');

if (existsSync(assetsDir)) {
  const jsFiles = readdirSync(assetsDir).filter(f => f.endsWith('.js'));
  const totalJS = jsFiles.reduce((sum, f) => sum + statSync(join(assetsDir, f)).size, 0);

  test(`total JS >= 50KB (actual: ${(totalJS / 1024).toFixed(0)}KB)`, () => {
    assert.ok(totalJS >= 50 * 1024, `Total JS is ${totalJS} bytes — suspiciously small`);
  });
}

// ── Summary ──────────────────────────────────────────────────────────

console.log(`\n${'='.repeat(50)}`);
console.log(`${passed} passed, ${failed} failed`);
if (failed > 0) process.exit(1);
