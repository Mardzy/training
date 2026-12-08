// Data hooks for components. Components call useSessionIndex() / useSession(date)
// and never see where the data comes from.
//
// The hooks return the same shape as TanStack Query's useQuery ({ data, error,
// isPending, isSuccess }), so if the app grows to need caching, retries or
// background refetching, swapping them for TanStack Query changes this file only.
import { createContext, useContext, useEffect, useState } from "react";
import type { EmbeddedData, SessionData, SessionIndex } from "../../lib/types";
import type { SessionSource } from "./source";

export interface DataContextValue {
  source: SessionSource;
  /** A built page's embedded data, used as the first value so nothing loads. */
  initial: EmbeddedData | null;
  /** Bumped when the data changes (dev server); every hook then fetches again. */
  revision: number;
}

export const DataContext = createContext<DataContextValue | null>(null);

function useData(): DataContextValue {
  const value = useContext(DataContext);
  if (!value) throw new Error("wrap the app in <DataProvider>");
  return value;
}

export interface QueryResult<T> {
  data: T | undefined;
  error: Error | null;
  isPending: boolean;
  isSuccess: boolean;
}

/**
 * Run `fetch` for `key` and keep the latest result. `key: null` waits (like
 * TanStack's `enabled: false`). Keeps showing the last data while refetching.
 */
function useQuery<T>(key: string | null, fetch: () => Promise<T>, initialData: T | undefined): QueryResult<T> {
  const { revision } = useData();
  const [state, setState] = useState<{ key: string | null; data: T | undefined; error: Error | null }>({
    key,
    data: initialData,
    error: null,
  });

  useEffect(() => {
    if (key === null) return;
    let current = true;
    fetch().then(
      (data) => current && setState({ key, data, error: null }),
      (e: unknown) => current && setState({ key, data: undefined, error: e instanceof Error ? e : new Error(String(e)) }),
    );
    return () => {
      current = false;
    };
    // `fetch` is derived from `key`, so `key` is the dependency.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, revision]);

  // Data for a different key than asked for is not shown.
  const data = state.key === key ? state.data : initialData;
  const error = state.key === key ? state.error : null;
  return { data, error, isPending: data === undefined && error === null, isSuccess: data !== undefined };
}

/** Which days exist and which one to show first. */
export function useSessionIndex(): QueryResult<SessionIndex> {
  const { source, initial } = useData();
  return useQuery("index", () => source.index(), initial?.index);
}

/** One day's session page data. Waits until a date is known. */
export function useSession(date: string | null): QueryResult<SessionData> {
  const { source, initial } = useData();
  return useQuery(date, () => source.session(date ?? ""), date ? initial?.sessions[date] : undefined);
}
