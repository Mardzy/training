# Paul's training data (coach plugin)

This repo is the data folder for the **coach** plugin. Athlete: `paul` (default). Profile, rules and program live in `athletes/paul/`.

- Plan sessions with the coach skills (`/coach:plan`, `/coach:log`, `/coach:review`); never edit log history by hand except to fix a mistake Paul points out.
- At the start of a workout, post the full session at once (every exercise with previous results and set goals), fast. Then, during the workout, coach one exercise at a time: weight and target reps for set 1, set 2 and (presses and pulldowns only) set 3, then evaluate what Paul reports before giving the next exercise.
- Show each session as the polished session page in `coach-ui/` (spec in `coach-ui/README.md`): after planning, run `node coach-ui/render.mjs <date>` (installs its npm dependencies on first run; Node 26 LTS is the target, older Node still builds) and share `coach-ui/build/<date>.html`. As Paul reports each exercise, add its line to that day's `## Actual` and re-render, so the page marks it done. Share the full session log at the end.
- After `/coach:review`, save the review as `athletes/paul/reviews/<week>.md` in the shape in `coach-ui/README.md` (Review page), run `node coach-ui/render.mjs review <week>` and share `coach-ui/build/review-<week>.html`.
- Log what he actually did, even if it differs from the plan; plan the next session from that.
- **After every change (a logged session, a plan, a program change), commit and push to `main`** so his phone, laptop and other chats see it. Pull before starting work.
- **Any UI change goes in a PR whose description embeds before and after screenshots** (phone size, plus a side-by-side). Commit them under `docs/screenshots/<change>/` on the PR branch and show them inline with `![](https://github.com/Mardzy/training/blob/<branch>/docs/screenshots/<change>/after.png?raw=true)`.
