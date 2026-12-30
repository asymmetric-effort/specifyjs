// (c) 2025-2026 Asymmetric Effort, LLC. MIT LICENSE
// SPDX-License-Identifier: MIT

import { build } from '@asymmetric-effort/steamroller';
import { execSync } from 'child_process';
import { writeFileSync, readFileSync, readdirSync, renameSync, existsSync, mkdirSync } from 'fs';
import { join } from 'path';

const banner = '/* (c) 2025-2026 Asymmetric Effort, LLC. MIT LICENSE */';

const entries = [
  { input: 'src/index.ts', name: 'specifyjs' },
  { input: 'src/dom/index.ts', name: 'specifyjs-dom' },
  { input: 'src/server/index.ts', name: 'specifyjs-server' },
  { input: 'src/jsx-runtime.ts', name: 'specifyjs-jsx-runtime' },
  { input: 'src/jsx-dev-runtime.ts', name: 'specifyjs-jsx-dev-runtime' },
  { input: 'src/client/index.ts', name: 'specifyjs-client' },
  { input: 'src/telemetry/index.ts', name: 'specifyjs-telemetry' },
];

// Components barrel built separately — steamroller strips `export *`
// re-exports from barrel files. See #225.
const componentsEntry = { input: 'src/components-barrel.ts', name: 'specifyjs-components' };

const buildEntry = { input: 'src/build/index.ts', name: 'specifyjs-build' };

// Alias specifyjs package imports back to local source during bundling.
// Components use `from 'specifyjs'` / `from 'specifyjs/hooks'` etc.,
// which steamroller resolves via these aliases so the singleton is shared.
const specifyAlias = {
  specifyjs: './src/index.ts',
  'specifyjs/hooks': './src/hooks/index.ts',
  'specifyjs/dom': './src/dom/index.ts',
  'specifyjs/server': './src/server/index.ts',
};

const sharedOptions = {
  bundle: true,
  minify: true,
  sourcemap: false,
  target: 'es2020',
  banner: { js: banner },
  alias: specifyAlias,
  write: true,
  define: {
    'process.env.NODE_ENV': '"production"',
  },
};

/**
 * Post-process .d.ts files to add .js extensions to relative import specifiers.
 * Required for moduleResolution: "nodenext" compatibility (issue #170).
 */
function fixDtsExtensions(dir) {
  let fixed = 0;
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const fullPath = join(dir, entry.name);
    if (entry.isDirectory()) {
      fixed += fixDtsExtensions(fullPath);
    } else if (entry.name.endsWith('.d.ts')) {
      let content = readFileSync(fullPath, 'utf-8');
      const original = content;
      // Add .js to relative specifiers that lack an extension.
      // Matches: from './foo' or from '../bar/baz' (without .js, .d.ts, .json)
      content = content.replace(
        /((?:from|import)\s*['"])(\.[^'"]+?)(?<!\.[jt]s)(?<!\.json)(?<!\.d\.ts)(['"])/g,
        '$1$2.js$3',
      );
      if (content !== original) {
        writeFileSync(fullPath, content);
        fixed++;
      }
    }
  }
  return fixed;
}

async function buildAll() {
  // ── Parse component sources from barrel ────────────────────────────
  const barrelSrc = readFileSync(componentsEntry.input, 'utf-8');
  const reExportPaths = [...barrelSrc.matchAll(/export \* from ['"]([^'"]+)['"]/g)].map(
    (m) => m[1],
  );
  const componentSources = [];
  for (const p of reExportPaths) {
    const resolved = p.startsWith('../../') ? join('..', p.slice(6)) : join('src', p);
    const tsPath = resolved + '.ts';
    const indexPath = join(resolved, 'index.ts');
    const srcFile = existsSync(tsPath) ? tsPath : existsSync(indexPath) ? indexPath : null;
    if (srcFile) componentSources.push(srcFile);
  }

  // ── ESM: core splitting build ────────────────────────────────────────
  // The components barrel is included for chunk extraction but its exports
  // will be stripped by steamroller. Components are built separately below.
  const esmEntryPoints = [...entries.map((e) => e.input), componentsEntry.input];
  await build({
    ...sharedOptions,
    entryPoints: esmEntryPoints,
    outdir: 'dist/esm',
    format: 'esm',
    splitting: true,
    chunkNames: 'chunks/[name]-[hash]',
    external: [],
    // ESM bundles are NOT minified — consumers' bundlers (Vite, webpack)
    // handle minification during their own build. Pre-minifying causes
    // double-minification failures when re-bundled. See #68.
    minify: false,
  });

  // Rename ESM outputs to match the expected filenames in package.json exports.
  // Steamroller preserves relative path structure from entry points:
  //   dist/esm/src/index.js → dist/specifyjs.esm.js
  //   dist/esm/dom/index.js → dist/specifyjs-dom.esm.js
  const esmRenames = [
    { from: 'dist/esm/src/index.js', to: 'dist/specifyjs.esm.js' },
    { from: 'dist/esm/dom/index.js', to: 'dist/specifyjs-dom.esm.js' },
    { from: 'dist/esm/server/index.js', to: 'dist/specifyjs-server.esm.js' },
    { from: 'dist/esm/jsx-runtime.js', to: 'dist/specifyjs-jsx-runtime.esm.js' },
    { from: 'dist/esm/jsx-dev-runtime.js', to: 'dist/specifyjs-jsx-dev-runtime.esm.js' },
    { from: 'dist/esm/client/index.js', to: 'dist/specifyjs-client.esm.js' },
    { from: 'dist/esm/telemetry/index.js', to: 'dist/specifyjs-telemetry.esm.js' },
  ];

  // Map of steamroller output paths to final renamed paths (relative to dist/)
  const entryPathMap = {
    './src/index.js': './specifyjs.esm.js',
    './dom/index.js': './specifyjs-dom.esm.js',
    './server/index.js': './specifyjs-server.esm.js',
    './jsx-runtime.js': './specifyjs-jsx-runtime.esm.js',
    './jsx-dev-runtime.js': './specifyjs-jsx-dev-runtime.esm.js',
    './client/index.js': './specifyjs-client.esm.js',
    './telemetry/index.js': './specifyjs-telemetry.esm.js',
  };

  for (const { from, to } of esmRenames) {
    if (existsSync(from)) {
      let content = readFileSync(from, 'utf-8');
      // Fix chunk import paths to be relative to dist/ instead of dist/esm/
      content = content.replace(
        /((?:from|import)\s*)"\.\.?\/(?:\.\.\/)*chunks\//g,
        '$1"./esm/chunks/',
      );
      content = content.replace(
        /((?:from|import)\s*)'\.\.?\/(?:\.\.\/)*chunks\//g,
        "$1'./esm/chunks/",
      );
      // Fix inter-entry import paths to point to renamed files
      for (const [srcPath, destPath] of Object.entries(entryPathMap)) {
        const escaped = srcPath.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        content = content.replaceAll(`"${srcPath}"`, `"${destPath}"`);
        content = content.replaceAll(`'${srcPath}'`, `'${destPath}'`);
      }
      writeFileSync(to, content);
    }
  }

  // Also rename sourcemaps
  for (const { from, to } of esmRenames) {
    const mapFrom = from + '.map';
    const mapTo = to + '.map';
    if (existsSync(mapFrom)) {
      renameSync(mapFrom, mapTo);
    }
  }

  // ── Components ESM: per-component build (#225, #240) ─────────────────
  // Build each component individually. Mark specifyjs and specifyjs/hooks
  // as external so they resolve to the core's pre-built entries at runtime,
  // ensuring a single hooks/scheduler singleton.
  console.log(`  Components: building ${componentSources.length} entries...`);
  await build({
    ...sharedOptions,
    entryPoints: componentSources,
    outdir: 'dist/comp-esm',
    format: 'esm',
    splitting: true,
    chunkNames: 'shared/[name]-[hash]',
    external: ['specifyjs', 'specifyjs/hooks', 'specifyjs/dom', 'specifyjs/server'],
    minify: false,
  });

  // Rewrite component chunk imports to use core's esm/chunks/ (#240).
  // Map each comp-esm/shared/ chunk to its core equivalent by filename hash.
  {
    const barrelLines = [banner];
    const seen = new Set();

    // Build core chunk lookup by basename
    const coreChunkMap = new Map();
    function indexCoreChunks(dir, prefix) {
      if (!existsSync(dir)) return;
      for (const e of readdirSync(dir, { withFileTypes: true })) {
        const full = join(dir, e.name);
        if (e.isDirectory()) indexCoreChunks(full, prefix + e.name + '/');
        else if (e.name.endsWith('.js')) coreChunkMap.set(e.name, prefix + e.name);
      }
    }
    indexCoreChunks('dist/esm/chunks', '');

    // With externals, component files import from 'specifyjs' and 'specifyjs/hooks'
    // which resolve to the core's pre-built entries. Rewrite these bare specifiers
    // to relative paths that point to the core's dist/ files.
    const compDir = 'dist/comp-esm/src';
    const compFiles = existsSync(compDir)
      ? readdirSync(compDir)
          .filter((f) => f.endsWith('.js'))
          .map((f) => join(compDir, f))
      : [];

    for (const outFile of compFiles) {
      let content = readFileSync(outFile, 'utf-8');

      // Rewrite bare specifiers to relative paths (#240)
      content = content.replaceAll('"specifyjs/hooks"', '"../../specifyjs.esm.js"');
      content = content.replaceAll("'specifyjs/hooks'", "'../../specifyjs.esm.js'");
      content = content.replaceAll('"specifyjs/dom"', '"../../specifyjs-dom.esm.js"');
      content = content.replaceAll("'specifyjs/dom'", "'../../specifyjs-dom.esm.js'");
      content = content.replaceAll('"specifyjs/server"', '"../../specifyjs-server.esm.js"');
      content = content.replaceAll("'specifyjs/server'", "'../../specifyjs-server.esm.js'");
      // specifyjs (must be after specifyjs/hooks to avoid partial match)
      content = content.replace(/(from\s*["'])specifyjs(["'])/g, '$1../../specifyjs.esm.js$2');

      writeFileSync(outFile, content);

      const exportNames = [];
      for (const m of content.matchAll(/export\s*\{\s*([^}]+)\s*\}/g)) {
        for (const n of m[1].split(',')) {
          const name = n
            .trim()
            .split(/\s+as\s+/)
            .pop()
            .trim();
          if (name && !seen.has(name)) {
            seen.add(name);
            exportNames.push(name);
          }
        }
      }
      if (exportNames.length > 0) {
        barrelLines.push(
          `export { ${exportNames.join(', ')} } from './${outFile.replace('dist/', '')}';`,
        );
      }
    }

    // Also rewrite bare specifiers in shared chunks
    if (existsSync('dist/comp-esm/shared')) {
      function rewriteChunks(dir) {
        for (const e of readdirSync(dir, { withFileTypes: true })) {
          const full = join(dir, e.name);
          if (e.isDirectory()) {
            rewriteChunks(full);
            continue;
          }
          if (!e.name.endsWith('.js')) continue;
          let c = readFileSync(full, 'utf-8');
          const orig = c;
          c = c.replaceAll('"specifyjs/hooks"', '"../../specifyjs.esm.js"');
          c = c.replaceAll("'specifyjs/hooks'", "'../../specifyjs.esm.js'");
          c = c.replaceAll('"specifyjs/dom"', '"../../specifyjs-dom.esm.js"');
          c = c.replaceAll("'specifyjs/dom'", "'../../specifyjs-dom.esm.js'");
          c = c.replace(/(from\s*["'])specifyjs(["'])/g, '$1../../specifyjs.esm.js$2');
          if (c !== orig) writeFileSync(full, c);
        }
      }
      rewriteChunks('dist/comp-esm/shared');
    }
    writeFileSync(`dist/${componentsEntry.name}.esm.js`, barrelLines.join('\n') + '\n');
    console.log(`  Components ESM: ${seen.size} exports (chunks unified with core)`);
  }

  // CJS: build each component individually and generate barrel
  {
    console.log('  Components CJS: building...');
    mkdirSync('dist/comp-cjs', { recursive: true });
    for (let i = 0; i < componentSources.length; i++) {
      await build({
        ...sharedOptions,
        entryPoints: [componentSources[i]],
        outfile: `dist/comp-cjs/comp-${i}.js`,
        format: 'cjs',
        external: [],
      });
    }
    const cjsBarrelLines = [banner];
    const seenCjs = new Set();
    for (let i = 0; i < componentSources.length; i++) {
      const cjsFile = `dist/comp-cjs/comp-${i}.js`;
      if (!existsSync(cjsFile)) continue;
      const content = readFileSync(cjsFile, 'utf-8');
      const names = [...content.matchAll(/exports\.(\w+)\s*=/g)]
        .map((m) => m[1])
        .filter((n) => !seenCjs.has(n));
      const unique = [...new Set(names)];
      for (const n of unique) seenCjs.add(n);
      if (unique.length > 0) {
        cjsBarrelLines.push(`const __m${i} = require('./comp-cjs/comp-${i}.js');`);
        for (const n of unique) cjsBarrelLines.push(`exports.${n} = __m${i}.${n};`);
      }
    }
    writeFileSync(`dist/${componentsEntry.name}.cjs.js`, cjsBarrelLines.join('\n') + '\n');
    console.log(`  Components CJS: ${seenCjs.size} exports`);
  }

  // ── CJS: sequential builds (steamroller does not support concurrent builds) ──
  for (const { input, name } of entries) {
    await build({
      ...sharedOptions,
      entryPoints: [input],
      outfile: `dist/${name}.cjs.js`,
      format: 'cjs',
      external: [],
    });
  }

  // Build the build-tools entry (Node.js only, external deps)
  await build({
    ...sharedOptions,
    entryPoints: [buildEntry.input],
    outfile: `dist/${buildEntry.name}.cjs.js`,
    format: 'cjs',
    external: ['fs', 'path', 'node:fs', 'node:path'],
  });

  // ESM build-tools (separate, not part of splitting since it has externals)
  await build({
    ...sharedOptions,
    entryPoints: [buildEntry.input],
    outfile: `dist/${buildEntry.name}.esm.js`,
    format: 'esm',
    external: ['fs', 'path', 'node:fs', 'node:path'],
  });

  // Fix #248: deduplicate ESM imports in build-tools bundle.
  // Steamroller may emit duplicate `import fs from "fs"` when two source
  // files both import the same external module.
  {
    const buildEsmPath = `dist/${buildEntry.name}.esm.js`;
    let buildEsm = readFileSync(buildEsmPath, 'utf-8');
    const seen = new Set();
    buildEsm = buildEsm.replace(/import\s+(\w+)\s+from\s*"([^"]+)";/g, (match, name, mod) => {
      const key = `${name}:${mod}`;
      if (seen.has(key)) return ''; // remove duplicate
      seen.add(key);
      return match;
    });
    writeFileSync(buildEsmPath, buildEsm);
  }
  console.log(`Built ${entries.length + 1} entry points (ESM with shared chunks + CJS)`);

  // Generate declaration files using tsc
  console.log('Generating declaration files...');
  execSync('npx tsc --emitDeclarationOnly --declaration --outDir dist/types --rootDir src', {
    stdio: 'inherit',
  });

  try {
    execSync(
      'npx tsc -p tsconfig.components.json --emitDeclarationOnly --declaration --outDir dist/types --noCheck',
      { stdio: 'inherit' },
    );
  } catch {
    console.warn('Components .d.ts via tsc failed; creating stub re-export.');
  }

  // Fix extensionless relative imports in .d.ts files (issue #170).
  // Under moduleResolution: "nodenext", ESM packages need explicit .js
  // extensions on relative imports in declaration files.
  console.log('Fixing .d.ts relative import extensions...');
  fixDtsExtensions('dist/types');

  // Create bundled .d.ts shims (also need .js extensions)
  writeFileSync('dist/specifyjs.d.ts', 'export * from "./types/index.js";\n');
  writeFileSync('dist/specifyjs-dom.d.ts', 'export * from "./types/dom/index.js";\n');
  writeFileSync('dist/specifyjs-server.d.ts', 'export * from "./types/server/index.js";\n');
  writeFileSync('dist/specifyjs-client.d.ts', 'export * from "./types/client/index.js";\n');
  writeFileSync('dist/specifyjs-telemetry.d.ts', 'export * from "./types/telemetry/index.js";\n');
  writeFileSync(
    'dist/specifyjs-components.d.ts',
    'export * from "./types/core/src/components-barrel.js";\n',
  );
  writeFileSync('dist/specifyjs-build.d.ts', 'export * from "./types/build/index.js";\n');

  console.log('Done.');
}

buildAll().catch((err) => {
  console.error(err);
  process.exit(1);
});
