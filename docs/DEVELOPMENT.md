# Development guide

Everything for setting this repo up for yourself and working on the session page app.
For what the page shows and its display rules, see [coach-ui/README.md](../coach-ui/README.md).

- [Setup](#setup)
- [Use it with your own data](#use-it-with-your-own-data)
- [Commands](#commands)
- [Repo layout](#repo-layout)
- [How the app fits together](#how-the-app-fits-together)
- [Storage](#storage)
- [Tests and CI](#tests-and-ci)
- [Customise and extend](#customise-and-extend)

## Setup

You need [Node 26 LTS](https://nodejs.org) (`nvm use` reads `.nvmrc`) and git.

```sh
git clone https://github.com/<you>/training.git && cd training   # your fork
npm install
npm run dev          # http://localhost:5173, the newest planned day
```

The stack: **React 19**, **Vite**, strict **TypeScript**, **Fluent UI React v9**, **Vitest**.
The repo root is an npm workspace, so every command runs from the root.

## Use it with your own data

1. **Fork** this repo. Keep your fork private if your logs are personal.
2. **Start your own data**, with Claude or by hand.
   - **With Claude:** add the **coach** plugin (Customize → Plugins, paid Claude plan),
     connect your fork at [claude.ai/code](https://claude.ai/code), and run `/coach:init`.
     It interviews you and writes your profile, gym and programme.
   - **By hand:** in `.coach.json`, set `default_athlete` to your id (for example `"sam"`) and
     add yourself under `athletes`. Then create your first log, `athletes/sam/log/2026-12-10.md`:
     ```md
     ---
     date: 2026-12-10
     session: Push A
     status: planned
     ---

     ## Plan
     - Incline Hammer Strength Press: 40 x 8, 30 x 10, 30 x AMRAP
     ```
3. **Name your exercises** for the page in `coach-ui/exercises.json` (see
   [the format](../coach-ui/README.md#exercisesjson)). `npm run check` lists any planned
   exercise that has no entry yet.
4. Delete `athletes/paul/` once you no longer need the example.
5. Optional: put your Claude chats in a Claude Project with instructions to connect the repo
   and push after every change, so your phone and laptop stay in sync.

Old logs from a notebook or another app can be imported with `/coach:import`.

## Commands

| Command | What it does |
|---|---|
| `npm install` | Install dependencies (once). |
| `npm run dev` | Dev server. `?date=YYYY-MM-DD` picks a day, and the page updates in place when a log changes. |
| `npm run session -- <date>` | Build `coach-ui/build/<date>.html`, one self-contained file to share. `node coach-ui/render.mjs <date> [athlete] [out.html]` does the same and installs dependencies if needed. |
| `npm run check` | Strict typecheck plus tests. |

## Repo layout

| Path | What it is |
|---|---|
| `.coach.json` | Coach settings (units, language, athletes, default athlete) |
| `exercises.md` | Exercise database for the coach plugin, with aliases |
| `gym.md` | Gym equipment: plates, cable stack steps, machines |
| `athletes/<id>/profile.md` | Background, goals, schedule, rules |
| `athletes/<id>/program.md` | The sessions, progression and deload rules, changelog |
| `athletes/<id>/log/YYYY-MM-DD.md` | One file per training day |
| `coach-ui/` | The session page app |
| `docs/` | This guide and README images |
| `.github/workflows/` | CI |
| `package.json`, `.nvmrc` | npm workspace root and the Node version |
| `CLAUDE.md` | Instructions Claude follows when working in this repo |

## How the app fits together

```
              server side (Node)                               │  browser
log files ─┐                                                   │
           ├─► TrainingStore ─► lib/session.ts ─┬─► embedded in build/<date>.html ─┐
exercises ─┘   (lib/store/)     (pure logic)    └─► JSON API (lib/api.ts, dev) ───┴─► SessionSource ─► hooks ─► components
```

Each layer only knows the one next to it. Components get data from hooks
(`useSessionIndex()`, `useSession(date)`), and the hooks get it from a `SessionSource`. The
session logic never touches files, and only the store knows where data is kept.

- **Built page:** the day's data is embedded, so the hooks have it on the first render. There
  is no loading state, and the page works offline (only the Google fonts load from the web).
- **Dev server:** the page fetches from the JSON API, as it would from a real backend, and
  refetches when a log changes.

The hooks return the same shape as TanStack Query's `useQuery` (`data`, `error`, `isPending`,
`isSuccess`). TanStack isn't needed at this size. If caching, retries or background refetching
become useful, swapping it in only changes `src/data/queries.ts`.

All paths below are inside `coach-ui/`:

| File | Job |
|---|---|
| `lib/types.ts` | **The data model**: parsed logs, `exercises.json` entries, and the `SessionData` the page renders. Start here. |
| `lib/store/types.ts` | **The storage interface** (`TrainingStore`). |
| `lib/store/file-store.ts` | The store used today: reads the markdown data folder. |
| `lib/parse-log.ts` | Reads one log file: session name, plan lines, actual lines. Pure functions. |
| `lib/session.ts` | Turns the logs into one page's data: rows, previous, goals, done. Pure functions. |
| `lib/api.ts` | The JSON API (`GET /__coach/api/sessions`, `…/sessions/:date`): the contract a real backend would implement. Framework-free. |
| `lib/vite-plugin-session.ts` | Embeds a day's data in the built page. In dev, it serves the API and change events. |
| `src/data/` | `source.ts` (embedded or HTTP), `queries.ts` (the hooks), `DataProvider.tsx`. |
| `src/theme.ts` | **The look**: sheet palette (light and dark), fonts, and header colour per session, as a Fluent UI theme. |
| `src/App.tsx` | Page layout. |
| `src/components/` | `Header`, `SessionSheet` → `ExerciseRow` → `SetCell`, `Rules`, `Credit`. Table styles are in `sheetStyles.ts`. |
| `render.mjs` | Builds one day into `build/<date>.html` (not committed). It's plain JS (checked with `@ts-check`) because it runs before dependencies are installed. |
| `test/` | Vitest tests. |

## Storage

All data goes through one small interface, `TrainingStore` in `coach-ui/lib/store/types.ts`:

```ts
interface TrainingStore {
  defaultAthlete(): Promise<string>;
  readLogs(athlete: string): Promise<Logs>;
  readExerciseNames(): Promise<ExerciseNames>;
  subscribe?(onChange: () => void): () => void; // optional live updates
}
```

Today `createFileStore` reads the markdown files, so the data stays editable by hand and by
the coach plugin. To keep data in a database or behind an API, write another store that
returns the same types and pass it in `coach-ui/vite.config.ts`. Nothing in `src/` or
`lib/session.ts` changes, and the in-memory store in the tests is a template. A hosted backend
would serve the API from `lib/api.ts` over its store, and the page would point `httpSource()`
at it.

## Tests and CI

`npm run check` runs `tsc` and then Vitest. TypeScript is strict, including
`noUncheckedIndexedAccess` and `exactOptionalPropertyTypes`. The tests cover:

- log parsing and session building;
- the API over an in-memory store;
- the real data: every planned exercise has an `exercises.json` entry, and every planned day builds.

CI (`.github/workflows/coach-ui.yml`) runs the check plus a session page build on every pull
request that touches the app or the logs.

## Customise and extend

- **Colours and fonts:** `coach-ui/src/theme.ts`. The palette maps onto Fluent UI tokens (listed
  above `sessionTheme`), so any Fluent component you add picks it up.
- **Session header colours:** `COLOURS` and `SESSION_COLOUR` in the same file.
- **Rule cards** under the table: `RULES` in `src/components/Rules.tsx`. **Header reminders:**
  `CHIPS` in `Header.tsx`.
- **Credit line:** "Inspired by TylerPath" links Tyler Path's Instagram. Change or remove
  `src/components/Credit.tsx` in your fork.
- **New things on the page:**
  1. Add the field to `SessionRow` or `SessionData` in `lib/types.ts`.
  2. Fill it in `lib/session.ts`, with a test in `test/`.
  3. Show it from a component, which gets its data from `useSession()`.

  `npm run check` points to everywhere that needs updating. Fluent UI v9 components
  (`@fluentui/react-components`) are available; style them with `makeStyles` and `tokens`,
  like the existing ones.
