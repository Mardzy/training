import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, test } from "vitest";
import { handleApiRequest, readData, sessionIndex } from "../lib/api.ts";
import { applyAliases, parseAliases, parseLog, parseSets } from "../lib/parse-log.ts";
import { buildSession } from "../lib/session.ts";
import { createFileStore } from "../lib/store/file-store.ts";
import type { TrainingStore } from "../lib/store/types.ts";
import type { ExerciseNames, ParsedLog } from "../lib/types.ts";

const log = (session: string, body: string, status = "done"): ParsedLog =>
  parseLog(`---\nsession: ${session}\nstatus: ${status}\n---\n\n${body}`);
const sets = (text: string) => parseSets(text).map(({ load, reps }) => `${load}x${reps}`);

const exercises: ExerciseNames = {
  "Underhand Lat Pulldown": { name: "Underhand Lat Pulldown", kit: "Technogym", side: "" },
  "Hand-Height Bayesian Curl": { name: "Bayesian Curl", kit: "D handle", side: "L/R" },
};

describe("parsing", () => {
  test("plan and actual lines", () => {
    const l = log("Pull A", "## Plan\n- Underhand Lat Pulldown: 85 x 9+, 70 x 10, 70 x AMRAP after 30 s (baseline)\n\n## Actual\n- Underhand Lat Pulldown: 85x9\n", "planned");
    expect(l).toMatchObject({ session: "Pull A", status: "planned" });
    expect(l.plan[0]?.sets).toEqual([{ load: "85", reps: "9+" }, { load: "70", reps: "10" }, { load: "70", reps: "AMRAP" }]);
    expect(l.actual[0]?.sets).toEqual([{ load: "85", reps: "9" }]);
  });

  test("Windows line endings", () => {
    const l = parseLog("---\r\nsession: Push A\r\n---\r\n## Plan\r\n- Underhand Lat Pulldown: 80 x 8\r\n");
    expect(l.session).toBe("Push A");
    expect(l.plan[0]?.sets).toEqual([{ load: "80", reps: "8" }]);
  });

  test.each([
    ["80x10x3", ["80x10", "80x10", "80x10"]],
    ["BW+10x8, BW x 12", ["BW+10x8", "BWx12"]],
    ["80х8, 70*9, 60×10", ["80x8", "70x9", "60x10"]],
    ["80x8 -- prev 90x5", ["80x8"]],
    ["80x8 - was 90x5", ["80x8"]],
    ["80x8 — per side, 10 x 20 kg", ["80x8"]],
    ["12.5x9, 10.2x12", ["12.5x9", "10.2x12"]],
  ])("sets in %s", (text, expected) => {
    expect(sets(text)).toEqual(expected);
  });

  test("aliases from exercises.md rename exercises", () => {
    const aliases = parseAliases("| Exercise | Aliases | Equipment |\n|---|---|---|\n| Back Squat | squat; squats | barbell |\n");
    const l = applyAliases(log("Legs", "## Actual\n- Squats: 100x5\n- Back Squat: 110x3\n"), aliases);
    expect(l.actual.map((a) => a.exercise)).toEqual(["Back Squat", "Back Squat"]);
  });
});

describe("buildSession", () => {
  const plan = "## Plan\n- Underhand Lat Pulldown: 85 x 9+, 70 x 10, 70 x AMRAP\n- Hand-Height Bayesian Curl: 14.7 x 7+, 12.5 x 9\n";
  const logs = {
    "2026-11-01": log("Pull A", "## Actual\n- Underhand Lat Pulldown: 80x8\n"),
    // Two lines for one exercise (weight changed mid-exercise): both count.
    "2026-11-21": log("Pull A", "## Actual\n- Underhand Lat Pulldown: 85x8\n- Underhand Lat Pulldown: 70x9\n"),
    // An unfinished day is never "Previous".
    "2026-11-25": log("Pull A", "## Actual\n- Underhand Lat Pulldown: 60x3\n", "planned"),
    "2026-12-08": log("Pull A", `${plan}\n## Actual\n- Underhand Lat Pulldown: 85x9\n- Underhand Lat Pulldown: 70x10, 70x6\n`, "planned"),
  };

  test("previous, goals and Did", () => {
    const s = buildSession(logs, exercises, "2026-12-08");
    expect(s).toMatchObject({ title: "Pull A", longDate: "Tuesday 8 December", setCount: 3 });
    const [pulldown, curl] = s.rows;
    expect(pulldown).toMatchObject({
      previous: ["85 × 8", "70 × 9"],
      previousDate: "21 Nov",
      did: ["85 × 9", "70 × 10", "70 × 6"],
    });
    expect(pulldown?.goals[2]).toEqual({ load: "70", reps: "max", note: "30 s rest" });
    expect(curl).toMatchObject({ name: "Bayesian Curl", side: "L/R", previous: [], previousDate: "", did: null });
  });

  test("set 3 shows only when an exercise has one", () => {
    const legs = { "2026-12-09": log("Legs", "## Plan\n- Underhand Lat Pulldown: 80 x 8, 70 x 10\n", "planned") };
    expect(buildSession(legs, exercises, "2026-12-09").setCount).toBe(2);
  });

  test("errors: unknown exercise, no plan, no log", () => {
    const bad = { "2026-12-08": log("Push A", "## Plan\n- Mystery Press: 40 x 8\n") };
    expect(() => buildSession(bad, exercises, "2026-12-08")).toThrow(/"Mystery Press" is not in coach-ui\/exercises.json/);
    expect(() => buildSession(logs, exercises, "2026-11-21")).toThrow(/no "## Plan" lines/);
    expect(() => buildSession(logs, exercises, "2026-12-07")).toThrow(/no log file/);
  });
});

describe("API over any TrainingStore", () => {
  // An in-memory store: the template for a database- or API-backed one.
  const memory: TrainingStore = {
    defaultAthlete: async () => "sam",
    readLogs: async () => ({
      "2026-12-10": log("Push A", "## Plan\n- Underhand Lat Pulldown: 80 x 8\n", "planned"),
      "2026-12-11": log("Push A", "## Plan\n- Mystery Press: 40 x 8\n", "planned"),
    }),
    readExerciseNames: async () => exercises,
  };

  test("GET /sessions opens on the newest day that builds", async () => {
    expect(await handleApiRequest({ store: memory }, "/sessions")).toEqual({
      status: 200,
      body: { dates: ["2026-12-10"], initialDate: "2026-12-10", errors: { "2026-12-11": '"Mystery Press" is not in coach-ui/exercises.json' } },
    });
  });

  test("GET /sessions/:date returns the page data, or 404 with the reason", async () => {
    const ok = await handleApiRequest({ store: memory }, "/sessions/2026-12-10?x=1");
    expect((ok.body as { rows: { name: string }[] }).rows[0]?.name).toBe("Underhand Lat Pulldown");
    expect(await handleApiRequest({ store: memory }, "/sessions/2026-12-12")).toEqual({
      status: 404,
      body: { error: "no log file for 2026-12-12; plan the session first" },
    });
  });
});

describe("the real data", () => {
  const here = (p: string) => fileURLToPath(new URL(p, import.meta.url));
  const store = createFileStore({ root: here("../.."), exercises: here("../exercises.json") });

  test("exercises.json is well-formed and covers every planned exercise; every planned day builds", async () => {
    const [logs, names] = await readData({ store });
    for (const [key, d] of Object.entries(names)) {
      expect(typeof d.name, key).toBe("string");
      expect(typeof d.kit, key).toBe("string");
      expect(["", "L/R"], key).toContain(d.side);
    }
    const planned = Object.values(logs).flatMap((l) => l.plan.map((p) => p.exercise));
    expect(planned.filter((e) => !(e in names))).toEqual([]);
    expect(sessionIndex(logs, names).errors).toEqual({});
  });

  test("render.mjs builds a self-contained page", { timeout: 120_000 }, async () => {
    const [logs, names] = await readData({ store });
    const date = sessionIndex(logs, names).initialDate;
    expect(date).not.toBeNull();
    const dir = mkdtempSync(join(tmpdir(), "coach-ui-"));
    try {
      const out = join(dir, "page.html");
      execFileSync(process.execPath, [here("../render.mjs"), date ?? "", "", out], { stdio: "pipe" });
      const html = readFileSync(out, "utf8");
      expect(html).not.toMatch(/<script[^>]+src=/); // everything inlined
      expect(html).toContain(String(date));
      expect(html.length).toBeLessThan(600_000); // production build
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});
