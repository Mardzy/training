// Vite plugin: connects the TrainingStore to the page.
//
// Built page (render.mjs sets `date`): that day's data is embedded as
//   import { embedded } from "virtual:session";
// so the single HTML file works offline with no server.
// Dev server: `embedded` is null; the page fetches from the API in lib/api.ts and
// refetches when the store reports a change.
import type { Plugin } from "vite";
import { API_BASE, DATA_CHANGED, handleApiRequest, readData, type SessionDataOptions } from "./api.ts";
import { buildSession } from "./session.ts";
import type { EmbeddedData } from "./types.ts";

const ID = "virtual:session";
const RESOLVED = "\0" + ID;

async function embed(options: SessionDataOptions, date: string): Promise<EmbeddedData> {
  const [logs, names] = await readData(options);
  return { index: { dates: [date], initialDate: date, errors: {} }, sessions: { [date]: buildSession(logs, names, date) } };
}

export default function sessionData(options: SessionDataOptions): Plugin {
  return {
    name: "coach-session-data",
    resolveId: (id) => (id === ID ? RESOLVED : null),
    async load(id) {
      if (id !== RESOLVED) return null;
      const embedded = options.date ? await embed(options, options.date) : null;
      return `export const embedded = ${JSON.stringify(embedded)};`;
    },
    configureServer(server) {
      server.middlewares.use(API_BASE, (req, res) => {
        void handleApiRequest(options, req.url ?? "/").then(({ status, body }) => {
          res.statusCode = status;
          res.setHeader("Content-Type", "application/json");
          res.end(JSON.stringify(body));
        });
      });
      const stop = options.store.subscribe?.(() => server.ws.send({ type: "custom", event: DATA_CHANGED }));
      if (stop) {
        // Stop watching when the server closes (dev restart, or Vitest finishing).
        const close = server.close.bind(server);
        server.close = () => {
          stop();
          return close();
        };
      }
    },
  };
}
