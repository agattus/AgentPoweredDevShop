import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { collectJobs } from "./collect.js";

const PUBLIC_DIR = join(dirname(fileURLToPath(import.meta.url)), "../public");
const FILES = {
  "/": "index.html",
  "/index.html": "index.html",
  "/styles.css": "styles.css",
  "/client.js": "client.js",
};
const TYPES = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
};

const TTL_MS = 3 * 60 * 1000;

export function createApp({ fetchImpl = fetch, publicDir = PUBLIC_DIR, now = () => Date.now(), cache = new Map() } = {}) {
  return createServer(async (req, res) => {
    const url = new URL(req.url || "/", "http://localhost");
    try {
      if (url.pathname === "/api/jobs") {
        await sendJobs(url, res, { fetchImpl, now, cache });
        return;
      }
      await sendFile(url.pathname, res, publicDir);
    } catch {
      send(res, 500, "text/plain; charset=utf-8", "Something went wrong.");
    }
  });
}

async function sendJobs(url, res, { fetchImpl, now, cache }) {
  const query = url.searchParams.get("q") || "web app";
  const fresh = url.searchParams.get("fresh") === "1";
  const key = query.trim().toLowerCase();
  const hit = cache.get(key);
  if (!fresh && hit && now() - hit.at < TTL_MS) {
    send(res, 200, "application/json; charset=utf-8", JSON.stringify(hit.body));
    return;
  }
  const body = await collectJobs({ query, fetchImpl });
  cache.set(key, { at: now(), body });
  send(res, 200, "application/json; charset=utf-8", JSON.stringify(body));
}

async function sendFile(pathname, res, publicDir) {
  const name = FILES[pathname];
  if (!name) {
    send(res, 404, "text/plain; charset=utf-8", "Not found");
    return;
  }
  const body = await readFile(join(publicDir, name));
  const type = TYPES[name.slice(name.lastIndexOf("."))] || "application/octet-stream";
  send(res, 200, type, body);
}

function send(res, status, type, body) {
  res.writeHead(status, {
    "Content-Type": type,
    "Cache-Control": "no-store",
    "X-Content-Type-Options": "nosniff",
  });
  res.end(body);
}
