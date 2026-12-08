/// <reference types="vitest/config" />
import { fileURLToPath } from "node:url";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { viteSingleFile } from "vite-plugin-singlefile";
import sessionData from "./lib/vite-plugin-session.ts";
import { createFileStore } from "./lib/store/file-store.ts";

const here = (p: string): string => fileURLToPath(new URL(p, import.meta.url));

// render.mjs sets COACH_DATE (and optionally COACH_ATHLETE) to build one day's page.
// Without COACH_DATE, `npm run dev` serves every planned day.
export default defineConfig({
  plugins: [
    react(),
    sessionData({
      // Swap this for another TrainingStore (lib/store/types.ts) to read from a database or API.
      store: createFileStore({ root: here(".."), exercises: here("./exercises.json") }),
      athlete: process.env.COACH_ATHLETE,
      date: process.env.COACH_DATE,
    }),
    viteSingleFile(),
  ],
  // Serve only the app and its dependencies, not the rest of the repo (logs, profile).
  server: { fs: { allow: [here("."), here("../node_modules")] } },
  build: { emptyOutDir: true, reportCompressedSize: false, chunkSizeWarningLimit: 2048 },
  test: { include: ["test/**/*.test.ts"] },
});
