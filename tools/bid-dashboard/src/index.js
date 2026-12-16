import { pathToFileURL } from "node:url";
import { Hono } from "hono";
import { createApp, readJobs } from "./server.js";

const JSON_HEADERS = {
  "Cache-Control": "no-store",
  "X-Content-Type-Options": "nosniff",
};

export function createWebApp({ fetchImpl = fetch, now = () => Date.now(), cache = new Map() } = {}) {
  const app = new Hono();
  app.get("/api/jobs", async (c) => {
    try {
      const body = await readJobs(new URL(c.req.url), { fetchImpl, now, cache });
      return c.json(body, 200, JSON_HEADERS);
    } catch {
      return c.text("Something went wrong.", 500, {
        "Content-Type": "text/plain; charset=utf-8",
        ...JSON_HEADERS,
      });
    }
  });
  return app;
}

const app = createWebApp();
export default app;

function runningAsScript() {
  const entry = process.argv[1];
  if (!entry || process.env.VERCEL) return false;
  return import.meta.url === pathToFileURL(entry).href;
}

if (runningAsScript()) {
  const port = Number(process.env.PORT) || 3080;
  const server = createApp();
  server.listen(port, () => {
    console.log(`Bid dashboard running at http://localhost:${port}`);
  });
}
