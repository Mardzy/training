// Data for components: wrap the app in <DataProvider>, then call useSessionIndex()
// or useSession(date). Components never see where the data comes from.
//
// The hooks return TanStack Query's useQuery shape ({ data, error, isPending,
// isSuccess }), so switching to TanStack later only changes this file.
import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { embedded } from "virtual:session";
import { DATA_CHANGED } from "../../lib/api";
import type { SessionData, SessionIndex } from "../../lib/types";
import { embeddedSource, httpSource, type SessionSource } from "./source";

interface DataContextValue {
  source: SessionSource;
  /** Bumped when the data changes (dev server); every hook then fetches again. */
  revision: number;
}

const DataContext = createContext<DataContextValue | null>(null);

/** Built page: the embedded data. Dev server: the JSON API, refetched on every data change. */
export function DataProvider({ children }: { children: ReactNode }) {
  const [source] = useState(() => (embedded ? embeddedSource(embedded) : httpSource()));
  const [revision, setRevision] = useState(0);

  useEffect(() => {
    const hot = import.meta.hot;
    if (!hot) return;
    const refetch = () => setRevision((r) => r + 1);
    hot.on(DATA_CHANGED, refetch);
    return () => hot.off(DATA_CHANGED, refetch);
  }, []);

  const value = useMemo(() => ({ source, revision }), [source, revision]);
  return <DataContext.Provider value={value}>{children}</DataContext.Provider>;
}

export interface QueryResult<T> {
  data: T | undefined;
  error: Error | null;
  isPending: boolean;
  isSuccess: boolean;
}

/**
 * Fetch `key` and keep the latest result; `key: null` waits. `initialData` (a built
 * page's embedded data) is shown on the first render, so nothing loads.
 */
function useQuery<T>(key: string | null, fetch: (s: SessionSource) => Promise<T>, initialData: T | undefined): QueryResult<T> {
  const ctx = useContext(DataContext);
  if (!ctx) throw new Error("wrap the app in <DataProvider>");
  const { source, revision } = ctx;
  const [state, setState] = useState<{ key: string | null; data?: T | undefined; error: Error | null }>({ key, data: initialData, error: null });

  useEffect(() => {
    if (key === null) return;
    let current = true;
    fetch(source).then(
      (data) => current && setState({ key, data, error: null }),
      (e: unknown) => current && setState({ key, error: e instanceof Error ? e : new Error(String(e)) }),
    );
    return () => {
      current = false;
    };
    // `fetch` depends only on `key`.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, source, revision]);

  const mine = state.key === key;
  const data = mine ? state.data : initialData;
  const error = mine ? state.error : null;
  return { data, error, isPending: data === undefined && error === null, isSuccess: data !== undefined };
}

/** Which days exist and which one to show first. */
export const useSessionIndex = (): QueryResult<SessionIndex> => useQuery("index", (s) => s.index(), embedded?.index);

/** One day's session page data. Waits until a date is known. */
export const useSession = (date: string | null): QueryResult<SessionData> =>
  useQuery(date, (s) => s.session(date ?? ""), date ? embedded?.sessions[date] : undefined);
