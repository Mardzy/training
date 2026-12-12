# Session page

A polished, website-style page for one workout: what to lift today, set by set, next to
what you did last time. Claude builds one before each session and marks each exercise done
as you report it. Every number comes from the log files, so nothing is typed twice.

This file is the page's spec. For setup, the code and how to extend it, see
[docs/DEVELOPMENT.md](../docs/DEVELOPMENT.md).

## Build a page

```sh
node coach-ui/render.mjs 2026-12-08       # → coach-ui/build/2026-12-08.html
```

This writes one self-contained HTML file that you can share, open on a phone or publish as
is. It installs dependencies on the first run. During a workout, add each exercise's line to
that day's `## Actual` and run the command again: the page marks the exercise done with what
was lifted.

## Log format

- `## Plan` in a day's log gives today's goals: `- Underhand Lat Pulldown: 85 x 9+, 70 x 10, 70 x AMRAP`.
- `## Actual` gives what was done: `- Underhand Lat Pulldown: 85x9, 70x10, 70x6`. An exercise can
  span several lines (for example when the weight changes); all its sets count.
- Sets can be written `80x8`, `80 × 8`, `80х8` or `80*8`; `80x10x3` is three sets; `BW+10x8` is
  bodyweight plus 10 kg.
- Text after " — ", " – ", " -- " or " - " is a note and is ignored.
- "Previous" is the last earlier day with `status: done` (or no status) that has that exercise
  in `## Actual`. Names are matched through the aliases in the repo's `exercises.md`.
- An AMRAP set shows as "max". As set 3, it also gets "30 s rest".
- A rep range (`10.2 x 10–12`) is for the rep-range work (reverse fly and biceps, double progression). Write
  `? x 12–15` when the weight is found on the day (a new exercise's first session): the page
  shows "× 12–15" with "find the weight" under it.

## exercises.json

How each exercise is named on the page, keyed by its log name:

```json
"Rope Cable Hammer Curl": { "name": "Iso Cable Hammer Curl", "kit": "Rope", "side": "" }
```

`kit` is the equipment line (machine, attachment or grip; empty for none). `side` is `"L/R"`
when each arm is reported separately, otherwise empty. If a log name is missing from
`exercises.json`, the build stops with an error, so nothing is shown under the wrong name.

## Display rules

Every exercise uses the same parts: the name (the movement), then a grey equipment line
(machine, attachment or grip). One-arm-at-a-time work starts its name with **Iso** (Iso Cable
Hammer Curl, Iso Cable Rear Delt Fly), so it never needs a "per side" label. A small grey
**L/R** pill after the equipment means: report each arm separately.

- Columns: Exercise, Previous, Set 1, Set 2, Set 3. No exercise numbers. The Set 3 column and rule card only show when an exercise has a set 3 (presses and pulldowns).
- **Naming:** name the movement the way you'd say it in the gym, and put the attachment or
  machine in `kit`. For example, "Seated Cable Row" with "Wide horseshoe grip", not
  "Wide Horseshoe-Bar Cable Row".
- **Defaults:** drop words that are the default. Pull A's curl is just "Bayesian Curl" (hand
  height is implied), and only the variant says so ("High-to-Low Bayesian Curl" in Pull B). The
  log keeps its own exercise name, so history still links.
- **Header colour by session:** Push A blue, Pull A red, Push B green, Pull B yellow (dark text),
  Legs orange, anything else red. These are set in `src/theme.ts`.
- A **Ranges** rule card shows only when the session has a rep-range exercise: same weight
  every set (biceps: weaker arm first), up a step when every set hits the top of the range.
- Empty cells stay blank. Never write "none" or a dash.
- Weights are in kg: cables as the stack value, Hammer Strength per side, leg press total.
- **On a phone (under 640px)** the page is built to be read between sets, and a whole
  session fits in about one and a half screens:
  - The header shrinks to one line (session and date); it never sits behind the cards. Under
    it: "5 easy warm-up reps · every set to failure" and a count such as "2/6 done".
  - Each exercise is a small table, one line per set: **Set | Last | Today | Did**. "Last"
    carries last time's date in its heading; "Today" is the big number (weight × reps, with
    "30 s rest" under a set 3); "Did" fills in green as sets are reported.
  - **Now:** the first exercise with nothing reported is outlined in the session colour,
    tagged "Now", with larger numbers.
  - **Done** exercises collapse to one line: a green tick, the name and what was lifted
    (`85×10 · 70×9 · 70×5`). Tapping opens the full table.
  - Exercises still to come stay open, in the plain style.
  - The rule cards shrink to one compact line each.
- Light and dark themes both work, following the device. The header keeps its session colour.
- On a wider screen, a reported exercise gets a green edge and "Did 85 × 9" under each set.

# Review page

The result of `/coach:review` as a page in the same design: what the coach saw, every lift
in the period (set 1 the first and the latest time, with a trend), and each proposed change
with its decision.

```sh
node coach-ui/render.mjs review 2026-W50   # → coach-ui/build/review-2026-W50.html
```

After a review, Claude writes `athletes/<id>/reviews/<week>.md` in this shape and builds the page:

```md
---
from: 2026-11-10
to: 2026-12-08
mock: true                      # optional: a dry run, nothing asked or applied
---
## Analysis
Paragraphs, or "- " bullets (Grew / Flat / Watch / Fatigue).

## Proposals
1. [point] Supinated Cuff Pressdown: set 1 at 16.9, set 2 at 14.7
   - Why: set 2 was heavier than set 1.
   - Decision: applied 2026-12-08
2. [structural] ...

## Report
(the stats report, verbatim, in a fenced text block)
```

- The numbers come from the logs (finished days between `from` and `to`); the words come from
  the review file. Names use `exercises.json`; a missing name shows as logged.
- **Trend:** set 1's estimated 1RM (Epley) the latest time against the first; more than 2%
  either way is Up or Down, otherwise Flat. Done once in the period: the trend cell stays blank.
- **Decision badge:** applied or accepted is green, declined or rejected red, undecided grey,
  anything else amber.
- Header: slate. A mock review is titled "Mock review" and says "Dry run: nothing applied".
- No proposals shows "No changes proposed: the programme stays as it is."
