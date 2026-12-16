import { USER_AGENT } from "./boards.js";

export async function fetchPublicText(url, { fetchImpl = fetch, timeoutMs = 8000, maxBytes = 1_500_000 } = {}) {
  const response = await fetchImpl(url, {
    headers: {
      Accept: "text/html,application/xhtml+xml",
      "User-Agent": USER_AGENT,
    },
    redirect: "follow",
    signal: AbortSignal.timeout(timeoutMs),
  });
  if (!response.ok) throw new Error(`HTTP ${response.status} for ${url}`);
  const text = await response.text();
  if (text.length > maxBytes) return text.slice(0, maxBytes);
  return text;
}
