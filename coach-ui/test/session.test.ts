import { describe, expect, test } from "vitest";
import { parseLog } from "../lib/parse-log";
import { buildSession } from "../lib/session";
import { fileURLToPath } from "node:url";
import { createFileStore } from "../lib/store/file-store";
import type { TrainingStore } from "../lib/store/types";
import { handleApiRequest, readData, sessionIndex } from "../lib/api";
import type { ExerciseNames, ParsedLog } from "../lib/types";

const log = (session: string, body: string): ParsedLog => parseLog(`---\nsession: ${session}\n---\n\n${body}`);

const exercises: ExerciseNames = {
  "Underhand Lat Pulldown": { name: "Underhand Lat Pulldown", kit: "Technogym", side: "" },
  "Hand-Height Bayesian Curl": { name: "Bayesian Curl", kit: "D handle", side: "L/R" },
};

describe("parseLog", () => {
  test("reads plan and actual lines, ignoring notes after a dash", () => {
    const l = log(
      "Pull A",
      `## Plan
- Underhand Lat Pulldown: 85 x 9+, 70 x 10, 70 x AMRAP after 30 s (baseline)
- Hand-Height Bayesian Curl: 14.7 x 7+, 12.5 x 9 — per arm, 99 x 99 is a note

## Actual
- Underhand Lat Pulldown: 85x9, 70×10, 70x6
`,
    );
    expect(l.session).toBe("Pull A");
    expect(l.plan[0]?.sets).toEqual([
      { kg: 85, reps: "9+" },
      { kg: 70, reps: "10" },
      { kg: 70, reps: "AMRAP" },
    ]);
    expect(l.plan[1]?.sets).toEqual([
      { kg: 14.7, reps: "7+" },
      { kg: 12.5, reps: "9" },
    ]);
    expect(l.actual[0]?.sets.map((s) => s.reps)).toEqual(["9", "10", "6"]);
  });
});

describe("buildSession", () => {
  const logs = {
    "2026-11-01": log("Pull A", "## Actual\n- Underhand Lat Pulldown: 80x8\n"),
    "2026-11-21": log("Pull A", "## Actual\n- Underhand Lat Pulldown: 85x8, 70x9\n"),
    "2026-12-08": log(
      "Pull A",
      `## Plan
- Underhand Lat Pulldown: 85 x 9+, 70 x 10, 70 x AMRAP
- Hand-Height Bayesian Curl: 14.7 x 7+, 12.5 x 9

## Actual
- Underhand Lat Pulldown: 85x9, 70x10, 70x6
`,
    ),
  };

  test("builds rows: previous from the last earlier log, goals, done marking", () => {
    const s = buildSession(logs, exercises, "2026-12-08");
    expect(s.title).toBe("Pull A");
    expect(s.longDate).toBe("Tuesday 8 December");
    expect(s.rows).toHaveLength(2);
    const [pulldown, curl] = s.rows;
    expect(pulldown).toMatchObject({
      previous: ["85 × 8", "70 × 9"],
      previousDate: "21 Nov",
      did: ["85 × 9", "70 × 10", "70 × 6"],
    });
    expect(pulldown?.goals[2]).toEqual({ kg: 70, reps: "max", note: "30 s rest" });
    expect(curl).toMatchObject({ name: "Bayesian Curl", side: "L/R", previous: [], previousDate: "", did: null });
  });

  test("an exercise missing from exercises.json stops the build", () => {
    const bad = { "2026-12-08": log("Push A", "## Plan\n- Mystery Press: 40 x 8\n") };
    expect(() => buildSession(bad, exercises, "2026-12-08")).toThrow(/"Mystery Press" is not in coach-ui\/exercises.json/);
  });

  test("a day without a plan, or without a log, is an error", () => {
    expect(() => buildSession(logs, exercises, "2026-11-21")).toThrow(/no "## Plan" lines/);
    expect(() => buildSession(logs, exercises, "2026-12-07")).toThrow(/no log file/);
  });
});

describe("file store (the real data)", () => {
  const here = (p: string) => fileURLToPath(new URL(p, import.meta.url));
  const store = createFileStore({ root: here("../.."), exercises: here("../exercises.json") });

  // Catches a typo in exercises.json or a planned exercise with no display name
  // before it breaks a session page.
  test("exercises.json entries are well-formed and cover every planned exercise", async () => {
    const names = await store.readExerciseNames();
    for (const [key, d] of Object.entries(names)) {
      expect(typeof d.name, key).toBe("string");
      expect(typeof d.kit, key).toBe("string");
      expect(["", "L/R"], key).toContain(d.side);
    }
    const logs = await store.readLogs(await store.defaultAthlete());
    const planned = Object.values(logs).flatMap((l) => l.plan.map((p) => p.exercise));
    expect(planned.filter((e) => !(e in names))).toEqual([]);
  });

  test("every planned day builds", async () => {
    const index = sessionIndex(...(await readData({ store })));
    expect(index.errors).toEqual({});
    expect(index.dates.length).toBeGreaterThan(0);
  });
});

describe("API over any TrainingStore", () => {
  // An in-memory store: the template for a database- or API-backed one.
  const memory: TrainingStore = {
    defaultAthlete: async () => "sam",
    readLogs: async () => ({
      "2026-12-09": log("Push A", "## Plan\n- Mystery Press: 40 x 8\n"),
      "2026-12-10": log("Push A", "## Plan\n- Underhand Lat Pulldown: 80 x 8\n"),
    }),
    readExerciseNames: async () => exercises,
  };

  test("GET /sessions lists the days that build and why the others don't", async () => {
    const res = await handleApiRequest({ store: memory }, "/sessions");
    expect(res).toEqual({
      status: 200,
      body: {
        dates: ["2026-12-10"],
        initialDate: "2026-12-10",
        errors: { "2026-12-09": '"Mystery Press" is not in coach-ui/exercises.json' },
      },
    });
  });

  test("GET /sessions/:date returns the page data, or 404 with the reason", async () => {
    const ok = await handleApiRequest({ store: memory }, "/sessions/2026-12-10?x=1");
    expect(ok.status).toBe(200);
    expect((ok.body as { rows: { name: string }[] }).rows[0]?.name).toBe("Underhand Lat Pulldown");
    const missing = await handleApiRequest({ store: memory }, "/sessions/2026-12-11");
    expect(missing).toEqual({ status: 404, body: { error: "no log file for 2026-12-11; plan the session first" } });
  });
});
