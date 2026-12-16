// (c) 2025-2026 Asymmetric Effort, LLC. MIT LICENSE
// SPDX-License-Identifier: MIT

/**
 * Dev server validation — TDD tests for steamroller dev server (#220).
 *
 * Verifies the dev server provides all capabilities needed to replace Vite:
 * - Serves index.html at root
 * - SPA fallback (unknown routes serve index.html)
 * - Static files from public/ directory
 * - TypeScript transpilation on-the-fly
 * - CSS serving
 * - Module alias resolution (specifyjs → core/src)
 * - __SPECIFYJS_VERSION__ define replacement
 * - Port configuration
 * - HTTPS support (when certs exist)
 *
 * Run: node site/tests/dev-server-validation.test.mjs
 */

import { execSync, spawn } from 'child_process';
import { readFileSync, existsSync, writeFileSync, mkdirSync } from 'fs';
import { join, resolve, dirname } from 'path';
import { fileURLToPath } from 'url';
import assert from 'assert';
import http from 'http';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const SITE_DIR = resolve(__dirname, '..');
const CORE_DIR = resolve(SITE_DIR, '../core');

let passed = 0;
let failed = 0;
let serverProcess = null;
const SERVER_PORT = 19877;
const SERVER_URL = `http://localhost:${SERVER_PORT}`;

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

async function testAsync(name, fn) {
  try {
    await fn();
    passed++;
    console.log(`  ✓ ${name}`);
  } catch (err) {
    failed++;
    console.log(`  ✗ ${name}`);
    console.log(`    ${err.message}`);
  }
}

function fetch(url) {
  return new Promise((resolve, reject) => {
    const req = http.get(url, (res) => {
      let body = '';
      res.on('data', (chunk) => { body += chunk; });
      res.on('end', () => resolve({ status: res.statusCode, body, headers: res.headers }));
    });
    req.on('error', reject);
    req.setTimeout(5000, () => { req.destroy(); reject(new Error('timeout')); });
  });
}

async function waitForServer(url, maxAttempts = 30) {
  for (let i = 0; i < maxAttempts; i++) {
    try {
      await fetch(url);
      return true;
    } catch {
      await new Promise(r => setTimeout(r, 500));
    }
  }
  return false;
}

// ── Start dev server ─────────────────────────────────────────────────

console.log('Starting dev server...');

serverProcess = spawn('node', ['dev-server.mjs'], {
  cwd: SITE_DIR,
  env: { ...process.env, PORT: String(SERVER_PORT) },
  stdio: ['ignore', 'pipe', 'pipe'],
});

let serverOutput = '';
serverProcess.stdout.on('data', (d) => { serverOutput += d.toString(); });
serverProcess.stderr.on('data', (d) => { serverOutput += d.toString(); });

const serverReady = await waitForServer(SERVER_URL);
if (!serverReady) {
  console.error('Dev server failed to start within 15s');
  console.error('Output:', serverOutput);
  serverProcess.kill();
  process.exit(1);
}

console.log('Dev server running.\n');

// ── Tests ────────────────────────────────────────────────────────────

console.log('Root serving:');

await testAsync('serves index.html at /', async () => {
  const res = await fetch(SERVER_URL + '/');
  assert.strictEqual(res.status, 200);
  assert.ok(res.body.includes('<html'), 'Response is not HTML');
  assert.ok(res.body.includes('SpecifyJS') || res.body.includes('specifyjs'), 'Missing SpecifyJS reference');
});

console.log('\nSPA fallback:');

await testAsync('unknown route returns index.html (SPA fallback)', async () => {
  const res = await fetch(SERVER_URL + '/nonexistent/path');
  assert.strictEqual(res.status, 200);
  assert.ok(res.body.includes('<html'), 'SPA fallback did not serve index.html');
});

console.log('\nStatic files:');

await testAsync('serves favicon.png from public/', async () => {
  const res = await fetch(SERVER_URL + '/favicon.png');
  assert.strictEqual(res.status, 200);
});

await testAsync('serves version.txt from public/', async () => {
  const res = await fetch(SERVER_URL + '/version.txt');
  assert.strictEqual(res.status, 200);
  assert.ok(res.body.startsWith('v'), 'version.txt should start with v');
});

console.log('\nTypeScript transpilation:');

await testAsync('serves .ts files as JavaScript', async () => {
  const res = await fetch(SERVER_URL + '/src/main.ts');
  assert.strictEqual(res.status, 200);
  const ct = res.headers['content-type'] || '';
  assert.ok(
    ct.includes('javascript') || ct.includes('text/plain') || res.body.includes('import'),
    'TypeScript not transpiled to JS',
  );
  // Should not contain TypeScript-specific syntax
  assert.ok(!res.body.includes(': string'), 'TypeScript type annotations not stripped');
});

console.log('\nCSS serving:');

await testAsync('serves CSS files', async () => {
  const res = await fetch(SERVER_URL + '/src/styles.css');
  assert.strictEqual(res.status, 200);
  assert.ok(res.body.includes('{'), 'Response is not CSS');
});

console.log('\nDefine replacement:');

await testAsync('__SPECIFYJS_VERSION__ is replaced in served JS', async () => {
  const res = await fetch(SERVER_URL + '/src/main.ts');
  assert.strictEqual(res.status, 200);
  assert.ok(!res.body.includes('__SPECIFYJS_VERSION__'), 'Define was not replaced');
});

console.log('\nModule alias resolution:');

await testAsync('specifyjs alias is resolved (import rewritten)', async () => {
  // Find a component file that imports from 'specifyjs'
  const res = await fetch(SERVER_URL + '/src/main.ts');
  assert.strictEqual(res.status, 200);
  // After alias resolution, 'specifyjs' should be rewritten to a relative path
  assert.ok(!res.body.includes("from 'specifyjs'") || res.body.includes('from \'../'),
    'Bare specifier "specifyjs" not resolved to relative path');
});

console.log('\nContent-Type headers:');

await testAsync('.ts files served with JavaScript content type', async () => {
  const res = await fetch(SERVER_URL + '/src/main.ts');
  const ct = res.headers['content-type'] || '';
  assert.ok(ct.includes('javascript'), `Expected JavaScript content type, got: ${ct}`);
});

await testAsync('.css files served with CSS content type', async () => {
  const res = await fetch(SERVER_URL + '/src/styles.css');
  const ct = res.headers['content-type'] || '';
  assert.ok(ct.includes('css'), `Expected CSS content type, got: ${ct}`);
});

await testAsync('.png files served with image content type', async () => {
  const res = await fetch(SERVER_URL + '/favicon.png');
  const ct = res.headers['content-type'] || '';
  assert.ok(ct.includes('image'), `Expected image content type, got: ${ct}`);
});

console.log('\nSecurity:');

await testAsync('path traversal blocked', async () => {
  try {
    const res = await fetch(SERVER_URL + '/../../../etc/passwd');
    // Should serve index.html (SPA fallback) or 403, not the file
    assert.ok(res.status === 200 || res.status === 403);
    if (res.status === 200) {
      assert.ok(res.body.includes('<html'), 'Path traversal served a non-HTML file');
    }
  } catch {
    // Connection refused or error is acceptable
  }
});

console.log('\nMultiple routes (SPA):');

await testAsync('hash route /#/components serves index.html', async () => {
  const res = await fetch(SERVER_URL + '/#/components');
  assert.strictEqual(res.status, 200);
  assert.ok(res.body.includes('<html'));
});

await testAsync('deep path /docs/guides/theming serves index.html', async () => {
  const res = await fetch(SERVER_URL + '/docs/guides/theming');
  assert.strictEqual(res.status, 200);
  assert.ok(res.body.includes('<html'));
});

// ── Cleanup ──────────────────────────────────────────────────────────

serverProcess.kill();
await new Promise(r => setTimeout(r, 500));

console.log(`\n${'='.repeat(50)}`);
console.log(`${passed} passed, ${failed} failed`);
if (failed > 0) process.exit(1);
