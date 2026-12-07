#!/usr/bin/env node
// Render a session JSON file into a standalone HTML page.
// Usage: node coach-ui/render.mjs coach-ui/sessions/2026-12-08.json [out.html]
// Default output: same path with .html instead of .json.
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const [, , input, output] = process.argv;
if (!input) {
  console.error("Usage: node coach-ui/render.mjs <session.json> [out.html]");
  process.exit(1);
}
const session = JSON.parse(readFileSync(input, "utf8"));
for (const k of ["title", "date", "rows"]) {
  if (!(k in session)) throw new Error(`session JSON is missing "${k}"`);
}
const here = dirname(fileURLToPath(import.meta.url));
const template = readFileSync(join(here, "template.html"), "utf8");
const marker = /\/\*SESSION\*\/\{[^\n]*?\};/;
if (!marker.test(template)) throw new Error("template.html has no /*SESSION*/ marker");
// Escape "<" so no value can close the <script> tag.
const json = JSON.stringify(session).replace(/</g, "\\u003c");
const html = template.replace(marker, () => `/*SESSION*/${json};`);
const out = output || input.replace(/\.json$/, "") + ".html";
writeFileSync(out, html);
console.log(`wrote ${out}`);
