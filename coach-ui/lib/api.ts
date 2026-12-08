// The JSON API the page reads in the dev server. It is the contract a real backend
// would implement later:
//
//   GET /__coach/api/sessions         → SessionIndex
//   GET /__coach/api/sessions/:date   → SessionData, or { error } with 404
//
// Framework-free so it can be tested directly and moved into any server.
import { buildSession, plannedDates } from "./session";
import type { TrainingStore } from "./store/types";
import type { ExerciseNames, Logs, SessionIndex } from "./types";

export const API_BASE = "/__coach/api";

export interface SessionDataOptions {
  store: TrainingStore;
  /** Defaults to the store's default athlete. */
  athlete?: string | undefined;
  /** Build only this day (YYYY-MM-DD): used for the single-file page. */
  date?: string | undefined;
}

export interface ApiResponse {
  status: number;
  body: unknown;
}

/** Read the store once and work out which planned days build. */
export async function loadIndex({ store, athlete }: SessionDataOptions): Promise<{ logs: Logs; names: ExerciseNames; index: SessionIndex }> {
  const who = athlete || (await store.defaultAthlete());
  const [logs, names] = await Promise.all([store.readLogs(who), store.readExerciseNames()]);
  const dates: string[] = [];
  const errors: Record<string, string> = {};
  for (const d of plannedDates(logs)) {
    try {
      buildSession(logs, names, d);
      dates.push(d);
    } catch (e) {
      errors[d] = e instanceof Error ? e.message : String(e);
    }
  }
  return { logs, names, index: { dates, initialDate: plannedDates(logs).at(-1) ?? null, errors } };
}

/** Answer one API request; `path` is relative to API_BASE (may include a query string). */
export async function handleApiRequest(options: SessionDataOptions, path: string): Promise<ApiResponse> {
  const route = path.split("?")[0]?.replace(/\/+$/, "") ?? "";
  try {
    if (route === "/sessions") return { status: 200, body: (await loadIndex(options)).index };
    const date = route.match(/^\/sessions\/(\d{4}-\d{2}-\d{2})$/)?.[1];
    if (date) {
      const { logs, names } = await loadIndex(options);
      try {
        return { status: 200, body: buildSession(logs, names, date) };
      } catch (e) {
        return { status: 404, body: { error: e instanceof Error ? e.message : String(e) } };
      }
    }
    return { status: 404, body: { error: `no such endpoint: ${route}` } };
  } catch (e) {
    return { status: 500, body: { error: e instanceof Error ? e.message : String(e) } };
  }
}
