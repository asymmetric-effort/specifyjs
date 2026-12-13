#!/usr/bin/env bun
// (c) 2025-2026 Asymmetric Effort, LLC. MIT LICENSE
// SPDX-License-Identifier: MIT

/**
 * Generate self-signed certificates for local HTTPS development.
 * Run once; certs are gitignored and persist in .certs/
 */

import { execSync } from "child_process";
import { existsSync, mkdirSync, copyFileSync } from "fs";
import { resolve, dirname } from "path";

const scriptDir = dirname(new URL(import.meta.url).pathname);
const rootDir = resolve(scriptDir, "..");
const certDir = resolve(rootDir, ".certs");

if (
  existsSync(resolve(certDir, "cert.pem")) &&
  existsSync(resolve(certDir, "key.pem"))
) {
  console.log("Certificates already exist in .certs/");
  console.log("  CA:   .certs/ca.pem");
  console.log("  Cert: .certs/cert.pem");
  console.log("  Key:  .certs/key.pem");
  console.log("Delete .certs/ and re-run to regenerate.");
  process.exit(0);
}

mkdirSync(certDir, { recursive: true });

console.log("Generating certificates with openssl...");
execSync(
  [
    "openssl req -x509 -newkey rsa:2048 -nodes",
    `-keyout "${resolve(certDir, "key.pem")}"`,
    `-out "${resolve(certDir, "cert.pem")}"`,
    "-days 365",
    '-subj "/CN=localhost"',
    '-addext "subjectAltName=DNS:localhost,IP:127.0.0.1,IP:::1"',
  ].join(" "),
  { stdio: "inherit" },
);

copyFileSync(resolve(certDir, "cert.pem"), resolve(certDir, "ca.pem"));

console.log("");
console.log("Done. Certificates are in .certs/");
console.log("To start dev server with HTTPS:");
console.log("  cd site && npm run dev");
