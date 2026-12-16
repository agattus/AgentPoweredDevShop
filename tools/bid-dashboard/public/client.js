const status = document.querySelector("#status");
const sources = document.querySelector("#sources");
const jobs = document.querySelector("#jobs");
const filters = document.querySelector("#filters");
const form = document.querySelector("#search-form");
const queryInput = document.querySelector("#q");
const refresh = document.querySelector("#refresh");

let payload = null;
let sourceFilter = "all";
let boardFilter = "all";

form.addEventListener("submit", (event) => {
  event.preventDefault();
  load(false);
});

refresh.addEventListener("click", () => load(true));

filters.addEventListener("click", (event) => {
  const button = event.target.closest("button[data-filter]");
  if (!button) return;
  const kind = button.dataset.filter;
  const value = button.dataset.value;
  if (kind === "source") sourceFilter = value;
  if (kind === "board") boardFilter = value;
  renderFilters();
  renderJobs();
});

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text != null) node.textContent = text;
  return node;
}

function externalLink(href, className, text) {
  const link = el("a", className, text);
  link.href = href;
  link.target = "_blank";
  link.rel = "noopener noreferrer";
  return link;
}

function pill(source) {
  return source === "live"
    ? el("span", "pill pill-live", "Live")
    : el("span", "pill pill-example", "Example");
}

function boardPill(status) {
  if (status === "live") return el("span", "pill pill-live", "Live");
  if (status === "empty") return el("span", "pill pill-empty", "No match");
  return el("span", "pill pill-example", "Example");
}

function renderSources() {
  sources.replaceChildren();
  for (const board of payload.boards) {
    const card = el("article", "source");
    const title = el("h3");
    title.append(el("span", null, board.name), boardPill(board.status));
    const note = el("p", null, board.note);
    card.append(title, note, externalLink(board.searchUrl, "btn btn-ghost btn-small", "Open search"));
    sources.append(card);
  }
}

function renderFilters() {
  if (!filters.querySelector("button")) {
    const specs = [
      ["source", "all", "All"],
      ["source", "live", "Live"],
      ["source", "example", "Examples"],
      ["board", "all", "All boards"],
      ...payload.boards.map((board) => ["board", board.id, board.name]),
    ];
    for (const [kind, value, label] of specs) {
      const button = el("button", "chip", label);
      button.type = "button";
      button.dataset.filter = kind;
      button.dataset.value = value;
      filters.append(button);
    }
  }
  for (const button of filters.querySelectorAll("button")) {
    const on = button.dataset.filter === "source"
      ? button.dataset.value === sourceFilter
      : button.dataset.value === boardFilter;
    button.classList.toggle("is-on", on);
    button.setAttribute("aria-pressed", on ? "true" : "false");
  }
}

function visibleJobs() {
  return payload.jobs.filter((job) => {
    if (sourceFilter !== "all" && job.source !== sourceFilter) return false;
    if (boardFilter !== "all" && job.boardId !== boardFilter) return false;
    return true;
  });
}

function renderJobs() {
  const rows = visibleJobs();
  const wrap = el("div", "table-wrap");
  if (!rows.length) {
    const board = payload.boards.find((item) => item.id === boardFilter);
    const message = board?.status === "empty"
      ? `No public listings matched “${payload.query}”.`
      : "Nothing matches this filter.";
    wrap.append(el("p", "empty", message));
    jobs.replaceChildren(wrap);
    return;
  }
  const table = document.createElement("table");
  table.append(el("caption", "visually-hidden", "Jobs and suggested bids"));
  const head = document.createElement("thead");
  const headRow = document.createElement("tr");
  for (const label of ["Site", "Job", "Budget", "Suggested bid", "Why this bid", "Posted"]) {
    headRow.append(el("th", null, label));
  }
  head.append(headRow);
  const body = document.createElement("tbody");
  for (const job of rows) {
    const row = document.createElement("tr");
    if (job.source === "example") row.className = "is-example";
    row.append(
      cell("Site", siteCell(job)),
      cell("Job", jobCell(job)),
      cell("Budget", el("span", "nowrap", job.budgetLabel)),
      cell("Suggested bid", bidCell(job)),
      cell("Why this bid", el("p", "why", job.suggestion.reason)),
      cell("Posted", el("span", "nowrap", job.postedLabel)),
    );
    body.append(row);
  }
  table.append(head, body);
  wrap.append(table);
  jobs.replaceChildren(wrap);
}

function cell(label, node) {
  const td = document.createElement("td");
  td.dataset.label = label;
  td.append(node);
  return td;
}

function siteCell(job) {
  const wrap = el("div");
  wrap.append(el("strong", null, job.site), document.createTextNode(" "), pill(job.source));
  return wrap;
}

function jobCell(job) {
  const wrap = el("div");
  wrap.append(externalLink(job.url, "title-link", job.title));
  if (job.excerpt) wrap.append(el("p", "excerpt", job.excerpt));
  const shownSkills = (job.skills || []).filter((skill) => !String(job.excerpt || "").toLowerCase().includes(skill.toLowerCase()));
  if (shownSkills.length) wrap.append(el("p", "skills", shownSkills.join(", ")));
  const action = externalLink(job.url, "open-link", job.linkLabel);
  action.setAttribute("aria-label", `${job.linkLabel}: ${job.title}`);
  wrap.append(action);
  return wrap;
}

function bidCell(job) {
  const wrap = el("div");
  const amount = el("p", job.suggestion.budgetMissing ? "bid missing" : "bid nowrap", job.suggestion.label);
  wrap.append(amount);
  return wrap;
}

async function load(fresh) {
  const query = queryInput.value.trim() || "web app";
  queryInput.value = query;
  status.textContent = "Loading public listings…";
  const params = new URLSearchParams({ q: query });
  if (fresh) params.set("fresh", "1");
  try {
    const response = await fetch(`/api/jobs?${params}`);
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    payload = await response.json();
    const live = payload.jobs.filter((job) => job.source === "live").length;
    const examples = payload.jobs.length - live;
    status.textContent = `${live} live jobs and ${examples} example rows for “${payload.query}”. Nothing on this page submits a bid.`;
    renderSources();
    filters.replaceChildren();
    renderFilters();
    renderJobs();
  } catch {
    status.textContent = "The dashboard could not load listings. Start it with npm start and open this page from that server.";
  }
}

load(false);
