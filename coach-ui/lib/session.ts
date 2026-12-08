// Turn parsed logs into the data one session page shows.
// Pure functions: no file or network access. Data comes from a TrainingStore (lib/store/).
import type { ExerciseNames, LogSet, Logs, SessionData, SessionRow, SetGoal } from "./types";

const fmt = ({ kg, reps }: LogSet): string => `${kg} × ${reps}`;
const noon = (d: string): Date => new Date(`${d}T12:00:00`);
const shortDate = (d: string): string => noon(d).toLocaleDateString("en-GB", { day: "numeric", month: "short" });
const longDate = (d: string): string => noon(d).toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" });

/** A planned set as the page shows it. AMRAP sets read "max"; set 3 also gets its rest note. */
function goal({ kg, reps }: LogSet, index: number): SetGoal {
  if (!/amrap|max/i.test(reps)) return { kg, reps };
  return index === 2 ? { kg, reps: "max", note: "30 s rest" } : { kg, reps: "max" };
}

/** The last earlier day on which this exercise has logged sets. */
function previous(logs: Logs, date: string, exercise: string): { date: string; sets: LogSet[] } | null {
  const earlier = Object.keys(logs).filter((d) => d < date).sort().reverse();
  for (const d of earlier) {
    const line = logs[d]?.actual.find((l) => l.exercise === exercise && l.sets.length > 0);
    if (line) return { date: d, sets: line.sets };
  }
  return null;
}

/**
 * The session page's data for one day.
 * @param logs       from TrainingStore.readLogs
 * @param exercises  from TrainingStore.readExerciseNames
 * @param date       YYYY-MM-DD; that day's log must have a "## Plan"
 */
export function buildSession(logs: Logs, exercises: ExerciseNames, date: string): SessionData {
  const log = logs[date];
  if (!log) throw new Error(`no log file for ${date}; plan the session first`);
  if (!log.plan.length) throw new Error(`${date} has no "## Plan" lines`);
  const done = new Map(log.actual.map((l) => [l.exercise, l.sets.map(fmt)]));

  const rows = log.plan.map(({ exercise, sets }): SessionRow => {
    const shown = exercises[exercise];
    if (!shown) throw new Error(`"${exercise}" is not in coach-ui/exercises.json`);
    const last = previous(logs, date, exercise);
    return {
      id: exercise,
      name: shown.name,
      kit: shown.kit || "",
      side: shown.side || "",
      previous: last ? last.sets.map(fmt) : [],
      previousDate: last ? shortDate(last.date) : "",
      goals: sets.slice(0, 3).map(goal),
      did: done.get(exercise) ?? null,
    };
  });

  return { date, title: log.session, longDate: longDate(date), rows };
}

/** Every day that has a plan, oldest first. */
export function plannedDates(logs: Logs): string[] {
  return Object.keys(logs).filter((d) => (logs[d]?.plan.length ?? 0) > 0).sort();
}
