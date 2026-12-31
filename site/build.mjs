// (c) 2025-2026 Asymmetric Effort, LLC. MIT LICENSE
// SPDX-License-Identifier: MIT

/**
 * SpecifyJS Showcase — Steamroller production build (#219).
 *
 * Replaces `vite build` with steamroller's build() API.
 * Produces the same dist/ structure for GitHub Pages deployment.
 *
 * Usage: node site/build.mjs
 */

import { build } from '@asymmetric-effort/steamroller';
import { execSync } from 'child_process';
import {
  readFileSync, writeFileSync, existsSync, mkdirSync, copyFileSync,
  readdirSync, statSync,
} from 'fs';
import { join, resolve, dirname, relative } from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const SITE_DIR = __dirname;
const CORE_DIR = resolve(SITE_DIR, '../core');
const PUBLIC_DIR = resolve(SITE_DIR, 'public');
const DIST_DIR = resolve(SITE_DIR, 'dist');
const SRC_DIR = resolve(SITE_DIR, 'src');

const corePkg = JSON.parse(readFileSync(join(CORE_DIR, 'package.json'), 'utf-8'));
const VERSION = corePkg.version;
const JS_BANNER = '/* (c) 2025-2026 Asymmetric Effort, LLC. MIT LICENSE */';
const CSS_BANNER = '/* (c) 2025-2026 Asymmetric Effort, LLC. MIT LICENSE */';

// ── Aliases ──────────────────────────────────────────────────────────

const aliases = {
  'specifyjs/hooks': resolve(CORE_DIR, 'src/hooks/index.ts'),
  'specifyjs/dom': resolve(CORE_DIR, 'src/dom/index.ts'),
  'specifyjs': resolve(CORE_DIR, 'src/index.ts'),
};

// ── Helper: copy directory recursively ───────────────────────────────

function copyDirSync(src, dest) {
  mkdirSync(dest, { recursive: true });
  for (const entry of readdirSync(src, { withFileTypes: true })) {
    const srcPath = join(src, entry.name);
    const destPath = join(dest, entry.name);
    if (entry.isDirectory()) {
      copyDirSync(srcPath, destPath);
    } else {
      copyFileSync(srcPath, destPath);
    }
  }
}

// ── Build ────────────────────────────────────────────────────────────

async function buildSite() {
  console.log('Building SpecifyJS showcase site with steamroller...');

  // Clean dist
  execSync(`rm -rf "${DIST_DIR}"`);
  mkdirSync(DIST_DIR, { recursive: true });
  mkdirSync(join(DIST_DIR, 'assets'), { recursive: true });

  // 1. Copy public/ to dist/ and regenerate version.txt
  console.log('Copying public assets...');
  if (existsSync(PUBLIC_DIR)) {
    copyDirSync(PUBLIC_DIR, DIST_DIR);
  }
  writeFileSync(join(DIST_DIR, 'version.txt'), `v${VERSION}\n`);

  // 2. Bundle JS
  console.log('Bundling JavaScript...');
  const result = await build({
    entryPoints: [join(SRC_DIR, 'main.ts')],
    outdir: join(DIST_DIR, 'assets'),
    format: 'esm',
    bundle: true,
    minify: true,
    write: true,
    banner: { js: JS_BANNER },
    alias: aliases,
    define: {
      '__SPECIFYJS_VERSION__': JSON.stringify(VERSION),
      'process.env.NODE_ENV': '"production"',
    },
    sourcemap: false,
  });

  if (result.errors.length > 0) {
    console.error('Build errors:');
    for (const e of result.errors) console.error('  ', e.text);
    process.exit(1);
  }

  const jsFiles = result.outputFiles.filter(f => f.path.endsWith('.js'));
  const jsEntry = jsFiles[0];
  const jsFileName = jsEntry ? jsEntry.path.split('/').pop() : 'bundle.js';
  console.log(`  JS: ${jsFiles.length} files, entry: ${jsFileName}`);

  // 3. Bundle CSS
  console.log('Processing CSS...');
  const cssPath = join(SRC_DIR, 'styles.css');
  if (existsSync(cssPath)) {
    let css = readFileSync(cssPath, 'utf-8');
    // Simple CSS minification (remove comments, collapse whitespace)
    css = css.replace(/\/\*[\s\S]*?\*\//g, '');
    css = css.replace(/\s+/g, ' ');
    css = css.replace(/\s*([{}:;,])\s*/g, '$1');
    css = css.replace(/;}/g, '}');
    css = CSS_BANNER + '\n' + css.trim();
    const cssFileName = `index-${Date.now().toString(36)}.css`;
    writeFileSync(join(DIST_DIR, 'assets', cssFileName), css);
    console.log(`  CSS: assets/${cssFileName}`);
  }

  // 4. Generate index.html
  console.log('Generating index.html...');
  let html = readFileSync(join(SITE_DIR, 'index.html'), 'utf-8');

  // Inject version meta tag
  html = html.replace('</head>', `  <meta name="specifyjs-version" content="${VERSION}">\n</head>`);

  // Update script src to point to built bundle
  if (jsFileName) {
    // Replace the dev src with the built bundle path
    html = html.replace(
      /(<script[^>]*src=")[^"]*("[^>]*>)/,
      `$1./assets/${jsFileName}$2`,
    );
  }

  // Update CSS link to point to built stylesheet
  const cssFiles = existsSync(join(DIST_DIR, 'assets'))
    ? readdirSync(join(DIST_DIR, 'assets')).filter(f => f.endsWith('.css'))
    : [];
  if (cssFiles.length > 0) {
    // Replace existing CSS link (from source index.html) with built path
    if (html.includes('stylesheet')) {
      html = html.replace(
        /<link[^>]*rel="stylesheet"[^>]*>/,
        `<link rel="stylesheet" href="./assets/${cssFiles[0]}">`,
      );
    } else {
      html = html.replace('</head>', `  <link rel="stylesheet" href="./assets/${cssFiles[0]}">\n</head>`);
    }
  }

  writeFileSync(join(DIST_DIR, 'index.html'), html);

  // 5. Copy index.html to 404.html (GitHub Pages SPA fallback)
  copyFileSync(join(DIST_DIR, 'index.html'), join(DIST_DIR, '404.html'));

  // 6. Generate SEO files
  console.log('Generating SEO files...');

  // sitemap.xml
  const routes = ['/', '/#/components', '/#/concurrent', '/#/api', '/#/docs', '/#/getting-started'];
  const today = new Date().toISOString().split('T')[0];
  const sitemapUrls = routes.map(r =>
    `  <url><loc>https://specifyjs.asymmetric-effort.com${r}</loc><lastmod>${today}</lastmod></url>`
  );
  const sitemap = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...sitemapUrls,
    '</urlset>',
  ].join('\n');
  writeFileSync(join(DIST_DIR, 'sitemap.xml'), sitemap);

  // robots.txt
  const robots = [
    'User-agent: *',
    'Allow: /',
    '',
    'Sitemap: https://specifyjs.asymmetric-effort.com/sitemap.xml',
  ].join('\n');
  writeFileSync(join(DIST_DIR, 'robots.txt'), robots);

  // 7. Generate noscript content
  console.log('Generating noscript fallback...');
  // The noscript content is already in the Vite-generated index.html via the plugin.
  // For steamroller build, we inject a basic noscript fallback.
  let indexHtml = readFileSync(join(DIST_DIR, 'index.html'), 'utf-8');
  if (!indexHtml.includes('<noscript>')) {
    const noscript = `
    <noscript>
      <div style="max-width:900px;margin:0 auto;padding:20px;font-family:sans-serif">
        <h1>SpecifyJS</h1>
        <p>A declarative TypeScript UI framework built for performance, browser compatibility, and developer simplicity.</p>
        <p>JavaScript is required to run this application. Please enable JavaScript in your browser settings.</p>
        <p><a href="https://github.com/asymmetric-effort/specifyjs">View on GitHub</a></p>
      </div>
    </noscript>`;
    indexHtml = indexHtml.replace('</body>', noscript + '\n</body>');
    writeFileSync(join(DIST_DIR, 'index.html'), indexHtml);
    // Update 404.html too
    copyFileSync(join(DIST_DIR, 'index.html'), join(DIST_DIR, '404.html'));
  }

  console.log('Done.');
}

buildSite().catch(err => {
  console.error(err);
  process.exit(1);
});
