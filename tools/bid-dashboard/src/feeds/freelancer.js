import { boardById, postedFromUnix, toJob, USER_AGENT } from "../boards.js";
import { truncate } from "../text.js";

const PAGE_SIZE = 100;

function skillNames(project) {
  if (!Array.isArray(project.jobs)) return [];
  return project.jobs.map((job) => {
    if (typeof job === "string") return job.trim();
    return String(job?.name || "").trim();
  }).filter(Boolean);
}

export function parseFreelancerPayload(data) {
  const projects = data?.result?.projects;
  if (!Array.isArray(projects)) return [];
  return projects.filter((project) => project && project.id && project.title && project.seo_url && !project.nonpublic).map((project) => {
    const min = project.budget?.minimum;
    const max = project.budget?.maximum;
    const budget = min == null && max == null
      ? null
      : {
        min: min ?? null,
        max: max ?? null,
        currency: project.currency?.code || "USD",
        period: String(project.type || "").toLowerCase() === "hourly" ? "hour" : "fixed",
      };
    const posted = postedFromUnix(project.time_submitted || project.submitdate);
    const count = Number(project.bid_stats?.bid_count);
    return {
      id: `freelancer:${project.id}`,
      title: String(project.title),
      excerpt: truncate(project.preview_description || project.description || ""),
      skills: skillNames(project),
      bidCount: Number.isInteger(count) && count >= 0 ? count : null,
      budget,
      url: `https://www.freelancer.com/projects/${project.seo_url}`,
      ...posted,
    };
  });
}

async function fetchFreelancerPage(query, { fetchImpl, limit, offset }) {
  const url = new URL("https://www.freelancer.com/api/projects/0.1/projects/active/");
  url.searchParams.set("query", query);
  url.searchParams.set("limit", String(limit));
  url.searchParams.set("offset", String(offset));
  url.searchParams.set("compact", "true");
  url.searchParams.set("job_details", "true");
  const response = await fetchImpl(url, {
    headers: { Accept: "application/json", "User-Agent": USER_AGENT },
    signal: AbortSignal.timeout(8000),
  });
  if (!response.ok) throw new Error(`Freelancer public API returned HTTP ${response.status}`);
  const data = await response.json();
  if (data.status && data.status !== "success") throw new Error("Freelancer public API did not return projects");
  return parseFreelancerPayload(data);
}

export async function loadFreelancer(query, { fetchImpl = fetch, limit = PAGE_SIZE } = {}) {
  const pageSize = Math.min(PAGE_SIZE, limit);
  const collected = [];
  const seen = new Set();
  for (let offset = 0; collected.length < limit; offset += pageSize) {
    const page = await fetchFreelancerPage(query, { fetchImpl, limit: pageSize, offset });
    for (const job of page) {
      if (seen.has(job.id)) continue;
      seen.add(job.id);
      collected.push(job);
    }
    if (page.length < pageSize) break;
  }
  const board = boardById("freelancer");
  return collected.slice(0, limit).map((job) => toJob({
    ...job,
    boardId: board.id,
    site: board.name,
    source: "live",
    linkLabel: "Open listing",
  }));
}
