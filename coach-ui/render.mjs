#!/usr/bin/env node
// Build a session page: template.html (design) + exercises.json (how each
// exercise is shown) + a session JSON (today's numbers).
// Usage: node coach-ui/render.mjs coach-ui/sessions/2026-12-08.json [out.html]
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const read = (p) => readFileSync(p, "utf8");

const [, , input, output] = process.argv;
if (!input) {
  console.error("Usage: node coach-ui/render.mjs <session.json> [out.html]");
  process.exit(1);
}

const session = JSON.parse(read(input));
const display = JSON.parse(read(join(here, "exercises.json")));

// Swap each log name for its display name, equipment and side.
const rows = session.rows.map((row) => {
  const d = display[row.ex];
  if (!d) throw new Error(`"${row.ex}" is not in coach-ui/exercises.json`);
  return { ...row, ex: d.name, kit: d.kit, side: d.side };
});

const marker = /\/\*SESSION\*\/\{[^\n]*?\};/;
const template = read(join(here, "template.html"));
if (!marker.test(template)) throw new Error("template.html has no /*SESSION*/ marker");

// "<" is escaped so no value can close the <script> tag.
const json = JSON.stringify({ ...session, rows }).replace(/</g, "\\u003c");
const out = output || input.replace(/\.json$/, "") + ".html";
writeFileSync(out, template.replace(marker, () => `/*SESSION*/${json};`));
console.log(`wrote ${out}`);
