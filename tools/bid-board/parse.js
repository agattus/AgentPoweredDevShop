const REPO = "agattus/AgentPoweredDevShop";

const ALLOWED_HOSTS = new Set(["www.freelancer.com", "github.com"]);

export function safeUrl(value) {
  try {
    const url = new URL(value);
    if (url.protocol !== "https:") return "";
    if (!ALLOWED_HOSTS.has(url.hostname)) return "";
    if (url.hostname === "github.com" && !url.pathname.startsWith(`/${REPO}`)) return "";
    return url.href;
  } catch {
    return "";
  }
}

export function plainBudget(raw) {
  if (!raw) return "";
  const about = /about\s+(\$[\d,]+)\s+to\s+(\$[\d,]+)\s+USD/i.exec(raw);
  const own = raw.split("(")[0].trim();
  if (about && /USD/i.test(own)) return `${about[1]} to ${about[2]}`;
  if (about) return `${own} (about ${about[1]} to ${about[2]})`;
  return own;
}

export function plainFit(fit) {
  if (!fit) return "";
  const match = /^([a-z-]+),\s*score\s+\d+\s+\(matched:\s*([^)]+)\)/i.exec(fit);
  if (!match) return fit;
  const wordsInService = match[1].replace(/-/g, " ");
  const service = wordsInService.charAt(0).toUpperCase() + wordsInService.slice(1);
  const words = match[2].split(",").map((word) => word.trim()).filter(Boolean);
  const joined = words.length > 1 ? `${words.slice(0, -1).join(", ")} and ${words.at(-1)}` : words[0] ?? "";
  return joined ? `${service}. Matched ${joined}.` : service;
}

export function money(amount, currency) {
  if (!(Number(amount) > 0)) return "";
  const rounded = Math.round(Number(amount));
  if (!currency || currency === "USD") return `$${rounded.toLocaleString("en-US")}`;
  return `${rounded.toLocaleString("en-US")} ${currency}`;
}

function field(body, label) {
  return new RegExp(`^${label}:\\s*(.+)$`, "m").exec(body)?.[1]?.trim() ?? "";
}

export function statusFor(labels, state, title) {
  const names = new Set(labels);
  if (names.has("delivery") || /^Deliver:/.test(title ?? "")) return "delivery";
  if (names.has("awarded")) return "won";
  if (names.has("not-won")) return "lost";
  if (names.has("bid-failed")) return "failed";
  if (names.has("bid-placed")) return "placed";
  if (names.has("approved")) return "placing";
  if (names.has("bid-candidate") && state === "closed") return "skipped";
  if (names.has("bid-candidate")) return "waiting";
  return "";
}

export const STATUS_LABEL = {
  waiting: "Needs you",
  placing: "Sending",
  placed: "Bid sent",
  failed: "Needs a fix",
  won: "Won",
  delivery: "To deliver",
  lost: "Not won",
  skipped: "Skipped",
};

export const FILTERS = [
  { id: "all", label: "All" },
  { id: "needs", label: "Needs you", statuses: ["waiting", "failed"] },
  { id: "sent", label: "Sent", statuses: ["placing", "placed"] },
  { id: "won", label: "Won", statuses: ["won", "delivery"] },
  { id: "passed", label: "Passed", statuses: ["lost", "skipped"] },
];

export function matchesFilter(status, filterId) {
  const filter = FILTERS.find((item) => item.id === filterId);
  if (!filter || filter.id === "all") return true;
  return filter.statuses.includes(status);
}

export function toCard(issue) {
  if (!issue || issue.pull_request) return null;
  const labels = (issue.labels ?? []).map((label) => (typeof label === "string" ? label : label.name));
  const status = statusFor(labels, issue.state, issue.title);
  if (!status) return null;

  const body = issue.body ?? "";
  const project = /\*\*Project:\*\*\s*\[([^\]]+)\]\(([^)]+)\)/.exec(body);
  const budget = /\*\*Budget:\*\*\s*(.+)/.exec(body)?.[1]?.trim() ?? "";
  const bids = /\*\*Bids so far:\*\*\s*(\d+)/.exec(body)?.[1] ?? "";
  const fit = /\*\*Fit:\*\*\s*(.+)/.exec(body)?.[1]?.trim() ?? "";
  const start = body.indexOf("<!-- bid-text-start -->");
  const end = body.indexOf("<!-- bid-text-end -->");
  const bidText = start >= 0 && end > start ? body.slice(start + "<!-- bid-text-start -->".length, end).trim() : "";
  const titleFromIssue = (issue.title ?? "")
    .replace(/^\[Bid\]\s*/, "")
    .replace(/^Deliver:\s*/, "")
    .replace(/\s*\(#\d+\)\s*$/, "");

  return {
    number: issue.number,
    status,
    statusLabel: STATUS_LABEL[status],
    title: project?.[1] || titleFromIssue || "Untitled project",
    projectUrl: safeUrl(project?.[2] ?? ""),
    issueUrl: safeUrl(issue.html_url ?? `https://github.com/${REPO}/issues/${issue.number}`),
    amount: money(field(body, "Amount"), field(body, "Currency")),
    days: field(body, "Delivery days"),
    budget: plainBudget(budget),
    bids,
    fit: plainFit(fit),
    bidText,
    updatedAt: issue.updated_at ?? issue.created_at ?? "",
  };
}

export function summarize(cards) {
  const count = (statuses) => cards.filter((card) => statuses.includes(card.status)).length;
  return {
    needs: count(["waiting", "failed"]),
    sent: count(["placing", "placed"]),
    won: count(["won", "delivery"]),
    passed: count(["lost", "skipped"]),
  };
}

function exampleIssue(partial) {
  return {
    state: "open",
    labels: [{ name: "bid-candidate" }],
    updated_at: "2026-12-14T22:30:00Z",
    ...partial,
  };
}

export const SAMPLE_ISSUES = [
  exampleIssue({
    number: 101,
    html_url: `https://github.com/${REPO}/issues/101`,
    title: "[Bid] Inventory dashboard for a small clinic (#39100001)",
    body: `**Project:** [Inventory dashboard for a small clinic](https://www.freelancer.com/projects/web-development/inventory-dashboard)
**Budget:** $300 to $800 USD (about $300 to $800 USD)
**Bids so far:** 6
**Fit:** internal-tool, score 9 (matched: dashboard, inventory)

Amount: 450
Currency: USD
Delivery days: 14

<!-- bid-text-start -->
I read your brief for the clinic inventory dashboard. I would replace the spreadsheet with a small web app: item list, low-stock alerts, and a CSV export, covered by automated tests. I use AI coding agents and I review and test everything myself before you see it.
<!-- bid-text-end -->`,
  }),
  exampleIssue({
    number: 102,
    html_url: `https://github.com/${REPO}/issues/102`,
    title: "[Bid] Playwright tests for a booking site (#39100002)",
    labels: [{ name: "bid-candidate" }, { name: "bid-placed" }],
    body: `**Project:** [Playwright tests for a booking site](https://www.freelancer.com/projects/software-testing/playwright-booking)
**Budget:** $400 to $900 USD (about $400 to $900 USD)
**Bids so far:** 11
**Fit:** test-automation, score 8 (matched: playwright, end to end)

Amount: 650
Currency: USD
Delivery days: 10

<!-- bid-text-start -->
I read your brief for booking-site tests. I would add Playwright coverage for search, booking, and the confirmation email, and wire it to run on every change.
<!-- bid-text-end -->`,
  }),
  exampleIssue({
    number: 103,
    html_url: `https://github.com/${REPO}/issues/103`,
    title: "[Bid] Order export to replace a spreadsheet (#39100003)",
    labels: [{ name: "bid-candidate" }, { name: "bid-placed" }, { name: "awarded" }],
    body: `**Project:** [Order export to replace a spreadsheet](https://www.freelancer.com/projects/web-development/order-export)
**Budget:** $500 to $1200 USD (about $500 to $1200 USD)
**Bids so far:** 4
**Fit:** internal-tool, score 10 (matched: spreadsheet, order tracking)

Amount: 800
Currency: USD
Delivery days: 14

<!-- bid-text-start -->
I read your brief for the order export. I would build a tracked order list with status changes and a CSV download, then hand over the code and the tests.
<!-- bid-text-end -->`,
  }),
];
