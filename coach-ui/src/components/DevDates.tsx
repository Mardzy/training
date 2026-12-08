import { Link, makeStyles, tokens } from "@fluentui/react-components";

// Dev server only: links to every planned day and review. Never part of a built page.
const useStyles = makeStyles({
  nav: { display: "flex", flexWrap: "wrap", gap: "12px", marginTop: "18px", fontSize: "13px", color: tokens.colorNeutralForeground3 },
});

export interface DevDatesProps {
  dates: string[];
  reviews: string[];
  /** The date or review id on screen. */
  current: string | null;
}

export default function DevDates({ dates, reviews, current }: DevDatesProps) {
  const s = useStyles();
  if (!dates.length && !reviews.length) return null;
  return (
    <nav className={s.nav} aria-label="Pages (dev only)">
      Dev:
      {dates.map((d) => (
        <Link key={d} href={`?date=${d}`} aria-current={d === current ? "page" : undefined}>{d}</Link>
      ))}
      {reviews.map((r) => (
        <Link key={r} href={`?review=${r}`} aria-current={r === current ? "page" : undefined}>Review {r}</Link>
      ))}
    </nav>
  );
}
