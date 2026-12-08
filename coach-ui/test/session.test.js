import { test } from "node:test";
import assert from "node:assert/strict";
import { parseLog } from "../lib/parse-log.js";
import { buildSession } from "../lib/session.js";

const log = (session, body) => parseLog(`---\nsession: ${session}\n---\n\n${body}`);

const exercises = {
  "Underhand Lat Pulldown": { name: "Underhand Lat Pulldown", kit: "Technogym", side: "" },
  "Hand-Height Bayesian Curl": { name: "Bayesian Curl", kit: "D handle", side: "L/R" },
};

test("parses plan and actual lines, ignoring notes after a dash", () => {
  const l = log("Pull A", `## Plan
- Underhand Lat Pulldown: 85 x 9+, 70 x 10, 70 x AMRAP after 30 s (baseline)
- Hand-Height Bayesian Curl: 14.7 x 7+, 12.5 x 9 — per arm, 99 x 99 is a note

## Actual
- Underhand Lat Pulldown: 85x9, 70×10, 70x6
`);
  assert.equal(l.session, "Pull A");
  assert.deepEqual(l.plan[0].sets, [{ kg: 85, reps: "9+" }, { kg: 70, reps: "10" }, { kg: 70, reps: "AMRAP" }]);
  assert.deepEqual(l.plan[1].sets, [{ kg: 14.7, reps: "7+" }, { kg: 12.5, reps: "9" }]);
  assert.deepEqual(l.actual[0].sets.map((s) => s.reps), ["9", "10", "6"]);
});

test("builds rows: previous from the last earlier log, goals, done marking", () => {
  const logs = {
    "2026-11-01": log("Pull A", "## Actual\n- Underhand Lat Pulldown: 80x8\n"),
    "2026-11-21": log("Pull A", "## Actual\n- Underhand Lat Pulldown: 85x8, 70x9\n"),
    "2026-12-08": log("Pull A", `## Plan
- Underhand Lat Pulldown: 85 x 9+, 70 x 10, 70 x AMRAP
- Hand-Height Bayesian Curl: 14.7 x 7+, 12.5 x 9

## Actual
- Underhand Lat Pulldown: 85x9, 70x10, 70x6
`),
  };
  const s = buildSession(logs, exercises, "2026-12-08");
  assert.equal(s.title, "Pull A");
  assert.equal(s.longDate, "Tuesday 8 December");
  const [pulldown, curl] = s.rows;
  assert.deepEqual(pulldown.previous, ["85 × 8", "70 × 9"]);
  assert.equal(pulldown.previousDate, "21 Nov");
  assert.deepEqual(pulldown.goals[2], { kg: 70, reps: "max", note: "30 s rest" });
  assert.deepEqual(pulldown.did, ["85 × 9", "70 × 10", "70 × 6"]);
  assert.equal(curl.name, "Bayesian Curl");
  assert.deepEqual(curl.previous, []);
  assert.equal(curl.previousDate, "");
  assert.equal(curl.did, null);
});

test("an exercise missing from exercises.json stops the build", () => {
  const logs = { "2026-12-08": log("Push A", "## Plan\n- Mystery Press: 40 x 8\n") };
  assert.throws(() => buildSession(logs, exercises, "2026-12-08"), /"Mystery Press" is not in coach-ui\/exercises.json/);
});

test("a day without a plan is an error", () => {
  const logs = { "2026-12-06": log("Push A", "## Actual\n- Underhand Lat Pulldown: 80x8\n") };
  assert.throws(() => buildSession(logs, exercises, "2026-12-06"), /no "## Plan" lines/);
  assert.throws(() => buildSession(logs, exercises, "2026-12-07"), /no log file/);
});
