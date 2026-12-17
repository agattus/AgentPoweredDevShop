import { suggestBid } from "./suggest.js";
import { matchesProfile, suggestProposal } from "./propose.js";
import { formatBudget, formatPosted } from "./money.js";

export const USER_AGENT = "SanatriLabsBidDashboard/0.1 (+https://github.com/agattus/AgentPoweredDevShop; public pages only)";

export const LIVE_LIMIT = 12;

export const CANDIDATE_LIMIT = 200;

// Same limit the freelance agent uses. A new bid past this many is unlikely to be seen.
export const CROWDED_BID_COUNT = 40;

export function searchUrl(boardId, query) {
  const q = encodeURIComponent(query || "web app");
  switch (boardId) {
    case "freelancer":
      return `https://www.freelancer.com/search/projects?q=${q}`;
    case "peopleperhour":
      return `https://www.peopleperhour.com/freelance-jobs?keyword=${q}`;
    case "wellfound":
      return "https://wellfound.com/jobs";
    case "gun":
      return "https://gun.io/jobs/";
    case "arc":
      return "https://arc.dev/remote-jobs";
    default:
      return "";
  }
}

const LIVE_NOTE = {
  freelancer: "Live jobs from the public Freelancer projects API. No account is used.",
  peopleperhour: "Live jobs from the public PeoplePerHour freelance jobs search.",
  arc: "Live jobs embedded on the public Arc remote jobs page.",
  wellfound: "Live featured listings embedded on the public Wellfound jobs page. This is not the full signed-in search.",
  gun: "Live role blurbs from the public Gun.io jobs page. That page does not give each role its own URL or a budget, so each link opens the jobs page and the suggestion is flagged.",
};

export const BOARDS = [
  { id: "freelancer", name: "Freelancer", mode: "live" },
  { id: "peopleperhour", name: "PeoplePerHour", mode: "live" },
  { id: "wellfound", name: "Wellfound", mode: "live" },
  { id: "gun", name: "Gun.io", mode: "live" },
  { id: "arc", name: "Arc", mode: "live" },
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
  const proposal = suggestProposal({
    title: partial.title,
    excerpt: partial.excerpt,
    skills,
    budgetLabel,
    suggestion,
  });
  const bidCount = Number.isInteger(partial.bidCount) && partial.bidCount >= 0 ? partial.bidCount : null;
  const crowded = bidCount != null && bidCount >= CROWDED_BID_COUNT;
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
    matchesProfile: matchesProfile({ title: partial.title, excerpt: partial.excerpt, skills }),
    bidCount,
    crowded,
    postedAt: partial.postedAt || null,
    postedLabel: partial.postedLabel || "Date not listed",
    url: partial.url,
    linkLabel: partial.linkLabel || "Open listing",
    source: "live",
  };
}

export function liveMeta(boardId) {
  return LIVE_NOTE[boardId];
}

export function postedFromUnix(unixSeconds) {
  if (!unixSeconds) return { postedAt: null, postedLabel: "Date not listed" };
  const date = new Date(Number(unixSeconds) * 1000);
  if (Number.isNaN(date.getTime())) return { postedAt: null, postedLabel: "Date not listed" };
  return { postedAt: date.toISOString(), postedLabel: formatPosted(unixSeconds) };
}
