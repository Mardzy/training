// Types for the module served by lib/vite-plugin-session.ts.
declare module "virtual:session" {
  import type { EmbeddedData } from "../lib/types";
  /** The built page's data; null in the dev server, which fetches from the API instead. */
  export const embedded: EmbeddedData | null;
}
