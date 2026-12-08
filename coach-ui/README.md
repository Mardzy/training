# Session page

A polished, website-style page for one workout: what to lift today, set by set,
next to what you did last time. Claude builds one before each session and marks
each exercise done as you report it.

It's a small **React 19 + Vite** app in **TypeScript** (strict) using **Fluent UI React v9** components, themed to
look like a printed gym session sheet. Every number comes from the log files; nothing
is typed twice.

## Build a session page

Needs Node 26 (the current LTS; `.nvmrc` at the repo root, so `nvm use` picks it). Dependencies install themselves on the first run.

```sh
npm run session -- 2026-12-08                  # → coach-ui/build/2026-12-08.html
node coach-ui/render.mjs 2026-12-08 paul out.html   # other athlete / output path
```

The result is **one self-contained HTML file** (app, styles and that day's data inlined),
so it can be shared, opened on a phone or published as is. Only the Google fonts load
from the web.

During a workout, add each exercise's line to that day's `## Actual` and run the
command again: the page marks the exercise done with what was lifted.

## Work on the page

From the repo root (it's an npm workspace):

```sh
npm install
npm run dev        # http://localhost:5173, newest planned day; ?date=YYYY-MM-DD for another
npm run check      # typecheck (tsc, strict) + tests (Vitest)
```

The dev server reloads the page whenever a log file or `exercises.json` changes, and
lists every planned day at the bottom (dev only).

CI (`.github/workflows/coach-ui.yml`) runs the typecheck, the tests and a page build on every
pull request that touches `coach-ui/` or the logs. The tests also check that every planned
exercise has an `exercises.json` entry.

## How it fits together

```
                     server side (Node)                          │  browser
athletes/<id>/log/*.md ─┐                                         │
exercises.json ─────────┴─► TrainingStore ─► lib/session.ts ─┬─► embedded in build/<date>.html ─┐
                            (lib/store/)      (pure logic)    └─► JSON API (lib/api.ts, dev) ───┴─► SessionSource ─► hooks ─► components
                                                                                                   (src/data/)     useSession()
```

Each layer only knows the one next to it: components get data from hooks
(`useSessionIndex()`, `useSession(date)`), the hooks get it from a `SessionSource`, the session
logic never touches files, and only the store knows where data is kept.

- **Built page:** the day's data is embedded, so the hooks have it on the first render (no
  loading, works offline).
- **Dev server:** the page fetches from the JSON API, as it would from a real backend, and
  refetches without a reload when a log changes.

The hooks return the same shape as TanStack Query's `useQuery` (`data`, `error`, `isPending`,
`isSuccess`). It's not needed at this size, but if caching, retries or background refetching
become useful, swapping it in only changes `src/data/queries.ts`.

| File | Job |
|---|---|
| `athletes/<id>/log/<date>.md` | The data. `## Plan` gives today's goals, `## Actual` what was done (filled in exercise by exercise during the workout). Earlier logs' `## Actual` give "Previous". |
| `exercises.json` | How each exercise is named on the page: display name, equipment, L/R. One entry per exercise, keyed by its log name. |
| `lib/types.ts` | **The data model**: parsed logs, `exercises.json` entries, and the `SessionData` the page renders. Start here. |
| `lib/store/types.ts` | **The storage interface** (`TrainingStore`): default athlete, logs, exercise names, change notifications. |
| `lib/store/file-store.ts` | The store used today: reads the markdown data folder. |
| `lib/parse-log.ts` | Reads one log file: session name, plan lines, actual lines. Pure functions. |
| `lib/session.ts` | Turns the logs into one page's data (rows, previous, goals, done). Pure functions. |
| `lib/api.ts` | The JSON API (`GET /__coach/api/sessions`, `…/sessions/:date`): the contract a real backend would implement. Framework-free and tested. |
| `lib/vite-plugin-session.ts` | Embeds a day's data in the built page; serves the API and change events in dev. |
| `src/data/` | `source.ts` (embedded or HTTP), `queries.ts` (the hooks), `DataProvider.tsx`. |
| `src/theme.ts` | **The look**: sheet palette (light and dark), fonts, header colour per session, as a Fluent UI theme. |
| `src/App.tsx` | Page layout. |
| `src/components/` | `Header`, `SessionSheet` → `ExerciseRow` → `SetCell`, `Rules`, `Credit`; table styles in `sheetStyles.ts`. |
| `render.mjs` | Builds one day into `build/<date>.html` (not committed). Plain JS on purpose: it runs before dependencies are installed, then hands over to Vite. |
| `test/` | Vitest tests for the data side, plus a check of the real `exercises.json` and logs. |
| `tsconfig.json` | Strict TypeScript, including `noUncheckedIndexedAccess`. |

### The log format

A plan line looks like `- Underhand Lat Pulldown: 85 x 9+, 70 x 10, 70 x AMRAP`; an actual
line like `- Underhand Lat Pulldown: 85x9, 70x10, 70x6`. Text after " — " is a note and is
ignored on the page. An AMRAP set shows as "max"; as set 3 it also gets "30 s rest".

An `exercises.json` entry:

```json
"Rope Cable Hammer Curl": { "name": "Iso Cable Hammer Curl", "kit": "Rope", "side": "" }
```

`kit` is the equipment line (machine, attachment or grip, empty for none); `side` is `"L/R"`
when each arm is reported separately, otherwise empty. A log name missing from
`exercises.json` stops the build with an error, so nothing is shown under the wrong name.

## Display rules

Every exercise uses the same parts: the name (the movement), then a grey equipment line (machine, attachment or grip). One-arm-at-a-time work starts its name with **Iso** (Iso Cable Hammer Curl, Iso Cable Rear Delt Fly), so it never needs a "per side" label. A small grey **L/R** pill after the equipment means: report each arm separately. Example: **Iso Cable Hammer Curl**, then "Rope". These names live in `exercises.json`.

- Columns: Exercise, Previous, Set 1, Set 2, Set 3. No exercise numbers.
- Name the movement the way you'd say it in the gym, and put the attachment or machine in `kit`: "Seated Cable Row" with "Wide horseshoe grip", not "Wide Horseshoe-Bar Cable Row". Drop words that are the default: Pull A's curl is just "Bayesian Curl" (hand height is implied); only the variant says so ("High-to-Low Bayesian Curl" in Pull B). The log keeps its own exercise name, so history still links.
- Header colour by session: Push A blue, Pull A red, Push B green, Pull B yellow (dark text), Legs orange, anything else red. Set in `COLOURS` and `SESSION_COLOUR` in `src/theme.ts`.
- Empty cells stay blank. Never write "none" or a dash.
- Weights in kg: cables as the stack value, Hammer Strength per side, leg press total.
- On a phone (under 640px) each exercise becomes its own card (`PHONE` in `sheetStyles.ts`).
- Light and dark themes both work (follows the device); the header keeps its session colour.
- A reported exercise gets a green edge and "Did 85 × 9" under each set.

## Storage

All data goes through one small interface, `TrainingStore` in `lib/store/types.ts`:

```ts
interface TrainingStore {
  defaultAthlete(): Promise<string>;
  readLogs(athlete: string): Promise<Logs>;
  readExerciseNames(): Promise<ExerciseNames>;
  subscribe?(onChange: () => void): () => void; // optional live reload
}
```

Today `createFileStore` reads the markdown files, which keeps the data editable by hand
and by the coach plugin. To keep data in a database or behind an API, write another store
that returns the same types and pass it in `vite.config.ts`; nothing in `src/` or
`lib/session.ts` changes. The tests include an in-memory store as a template.

A hosted backend would serve the same API from `lib/api.ts` over its store, and the page would
point `httpSource()` at it.

## Make it yours

- **Colours and fonts:** `src/theme.ts`. The palette maps onto Fluent UI tokens (listed in
  the comment above `sessionTheme`), so Fluent components you add pick it up automatically.
- **Rule cards** under the table: `RULES` in `src/components/Rules.tsx`. Header reminders:
  `CHIPS` in `Header.tsx`.
- **Credit line** ("Inspired by TylerPath" + Instagram icon) links Tyler Path's Instagram,
  whose training inspired this setup: change or remove `src/components/Credit.tsx` if you fork it.
- **New things on the page:** add the field to `SessionRow` or `SessionData` in `lib/types.ts`,
  fill it in `lib/session.ts` (test it in `test/`), then show it from a component (data comes
  from `useSession()`); `npm run check`
  tells you everywhere that needs updating. Fluent UI v9 components (`@fluentui/react-components`) are available;
  style them with `makeStyles` and `tokens` like the existing ones.
