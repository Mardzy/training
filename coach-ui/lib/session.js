// Turn the log files into the data one session page shows.
// Runs in Node (at build time, or inside the Vite dev server), never in the browser.
import { readFileSync, readdirSync, existsSync } from "node:fs";
import { join } from "node:path";
import { parseLog } from "./parse-log.js";

const DATE = /^\d{4}-\d{2}-\d{2}$/;

/** The default athlete from the data folder's .coach.json. */
export function defaultAthlete(root) {
  return JSON.parse(readFileSync(join(root, ".coach.json"), "utf8")).default_athlete;
}

/** Every log file of one athlete, parsed, keyed by date. */
export function readLogs(root, athlete) {
  const dir = join(root, "athletes", athlete, "log");
  if (!existsSync(dir)) throw new Error(`no log folder at ${dir}`);
  const logs = {};
  for (const file of readdirSync(dir).sort()) {
    const date = file.replace(/\.md$/, "");
    if (DATE.test(date)) logs[date] = parseLog(readFileSync(join(dir, file), "utf8"));
  }
  return logs;
}

/** Display names from exercises.json, keyed by the name used in the logs. */
export function readExercises(file) {
  return JSON.parse(readFileSync(file, "utf8"));
}

const fmt = ({ kg, reps }) => `${kg} × ${reps}`;
const shortDate = (d) => new Date(`${d}T12:00:00`).toLocaleDateString("en-GB", { day: "numeric", month: "short" });
const longDate = (d) => new Date(`${d}T12:00:00`).toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" });

/** A planned set as the page shows it. AMRAP sets read "max"; set 3 also gets its rest note. */
function goal({ kg, reps }, index) {
  if (!/amrap|max/i.test(reps)) return { kg, reps };
  return index === 2 ? { kg, reps: "max", note: "30 s rest" } : { kg, reps: "max" };
}

/** The last earlier day on which this exercise has logged sets. */
function previous(logs, date, exercise) {
  const earlier = Object.keys(logs).filter((d) => d < date).sort().reverse();
  for (const d of earlier) {
    const line = logs[d].actual.find((l) => l.exercise === exercise && l.sets.length);
    if (line) return { date: d, sets: line.sets };
  }
  return null;
}

/**
 * The session page's data for one day.
 * @param {Record<string, ReturnType<typeof parseLog>>} logs  from readLogs
 * @param {Record<string, {name: string, kit: string, side: string}>} exercises  from readExercises
 * @param {string} date  YYYY-MM-DD; that day's log must have a "## Plan"
 */
export function buildSession(logs, exercises, date) {
  const log = logs[date];
  if (!log) throw new Error(`no log file for ${date}; plan the session first`);
  if (!log.plan.length) throw new Error(`${date} has no "## Plan" lines`);
  const done = Object.fromEntries(log.actual.map((l) => [l.exercise, l.sets.map(fmt)]));

  const rows = log.plan.map(({ exercise, sets }) => {
    const shown = exercises[exercise];
    if (!shown) throw new Error(`"${exercise}" is not in coach-ui/exercises.json`);
    const last = previous(logs, date, exercise);
    return {
      id: exercise,
      name: shown.name,
      kit: shown.kit || "",
      side: shown.side || "",
      previous: last ? last.sets.map(fmt) : [],
      previousDate: last ? shortDate(last.date) : "",
      goals: sets.slice(0, 3).map(goal),
      did: done[exercise] ?? null,
    };
  });

  return { date, title: log.session, longDate: longDate(date), rows };
}

/** Every day that has a plan, newest last. */
export function plannedDates(logs) {
  return Object.keys(logs).filter((d) => logs[d].plan.length).sort();
}
