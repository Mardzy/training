// Parse one coach log file (athletes/<id>/log/YYYY-MM-DD.md).
// Pure functions, no file access, so they are easy to test.
//
// A log looks like:
//   ---
//   session: Pull A
//   ---
//   ## Plan
//   - Underhand Lat Pulldown: 85 x 9+, 70 x 10, 70 x AMRAP after 30 s
//   ## Actual
//   - Underhand Lat Pulldown: 85x9, 70x10, 70x6 — text after a dash is a note

/** One set inside a line: "85 x 9+", "70x10", "70 × AMRAP", "70 x max". */
const SET = /(\d+(?:\.\d+)?)\s*[x×]\s*(\d+\+?|amrap|max)/gi;

/** Text after " — " (or " – ") is a note and never holds sets. */
const NOTE = /\s+[—–]\s+/;

/** The `session:` field from the front matter, e.g. "Pull A". */
export function sessionName(markdown) {
  return markdown.match(/^session:\s*(.+)$/m)?.[1].trim() || "Session";
}

/** The text under a "## Name" heading, up to the next heading. */
export function section(markdown, name) {
  const after = markdown.split(new RegExp(`^## ${name}\\s*$`, "m"))[1] ?? "";
  return after.split(/^## /m)[0];
}

/**
 * The exercise lines of one section.
 * @returns {{ exercise: string, sets: { kg: number, reps: string }[] }[]}
 */
export function exerciseLines(markdown, name) {
  return section(markdown, name)
    .split("\n")
    .map((line) => line.match(/^-\s*([^:]+):\s*(.+)$/))
    .filter(Boolean)
    .map(([, exercise, rest]) => ({
      exercise: exercise.trim(),
      sets: [...rest.split(NOTE)[0].matchAll(SET)].map(([, kg, reps]) => ({ kg: Number(kg), reps })),
    }));
}

/** Everything the page needs from one log file. */
export function parseLog(markdown) {
  return {
    session: sessionName(markdown),
    plan: exerciseLines(markdown, "Plan"),
    actual: exerciseLines(markdown, "Actual"),
  };
}
