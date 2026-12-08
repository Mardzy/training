// Vite plugin: hands the session data to the React app as `virtual:session`.
//
//   import { sessions, initialDate, errors } from "virtual:session";
//
// Data comes from a TrainingStore, so the plugin doesn't know or care where it's kept.
// Build (render.mjs): only the one day being built, so the page is self-contained.
// Dev server: every planned day (switch with ?date=YYYY-MM-DD); the page reloads
// when the store reports a change.
import type { Plugin } from "vite";
import { buildSession, plannedDates } from "./session";
import type { TrainingStore } from "./store/types";
import type { SessionData, SessionModule } from "./types";

const ID = "virtual:session";
const RESOLVED = "\0" + ID;

export interface SessionDataOptions {
  store: TrainingStore;
  /** Defaults to the store's default athlete. */
  athlete?: string | undefined;
  /** Build only this day (YYYY-MM-DD). */
  date?: string | undefined;
}

export async function loadSessions({ store, athlete, date }: SessionDataOptions): Promise<SessionModule> {
  const who = athlete || (await store.defaultAthlete());
  const [logs, names] = await Promise.all([store.readLogs(who), store.readExerciseNames()]);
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
}

export default function sessionData(options: SessionDataOptions): Plugin {
  return {
    name: "coach-session-data",
    resolveId: (id) => (id === ID ? RESOLVED : null),
    async load(id) {
      if (id !== RESOLVED) return null;
      return Object.entries(await loadSessions(options))
        .map(([key, value]) => `export const ${key} = ${JSON.stringify(value)};`)
        .join("\n");
    },
    configureServer(server) {
      const stop = options.store.subscribe?.(() => {
        const mod = server.moduleGraph.getModuleById(RESOLVED);
        if (mod) server.moduleGraph.invalidateModule(mod);
        server.ws.send({ type: "full-reload" });
      });
      if (stop) {
        const close = server.close.bind(server);
        server.close = async () => {
          stop();
          await close();
        };
      }
    },
  };
}
