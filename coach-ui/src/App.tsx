import { useEffect, useMemo } from "react";
import { FluentProvider, Spinner, makeStaticStyles, makeStyles, tokens } from "@fluentui/react-components";
import { sessionTheme } from "./theme";
import useDarkMode from "./useDarkMode";
import Header from "./components/Header";
import SessionSheet from "./components/SessionSheet";
import Rules from "./components/Rules";
import Credit from "./components/Credit";
import DevDates from "./components/DevDates";
import { useSession, useSessionIndex } from "./data/hooks";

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

/** ?date=YYYY-MM-DD picks a day in the dev server; a built page holds just one day. */
const requestedDate = new URLSearchParams(location.search).get("date");

export default function App() {
  useGlobalStyles();
  const s = useStyles();
  const dark = useDarkMode();

  const index = useSessionIndex();
  const date = requestedDate ?? index.data?.initialDate ?? null;
  const { data: session, error, isPending } = useSession(date);
  const dates = index.data?.dates ?? [];

  const theme = useMemo(() => sessionTheme(session?.title, dark), [session?.title, dark]);
  const background = theme.colorNeutralBackground3;

  useEffect(() => {
    document.documentElement.style.background = background;
    if (session) document.title = `${session.title} session`;
  }, [session, background]);

  // Set 3 is only for presses and pulldowns: drop its column and rule card when no exercise has one.
  const setCount = session?.rows.some((r) => r.goals.length > 2) ? 3 : 2;

  const problem =
    index.error?.message ??
    error?.message ??
    (index.isSuccess && !date ? "No planned sessions yet." : null);

  return (
    <FluentProvider theme={theme} className={s.page}>
      {session ? (
        <>
          <Header title={session.title} date={session.longDate} />
          <main className={s.main}>
            <div className={s.wrap}>
              <SessionSheet rows={session.rows} setCount={setCount} />
              <Rules setCount={setCount} />
              <p className={s.foot}>Weights in kg. Cables use the stack value; "Iso" means one arm at a time; an L/R pill means report each arm.</p>
              <Credit />
              {import.meta.env.DEV && <DevDates dates={dates} current={date} />}
            </div>
          </main>
        </>
      ) : (
        <main className={s.empty}>
          {problem ? <p>{problem}</p> : isPending && <Spinner size="small" label="Loading session" />}
          {import.meta.env.DEV && <DevDates dates={dates} current={date} />}
        </main>
      )}
    </FluentProvider>
  );
}
