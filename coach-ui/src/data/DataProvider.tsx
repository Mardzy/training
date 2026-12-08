import { useEffect, useMemo, useState, type ReactNode } from "react";
import { embedded } from "virtual:session";
import { DataContext } from "./queries";
import { embeddedSource, httpSource } from "./source";

/** Fired by the dev server when a log or exercises.json changes (lib/vite-plugin-session.ts). */
const DATA_CHANGED = "coach:data-changed";

/**
 * Gives the app its data: the embedded data in a built page, the JSON API in the
 * dev server (where it also refetches whenever the data changes).
 */
export default function DataProvider({ children }: { children: ReactNode }) {
  const [source] = useState(() => (embedded ? embeddedSource(embedded) : httpSource()));
  const [revision, setRevision] = useState(0);

  useEffect(() => {
    const hot = import.meta.hot;
    if (!hot) return;
    const refetch = () => setRevision((r) => r + 1);
    hot.on(DATA_CHANGED, refetch);
    return () => hot.off(DATA_CHANGED, refetch);
  }, []);

  const value = useMemo(() => ({ source, initial: embedded, revision }), [source, revision]);
  return <DataContext.Provider value={value}>{children}</DataContext.Provider>;
}
