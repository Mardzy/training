# Session page

A polished, website-style page for one workout: what to lift today, set by set,
next to what you did last time. Claude builds one before each session and marks
each exercise done as you report it.

## How it works

Every number comes from the log files; nothing is typed twice.

| File | Job |
|---|---|
| `athletes/<id>/log/<date>.md` | The data. `## Plan` gives today's goals, `## Actual` what was done (filled in exercise by exercise during the workout). Earlier logs give "Previous". |
| `exercises.json` | How each exercise is named on the page: display name, equipment, L/R. One entry per exercise, keyed by its log name. |
| `template.html` | How the page looks. No data in it. |
| `render.mjs` | Joins them into `build/<date>.html` (not committed). Node 18+, no dependencies. |

```sh
node coach-ui/render.mjs 2026-12-08
# wrote coach-ui/build/2026-12-08.html
```

"Previous" is read through the coach plugin's `stats.mjs`, so the logs are parsed in one place. `render.mjs` finds it under `~/.claude/plugins`; set `COACH_STATS=/path/to/stats.mjs` if it can't.

A plan line looks like `- Underhand Lat Pulldown: 85 x 9+, 70 x 10, 70 x AMRAP`; an actual line like `- Underhand Lat Pulldown: 85x9, 70x10, 70x6`. Text after " — " is a note and is ignored on the page.

An `exercises.json` entry:

```json
"Rope Cable Hammer Curl": { "name": "Iso Cable Hammer Curl", "kit": "Rope", "side": "" }
```

`kit` is the equipment line (machine, attachment or grip, empty for none); `side` is `"L/R"` when each arm is reported separately, otherwise empty. A log name missing from `exercises.json` stops the build with an error, so nothing is shown under the wrong name.

## Display rules

Every exercise uses the same parts: the name (the movement), then a grey equipment line (machine, attachment or grip). One-arm-at-a-time work starts its name with **Iso** (Iso Cable Hammer Curl, Iso Cable Rear Delt Fly), so it never needs a "per side" label. A small grey **L/R** pill after the equipment means: report each arm separately. Example: **Iso Cable Hammer Curl**, then "Rope". These names live in `exercises.json`.

- Columns: Exercise, Previous, Set 1, Set 2, Set 3. No exercise numbers.
- Name the movement the way you'd say it in the gym, and put the attachment or machine in `kit`: "Seated Cable Row" with "Wide horseshoe grip", not "Wide Horseshoe-Bar Cable Row". Drop words that are the default: Pull A's curl is just "Bayesian Curl" (hand height is implied); only the variant says so ("High-to-Low Bayesian Curl" in Pull B). The log keeps its own exercise name, so history still links.
- Header colour by session: Push A blue, Pull A red, Push B green, Pull B yellow (dark text), Legs orange. Picked from the session name. Colours live in the `AC` map and the session-to-colour list in `BY`, both in the template script.
- Empty cells stay blank. Never write "none" or a dash.
- Weights in kg: cables as the stack value, Hammer Strength per side, leg press total.
- On a phone (under 640px) each exercise becomes its own card.
- Light and dark themes both work; the header keeps its session colour.

## Make it yours

Change colours in the `:root` block at the top of `template.html` (`--red` is the
default header; the per-session colours are in the `AC` and `BY` maps in the script) and the rule cards near the bottom. The credit line at the bottom ("Inspired by TylerPath" + Instagram icon) links Tyler Path's Instagram, whose
training inspired this setup; change or remove the `.credit` paragraph if you fork it. Keep the `/*SESSION*/` marker line
intact so `render.mjs` can find it.
