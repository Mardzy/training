// The markdown-files store: reads the coach plugin's data folder.
//
//   <root>/.coach.json                    default athlete
//   <root>/athletes/<id>/log/<date>.md     one log per day (parsed by parse-log.ts)
//   <root>/exercises.md                    exercise aliases (optional), so "squats" counts as "Back Squat"
//   <exercises>                           exercises.json, display names
import { existsSync, watch, type FSWatcher } from "node:fs";
import { readFile, readdir } from "node:fs/promises";
import { join, resolve } from "node:path";
import { applyAliases, parseAliases, parseLog } from "../parse-log.ts";
import type { ExerciseNames, Logs } from "../types.ts";
import type { TrainingStore } from "./types.ts";

const DATE = /^\d{4}-\d{2}-\d{2}$/;

export interface FileStoreOptions {
  /** The data folder (holds .coach.json and athletes/). */
  root: string;
  /** Path to exercises.json. */
  exercises: string;
}

export function createFileStore(options: FileStoreOptions): TrainingStore {
  const root = resolve(options.root);
  const exercises = resolve(options.exercises);
  const athletesDir = join(root, "athletes");

  return {
    async defaultAthlete() {
      const config = JSON.parse(await readFile(join(root, ".coach.json"), "utf8")) as { default_athlete?: string };
      if (!config.default_athlete) throw new Error(".coach.json has no default_athlete");
      return config.default_athlete;
    },

    async readLogs(athlete) {
      const dir = join(athletesDir, athlete, "log");
      if (!existsSync(dir)) throw new Error(`no log folder for athlete "${athlete}" (looked in ${dir})`);
      const aliasFile = join(root, "exercises.md");
      const aliases = existsSync(aliasFile) ? parseAliases(await readFile(aliasFile, "utf8")) : new Map<string, string>();
      const logs: Logs = {};
      for (const file of (await readdir(dir)).sort()) {
        const date = file.replace(/\.md$/, "");
        if (DATE.test(date)) logs[date] = applyAliases(parseLog(await readFile(join(dir, file), "utf8")), aliases);
      }
      return logs;
    },

    async readExerciseNames() {
      return JSON.parse(await readFile(exercises, "utf8")) as ExerciseNames;
    },

    subscribe(onChange) {
      const watchers: FSWatcher[] = [];
      if (existsSync(athletesDir)) watchers.push(watch(athletesDir, { recursive: true }, onChange));
      watchers.push(watch(exercises, onChange));
      for (const file of [".coach.json", "exercises.md"]) if (existsSync(join(root, file))) watchers.push(watch(join(root, file), onChange));
      // Watching never keeps the process alive on its own.
      watchers.forEach((w) => w.unref());
      return () => watchers.forEach((w) => w.close());
    },
  };
}
