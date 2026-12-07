# Session page

A polished, website-style page for one workout: what to lift today, set by set,
next to what you did last time. Claude builds one before each session and marks
each exercise done as you report it.

## Files

| Path | What it is |
|---|---|
| `template.html` | The page design. Data goes in at the `/*SESSION*/` marker; nothing else changes per session. |
| `render.mjs` | Builds a standalone page from a session JSON file (Node 18+, no dependencies). |
| `sessions/YYYY-MM-DD.json` | One file per planned session. |
| `sessions/*.html` | Built pages. Not committed (they're generated from the template + JSON); run `render.mjs` to make one. |

## Use it

```sh
node coach-ui/render.mjs coach-ui/sessions/2026-12-08.json
# wrote coach-ui/sessions/2026-12-08.html
```

## Session JSON

```json
{
  "title": "Pull A",
  "date": "Tuesday 8 December",
  "rows": [
    {
      "ex": "Underhand Lat Pulldown",
      "kit": "Technogym",
      "side": "",
      "prev": ["85 × 8", "70 × 9"],
      "when": "21 Nov",
      "sets": [[85, "9+"], [70, "10"], [70, "max", "30 s rest"]],
      "got": null
    }
  ]
}
```

- `ex`: exercise name, as in `exercises.md`.
- `kit`: the equipment line under the name: machine, attachment or grip ("Technogym", "Rope", "Wide horseshoe grip", "Flat bar"). Empty string for none.
- `side`: "L/R" when each arm is reported separately, otherwise empty. Shown as a small grey pill, a size smaller than the equipment text. Never "per side": the Iso prefix already says that.
- `prev`: last session's sets as shown; `when`: its date.
- `sets`: up to three `[kg, reps goal, optional note]`. Leave a set out and its cell stays blank.
- `got`: `null` until done, then what was actually done per set, e.g. `["85 × 9", "70 × 10", "70 × 6"]`. A done row gets a green edge and "Did …" under each set.

## Display rules

Every exercise uses the same parts: the name (the movement), then a grey equipment line (machine, attachment or grip). One-arm-at-a-time work starts its name with **Iso** (Iso Cable Hammer Curl, Iso Cable Rear Delt Fly), so it never needs a "per side" label. A small grey **L/R** pill after the equipment means: report each arm separately. Example: **Iso Cable Hammer Curl**, then "Rope".


- Columns: Exercise, Previous, Set 1, Set 2, Set 3. No exercise numbers.
- Name the movement the way you'd say it in the gym, and put the attachment or machine in the tag: "Seated Cable Row" with "Wide horseshoe grip", not "Wide Horseshoe-Bar Cable Row". Drop words that are the default: Pull A's curl is just "Bayesian Curl" (hand height is implied); only the variant says so ("High-to-Low Bayesian Curl" in Pull B). The log keeps its own exercise name, so history still links.
- Header colour by session: Push A blue, Pull A red, Push B green, Pull B yellow (dark text), Legs orange. Picked from the title automatically; set `"accent": "red" | "blue" | "green" | "yellow" | "orange"` in the JSON to override. Colours live in the `AC` map and the session-to-colour list in `BY`, both in the template script.
- Empty cells stay blank. Never write "none" or a dash.
- Weights in kg: cables as the stack value, Hammer Strength per side, leg press total.
- On a phone (under 640px) each exercise becomes its own card.
- Light and dark themes both work; the header stays red.

## Make it yours

Change colours in the `:root` block at the top of `template.html` (`--red` is the
default header; the per-session colours are in the `AC` and `BY` maps in the script) and the rule cards near the bottom. The credit line at the bottom ("Inspired by TylerPath" + Instagram icon) links Tyler Path's Instagram, whose
training inspired this setup; change or remove the `.credit` paragraph if you fork it. Keep the `/*SESSION*/` marker line
intact so `render.mjs` can find it.
