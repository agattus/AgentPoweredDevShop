import { FILTERS, SAMPLE_ISSUES, matchesFilter, summarize, toCard } from "./parse.js";

const REPO = "agattus/AgentPoweredDevShop";
const ISSUES_URL = `https://api.github.com/repos/${REPO}/issues?state=all&per_page=100`;
const RUNS_URL = `https://api.github.com/repos/${REPO}/actions/workflows/freelance-find.yml/runs?per_page=1`;

const list = document.querySelector("#list");
const banner = document.querySelector("#banner");
const searchStatus = document.querySelector("#search-status");
const checked = document.querySelector("#checked");

let cards = [];
let showingExamples = false;
let filter = "all";

const ACTION = {
  waiting: ["Approve this bid", "On the GitHub page, add the label named approved. The bid goes out within a minute."],
  failed: ["See what went wrong", "The comment on the GitHub issue explains why Freelancer refused it."],
  placing: ["Watch it send", "The bid is being placed now."],
  placed: ["View the bid", "This bid is on Freelancer. You get an email if you win it."],
  won: ["Open the win", "Accept the award on Freelancer if you have not already."],
  delivery: ["Open the checklist", "Work through this list to deliver the project."],
  lost: ["View details", "This bid was not awarded."],
  skipped: ["View details", "This one was closed without a bid."],
};

function when(iso) {
  if (!iso) return "";
  return new Intl.DateTimeFormat(undefined, {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(new Date(iso));
}

function link(href, className, text) {
  const anchor = document.createElement("a");
  anchor.className = className;
  anchor.href = href;
  anchor.target = "_blank";
  anchor.rel = "noopener noreferrer";
  anchor.textContent = text;
  return anchor;
}

function renderCard(card) {
  const article = document.createElement("article");
  article.className = "card";
  article.dataset.status = card.status;

  const top = document.createElement("div");
  top.className = "card-top";
  const pill = document.createElement("p");
  pill.className = "pill";
  pill.textContent = card.statusLabel;
  const time = document.createElement("p");
  time.className = "when";
  time.textContent = when(card.updatedAt);
  top.append(pill, time);

  const title = document.createElement("h2");
  title.textContent = card.title;

  article.append(top, title);

  if (card.amount || card.days) {
    const offer = document.createElement("p");
    offer.className = "offer";
    offer.textContent = [card.amount, card.days ? `ready in ${card.days} days` : ""].filter(Boolean).join(" · ");
    article.append(offer);
  }

  const facts = document.createElement("dl");
  facts.className = "facts";
  for (const [term, detail] of [
    ["Client budget", card.budget],
    ["Bids already in", card.bids],
    ["Why it fits", card.fit],
  ]) {
    if (!detail) continue;
    const dt = document.createElement("dt");
    dt.textContent = term;
    const dd = document.createElement("dd");
    dd.textContent = detail;
    facts.append(dt, dd);
  }
  if (facts.childElementCount) article.append(facts);

  if (card.bidText) {
    const details = document.createElement("details");
    details.className = "bid";
    const summary = document.createElement("summary");
    summary.textContent = "Read the full bid";
    const paragraph = document.createElement("p");
    paragraph.textContent = card.bidText;
    details.append(summary, paragraph);
    article.append(details);
  }

  const [actionLabel, hintText] = ACTION[card.status];
  const actions = document.createElement("div");
  actions.className = "actions";
  if (showingExamples || !card.issueUrl) {
    const disabled = document.createElement("span");
    disabled.className = "btn btn-primary";
    disabled.setAttribute("aria-disabled", "true");
    disabled.textContent = "Example only";
    actions.append(disabled);
  } else {
    actions.append(link(card.issueUrl, "btn btn-primary", actionLabel));
  }
  if (card.projectUrl && !showingExamples) actions.append(link(card.projectUrl, "btn btn-secondary", "See the project"));
  article.append(actions);

  if (!showingExamples) {
    const hint = document.createElement("p");
    hint.className = "hint";
    hint.textContent = hintText;
    article.append(hint);
  }
  return article;
}

function render() {
  const visible = cards.filter((card) => matchesFilter(card.status, filter));
  list.replaceChildren();
  if (!visible.length) {
    const empty = document.createElement("p");
    empty.className = "empty";
    const name = FILTERS.find((item) => item.id === filter)?.label ?? "All";
    empty.textContent = filter === "all" ? "No bids yet." : `Nothing in ${name}.`;
    list.append(empty);
    return;
  }
  for (const card of visible) list.append(renderCard(card));
}

function setFilter(next) {
  filter = next;
  for (const chip of document.querySelectorAll(".chip")) {
    const on = chip.dataset.filter === filter;
    chip.classList.toggle("is-on", on);
    chip.setAttribute("aria-selected", String(on));
  }
  render();
}

function showCounts() {
  const counts = summarize(cards);
  document.querySelector("#count-needs").textContent = String(counts.needs);
  document.querySelector("#count-sent").textContent = String(counts.sent);
  document.querySelector("#count-won").textContent = String(counts.won);
  document.querySelector("#count-passed").textContent = String(counts.passed);
}

async function loadSearchStatus() {
  try {
    const response = await fetch(RUNS_URL, { headers: { Accept: "application/vnd.github+json" } });
    if (!response.ok) return;
    const payload = await response.json();
    const run = payload.workflow_runs?.[0];
    if (!run) {
      searchStatus.textContent = "The project search has not run inside GitHub yet. It is scheduled every two hours.";
      return;
    }
    const result = run.conclusion === "success" ? "finished" : run.conclusion || run.status;
    searchStatus.textContent = `Last search ${when(run.created_at)} · ${result}.`;
  } catch {
    searchStatus.textContent = "";
  }
}

async function load() {
  checked.textContent = "Checking GitHub…";
  try {
    const response = await fetch(ISSUES_URL, { headers: { Accept: "application/vnd.github+json" } });
    if (!response.ok) throw new Error(String(response.status));
    const issues = await response.json();
    const live = issues.map(toCard).filter(Boolean);
    showingExamples = live.length === 0;
    cards = showingExamples ? SAMPLE_ISSUES.map(toCard).filter(Boolean) : live;
    banner.hidden = !showingExamples;
    banner.textContent = showingExamples
      ? "These three cards are examples, so you can see the layout. A real card has an Approve button that opens the GitHub issue, where you add the approved label. Examples disappear as soon as the agent finds a project."
      : "";
    checked.textContent = `Updated ${when(new Date().toISOString())}.`;
  } catch {
    showingExamples = true;
    cards = SAMPLE_ISSUES.map(toCard).filter(Boolean);
    banner.hidden = false;
    banner.textContent = "GitHub didn't respond, so these cards are examples. Refresh to try the live list again.";
    checked.textContent = "";
  }
  showCounts();
  render();
}

document.querySelector("#refresh").addEventListener("click", () => {
  load();
  loadSearchStatus();
});

for (const button of document.querySelectorAll("[data-filter]")) {
  button.addEventListener("click", () => setFilter(button.dataset.filter));
}

load();
loadSearchStatus();
