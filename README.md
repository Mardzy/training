# training

My strength-training log and programme, coached by Claude with the **coach** plugin.
Everything is plain markdown in this repo, so it works from any device and every change
has a history in git.

![Session page for Pull A: each exercise with its previous result and today's goal for every set](docs/session-page.png)

*Before each workout Claude builds a page like this from the logs.*

## How it works

1. **Before the gym:** ask Claude "Pull A today, what's the plan?" (or `/coach:plan`). It
   reads the programme and my latest logs and shows targets for every set on the session page.
2. **During the workout:** Claude coaches one exercise at a time. I report what I did
   ("85 × 9, then 70 × 10"), it marks the exercise done and gives the next one.
3. **After:** Claude logs the session (`/coach:log`), flags new records, and pushes to this repo.
4. **Every few weeks:** `/coach:review` shows what grew and what stalled, and proposes changes,
   on a review page in the same design.

## The training method

- **Split:** Push A → Pull A → Push B → Pull B, with Legs every 1–2 weeks around hockey.
- **Equipment:** machines and cables (Hammer Strength, Technogym, Matrix, dual cable stack).
- **Set 1:** top set, max effort, 6–10 clean, full-range reps.
- **Set 2:** 20–25% lighter after a short walk, 6–10 clean reps to technical failure.
- **Set 3:** presses and pulldowns only. 30 s rest, same weight as set 2, as many reps as possible.
- **Progression:** each set moves on its own: 10 clean reps → up next time; under 6 → back down.
  Partials, swinging and rest-pause reps don't count.

## Try it

With [Node 26 LTS](https://nodejs.org) installed, in your fork:

```sh
npm install
npm run dev
```

That opens the session page with my data as an example. To use it for your own training,
change how it looks, or work on the code, see **[docs/DEVELOPMENT.md](docs/DEVELOPMENT.md)**.

## Inspiration

Much of how I train comes from **Tyler Path**. He's really, really good, so if you like this
setup, go watch him: [YouTube](https://www.youtube.com/@tyler-path) · [Instagram](https://www.instagram.com/pathradecha/)
