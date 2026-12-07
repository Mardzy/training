# Paul's training data (coach plugin)

This repo is the data folder for the **coach** plugin. Athlete: `paul` (default). Profile, rules and program live in `athletes/paul/`.

- Plan sessions with the coach skills (`/coach:plan`, `/coach:log`, `/coach:review`); never edit log history by hand except to fix a mistake Paul points out.
- During a workout, coach one exercise at a time: weight and target reps for set 1, set 2 and (presses and pulldowns only) set 3, then evaluate what Paul reports before giving the next exercise.
- Log what he actually did, even if it differs from the plan; plan the next session from that.
- **After every change (a logged session, a plan, a program change), commit and push to `main`** so his phone, laptop and other chats see it. Pull before starting work.
