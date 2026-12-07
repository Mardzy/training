#!/usr/bin/env node
// Build the session page for one day, straight from the log files.
//   node coach-ui/render.mjs 2026-12-08 [athlete] [out.html]
// Goals come from that day's "## Plan" and "Did" from its "## Actual" (filled
// in as each exercise is reported); "Previous" is the last time each exercise
// was logged, read through the coach plugin's stats.mjs.
import { readFileSync, writeFileSync, readdirSync, existsSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { dirname, join } from "node:path";
import { homedir } from "node:os";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, "..");
const read = (p) => readFileSync(p, "utf8");

const [, , date, athleteArg, output] = process.argv;
if (!/^\d{4}-\d{2}-\d{2}$/.test(date || "")) {
  console.error("Usage: node coach-ui/render.mjs YYYY-MM-DD [athlete] [out.html]");
  process.exit(1);
}
const athlete = athleteArg || JSON.parse(read(join(root, ".coach.json"))).default_athlete;

// --- the day's log file: session name and planned sets ---
const logPath = join(root, "athletes", athlete, "log", `${date}.md`);
if (!existsSync(logPath)) throw new Error(`no log file for ${date}; plan the session first`);
const log = read(logPath);
const session = (log.match(/^session:\s*(.+)$/m) || [])[1]?.trim() || "Session";
const section = (name) => (log.split(new RegExp(`^## ${name}\\s*$`, "m"))[1] || "").split(/^## /m)[0];

// "- Exercise: 85 x 9+, 70 x 10, 70 x AMRAP after 30 s — note" -> { ex, sets: [[kg, reps], ...] }
const SET = /(\d+(?:\.\d+)?)\s*[x×]\s*(\d+\+?|amrap|max)/gi;
const lines = (name) => section(name).split("\n")
  .map((l) => l.match(/^-\s*([^:]+):\s*(.+)$/)).filter(Boolean)
  .map(([, ex, rest]) => ({ ex: ex.trim(), sets: [...rest.split(/\s+[—–]\s+/)[0].matchAll(SET)].map(([, kg, reps]) => [Number(kg), reps]) }));

const planned = lines("Plan").map(({ ex, sets }) => ({
  ex,
  sets: sets.map(([kg, reps], i) => (/amrap|max/i.test(reps) ? [kg, "max", ...(i === 2 ? ["30\u00a0s rest"] : [])] : [kg, reps])),
}));
// Reported so far today (filled in exercise by exercise during the workout).
const done = Object.fromEntries(lines("Actual").map(({ ex, sets }) => [ex, sets.map(([kg, reps]) => `${kg} × ${reps}`)]));
if (!planned.length) throw new Error(`${date} has no "## Plan" lines`);

// --- every logged set, parsed by the coach plugin ---
function findStats() {
  if (process.env.COACH_STATS) return process.env.COACH_STATS;
  const walk = (dir, depth) => {
    if (depth > 6 || !existsSync(dir)) return null;
    for (const e of readdirSync(dir, { withFileTypes: true })) {
      if (!e.isDirectory()) continue;
      const p = join(dir, e.name);
      if (e.name === "scripts" && existsSync(join(p, "stats.mjs")) && existsSync(join(dir, "skills", "plan"))) return join(p, "stats.mjs");
      const hit = walk(p, depth + 1);
      if (hit) return hit;
    }
    return null;
  };
  const hit = walk(join(homedir(), ".claude", "plugins"), 0);
  if (!hit) throw new Error("coach plugin's stats.mjs not found; set COACH_STATS to its path");
  return hit;
}
const sets = JSON.parse(execFileSync("node", [findStats(), "export", "sets", "--athlete", athlete, "--json"], { cwd: root, encoding: "utf8" }));

const fmtSets = (rows) => rows.sort((a, b) => a.set - b.set).map((s) => `${s.load} × ${s.reps}`);
const shortDate = (d) => new Date(`${d}T12:00:00`).toLocaleDateString("en-GB", { day: "numeric", month: "short" });
const longDate = (d) => new Date(`${d}T12:00:00`).toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" });

const display = JSON.parse(read(join(here, "exercises.json")));
const rows = planned.map(({ ex, sets: goal }) => {
  const d = display[ex];
  if (!d) throw new Error(`"${ex}" is not in coach-ui/exercises.json`);
  const mine = sets.filter((s) => s.exercise === ex);
  const lastDate = mine.map((s) => s.date).filter((x) => x < date).sort().pop();
  return {
    ex: d.name, kit: d.kit, side: d.side,
    prev: lastDate ? fmtSets(mine.filter((s) => s.date === lastDate)) : [],
    when: lastDate ? shortDate(lastDate) : "",
    sets: goal,
    got: done[ex] || null,
  };
});

// --- fill the template ---
const marker = /\/\*SESSION\*\/\{[^\n]*?\};/;
const template = read(join(here, "template.html"));
if (!marker.test(template)) throw new Error("template.html has no /*SESSION*/ marker");
const json = JSON.stringify({ title: session, date: longDate(date), rows }).replace(/</g, "\\u003c");
const out = output || join(here, "build", `${date}.html`);
writeFileSync(out, template.replace(marker, () => `/*SESSION*/${json};`));
console.log(`wrote ${out}`);
