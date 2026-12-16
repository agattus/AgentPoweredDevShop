import { boardById, postedFromUnix, toJob } from "../boards.js";
import { fetchPublicText } from "../http.js";
import { readNextData } from "../html-json.js";

function arcBudget(job) {
  const hourly = job.minHourlyRate != null || job.maxHourlyRate != null;
  const yearly = job.minAnnualSalary != null || job.maxAnnualSalary != null;
  const contract = job.jobType === "contract";
  if (hourly && (contract || !yearly)) {
    return { min: job.minHourlyRate ?? null, max: job.maxHourlyRate ?? null, currency: "USD", period: "hour" };
  }
  if (yearly) {
    return { min: job.minAnnualSalary ?? null, max: job.maxAnnualSalary ?? null, currency: "USD", period: "year" };
  }
  if (hourly) {
    return { min: job.minHourlyRate ?? null, max: job.maxHourlyRate ?? null, currency: "USD", period: "hour" };
  }
  return null;
}

function skillNames(value) {
  if (!Array.isArray(value)) return [];
  return value.map((item) => {
    if (typeof item === "string") return item.trim();
    return String(item?.name || item?.title || item?.label || "").trim();
  }).filter(Boolean);
}

function mapArcJob(job, kind) {
  if (!job?.title || !job?.urlString || !job?.randomKey) return null;
  const posted = postedFromUnix(job.postedAt);
  const bits = [job.experienceLevel, job.jobType, job.company?.name].filter(Boolean);
  return {
    id: `arc:${job.randomKey}`,
    title: String(job.title),
    excerpt: bits.join(" · "),
    skills: skillNames(job.categories || job.skills || job.tags),
    budget: arcBudget(job),
    url: `https://arc.dev/remote-jobs/${kind}/${job.urlString}-${job.randomKey}`,
    ...posted,
  };
}

export function parseArcHtml(html) {
  const data = readNextData(html);
  const page = data?.props?.pageProps;
  if (!page) return [];
  const own = (page.arcJobs || []).map((job) => mapArcJob(job, "details"));
  const external = (page.externalJobs || []).map((job) => mapArcJob(job, "j"));
  return [...own, ...external].filter(Boolean);
}

export async function loadArc({ fetchImpl = fetch, limit = 12 } = {}) {
  const html = await fetchPublicText("https://arc.dev/remote-jobs", { fetchImpl });
  const board = boardById("arc");
  const jobs = parseArcHtml(html).slice(0, limit).map((job) => toJob({
    ...job,
    boardId: board.id,
    site: board.name,
    source: "live",
    linkLabel: "Open listing",
  }));
  if (!jobs.length) throw new Error("Arc's public remote jobs page did not include listings");
  return jobs;
}
