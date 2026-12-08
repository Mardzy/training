// Where training data comes from. Everything that reads data goes through this
// interface, so the storage can change (markdown files today, a database or an
// API later) without touching the page or the session logic.
import type { ExerciseNames, Logs } from "../types.ts";

export interface TrainingStore {
  /** The athlete shown when none is named. */
  defaultAthlete(): Promise<string>;
  /** Every log of one athlete, parsed, keyed by date (YYYY-MM-DD). */
  readLogs(athlete: string): Promise<Logs>;
  /** How each exercise is shown on the page, keyed by its log name. */
  readExerciseNames(): Promise<ExerciseNames>;
  /**
   * Optional: call `onChange` whenever the data changes, so the dev server can
   * reload the page. Returns a function that stops watching.
   */
  subscribe?(onChange: () => void): () => void;
}
