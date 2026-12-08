// Vite plugin: hands the session data to the React app as `virtual:session`.
//
//   import { sessions, initialDate, errors } from "virtual:session";
//
// Build (render.mjs): only the one day being built, so the page is self-contained.
// Dev server: every planned day, so you can switch with ?date=YYYY-MM-DD; editing a
// log file or exercises.json reloads the page.
import { join, resolve } from "node:path";
import type { Plugin } from "vite";
import { buildSession, defaultAthlete, plannedDates, readExercises, readLogs } from "./session";
import type { SessionData, SessionModule } from "./types";

const ID = "virtual:session";
const RESOLVED = "\0" + ID;

export interface SessionDataOptions {
  /** The data folder (holds .coach.json and athletes/). */
  root: string;
  /** Path to exercises.json. */
  exercises: string;
  /** Defaults to .coach.json's default_athlete. */
  athlete?: string | undefined;
  /** Build only this day (YYYY-MM-DD). */
  date?: string | undefined;
}

export default function sessionData(options: SessionDataOptions): Plugin {
  const root = resolve(options.root);
  const exercises = resolve(options.exercises);
  const athlete = options.athlete || defaultAthlete(root);
  const logDir = join(root, "athletes", athlete, "log");
  const { date } = options;

  const load = (): SessionModule => {
    const logs = readLogs(root, athlete);
    const names = readExercises(exercises);
    if (date) return { sessions: { [date]: buildSession(logs, names, date) }, initialDate: date, errors: {} };
    // Dev: build every planned day; a broken day shows its error instead of stopping the server.
    const sessions: Record<string, SessionData> = {};
    const errors: Record<string, string> = {};
    const dates = plannedDates(logs);
    for (const d of dates) {
      try {
        sessions[d] = buildSession(logs, names, d);
      } catch (e) {
        errors[d] = e instanceof Error ? e.message : String(e);
      }
    }
    return { sessions, initialDate: dates.at(-1) ?? null, errors };
  };

  return {
    name: "coach-session-data",
    resolveId: (id) => (id === ID ? RESOLVED : null),
    load(id) {
      if (id !== RESOLVED) return null;
      return Object.entries(load())
        .map(([key, value]) => `export const ${key} = ${JSON.stringify(value)};`)
        .join("\n");
    },
    configureServer(server) {
      server.watcher.add([logDir, exercises]);
      const reload = (file: string) => {
        const path = resolve(file);
        if (!path.startsWith(logDir) && path !== exercises) return;
        const mod = server.moduleGraph.getModuleById(RESOLVED);
        if (mod) server.moduleGraph.invalidateModule(mod);
        server.ws.send({ type: "full-reload" });
      };
      for (const event of ["add", "change", "unlink"] as const) server.watcher.on(event, reload);
    },
  };
}
