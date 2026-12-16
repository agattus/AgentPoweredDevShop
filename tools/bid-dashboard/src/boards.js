import { suggestBid } from "./suggest.js";
import { suggestProposal } from "./propose.js";
import { formatBudget, formatPosted } from "./money.js";

export const USER_AGENT = "SanatriLabsBidDashboard/0.1 (+https://github.com/agattus/AgentPoweredDevShop; public pages only)";

export const LIVE_LIMIT = 12;

export const CANDIDATE_LIMIT = 200;

export function searchUrl(boardId, query) {
  const q = encodeURIComponent(query || "web app");
  const slug = String(query || "web app").trim().replace(/\s+/g, "-");
  switch (boardId) {
    case "upwork":
      return `https://www.upwork.com/nx/search/jobs/?q=${q}&sort=recency`;
    case "freelancer":
      return `https://www.freelancer.com/search/projects?q=${q}`;
    case "fiverr":
      return "https://www.fiverr.com/categories/programming-tech";
    case "peopleperhour":
      return `https://www.peopleperhour.com/freelance-jobs?keyword=${q}`;
    case "guru":
      return `https://www.guru.com/d/jobs/q/${encodeURIComponent(slug)}/`;
    case "contra":
      return `https://contra.com/jobs?query=${q}`;
    case "wellfound":
      return "https://wellfound.com/jobs";
    case "gun":
      return "https://gun.io/jobs/";
    case "arc":
      return "https://arc.dev/remote-jobs";
    case "toptal":
      return `https://www.toptal.com/freelance-jobs?q=${q}`;
    default:
      return "";
  }
}

const LINK_NOTE = {
  upwork: "This server cannot read Upwork. The site blocks the request. Example rows are not real jobs. Open search in your browser, then place the bid there yourself.",
  fiverr: "Fiverr does not publish buyer requests without a signed-in account, and this server is blocked from the site. Example rows are not real requests. The link opens the public programming category.",
  guru: "This server cannot read Guru. The site blocks the request. Example rows are not real jobs. Open search in your browser, then place the bid there yourself.",
  contra: "Contra's jobs page sends visitors to sign in, so there is no public feed to read. Example rows are not real jobs. Open the jobs page and sign in yourself.",
  toptal: "This server cannot read Toptal. The site blocks the request. Example rows are not real jobs. Open the public freelance jobs page in your browser.",
};

const LIVE_NOTE = {
  freelancer: "Live jobs from the public Freelancer projects API. No account is used.",
  peopleperhour: "Live jobs from the public PeoplePerHour freelance jobs search.",
  arc: "Live jobs embedded on the public Arc remote jobs page.",
  wellfound: "Live featured listings embedded on the public Wellfound jobs page. This is not the full signed-in search.",
  gun: "Live role blurbs from the public Gun.io jobs page. That page does not give each role its own URL or a budget, so each link opens the jobs page and the suggestion is flagged.",
};

function sample(boardId, id, title, budget) {
  return {
    id: `${boardId}:example:${id}`,
    title,
    budget,
    excerpt: "Fictional example so the dashboard is usable before a live feed exists for this board.",
  };
}

const SAMPLES = {
  freelancer: [
    sample("freelancer", "orders", "Example: Web app for tracking orders", { min: 500, max: 1200, currency: "USD", period: "fixed" }),
    sample("freelancer", "missing", "Example: Small internal tool, budget not stated", null),
  ],
  peopleperhour: [
    sample("peopleperhour", "site", "Example: Marketing site from a design", { min: 250, max: 250, currency: "USD", period: "fixed" }),
    sample("peopleperhour", "hour", "Example: Front-end fixes", { min: 25, max: 40, currency: "USD", period: "hour" }),
  ],
  arc: [
    sample("arc", "contract", "Example: Contract React engineer", { min: 40, max: 70, currency: "USD", period: "hour" }),
    sample("arc", "salary", "Example: Product engineer", { min: 90000, max: 130000, currency: "USD", period: "year" }),
  ],
  wellfound: [
    sample("wellfound", "role", "Example: Startup full-stack role", { min: 100000, max: 150000, currency: "USD", period: "year" }),
    sample("wellfound", "missing", "Example: Early team generalist", null),
  ],
  gun: [
    sample("gun", "backend", "Example: Backend engineer for a SaaS team", null),
    sample("gun", "react", "Example: Senior React engineer", null),
  ],
  upwork: [
    sample("upwork", "dashboard", "Example: Admin dashboard for a small team", { min: 1500, max: 3000, currency: "USD", period: "fixed" }),
    sample("upwork", "tests", "Example: Playwright tests for a checkout flow", { min: 800, max: 800, currency: "USD", period: "fixed" }),
  ],
  fiverr: [
    sample("fiverr", "figma", "Example: Landing page from a Figma file", { min: 150, max: 400, currency: "USD", period: "fixed" }),
    sample("fiverr", "layout", "Example: Fix a responsive layout bug", null),
  ],
  guru: [
    sample("guru", "booking", "Example: Internal booking tool", { min: 2000, max: 4500, currency: "USD", period: "fixed" }),
    sample("guru", "csv", "Example: CSV import for an orders spreadsheet", { min: 600, max: 600, currency: "USD", period: "fixed" }),
  ],
  contra: [
    sample("contra", "next", "Example: Next.js internal tool", { min: 3000, max: 6000, currency: "USD", period: "fixed" }),
    sample("contra", "api", "Example: API test suite", { min: 40, max: 80, currency: "USD", period: "hour" }),
  ],
  toptal: [
    sample("toptal", "senior", "Example: Senior dashboard build", { min: 8000, max: 12000, currency: "USD", period: "fixed" }),
    sample("toptal", "hourly", "Example: Test automation engagement", { min: 70, max: 110, currency: "USD", period: "hour" }),
  ],
};

export const BOARDS = [
  { id: "upwork", name: "Upwork", mode: "link" },
  { id: "freelancer", name: "Freelancer", mode: "live" },
  { id: "fiverr", name: "Fiverr", mode: "link" },
  { id: "peopleperhour", name: "PeoplePerHour", mode: "live" },
  { id: "guru", name: "Guru", mode: "link" },
  { id: "contra", name: "Contra", mode: "link" },
  { id: "wellfound", name: "Wellfound", mode: "live" },
  { id: "gun", name: "Gun.io", mode: "live" },
  { id: "arc", name: "Arc", mode: "live" },
  { id: "toptal", name: "Toptal", mode: "link" },
];

export function boardById(id) {
  return BOARDS.find((board) => board.id === id);
}

function skillList(value) {
  if (!Array.isArray(value)) return [];
  return value.map((skill) => String(skill || "").trim()).filter(Boolean);
}

export function toJob(partial) {
  const suggestion = suggestBid(partial.budget);
  const skills = skillList(partial.skills);
  const budgetLabel = formatBudget(partial.budget);
  if (partial.source === "example") {
    suggestion.reason = `Example only, not a live listing. ${suggestion.reason}`;
  }
  const proposal = suggestProposal({
    title: partial.title,
    excerpt: partial.source === "example" ? "" : partial.excerpt,
    skills,
    budgetLabel,
    suggestion,
  });
  return {
    id: partial.id,
    boardId: partial.boardId,
    site: partial.site,
    title: partial.title,
    excerpt: partial.excerpt || "",
    skills,
    budgetLabel,
    suggestion,
    proposal,
    postedAt: partial.postedAt || null,
    postedLabel: partial.postedLabel || "Date not listed",
    url: partial.url,
    linkLabel: partial.linkLabel || (partial.source === "example" ? "Open search" : "Open listing"),
    source: partial.source,
  };
}

export function exampleJobs(boardId, query) {
  const board = boardById(boardId);
  const url = searchUrl(boardId, query);
  return (SAMPLES[boardId] || []).map((item) => toJob({
    ...item,
    boardId,
    site: board.name,
    url,
    linkLabel: "Open search",
    source: "example",
    postedLabel: "Example",
  }));
}

export function liveMeta(boardId) {
  return LIVE_NOTE[boardId];
}

export function linkMeta(boardId) {
  return LINK_NOTE[boardId];
}

export function postedFromUnix(unixSeconds) {
  if (!unixSeconds) return { postedAt: null, postedLabel: "Date not listed" };
  const date = new Date(Number(unixSeconds) * 1000);
  if (Number.isNaN(date.getTime())) return { postedAt: null, postedLabel: "Date not listed" };
  return { postedAt: date.toISOString(), postedLabel: formatPosted(unixSeconds) };
}
