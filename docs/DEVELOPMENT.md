# Development guide

Setting the repo up for yourself and working on the session page. For what the page shows,
see the spec in [coach-ui/README.md](../coach-ui/README.md).

## Setup

You need [Node 26 LTS](https://nodejs.org) (`nvm use` reads `.nvmrc`) and git. In your fork:

```sh
npm install
npm run dev                     # http://localhost:5173; ?date=YYYY-MM-DD picks a day, ?review=<id> a review
npm run session -- 2026-12-08   # → coach-ui/build/2026-12-08.html, one shareable file
npm run review -- 2026-W50      # → coach-ui/build/review-2026-W50.html
npm run check                   # strict typecheck + tests, including a real page build (CI runs this on every PR)
```

The stack is React 19, Vite, strict TypeScript, Fluent UI React v9 and Vitest. The repo root
is an npm workspace, so every command runs from there.

## Use your own data

1. Fork the repo. Keep it private if your logs are personal.
2. Create your data.
   - **With Claude:** add the **coach** plugin (paid plan), connect your fork at
     [claude.ai/code](https://claude.ai/code) and run `/coach:init`. To bring in old logs, run
     `/coach:import`.
   - **By hand:** set `default_athlete` in `.coach.json`, then add a log such as
     `athletes/sam/log/2026-12-10.md`:
     ```md
     ---
     date: 2026-12-10
     session: Push A
     status: planned
     ---
     ## Plan
     - Incline Hammer Strength Press: 40 x 8, 30 x 10, 30 x AMRAP
     ```
3. Give each exercise a display name in `coach-ui/exercises.json`.
   `npm run check` lists any planned exercise that is missing one.
4. Delete `athletes/paul/` when you're done with the example.

## How it fits together

```
           server (Node)                                        │ browser
logs ──► TrainingStore ──► lib/session.ts ──┬─► embedded in the built page ──┐
         (lib/store/)      (pure logic)     └─► JSON API (lib/api.ts, dev) ──┴─► SessionSource ─► hooks ─► components
```

Each layer only knows its neighbour.

- **Components** read data only through `useSessionIndex()`, `useSession(date)` and `useReview(id)`.
- **A built page** embeds its day's (or review's) data, so it renders at once and works offline.
- **The dev server** fetches from the JSON API, as a page would from a real backend, and
  refetches when a log changes.

The hooks return TanStack Query's `useQuery` shape. If TanStack is needed later, adopting it
only changes `src/data/hooks.tsx`.

All of these are in `coach-ui/`:

| Path | Job |
|---|---|
| `lib/types.ts` | The data model. Start here. |
| `lib/store/` | `TrainingStore` interface and the markdown `createFileStore`. |
| `lib/parse-log.ts`, `lib/session.ts` | Logs → session page data. Pure functions. |
| `lib/parse-review.ts`, `lib/review.ts` | Review file + logs → review page data. Pure functions. |
| `lib/api.ts` | JSON API (`/__coach/api/sessions`, `…/sessions/:date`, `…/reviews/:id`): the contract for a future backend. |
| `lib/vite-plugin-session.ts` | Embeds a day's data in the build; serves the API in dev. |
| `src/data/` | `source.ts` (embedded or HTTP) and `hooks.tsx`. |
| `src/theme.ts` | The theme: Fluent's light/dark theme with Barlow fonts and a header colour per session. |
| `src/pages/` | `SessionPage` and `ReviewPage`; `App.tsx` picks one. |
| `src/components/` | `Header`, `SessionSheet` → `ExerciseRow` → `SetCell` (wide screens), `PhoneSession` (phones), `Rules`, `Credit`; for reviews `Analysis`, `ReviewLifts`, `Proposals`. |
| `render.mjs` | Builds one day's page, or a review page. Plain JS because it runs before `npm install`. |

## Storage

Data access goes through `TrainingStore` (`lib/store/types.ts`): `defaultAthlete()`,
`readLogs(athlete)`, `readReviews(athlete)`, `readExerciseNames()`, and optionally `subscribe(onChange)`. Today it reads
markdown, so the coach plugin and people can still edit the data.

To use a database, write another store and pass it in `vite.config.ts`. The in-memory store in
the tests is a template. A hosted backend would serve `lib/api.ts` over that store, and the
page would point `httpSource()` at it.

## Customise

- **Colours, fonts and session header colours:** `src/theme.ts`. Fluent components you add
  pick these up.
- **Rule cards:** `src/components/Rules.tsx`. **Header reminders:** `Header.tsx`.
- **Credit line:** `src/components/Credit.tsx`. Change or remove it in your fork.
- **New data on the page:** add the field in `lib/types.ts`, fill it in `lib/session.ts` (with a
  test), and show it from a component. `npm run check` points to everything else that needs
  updating.
