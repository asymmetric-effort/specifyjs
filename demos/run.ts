#!/usr/bin/env bun
// (c) 2025-2026 Asymmetric Effort, LLC. MIT LICENSE
// SPDX-License-Identifier: MIT

/**
 * Launch a SpecifyJS demo project.
 *
 * Usage:
 *   bun demos/run.ts <project>       # Build and start a demo
 *   bun demos/run.ts <project> -d    # Start detached
 *   bun demos/run.ts --stop-all      # Stop all running demos
 *   bun demos/run.ts --list          # List available demos
 */

import { execSync } from "child_process";
import { existsSync, readdirSync } from "fs";
import { resolve, dirname, basename } from "path";

const scriptDir = dirname(new URL(import.meta.url).pathname);

function run(cmd: string, cwd?: string): void {
  execSync(cmd, { cwd, stdio: "inherit" });
}

try {
  execSync("docker info", { stdio: "ignore" });
} catch {
  console.error("Error: Docker daemon is not running.");
  process.exit(1);
}

try {
  execSync("docker compose version", { stdio: "ignore" });
} catch {
  console.error("Error: Docker Compose is not installed.");
  console.error("Install: https://docs.docker.com/compose/install/");
  process.exit(1);
}

function listDemos(): string[] {
  const entries = readdirSync(scriptDir, { withFileTypes: true });
  return entries
    .filter(
      (e) =>
        e.isDirectory() &&
        existsSync(resolve(scriptDir, e.name, "docker-compose.yml")),
    )
    .map((e) => e.name);
}

const arg = process.argv[2] ?? "";

switch (arg) {
  case "--list":
  case "-l":
    console.log("Available demos:");
    for (const name of listDemos()) {
      console.log(`  ${name}`);
    }
    break;
  case "--stop-all": {
    console.log("Stopping all demos...");
    for (const name of listDemos()) {
      const compose = resolve(scriptDir, name, "docker-compose.yml");
      try {
        const ps = execSync(`docker compose -f "${compose}" ps -q`, {
          encoding: "utf-8",
        }).trim();
        if (ps) {
          console.log(`  Stopping ${name}...`);
          run(`docker compose -f "${compose}" down`);
        }
      } catch {
        // not running
      }
    }
    console.log("Done.");
    break;
  }
  case "":
    console.log("Usage: bun demos/run.ts <project>");
    console.log("Run 'bun demos/run.ts --list' to see available demos.");
    process.exit(1);
    break;
  default: {
    const projectDir = resolve(scriptDir, arg);
    if (!existsSync(resolve(projectDir, "docker-compose.yml"))) {
      console.error(`Error: No demo found at demos/${arg}/`);
      console.error("Run 'bun demos/run.ts --list' to see available demos.");
      process.exit(1);
    }
    const extra = process.argv.slice(3).join(" ");
    console.log(`=== Starting demo: ${arg} ===`);
    run(`docker compose up --build ${extra}`, projectDir);
    break;
  }
}
