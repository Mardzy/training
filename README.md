# training

My strength-training log and programme, coached by Claude with the **coach** plugin.
Everything is plain markdown kept in this repo, so it works from any device (phone,
laptop, desktop) and every change has a history in git.

![Session page for Pull A: each exercise with its previous result and today's goal for every set](docs/session-page.png)

*Before each workout Claude builds a page like this from the logs ([how](coach-ui/README.md)).*

## How it works

1. **Before the gym:** in a Claude chat, ask "Pull A today, what's the plan?" (or run
   `/coach:plan`). Claude reads the programme and my latest logs and gives targets
   for every set, shown as a polished session page (`coach-ui/`).
2. **During the workout:** Claude coaches one exercise at a time. I report what I
   did ("85 × 9, then 70 × 10"), it evaluates, marks the exercise done on the session page, and gives the next one with last time's results and today's goals.
3. **After:** Claude logs the session (`/coach:log`), flags new records, and commits
   and pushes to this repo.
4. **Every few weeks:** `/coach:review` analyses what grew and what stalled, and
   proposes programme changes for me to approve.

## The training method

- **Split:** Push A → Pull A → Push B → Pull B, with Legs every 1–2 weeks around hockey.
- **Equipment:** machines and cables (Hammer Strength, Technogym, Matrix, dual cable stack).
- **Sets per exercise:**
  - **Set 1:** top set, max effort, 6–10 clean, full-range reps.
  - **Set 2:** 20–25% lighter after a short walk, 6–10 clean reps to technical failure.
  - **Set 3:** presses and pulldowns only. 30 s rest, same weight as set 2, as many reps as possible.
- **Progression:** each set moves up on its own. At 10 clean reps, that set's weight goes
  up next session by the smallest step. Under 6, it goes back down. Partials, swinging
  and rest-pause reps don't count.
- **Logging:** left and right are tracked separately on single-arm work, and every
  exercise variation (different handle, different machine) has its own history.

## Inspiration

Much of how I train comes from **Tyler Path** on YouTube. He's really, really good, so if you like this setup, go watch him:
[YouTube: @tyler-path](https://www.youtube.com/@tyler-path) · [Instagram: @pathradecha](https://www.instagram.com/pathradecha/)

## Repo layout

| Path | What it is |
|---|---|
| `.coach.json` | Coach settings (units, language, athlete) |
| `exercises.md` | Exercise database, including my custom exercises and their aliases |
| `gym.md` | Gym equipment: plates, cable stack steps, machines |
| `athletes/paul/profile.md` | Background, goals, schedule, rules and why the programme looks the way it does |
| `athletes/paul/program.md` | The five sessions, progression and deload rules, changelog |
| `athletes/paul/log/YYYY-MM-DD.md` | One file per training day |
| `coach-ui/` | The session page: a React 19 + Vite + Fluent UI app that builds one self-contained page per day straight from the log files (see `coach-ui/README.md`) |
| `docs/` | Images for this README |
| `CLAUDE.md` | Instructions Claude follows when working in this repo |

## Set it up yourself

1. Use a paid Claude plan and add the **coach** plugin (Customize → Plugins).
2. Create a private GitHub repo, connect GitHub to Claude via
   [claude.ai/code](https://claude.ai/code), and install the Claude GitHub app on
   that repo only.
3. In a Claude chat, connect the repo and run `/coach:init`. It interviews you
   (goal, experience, schedule, health screen, gym) and writes your programme. If
   you already have a programme, say so and ask it to keep your exercises.
4. Optional: put the chats in a Claude Project with instructions to connect the repo
   and push after every change.

Old logs from a notebook or another app can be imported with `/coach:import`.

### Build a session page yourself

With Node 20.19+:

```sh
node coach-ui/render.mjs 2026-12-08    # → coach-ui/build/2026-12-08.html
```

To change how the page looks or add to it, `cd coach-ui && npm install && npm run dev`.
Details in [coach-ui/README.md](coach-ui/README.md).
