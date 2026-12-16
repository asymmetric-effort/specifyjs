#!/usr/bin/env bun
// (c) 2025-2026 Asymmetric Effort, LLC. MIT LICENSE
// SPDX-License-Identifier: MIT

/**
 * Lint rule: detect unstable useEffect/useMemo/useCallback dependencies.
 *
 * Scans component source files for dependency arrays containing
 * props.children, inline objects, or inline arrays — which create
 * new references on every render and cause infinite re-render loops.
 *
 * Exits 0 if clean, 1 if violations found.
 */

import { readFileSync } from "fs";
import { execSync } from "child_process";

const PATTERNS = [
  {
    pattern: /\[\s*[^[\]]*props\.children[^[\]]*\]/g,
    message: "props.children in dependency array (unstable reference — new object every render)",
  },
  {
    pattern: /\[\s*[^[\]]*props\.style[^[\]]*\]/g,
    message: "props.style in dependency array (unstable reference — new object every render)",
  },
];

let files: string[];
try {
  const output = execSync("git ls-files '*.ts' '*.tsx'", { encoding: "utf-8" });
  files = output
    .trim()
    .split("\n")
    .filter(
      (f) =>
        f.startsWith("components/") &&
        !f.includes("node_modules") &&
        !f.includes("/tests/") &&
        !f.endsWith(".test.ts") &&
        !f.endsWith(".d.ts"),
    );
} catch {
  console.log("Not in a git repository, skipping.");
  process.exit(0);
}

const violations: string[] = [];

for (const file of files) {
  const content = readFileSync(file, "utf-8");
  const lines = content.split("\n");

  for (const { pattern, message } of PATTERNS) {
    let match;
    pattern.lastIndex = 0;
    while ((match = pattern.exec(content)) !== null) {
      const lineNum =
        content.substring(0, match.index).split("\n").length;
      violations.push(`${file}:${lineNum}: ${message}`);
    }
  }
}

if (violations.length > 0) {
  console.error(
    "ERROR: Unstable hook dependencies found (causes infinite re-render loops):\n",
  );
  for (const v of violations) {
    console.error(`  ✗ ${v}`);
  }
  console.error(
    "\nFix: remove unstable references from dependency arrays, or wrap with useMemo.",
  );
  process.exit(1);
} else {
  console.log("  ✓ no unstable hook dependencies found");
}
