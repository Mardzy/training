import { Link, makeStyles, tokens } from "@fluentui/react-components";

// Dev server only: links to every planned day. Never part of a built page.
const useStyles = makeStyles({
  nav: { display: "flex", flexWrap: "wrap", gap: "12px", marginTop: "18px", fontSize: "13px", color: tokens.colorNeutralForeground3 },
});

export default function DevDates({ dates, current }) {
  const s = useStyles();
  if (!dates.length) return null;
  return (
    <nav className={s.nav} aria-label="Planned sessions (dev only)">
      Dev:
      {dates.map((d) => (
        <Link key={d} href={`?date=${d}`} aria-current={d === current ? "page" : undefined}>{d}</Link>
      ))}
    </nav>
  );
}
