// Where the page gets its data from. Components never call these directly: they use
// the hooks in ./hooks.tsx.
import { API_BASE } from "../../lib/api";
import type { EmbeddedData, ReviewData, SessionData, SessionIndex } from "../../lib/types";

export interface SessionSource {
  index(): Promise<SessionIndex>;
  session(date: string): Promise<SessionData>;
  review(id: string): Promise<ReviewData>;
}

/** A built page: the data is already in the HTML. */
export function embeddedSource(data: EmbeddedData): SessionSource {
  return {
    index: async () => data.index,
    session: async (date) => {
      const s = data.sessions[date];
      if (!s) throw new Error(`No planned session for ${date}.`);
      return s;
    },
    review: async (id) => {
      const r = data.reviews[id];
      if (!r) throw new Error(`No review ${id}.`);
      return r;
    },
  };
}

/** The dev server today, or a real backend later: JSON over HTTP (see lib/api.ts). */
export function httpSource(base: string = API_BASE): SessionSource {
  const get = async <T>(path: string): Promise<T> => {
    const res = await fetch(base + path);
    const body = (await res.json()) as T | { error: string };
    if (!res.ok) throw new Error((body as { error?: string }).error ?? `${res.status} ${res.statusText}`);
    return body as T;
  };
  return {
    index: () => get<SessionIndex>("/sessions"),
    session: (date) => get<SessionData>(`/sessions/${date}`),
    review: (id) => get<ReviewData>(`/reviews/${encodeURIComponent(id)}`),
  };
}
