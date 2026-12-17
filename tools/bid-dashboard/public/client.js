const status = document.querySelector("#status");
const sources = document.querySelector("#sources");
const jobs = document.querySelector("#jobs");
const filters = document.querySelector("#filters");
const form = document.querySelector("#search-form");
const queryInput = document.querySelector("#q");
const refresh = document.querySelector("#refresh");

let payload = null;
let boardFilter = "all";
let profileFilter = true;

form.addEventListener("submit", (event) => {
  event.preventDefault();
  load(false);
});

refresh.addEventListener("click", () => load(true));

filters.addEventListener("click", (event) => {
  const button = event.target.closest("button[data-filter]");
  if (!button) return;
  if (button.dataset.filter === "profile") profileFilter = !profileFilter;
  if (button.dataset.filter === "board") boardFilter = button.dataset.value;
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

function boardPill(status) {
  if (status === "live") return el("span", "pill pill-live", "Live");
  if (status === "empty") return el("span", "pill pill-empty", "No match");
  return el("span", "pill pill-example", "Unavailable");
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
      ["profile", "profile", "For my skills"],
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
    const on = button.dataset.filter === "profile" ? profileFilter : button.dataset.value === boardFilter;
    button.classList.toggle("is-on", on);
    button.setAttribute("aria-pressed", on ? "true" : "false");
  }
}

function visibleJobs() {
  return payload.jobs.filter((job) => {
    if (boardFilter !== "all" && job.boardId !== boardFilter) return false;
    if (profileFilter && (job.matchesProfile !== true || job.crowded)) return false;
    return true;
  }).sort((a, b) => {
    if (!profileFilter) return 0;
    const left = a.bidCount == null ? Number.POSITIVE_INFINITY : a.bidCount;
    const right = b.bidCount == null ? Number.POSITIVE_INFINITY : b.bidCount;
    return left - right;
  });
}

function renderJobs() {
  const rows = visibleJobs();
  const wrap = el("div", "table-wrap");
  if (!rows.length) {
    const board = payload.boards.find((item) => item.id === boardFilter);
    const skillMatches = payload.jobs.filter((job) => {
      if (boardFilter !== "all" && job.boardId !== boardFilter) return false;
      return job.matchesProfile === true;
    });
    let message = "No public listings matched this search.";
    if (profileFilter && skillMatches.length && skillMatches.every((job) => job.crowded)) {
      message = "Listings match your skills, but each already has 40 or more bids.";
    } else if (profileFilter && boardFilter === "all") message = "No listings match your profile skills with fewer than 40 bids.";
    else if (profileFilter) message = "No listings on this board match your profile skills with fewer than 40 bids.";
    else if (board?.status === "empty") message = `No public listings matched “${payload.query}”.`;
    else if (board?.status === "unavailable") message = board.note;
    else if (payload.boards.every((item) => item.status === "unavailable")) message = "The public feeds could not be read.";
    else if (boardFilter !== "all") message = "Nothing matches this filter.";
    wrap.append(el("p", "empty", message));
    jobs.replaceChildren(wrap);
    return;
  }
  const table = document.createElement("table");
  table.append(el("caption", "visually-hidden", "Jobs, suggested bids, and suggested proposals"));
  const head = document.createElement("thead");
  const headRow = document.createElement("tr");
  for (const label of ["Site", "Job", "Budget", "Suggested bid", "Why this bid", "Posted"]) {
    headRow.append(el("th", null, label));
  }
  head.append(headRow);
  const body = document.createElement("tbody");
  for (const job of rows) {
    const row = document.createElement("tr");
    row.className = "job-main";
    row.append(
      cell("Site", siteCell(job)),
      cell("Job", jobCell(job)),
      cell("Budget", el("span", "nowrap", job.budgetLabel)),
      cell("Suggested bid", bidCell(job)),
      cell("Why this bid", el("p", "why", job.suggestion.reason)),
      cell("Posted", el("span", "nowrap", job.postedLabel)),
    );
    const proposalRow = document.createElement("tr");
    proposalRow.className = "proposal-row";
    const proposalCell = document.createElement("td");
    proposalCell.colSpan = 6;
    proposalCell.className = "proposal-cell";
    proposalCell.append(proposalBlock(job));
    proposalRow.append(proposalCell);
    body.append(row, proposalRow);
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
  wrap.append(el("strong", null, job.site), document.createTextNode(" "), el("span", "pill pill-live", "Live"));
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
  if (job.bidCount != null) {
    wrap.append(el("p", job.crowded ? "bid-count is-crowded" : "bid-count", `${job.bidCount} bids already`));
  }
  return wrap;
}

const copyTimers = new WeakMap();

function proposalBlock(job) {
  const proposal = job.proposal || { label: "Suggestion", text: "", copyable: true };
  const copyable = proposal.copyable !== false;
  const wrap = el("div", copyable ? "proposal" : "proposal is-outside");
  const head = el("div", "proposal-head");
  head.append(
    el("p", "proposal-title", "Describe your proposal"),
    el("span", copyable ? "pill pill-suggestion" : "pill pill-example", proposal.label || "Suggestion"),
  );
  if (copyable) {
    const button = el("button", "btn btn-ghost btn-small");
    button.type = "button";
    const buttonLabel = el("span", null, "Copy");
    button.append(buttonLabel, el("span", "visually-hidden", ` suggested proposal for ${job.title}`));
    button.addEventListener("click", () => copyProposal(proposal.text, button, buttonLabel));
    head.append(button);
  }
  const hint = copyable
    ? "Paste this into the proposal field and edit it before you send. This page does not send it."
    : "Do not paste this into the proposal field. It does not match the profile. This page does not send a bid.";
  wrap.append(head, el("p", "proposal-text", proposal.text), el("p", "proposal-hint", hint));
  return wrap;
}

async function copyProposal(text, button, buttonLabel) {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
    } else {
      copyWithSelection(text);
    }
    markCopied(button, buttonLabel);
  } catch {
    try {
      copyWithSelection(text);
      markCopied(button, buttonLabel);
    } catch {
      buttonLabel.textContent = "Copy failed";
      scheduleRestore(button, buttonLabel);
    }
  }
}

function copyWithSelection(text) {
  const area = document.createElement("textarea");
  area.value = text;
  area.setAttribute("readonly", "");
  area.style.position = "fixed";
  area.style.left = "-999px";
  document.body.append(area);
  area.select();
  const ok = document.execCommand("copy");
  area.remove();
  if (!ok) throw new Error("copy failed");
}

function markCopied(button, buttonLabel) {
  buttonLabel.textContent = "Copied";
  scheduleRestore(button, buttonLabel);
}

function scheduleRestore(button, buttonLabel) {
  const previous = copyTimers.get(button);
  if (previous) clearTimeout(previous);
  copyTimers.set(button, setTimeout(() => {
    buttonLabel.textContent = "Copy";
  }, 2000));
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
    const open = payload.jobs.filter((job) => job.matchesProfile === true && !job.crowded).length;
    status.textContent = `${payload.jobs.length} live jobs for “${payload.query}”. ${open} match your skills with fewer than 40 bids. Nothing on this page submits a bid.`;
    renderSources();
    filters.replaceChildren();
    renderFilters();
    renderJobs();
  } catch {
    status.textContent = "The dashboard could not load listings. Start it with npm start and open this page from that server.";
  }
}

load(false);
