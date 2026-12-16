import { boardById, toJob } from "../boards.js";
import { fetchPublicText } from "../http.js";
import { stripTags, truncate } from "../text.js";

const CARD = /<div class="card-default\b[^>]*>[\s\S]*?<h2>([\s\S]*?)<\/h2>\s*<p[^>]*>([\s\S]*?)<\/p>([\s\S]*?)<\/div>\s*<\/div>/gi;

export function parseGunHtml(html) {
  const jobs = [];
  const seen = new Set();
  for (const match of String(html).matchAll(CARD)) {
    const title = stripTags(match[1]);
    if (!title || seen.has(title)) continue;
    seen.add(title);
    const tags = [...match[3].matchAll(/<span[^>]*>([\s\S]*?)<\/span>/gi)]
      .map((part) => stripTags(part[1]))
      .filter(Boolean);
    jobs.push({
      id: `gun:${title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "")}`,
      title,
      excerpt: truncate(stripTags(match[2])),
      budget: null,
      url: "https://gun.io/jobs/",
      postedAt: null,
      postedLabel: "Date not listed",
      tags,
    });
  }
  return jobs.map(({ tags, ...job }) => ({
    ...job,
    skills: tags,
    excerpt: truncate([job.excerpt, tags.length ? tags.join(", ") : ""].filter(Boolean).join(" ")),
  }));
}

export async function loadGun({ fetchImpl = fetch, limit = 12 } = {}) {
  const html = await fetchPublicText("https://gun.io/jobs/", { fetchImpl });
  const board = boardById("gun");
  const jobs = parseGunHtml(html).slice(0, limit).map((job) => toJob({
    ...job,
    boardId: board.id,
    site: board.name,
    source: "live",
    linkLabel: "Open jobs page",
  }));
  if (!jobs.length) throw new Error("Gun.io's public jobs page did not include role cards");
  return jobs;
}
