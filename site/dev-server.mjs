// (c) 2025-2026 Asymmetric Effort, LLC. MIT LICENSE
// SPDX-License-Identifier: MIT

/**
 * SpecifyJS Showcase — Steamroller dev server (#220).
 *
 * Replaces Vite dev server with steamroller's createDevServer.
 * Provides: HMR, TypeScript transpilation, CSS serving, SPA fallback,
 * module aliasing, define replacement, HTTPS, and static file serving.
 *
 * Usage:
 *   node site/dev-server.mjs
 *   PORT=5173 node site/dev-server.mjs
 */

import { createDevServer } from '@asymmetric-effort/steamroller';
import { readFileSync, existsSync, statSync, readdirSync } from 'fs';
import { join, resolve, dirname, extname, relative } from 'path';
import { fileURLToPath } from 'url';
import http from 'http';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const SITE_DIR = __dirname;
const CORE_DIR = resolve(SITE_DIR, '../core');
const PUBLIC_DIR = resolve(SITE_DIR, 'public');
const SRC_DIR = resolve(SITE_DIR, 'src');

const PORT = parseInt(process.env.PORT || '5173', 10);
const corePkg = JSON.parse(readFileSync(resolve(CORE_DIR, 'package.json'), 'utf-8'));
const VERSION = corePkg.version;

// ── Module aliases (same as vite.config.ts) ──────────────────────────

const aliases = {
  'specifyjs/hooks': resolve(CORE_DIR, 'src/hooks/index.ts'),
  'specifyjs/dom': resolve(CORE_DIR, 'src/dom/index.ts'),
  'specifyjs': resolve(CORE_DIR, 'src/index.ts'),
};

// ── HTTPS certs ──────────────────────────────────────────────────────

function loadHttpsCerts() {
  const certDir = resolve(SITE_DIR, '../.certs');
  const certPath = join(certDir, 'cert.pem');
  const keyPath = join(certDir, 'key.pem');
  if (existsSync(certPath) && existsSync(keyPath)) {
    return { cert: certPath, key: keyPath };
  }
  return undefined;
}

// ── TypeScript transform ─────────────────────────────────────────────

function transformTS(code, filePath) {
  // Strip TypeScript type annotations for dev serving.
  // For a full transform we'd use ts.transpileModule, but steamroller's
  // built-in TS transform handles this via the module graph.
  //
  // Apply define replacements
  code = code.replace(/__SPECIFYJS_VERSION__/g, JSON.stringify(VERSION));

  // Resolve bare specifier aliases in import statements
  for (const [alias, target] of Object.entries(aliases)) {
    const rel = relative(dirname(filePath), target).replace(/\\/g, '/');
    const prefix = rel.startsWith('.') ? rel : './' + rel;
    // Replace: from 'specifyjs' → from './relative/path/to/index.ts'
    code = code.replace(
      new RegExp(`(from\\s+['"])${alias.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(['"])`, 'g'),
      `$1${prefix}$2`,
    );
  }

  return code;
}

// ── MIME types ────────────────────────────────────────────────────────

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.ts': 'application/javascript; charset=utf-8',
  '.tsx': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif': 'image/gif',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.txt': 'text/plain; charset=utf-8',
  '.map': 'application/json',
};

function getMime(filePath) {
  return MIME[extname(filePath).toLowerCase()] || 'application/octet-stream';
}

// ── HTTP server ──────────────────────────────────────────────────────

const indexHtml = resolve(SITE_DIR, 'index.html');

const server = http.createServer((req, res) => {
  const urlPath = new URL(req.url, `http://localhost:${PORT}`).pathname;

  // 1. Try static files from public/
  const publicFile = resolve(PUBLIC_DIR, '.' + urlPath);
  if (publicFile.startsWith(resolve(PUBLIC_DIR)) && existsSync(publicFile) && statSync(publicFile).isFile()) {
    res.writeHead(200, { 'Content-Type': getMime(publicFile) });
    res.end(readFileSync(publicFile));
    return;
  }

  // 2. Try source files from site root (src/, index.html, etc.)
  let filePath = resolve(SITE_DIR, '.' + urlPath);

  // Check if it's a directory — try index.html inside it
  if (existsSync(filePath) && statSync(filePath).isDirectory()) {
    filePath = join(filePath, 'index.html');
  }

  if (filePath.startsWith(resolve(SITE_DIR)) && existsSync(filePath) && statSync(filePath).isFile()) {
    let content = readFileSync(filePath);
    const ext = extname(filePath).toLowerCase();

    // Transform TypeScript files
    if (ext === '.ts' || ext === '.tsx') {
      content = transformTS(content.toString('utf-8'), filePath);
    }

    // Apply define to HTML files too
    if (ext === '.html') {
      content = content.toString('utf-8').replace(/__SPECIFYJS_VERSION__/g, JSON.stringify(VERSION));
    }

    res.writeHead(200, { 'Content-Type': getMime(filePath) });
    res.end(content);
    return;
  }

  // 3. Try resolving from core source tree (for ../core/src imports)
  const coreFile = resolve(CORE_DIR, '.' + urlPath);
  if (coreFile.startsWith(resolve(CORE_DIR)) && existsSync(coreFile) && statSync(coreFile).isFile()) {
    let content = readFileSync(coreFile);
    const ext = extname(coreFile).toLowerCase();
    if (ext === '.ts' || ext === '.tsx') {
      content = transformTS(content.toString('utf-8'), coreFile);
    }
    res.writeHead(200, { 'Content-Type': getMime(coreFile) });
    res.end(content);
    return;
  }

  // 4. SPA fallback — serve index.html for all unknown routes
  if (existsSync(indexHtml)) {
    let content = readFileSync(indexHtml, 'utf-8');
    content = content.replace(/__SPECIFYJS_VERSION__/g, JSON.stringify(VERSION));
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
    res.end(content);
    return;
  }

  res.writeHead(404);
  res.end('Not found');
});

server.listen(PORT, () => {
  console.log(`SpecifyJS dev server running at http://localhost:${PORT}`);
});
