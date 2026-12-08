import { useEffect, useMemo } from "react";
import { FluentProvider, makeStaticStyles, makeStyles, tokens } from "@fluentui/react-components";
import { sessionTheme } from "./theme";
import useDarkMode from "./useDarkMode";
import Header from "./components/Header";
import SessionSheet from "./components/SessionSheet";
import Rules from "./components/Rules";
import Credit from "./components/Credit";
import DevDates from "./components/DevDates";
import type { SessionData } from "../lib/types";

const useGlobalStyles = makeStaticStyles({
  "*": { boxSizing: "border-box", minWidth: 0 },
  "html, body": { margin: 0 },
  body: { overflowX: "clip" },
});

const useStyles = makeStyles({
  page: {
    minHeight: "100vh",
    backgroundColor: tokens.colorNeutralBackground3,
    color: tokens.colorNeutralForeground1,
    font: "16px/1.5 Barlow, system-ui, sans-serif",
  },
  main: {
    padding: "0 max(5vw,16px) 48px",
    marginTop: "clamp(-72px,-6vw,-48px)",
  },
  wrap: { maxWidth: "1080px", margin: "0 auto" },
  foot: { marginTop: "18px", marginBottom: 0, fontSize: "13px", color: tokens.colorNeutralForeground3 },
  empty: { padding: "48px max(5vw,16px)" },
});

export interface AppProps {
  /** The day to show; undefined when the day has no plan or failed to build. */
  session: SessionData | undefined;
  /** Dev server only: why the day failed to build. */
  error: string | undefined;
  date: string | null;
  /** Every day available (just one in a built page). */
  dates: string[];
}

export default function App({ session, error, date, dates }: AppProps) {
  useGlobalStyles();
  const s = useStyles();
  const dark = useDarkMode();
  const theme = useMemo(() => sessionTheme(session?.title, dark), [session?.title, dark]);
  const background = theme.colorNeutralBackground3;

  useEffect(() => {
    document.documentElement.style.background = background;
    if (session) document.title = `${session.title} session`;
  }, [session, background]);

  return (
    <FluentProvider theme={theme} className={s.page}>
      {session ? (
        <>
          <Header title={session.title} date={session.longDate} />
          <main className={s.main}>
            <div className={s.wrap}>
              <SessionSheet rows={session.rows} />
              <Rules />
              <p className={s.foot}>Weights in kg. Cables use the stack value; "Iso" means one arm at a time; an L/R pill means report each arm.</p>
              <Credit />
              {import.meta.env.DEV && <DevDates dates={dates} current={date} />}
            </div>
          </main>
        </>
      ) : (
        <main className={s.empty}>
          <p>{error || (date ? `No planned session for ${date}.` : "No planned sessions yet.")}</p>
          {import.meta.env.DEV && <DevDates dates={dates} current={date} />}
        </main>
      )}
    </FluentProvider>
  );
}
