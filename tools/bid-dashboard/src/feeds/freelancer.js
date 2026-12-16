import { boardById, postedFromUnix, toJob, USER_AGENT } from "../boards.js";
import { truncate } from "../text.js";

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
    return {
      id: `freelancer:${project.id}`,
      title: String(project.title),
      excerpt: truncate(project.preview_description || project.description || ""),
      budget,
      url: `https://www.freelancer.com/projects/${project.seo_url}`,
      ...posted,
    };
  });
}

export async function loadFreelancer(query, { fetchImpl = fetch, limit = 12 } = {}) {
  const url = new URL("https://www.freelancer.com/api/projects/0.1/projects/active/");
  url.searchParams.set("query", query);
  url.searchParams.set("limit", String(limit));
  url.searchParams.set("compact", "true");
  url.searchParams.set("job_details", "true");
  url.searchParams.set("sort_field", "time_submitted");
  const response = await fetchImpl(url, {
    headers: { Accept: "application/json", "User-Agent": USER_AGENT },
    signal: AbortSignal.timeout(8000),
  });
  if (!response.ok) throw new Error(`Freelancer public API returned HTTP ${response.status}`);
  const data = await response.json();
  if (data.status && data.status !== "success") throw new Error("Freelancer public API did not return projects");
  const board = boardById("freelancer");
  return parseFreelancerPayload(data).slice(0, limit).map((job) => toJob({
    ...job,
    boardId: board.id,
    site: board.name,
    source: "live",
    linkLabel: "Open listing",
  }));
}
