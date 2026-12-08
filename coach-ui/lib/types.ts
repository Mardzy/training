// The data model shared by the build side (lib/) and the page (src/).

/** One logged or planned set: "85 x 9+" → { load: "85", reps: "9+" }. */
export interface LogSet {
  /** Weight in kg ("85", "12.5") or bodyweight ("BW", "BW+10"). */
  load: string;
  /** A number, a number with "+" (beat it), or "AMRAP" / "max". */
  reps: string;
}

/** One "- Exercise: sets — note" line. */
export interface ExerciseLine {
  exercise: string;
  sets: LogSet[];
}

/** Everything the page reads from one log file. */
export interface ParsedLog {
  session: string;
  /** Front-matter `status:` ("planned", "done", ...); null when missing. */
  status: string | null;
  plan: ExerciseLine[];
  actual: ExerciseLine[];
}

/** Logs of one athlete, keyed by date (YYYY-MM-DD). */
export type Logs = Record<string, ParsedLog>;

/** How an exercise is shown on the page (one entry of exercises.json). */
export interface ExerciseDisplay {
  /** The movement, as said in the gym ("Iso Cable Hammer Curl"). */
  name: string;
  /** Equipment line: machine, attachment or grip; "" for none. */
  kit: string;
  /** "L/R" when each arm is reported separately, otherwise "". */
  side: "" | "L/R";
}

/** exercises.json: display names keyed by the name used in the logs. */
export type ExerciseNames = Record<string, ExerciseDisplay>;

/** Today's goal for one set. */
export interface SetGoal {
  load: string;
  reps: string;
  /** Small grey line under the set, e.g. "30 s rest". */
  note?: string;
}

/** One exercise row on the page. */
export interface SessionRow {
  /** The log name; stable React key. */
  id: string;
  name: string;
  kit: string;
  side: ExerciseDisplay["side"];
  /** Last time's sets, formatted "85 × 8". Empty when never done before. */
  previous: string[];
  /** "21 Nov", or "" when never done before. */
  previousDate: string;
  /** Up to three set goals. */
  goals: SetGoal[];
  /** Sets reported today, formatted "85 × 9"; null until the exercise is reported. */
  did: string[] | null;
}

/** One session page. */
export interface SessionData {
  date: string;
  title: string;
  longDate: string;
  rows: SessionRow[];
  /** 3 when any exercise has a set 3 (presses and pulldowns), otherwise 2. */
  setCount: 2 | 3;
}

/** Which days can be shown. */
export interface SessionIndex {
  /** Every planned day that built, oldest first. */
  dates: string[];
  /** The day shown when none is asked for (the newest). */
  initialDate: string | null;
  /** Planned days that failed to build, with the reason. */
  errors: Record<string, string>;
}

/** Everything a built page needs, embedded in the HTML so it works offline. */
export interface EmbeddedData {
  index: SessionIndex;
  sessions: Record<string, SessionData>;
}
