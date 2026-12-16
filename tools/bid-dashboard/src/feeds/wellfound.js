import { boardById, postedFromUnix, toJob } from "../boards.js";
import { fetchPublicText } from "../http.js";
import { readNextData } from "../html-json.js";
import { parsePayText } from "../money.js";

const SOFTWARE = /engineer|developer|software|frontend|backend|full[\s-]?stack|devops|programmer/i;

export function parseWellfoundHtml(html) {
  const data = readNextData(html);
  const apollo = data?.props?.pageProps?.apolloState?.data;
  if (!apollo || typeof apollo !== "object") return [];
  const jobs = [];
  for (const value of Object.values(apollo)) {
    if (!value || value.__typename !== "JobListing" || !value.id || !value.slug || !value.title) continue;
    const startup = value.startup?.__ref ? apollo[value.startup.__ref] : null;
    const posted = postedFromUnix(value.liveStartAt);
    const where = [startup?.name, value.remote ? "Remote" : null].filter(Boolean).join(" · ");
    jobs.push({
      id: `wellfound:${value.id}`,
      title: String(value.title),
      excerpt: where,
      budget: parsePayText(value.compensation, { defaultPeriod: "year" }),
      url: `https://wellfound.com/jobs/${value.id}-${value.slug}`,
      software: SOFTWARE.test(`${value.title} ${value.primaryRole?.slug || ""}`),
      postedUnix: Number(value.liveStartAt) || 0,
      ...posted,
    });
  }
  jobs.sort((a, b) => Number(b.software) - Number(a.software) || b.postedUnix - a.postedUnix);
  return jobs.map((job) => {
    delete job.software;
    delete job.postedUnix;
    return job;
  });
}

export async function loadWellfound({ fetchImpl = fetch, limit = 12 } = {}) {
  const html = await fetchPublicText("https://wellfound.com/jobs", { fetchImpl });
  const board = boardById("wellfound");
  const jobs = parseWellfoundHtml(html).slice(0, limit).map((job) => toJob({
    ...job,
    boardId: board.id,
    site: board.name,
    source: "live",
    linkLabel: "Open listing",
  }));
  if (!jobs.length) throw new Error("Wellfound's public jobs page did not include listings");
  return jobs;
}
