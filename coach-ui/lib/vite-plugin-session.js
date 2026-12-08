// Vite plugin: hands the session data to the React app as `virtual:session`.
//
//   import { sessions, initialDate } from "virtual:session";
//
// Build (render.mjs): only the one day being built, so the page is self-contained.
// Dev server: every planned day, so you can switch with ?date=YYYY-MM-DD; editing a
// log file or exercises.json reloads the page.
import { join, resolve } from "node:path";
import { buildSession, defaultAthlete, plannedDates, readExercises, readLogs } from "./session.js";

const ID = "virtual:session";
const RESOLVED = "\0" + ID;

/**
 * @param {object} options
 * @param {string} options.root       the data folder (holds .coach.json and athletes/)
 * @param {string} options.exercises  path to exercises.json
 * @param {string} [options.athlete]  defaults to .coach.json's default_athlete
 * @param {string} [options.date]     build only this day (YYYY-MM-DD)
 */
export default function sessionData({ root, exercises, athlete, date }) {
  root = resolve(root);
  const who = athlete || defaultAthlete(root);
  const logDir = join(root, "athletes", who, "log");
  let server;

  const load = () => {
    const logs = readLogs(root, who);
    const names = readExercises(exercises);
    if (date) return { sessions: { [date]: buildSession(logs, names, date) }, initialDate: date, errors: {} };
    // Dev: build every planned day; a broken day shows its error instead of stopping the server.
    const sessions = {};
    const errors = {};
    for (const d of plannedDates(logs)) {
      try { sessions[d] = buildSession(logs, names, d); } catch (e) { errors[d] = e.message; }
    }
    return { sessions, initialDate: plannedDates(logs).at(-1) ?? null, errors };
  };

  return {
    name: "coach-session-data",
    resolveId: (id) => (id === ID ? RESOLVED : null),
    load(id) {
      if (id !== RESOLVED) return null;
      const data = load();
      return Object.entries(data).map(([k, v]) => `export const ${k} = ${JSON.stringify(v)};`).join("\n");
    },
    configureServer(s) {
      server = s;
      s.watcher.add([logDir, exercises]);
      const reload = (file) => {
        if (!resolve(file).startsWith(logDir) && resolve(file) !== resolve(exercises)) return;
        const mod = s.moduleGraph.getModuleById(RESOLVED);
        if (mod) s.moduleGraph.invalidateModule(mod);
        s.ws.send({ type: "full-reload" });
      };
      for (const ev of ["add", "change", "unlink"]) s.watcher.on(ev, reload);
    },
  };
}
