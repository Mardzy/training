// Types for the module served by lib/vite-plugin-session.ts.
declare module "virtual:session" {
  import type { SessionData } from "../lib/types";
  export const sessions: Record<string, SessionData>;
  export const initialDate: string | null;
  export const errors: Record<string, string>;
}
