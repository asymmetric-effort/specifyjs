#!/usr/bin/env bun
// (c) 2025-2026 Asymmetric Effort, LLC. MIT LICENSE
// SPDX-License-Identifier: MIT

/**
 * Lint rule: reject shell and Python scripts in the repository.
 *
 * SpecifyJS uses a TypeScript-only toolchain. Shell and Python scripts
 * fragment the developer experience. All automation must be in TypeScript.
 *
 * Exits 0 if clean, 1 if forbidden scripts are found.
 */

import { execSync } from "child_process";

const FORBIDDEN_EXTENSIONS = [".sh", ".bash", ".py", ".pyw"];

const IGNORE_DIRS = ["node_modules", ".git", ".certs", "dist", "coverage"];

// Use git ls-files to only check tracked files
let files: string[];
try {
  const output = execSync("git ls-files", { encoding: "utf-8" });
  files = output.trim().split("\n").filter(Boolean);
} catch {
  // Fallback: not in a git repo, skip
  console.log("Not in a git repository, skipping script check.");
  process.exit(0);
}

const violations: string[] = [];

for (const file of files) {
  // Skip ignored directories
  if (IGNORE_DIRS.some((dir) => file.startsWith(dir + "/"))) continue;

  // Check extension
  const lower = file.toLowerCase();
  for (const ext of FORBIDDEN_EXTENSIONS) {
    if (lower.endsWith(ext)) {
      violations.push(file);
      break;
    }
  }
}

if (violations.length > 0) {
  console.error(
    "ERROR: Shell/Python scripts are not allowed in this repository.",
  );
  console.error(
    "SpecifyJS uses a TypeScript-only toolchain. Use bun + TypeScript instead.\n",
  );
  for (const v of violations) {
    console.error(`  ✗ ${v}`);
  }
  console.error(
    "\nRefactor these to .ts files runnable with bun. See scripts/*.ts for examples.",
  );
  process.exit(1);
} else {
  console.log("  ✓ no shell/python scripts found");
}
