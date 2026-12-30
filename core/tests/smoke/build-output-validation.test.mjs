// (c) 2025-2026 Asymmetric Effort, LLC. MIT LICENSE
// SPDX-License-Identifier: MIT

/**
 * Build output validation — verifies steamroller produces correct artifacts.
 *
 * Runs the build, then validates:
 * - All expected ESM + CJS + .d.ts files exist
 * - ESM entries import from chunks (not source paths)
 * - CJS entries have exports
 * - Banner present on all JS output
 * - process.env.NODE_ENV stripped from production builds
 * - Shared chunks exist in dist/esm/chunks/
 * - Output sizes within expected ranges
 */

import { execSync } from 'child_process';
import { readFileSync, existsSync, readdirSync, statSync } from 'fs';
import { join } from 'path';
import assert from 'assert';

const CORE_DIR = new URL('../../', import.meta.url).pathname.replace(/\/$/, '');
const DIST = join(CORE_DIR, 'dist');

const BANNER = '/* (c) 2025-2026 Asymmetric Effort, LLC. MIT LICENSE */';

const ESM_ENTRIES = [
  'specifyjs.esm.js',
  'specifyjs-dom.esm.js',
  'specifyjs-server.esm.js',
  'specifyjs-jsx-runtime.esm.js',
  'specifyjs-jsx-dev-runtime.esm.js',
  'specifyjs-client.esm.js',
  'specifyjs-telemetry.esm.js',
  'specifyjs-components.esm.js',
];

const CJS_ENTRIES = [
  'specifyjs.cjs.js',
  'specifyjs-dom.cjs.js',
  'specifyjs-server.cjs.js',
  'specifyjs-jsx-runtime.cjs.js',
  'specifyjs-jsx-dev-runtime.cjs.js',
  'specifyjs-client.cjs.js',
  'specifyjs-telemetry.cjs.js',
  'specifyjs-components.cjs.js',
  'specifyjs-build.cjs.js',
];

const DTS_FILES = [
  'specifyjs.d.ts',
  'specifyjs-dom.d.ts',
  'specifyjs-server.d.ts',
  'specifyjs-client.d.ts',
  'specifyjs-telemetry.d.ts',
  'specifyjs-components.d.ts',
  'specifyjs-build.d.ts',
];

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

console.log('Running build...');
try {
  execSync('bun build.mjs', { cwd: CORE_DIR, stdio: 'pipe' });
  console.log('Build completed.\n');
} catch (err) {
  console.error('Build failed:');
  console.error(err.stderr?.toString() || err.message);
  process.exit(1);
}

// ── ESM entry files ──────────────────────────────────────────────────

console.log('ESM entry files:');

for (const file of ESM_ENTRIES) {
  const path = join(DIST, file);

  test(`${file} exists`, () => {
    assert.ok(existsSync(path), `Missing: ${path}`);
  });

  if (!existsSync(path)) continue;
  const content = readFileSync(path, 'utf-8');

  test(`${file} has banner`, () => {
    assert.ok(content.startsWith(BANNER), `Missing banner in ${file}`);
  });

  test(`${file} has no source-path imports`, () => {
    const sourceImports = content.match(
      /from ['"]\.\.\/(?:core|shared|hooks|context|components)\//g,
    );
    assert.ok(!sourceImports, `Source-path imports found in ${file}: ${sourceImports?.join(', ')}`);
  });

  test(`${file} is non-trivial (>100 chars)`, () => {
    assert.ok(content.length > 100, `${file} is only ${content.length} chars`);
  });
}

// ── ESM chunk imports ────────────────────────────────────────────────

console.log('\nESM chunk imports:');

const mainEsm = join(DIST, 'specifyjs.esm.js');
if (existsSync(mainEsm)) {
  const content = readFileSync(mainEsm, 'utf-8');
  const chunkImports = content.match(/from ['"]\.\/esm\/chunks\//g) || [];

  test('specifyjs.esm.js imports from shared chunks', () => {
    assert.ok(
      chunkImports.length > 0,
      `No chunk imports found — expected re-exports from ./esm/chunks/`,
    );
  });

  test('specifyjs.esm.js has >10 chunk imports (barrel re-exports)', () => {
    assert.ok(
      chunkImports.length > 10,
      `Only ${chunkImports.length} chunk imports — expected >10 for barrel`,
    );
  });
}

// ── Shared chunks ────────────────────────────────────────────────────

console.log('\nShared chunks:');

const chunksDir = join(DIST, 'esm', 'chunks');

test('dist/esm/chunks/ directory exists', () => {
  assert.ok(existsSync(chunksDir), `Missing: ${chunksDir}`);
});

if (existsSync(chunksDir)) {
  const chunks = readdirSync(chunksDir).filter((f) => f.endsWith('.js'));

  test('at least 5 shared chunks exist', () => {
    assert.ok(chunks.length >= 5, `Only ${chunks.length} chunks — expected >=5`);
  });

  test('all chunks have banner', () => {
    const missing = chunks.filter((f) => {
      const c = readFileSync(join(chunksDir, f), 'utf-8');
      return !c.startsWith(BANNER);
    });
    assert.ok(missing.length === 0, `Chunks missing banner: ${missing.join(', ')}`);
  });

  test('all chunks have exports', () => {
    const noExports = chunks.filter((f) => {
      const c = readFileSync(join(chunksDir, f), 'utf-8');
      return !c.includes('export ');
    });
    assert.ok(noExports.length === 0, `Chunks without exports: ${noExports.join(', ')}`);
  });
}

// ── CJS entry files ──────────────────────────────────────────────────

console.log('\nCJS entry files:');

for (const file of CJS_ENTRIES) {
  const path = join(DIST, file);

  test(`${file} exists`, () => {
    assert.ok(existsSync(path), `Missing: ${path}`);
  });

  if (!existsSync(path)) continue;
  const content = readFileSync(path, 'utf-8');

  test(`${file} has banner`, () => {
    assert.ok(content.startsWith(BANNER), `Missing banner in ${file}`);
  });

  test(`${file} has exports or module code`, () => {
    const hasExports =
      content.includes('exports.') ||
      content.includes('module.exports') ||
      content.includes('Object.defineProperty') ||
      content.length > 5000;
    assert.ok(
      hasExports,
      `No exports or substantial code found in ${file} (${content.length} chars)`,
    );
  });

  test(`${file} has no process.env.NODE_ENV`, () => {
    assert.ok(
      !content.includes('process.env.NODE_ENV'),
      `process.env.NODE_ENV not stripped in ${file}`,
    );
  });

  test(`${file} is non-trivial (>500 chars)`, () => {
    assert.ok(content.length > 500, `${file} is only ${content.length} chars`);
  });
}

// ── Declaration files ────────────────────────────────────────────────

console.log('\nDeclaration files:');

for (const file of DTS_FILES) {
  test(`${file} exists`, () => {
    assert.ok(existsSync(join(DIST, file)), `Missing: ${file}`);
  });
}

test('dist/types/ directory exists', () => {
  assert.ok(existsSync(join(DIST, 'types')), 'Missing: dist/types/');
});

// ── Size sanity checks ──────────────────────────────────────────────

console.log('\nSize checks:');

const sizeChecks = [
  { file: 'specifyjs-dom.cjs.js', minKB: 10, desc: 'DOM bundle (CJS)' },
  { file: 'specifyjs-dom.esm.js', minKB: 10, desc: 'DOM bundle (ESM)' },
  { file: 'specifyjs.cjs.js', minKB: 5, desc: 'Core bundle (CJS)' },
  { file: 'specifyjs.esm.js', minKB: 1, desc: 'Core barrel (ESM)' },
];

for (const { file, minKB, desc } of sizeChecks) {
  const path = join(DIST, file);
  if (existsSync(path)) {
    const size = statSync(path).size;
    test(`${desc} >= ${minKB}KB (actual: ${(size / 1024).toFixed(1)}KB)`, () => {
      assert.ok(size >= minKB * 1024, `${file} is ${size} bytes — expected >= ${minKB * 1024}`);
    });
  }
}

// ── Build tools externals ────────────────────────────────────────────

console.log('\nBuild tools:');

const buildEsm = join(DIST, 'specifyjs-build.esm.js');
if (existsSync(buildEsm)) {
  const content = readFileSync(buildEsm, 'utf-8');
  test('build-tools ESM preserves fs/path externals', () => {
    const hasExternal =
      content.includes("from 'fs'") ||
      content.includes('from "fs"') ||
      content.includes("from 'node:fs'") ||
      content.includes('from "node:fs"');
    assert.ok(hasExternal, 'External fs import not preserved in build-tools ESM');
  });

  test('build-tools ESM has no Vite imports (#247)', () => {
    assert.ok(
      !content.includes("from 'vite'") && !content.includes('from "vite"'),
      'Build-tools ESM should not import from vite',
    );
  });

  test('build-tools ESM has no duplicate fs imports (#248)', () => {
    const matches = content.match(/import\s+fs\s+from\s*["']fs["']/g) || [];
    assert.ok(
      matches.length <= 1,
      `Found ${matches.length} duplicate 'import fs' statements — expected at most 1`,
    );
  });
}

// ── Chunk-to-chunk import paths ──────────────────────────────────────

console.log('\nChunk-to-chunk imports:');

if (existsSync(chunksDir)) {
  const chunkFiles = readdirSync(chunksDir).filter((f) => f.endsWith('.js'));

  test('no chunk imports from ./chunks/ (would cause double-nesting)', () => {
    const bad = chunkFiles.filter((f) => {
      const c = readFileSync(join(chunksDir, f), 'utf-8');
      return c.includes('from "./chunks/') || c.includes("from './chunks/");
    });
    assert.ok(
      bad.length === 0,
      `${bad.length} chunks have bad ./chunks/ self-imports: ${bad.slice(0, 5).join(', ')}`,
    );
  });
}

// ── Runtime import validation ────────────────────────────────────────

console.log('\nRuntime imports:');

const esmImportChecks = [
  {
    file: 'specifyjs.esm.js',
    exports: ['createElement', 'useState', 'useEffect', 'createContext'],
  },
  { file: 'specifyjs-dom.esm.js', exports: ['createRoot'] },
  { file: 'specifyjs-jsx-runtime.esm.js', exports: ['jsx', 'jsxs'] },
  { file: 'specifyjs-server.esm.js', exports: ['renderToString'] },
  { file: 'specifyjs-client.esm.js', exports: ['createRestClient'] },
  { file: 'specifyjs-telemetry.esm.js', exports: [] },
  {
    file: 'specifyjs-components.esm.js',
    exports: [
      'Button',
      'Checkbox',
      'Select',
      'Tabs',
      'Modal',
      'Toggle',
      'ColorThemeProvider',
      'cssVar',
      'lightPalette',
    ],
    minExports: 185,
  },
  { file: 'specifyjs-jsx-dev-runtime.esm.js', exports: [] },
];

for (const { file, exports: expectedExports } of esmImportChecks) {
  try {
    const mod = await import(join(DIST, file));
    passed++;
    const exportCount = Object.keys(mod).length;
    console.log(`  ✓ ${file} resolves at runtime (${exportCount} exports)`);
    // Check minimum export count if specified (#225)
    const minExports = esmImportChecks.find((c) => c.file === file)?.minExports;
    if (minExports && exportCount >= minExports) {
      passed++;
      console.log(`    ✓ export count ${exportCount} >= ${minExports}`);
    } else if (minExports) {
      failed++;
      console.log(`    ✗ export count ${exportCount} < ${minExports}`);
    }
    for (const name of expectedExports) {
      if (typeof mod[name] === 'function') {
        passed++;
        console.log(`    ✓ ${name} is a function`);
      } else {
        failed++;
        console.log(`    ✗ ${name} is ${typeof mod[name]}, expected function`);
      }
    }
  } catch (err) {
    failed++;
    console.log(`  ✗ ${file} failed to import: ${err.message.split('\n')[0]}`);
  }
}

// ── Summary ──────────────────────────────────────────────────────────

console.log(`\n${'='.repeat(50)}`);
console.log(`${passed} passed, ${failed} failed`);
if (failed > 0) process.exit(1);
