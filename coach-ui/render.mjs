#!/usr/bin/env node
// @ts-check
// Build the session page for one day, straight from the log files.
//
//   node coach-ui/render.mjs 2026-12-08 [athlete] [out.html]
//   (or, from the repo root:  npm run session -- 2026-12-08)
//
// Writes one self-contained HTML file (React app, styles and that day's data all
// inlined) to coach-ui/build/<date>.html. Installs dependencies on first run.
import { existsSync, mkdirSync, renameSync, rmSync, statSync } from "node:fs";
import { execSync } from "node:child_process";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const [, , date, athlete, output] = process.argv;

if (!/^\d{4}-\d{2}-\d{2}$/.test(date || "")) {
  console.error("Usage: node coach-ui/render.mjs YYYY-MM-DD [athlete] [out.html]");
  process.exit(1);
}

// Dependencies live in the repo root's node_modules (npm workspace). Install them on the
// first run, and again whenever package-lock.json is newer than the last install
// (npm records each install in node_modules/.package-lock.json).
const repo = join(here, "..");
const lock = join(repo, "package-lock.json");
const installed = join(repo, "node_modules", ".package-lock.json");
if (!existsSync(installed) || statSync(lock).mtimeMs > statSync(installed).mtimeMs) {
  console.error(existsSync(installed) ? "Dependencies changed; reinstalling..." : "Installing dependencies (first run only)...");
  try {
    execSync("npm ci --no-audit --no-fund --loglevel=error", { cwd: repo, stdio: "inherit" });
  } catch {
    console.error(
      "Couldn't install dependencies with `npm ci`. It needs npm and access to the npm registry " +
        "(registry.npmjs.org). Fix that, or run `npm install` in the repo root, then try again.",
    );
    process.exit(1);
  }
}

// Always a production build, even when called from a test runner (NODE_ENV=test).
process.env.NODE_ENV = "production";
process.env.COACH_DATE = date;
if (athlete) process.env.COACH_ATHLETE = athlete;

const { build } = await import("vite");
const tmp = join(here, "build", `.vite-${date}`);
try {
  await build({ mode: "production", root: here, configFile: join(here, "vite.config.ts"), logLevel: "error", build: { outDir: tmp } });
} catch (e) {
  rmSync(tmp, { recursive: true, force: true });
  console.error(e instanceof Error ? e.message : e);
  process.exit(1);
}

const out = output ? resolve(output) : join(here, "build", `${date}.html`);
mkdirSync(dirname(out), { recursive: true });
renameSync(join(tmp, "index.html"), out);
rmSync(tmp, { recursive: true, force: true });
console.log(`wrote ${out}`);
