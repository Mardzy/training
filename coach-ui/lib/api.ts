// The JSON API the page reads in the dev server, and the contract a real backend
// would implement later:
//
//   GET /__coach/api/sessions         → SessionIndex
//   GET /__coach/api/sessions/:date   → SessionData, or { error } with 404
//
// Framework-free so it can be tested directly and moved into any server.
import { buildSession, plannedDates } from "./session.ts";
import type { TrainingStore } from "./store/types.ts";
import type { ExerciseNames, Logs, SessionIndex } from "./types.ts";

export const API_BASE = "/__coach/api";
/** Dev-server event: the data changed, refetch. */
export const DATA_CHANGED = "coach:data-changed";

export interface SessionDataOptions {
  store: TrainingStore;
  /** Defaults to the store's default athlete. */
  athlete?: string | undefined;
  /** Build only this day (YYYY-MM-DD): used for the single-file page. */
  date?: string | undefined;
}

const message = (e: unknown): string => (e instanceof Error ? e.message : String(e));

/** One athlete's logs and the exercise names, from the store. */
export async function readData({ store, athlete }: SessionDataOptions): Promise<[Logs, ExerciseNames]> {
  const who = athlete || (await store.defaultAthlete());
  return Promise.all([store.readLogs(who), store.readExerciseNames()]);
}

/** Which planned days build, and why the others don't. */
export function sessionIndex(logs: Logs, names: ExerciseNames): SessionIndex {
  const index: SessionIndex = { dates: [], initialDate: null, errors: {} };
  for (const d of plannedDates(logs)) {
    try {
      buildSession(logs, names, d);
      index.dates.push(d);
    } catch (e) {
      index.errors[d] = message(e);
    }
  }
  // Open on the newest day that builds.
  index.initialDate = index.dates.at(-1) ?? null;
  return index;
}

/** Answer one API request; `path` is relative to API_BASE (may include a query string). */
export async function handleApiRequest(options: SessionDataOptions, path: string): Promise<{ status: number; body: unknown }> {
  const route = path.split("?")[0]?.replace(/\/+$/, "") ?? "";
  const date = route.match(/^\/sessions\/(\d{4}-\d{2}-\d{2})$/)?.[1];
  if (route !== "/sessions" && !date) return { status: 404, body: { error: `no such endpoint: ${route}` } };
  try {
    const [logs, names] = await readData(options);
    if (!date) return { status: 200, body: sessionIndex(logs, names) };
    try {
      return { status: 200, body: buildSession(logs, names, date) };
    } catch (e) {
      return { status: 404, body: { error: message(e) } };
    }
  } catch (e) {
    return { status: 500, body: { error: message(e) } };
  }
}
