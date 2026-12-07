# Session page

A polished, website-style page for one workout: what to lift today, set by set,
next to what you did last time. Claude builds one before each session and marks
each exercise done as you report it.

## Files

| Path | What it is |
|---|---|
| `template.html` | The page design. Data goes in at the `/*SESSION*/` marker; nothing else changes per session. |
| `exercises.json` | How each exercise is shown: display name, equipment, side. One entry per exercise, keyed by its log name. |
| `render.mjs` | Joins the three: template + exercises.json + one session file → a standalone page (Node 18+, no dependencies). |
| `sessions/YYYY-MM-DD.json` | One file per planned session. |
| `sessions/*.html` | Built pages. Not committed (they're generated from the template + JSON); run `render.mjs` to make one. |

## Use it

```sh
node coach-ui/render.mjs coach-ui/sessions/2026-12-08.json
# wrote coach-ui/sessions/2026-12-08.html
```

## Three files, three jobs

- **`template.html`**: how a page looks. No data in it.
- **`exercises.json`**: how an exercise is named on the page. Change it here once and every session picks it up.
  ```json
  "Rope Cable Hammer Curl": { "name": "Iso Cable Hammer Curl", "kit": "Rope", "side": "" }
  ```
  `name` is the display name; `kit` the equipment line (machine, attachment or grip, empty for none); `side` is `"L/R"` when each arm is reported separately, otherwise empty.
- **`sessions/<date>.json`**: only today's numbers, using the exercise's log name (as in `exercises.md` and the log files).
  ```json
  {
    "title": "Pull A",
    "date": "Tuesday 8 December",
    "rows": [
      { "ex": "Underhand Lat Pulldown", "prev": ["85 × 8", "70 × 9"], "when": "21 Nov",
        "sets": [[85, "9+"], [70, "10"], [70, "max", "30 s rest"]], "got": null }
    ]
  }
  ```
  `sets` holds up to three `[kg, reps goal, optional note]`; leave a set out and its cell stays blank. `got` is `null` until done, then what was actually done per set (`["85 × 9", "70 × 10", "70 × 6"]`), which marks the row done.

A log name missing from `exercises.json` stops the build with an error, so nothing is shown under the wrong name.

## Display rules

Every exercise uses the same parts: the name (the movement), then a grey equipment line (machine, attachment or grip). One-arm-at-a-time work starts its name with **Iso** (Iso Cable Hammer Curl, Iso Cable Rear Delt Fly), so it never needs a "per side" label. A small grey **L/R** pill after the equipment means: report each arm separately. Example: **Iso Cable Hammer Curl**, then "Rope". These names live in `exercises.json`.

- Columns: Exercise, Previous, Set 1, Set 2, Set 3. No exercise numbers.
- Name the movement the way you'd say it in the gym, and put the attachment or machine in `kit`: "Seated Cable Row" with "Wide horseshoe grip", not "Wide Horseshoe-Bar Cable Row". Drop words that are the default: Pull A's curl is just "Bayesian Curl" (hand height is implied); only the variant says so ("High-to-Low Bayesian Curl" in Pull B). The log keeps its own exercise name, so history still links.
- Header colour by session: Push A blue, Pull A red, Push B green, Pull B yellow (dark text), Legs orange. Picked from the title automatically; set `"accent": "red" | "blue" | "green" | "yellow" | "orange"` in the JSON to override. Colours live in the `AC` map and the session-to-colour list in `BY`, both in the template script.
- Empty cells stay blank. Never write "none" or a dash.
- Weights in kg: cables as the stack value, Hammer Strength per side, leg press total.
- On a phone (under 640px) each exercise becomes its own card.
- Light and dark themes both work; the header keeps its session colour.

## Make it yours

Change colours in the `:root` block at the top of `template.html` (`--red` is the
default header; the per-session colours are in the `AC` and `BY` maps in the script) and the rule cards near the bottom. The credit line at the bottom ("Inspired by TylerPath" + Instagram icon) links Tyler Path's Instagram, whose
training inspired this setup; change or remove the `.credit` paragraph if you fork it. Keep the `/*SESSION*/` marker line
intact so `render.mjs` can find it.
