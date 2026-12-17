import { boardById, toJob } from "../boards.js";
import { parsePayText } from "../money.js";
import { fetchPublicText } from "../http.js";
import { stripTags, truncate } from "../text.js";

const LINK = /<a\b[^>]*class="[^"]*item__url[^"]*"[^>]*href="(https:\/\/www\.peopleperhour\.com\/freelance-jobs\/[^"]+)"[^>]*>([\s\S]*?)<\/a>/gi;

export function parsePeoplePerHourHtml(html) {
  const jobs = [];
  const seen = new Set();
  for (const match of String(html).matchAll(LINK)) {
    const url = match[1];
    if (seen.has(url)) continue;
    seen.add(url);
    const title = stripTags(match[2]);
    if (!title) continue;
    const start = match.index;
    const before = html.slice(Math.max(0, start - 1500), start);
    const after = html.slice(start, start + 2500);
    const priceIndex = before.lastIndexOf("card__price");
    const priceText = priceIndex === -1 ? "" : stripTags(before.slice(priceIndex, priceIndex + 250));
    const descMatch = after.match(/item__desc[^>]*>([\s\S]*?)<\/p>/i);
    const footerMatch = after.match(/card__footer[^>]*>([\s\S]*?)<\/div>/i);
    const footerText = footerMatch ? stripTags(footerMatch[1]) : "";
    const postedMatch = footerText.match(/\b(?:\d+\s+\w+\s+ago|an?\s+\w+\s+ago|today|yesterday)\b/i);
    const proposalsMatch = footerText.match(/\b(\d+)\s+proposals?\b/i);
    const idMatch = url.match(/-(\d+)\/?$/);
    jobs.push({
      id: `peopleperhour:${idMatch ? idMatch[1] : jobs.length + 1}`,
      title,
      excerpt: truncate(descMatch ? stripTags(descMatch[1]) : ""),
      budget: parsePayText(priceText),
      bidCount: proposalsMatch ? Number(proposalsMatch[1]) : null,
      url,
      postedAt: null,
      postedLabel: postedMatch ? postedMatch[0] : "Date not listed",
    });
  }
  return jobs;
}

export async function loadPeoplePerHour(query, { fetchImpl = fetch, limit = 12 } = {}) {
  const url = `https://www.peopleperhour.com/freelance-jobs?keyword=${encodeURIComponent(query)}`;
  const html = await fetchPublicText(url, { fetchImpl });
  const board = boardById("peopleperhour");
  const jobs = parsePeoplePerHourHtml(html).slice(0, limit).map((job) => toJob({
    ...job,
    boardId: board.id,
    site: board.name,
    source: "live",
    linkLabel: "Open listing",
  }));
  if (!jobs.length) throw new Error("PeoplePerHour's public search page did not include job listings");
  return jobs;
}
