// (c) 2025-2026 Asymmetric Effort, LLC. MIT LICENSE
// SPDX-License-Identifier: MIT

import { build } from '@asymmetric-effort/steamroller';
import { execSync } from 'child_process';
import { writeFileSync, readFileSync, readdirSync, renameSync, existsSync } from 'fs';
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
  { input: 'src/components-barrel.ts', name: 'specifyjs-components' },
];

const buildEntry = { input: 'src/build/index.ts', name: 'specifyjs-build' };

// Alias specifyjs package imports back to local source during bundling.
// Components use `from 'specifyjs'` / `from 'specifyjs/hooks'` etc.,
// which steamroller resolves via these aliases so the singleton is shared.
const specifyAlias = {
  'specifyjs': './src/index.ts',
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
  // ── ESM: code-splitting enabled ──────────────────────────────────────
  // Build all standard ESM entries together with splitting: true.
  // This extracts shared internal modules (hook dispatcher, scheduler,
  // reconciler) into common chunks, guaranteeing a single singleton
  // instance when a consumer imports from multiple subpaths.
  // See: https://github.com/asymmetric-effort/specifyjs/issues/58
  const esmEntryPoints = entries.map((e) => e.input);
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
    { from: 'dist/esm/components-barrel.js', to: 'dist/specifyjs-components.esm.js' },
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
    './components-barrel.js': './specifyjs-components.esm.js',
  };

  for (const { from, to } of esmRenames) {
    if (existsSync(from)) {
      let content = readFileSync(from, 'utf-8');
      // Fix chunk import paths to be relative to dist/ instead of dist/esm/
      content = content.replace(/((?:from|import)\s*)"\.\.?\/(?:\.\.\/)*chunks\//g, '$1"./esm/chunks/');
      content = content.replace(/((?:from|import)\s*)'\.\.?\/(?:\.\.\/)*chunks\//g, "$1'./esm/chunks/");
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
    external: ['fs', 'path', 'vite', 'node:fs', 'node:path'],
  });

  // ESM build-tools (separate, not part of splitting since it has externals)
  await build({
    ...sharedOptions,
    entryPoints: [buildEntry.input],
    outfile: `dist/${buildEntry.name}.esm.js`,
    format: 'esm',
    external: ['fs', 'path', 'vite', 'node:fs', 'node:path'],
  });
  console.log(`Built ${entries.length + 1} entry points (ESM with shared chunks + CJS)`);

  // Generate declaration files using tsc
  console.log('Generating declaration files...');
  execSync(
    'npx tsc --emitDeclarationOnly --declaration --outDir dist/types --rootDir src',
    { stdio: 'inherit' },
  );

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
  writeFileSync('dist/specifyjs-components.d.ts', 'export * from "./types/core/src/components-barrel.js";\n');
  writeFileSync('dist/specifyjs-build.d.ts', 'export * from "./types/build/index.js";\n');

  console.log('Done.');
}

buildAll().catch((err) => {
  console.error(err);
  process.exit(1);
});
