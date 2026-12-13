#!/usr/bin/env bun
// (c) 2025-2026 Asymmetric Effort, LLC. MIT LICENSE
// SPDX-License-Identifier: MIT

/**
 * Run GitHub Actions workflows locally using act.
 *
 * Usage:
 *   bun scripts/act-run.ts              # Run all jobs
 *   bun scripts/act-run.ts lint         # Run only the lint job
 *   bun scripts/act-run.ts test         # Run only the test job
 *   bun scripts/act-run.ts build        # Run only the build job
 *   bun scripts/act-run.ts e2e          # Run only the e2e job
 *   bun scripts/act-run.ts --list       # List available jobs
 */

import { execSync } from "child_process";
import { existsSync } from "fs";
import { resolve, dirname } from "path";

const scriptDir = dirname(new URL(import.meta.url).pathname);
const projectDir = resolve(scriptDir, "..");

function run(cmd: string): void {
  execSync(cmd, { cwd: projectDir, stdio: "inherit" });
}

function commandExists(cmd: string): boolean {
  try {
    execSync(`command -v ${cmd}`, { stdio: "ignore" });
    return true;
  } catch {
    return false;
  }
}

if (!commandExists("act")) {
  console.error("Error: act is not installed. Install it with:");
  console.error(
    "  curl -sSL https://github.com/nektos/act/releases/latest/download/act_Linux_x86_64.tar.gz | tar -xz -C ~/bin act",
  );
  process.exit(1);
}

try {
  execSync("docker info", { stdio: "ignore" });
} catch {
  console.error("Error: Docker daemon is not running.");
  process.exit(1);
}

const job = process.argv[2] ?? "";

switch (job) {
  case "--list":
  case "-l":
    console.log("Available jobs in .github/workflows/ci.yml:");
    run("act --list");
    break;
  case "lint":
  case "test":
  case "build":
  case "e2e":
    console.log(`=== Running job: ${job} ===`);
    run(
      `act -j "${job}" --container-architecture linux/amd64 --env ACT=true`,
    );
    break;
  case "":
    console.log("=== Running all CI jobs ===");
    run("act push --container-architecture linux/amd64 --env ACT=true");
    break;
  default:
    console.error(`Unknown job: ${job}`);
    console.error("Available: lint, test, build, e2e, --list");
    process.exit(1);
}
