// Vite plugin: connects the TrainingStore to the page.
//
// Built page (render.mjs sets `date`): that day's data is embedded in the bundle as
//   import { embedded } from "virtual:session";
// so the single HTML file works offline with no server.
//
// Dev server: `embedded` is null and the page fetches from a small JSON API served
// here (see lib/api.ts), the same way it would talk to a real backend. When the store
// reports a change, the page refetches without a reload.
import type { Plugin } from "vite";
import { API_BASE, handleApiRequest, loadIndex, type SessionDataOptions } from "./api";
import { buildSession } from "./session";
import type { EmbeddedData } from "./types";

const ID = "virtual:session";
const RESOLVED = "\0" + ID;
/** Custom HMR event the page listens for to refetch. */
export const DATA_CHANGED = "coach:data-changed";

export type { SessionDataOptions };

async function embed(options: SessionDataOptions, date: string): Promise<EmbeddedData> {
  const { logs, names, index } = await loadIndex(options);
  return { index: { ...index, dates: [date], initialDate: date }, sessions: { [date]: buildSession(logs, names, date) } };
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
        const close = server.close.bind(server);
        server.close = async () => {
          stop();
          await close();
        };
      }
    },
  };
}
