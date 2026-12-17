import assert from "node:assert/strict";
import { once } from "node:events";
import test from "node:test";
import { suggestBid } from "../src/suggest.js";
import { matchesProfile, suggestProposal } from "../src/propose.js";
import { parsePayText } from "../src/money.js";
import { parseFreelancerPayload } from "../src/feeds/freelancer.js";
import { parsePeoplePerHourHtml } from "../src/feeds/peopleperhour.js";
import { parseArcHtml } from "../src/feeds/arc.js";
import { parseWellfoundHtml } from "../src/feeds/wellfound.js";
import { parseGunHtml } from "../src/feeds/gun.js";
import { collectJobs } from "../src/collect.js";
import { queryWords, rankJobs } from "../src/match.js";
import { createApp } from "../src/server.js";
import { createWebApp } from "../src/index.js";
import { toJob, USER_AGENT } from "../src/boards.js";

test("suggests a point inside a budget band and flags a missing budget", () => {
  const range = suggestBid({ min: 500, max: 1500, currency: "USD", period: "fixed" });
  assert.equal(range.budgetMissing, false);
  assert.equal(range.amount, 900);
  assert.equal(range.label, "$900");
  assert.match(range.reason, /40%/);
  assert.match(range.reason, /not a guarantee/);

  const single = suggestBid({ min: 100, max: 100, currency: "USD", period: "fixed" });
  assert.equal(single.amount, 85);
  assert.match(single.reason, /85%/);

  const hourly = suggestBid({ min: 40, max: 80, currency: "USD", period: "hour" });
  assert.equal(hourly.amount, 56);
  assert.equal(hourly.label, "$56/hr");

  const yearly = suggestBid({ min: 74000, max: 129000, currency: "USD", period: "year" });
  assert.equal(yearly.amount, 96000);
  assert.equal(yearly.label, "$96,000/yr");

  const missing = suggestBid(null);
  assert.equal(missing.amount, null);
  assert.equal(missing.budgetMissing, true);
  assert.equal(missing.label, "Budget missing");
});

test("suggests a short proposal from the listing and skips missing fields", () => {
  const suggestion = suggestBid({ min: 500, max: 1500, currency: "USD", period: "fixed" });
  const full = suggestProposal({
    title: "Build an orders dashboard",
    excerpt: "Replace a spreadsheet.",
    skills: ["JavaScript", "JavaScript", "Web Development"],
    budgetLabel: "$500–$1,500",
    suggestion,
  });
  assert.equal(full.label, "Suggestion");
  assert.equal(full.copyable, true);
  assert.equal(full.matchesProfile, true);
  assert.equal(matchesProfile({ title: "Build an orders dashboard", excerpt: "Replace a spreadsheet.", skills: ["JavaScript"] }), true);
  assert.match(full.text, /Build an orders dashboard/);
  assert.match(full.text, /The listing says: Replace a spreadsheet\./);
  assert.match(full.text, /also on my profile are JavaScript and Web Development/);
  assert.match(full.text, /I would offer \$900 against the stated budget of \$500–\$1,500/);
  assert.match(full.text, /internal web tools/);
  assert.doesNotMatch(full.text, /\b(years|certified|expert|portfolio)\b/i);
  assert.doesNotMatch(full.text, /^Hi\b/);
  assert.doesNotMatch(full.text, /I can do the work/);

  const hourly = suggestProposal({
    title: "Front-end fixes",
    skills: ["CSS"],
    budgetLabel: "$25–$40/hr",
    suggestion: suggestBid({ min: 25, max: 40, currency: "USD", period: "hour" }),
  });
  assert.equal(hourly.copyable, true);
  assert.match(hourly.text, /\$31\/hr against the stated budget of \$25–\$40\/hr/);
  assert.doesNotMatch(hourly.text, /The listing says/);
  assert.doesNotMatch(hourly.text, /\bCSS\b/);

  const missing = suggestProposal({
    title: "Example: Small internal tool, budget not stated",
    excerpt: "",
    skills: [],
    budgetLabel: "Not listed",
    suggestion: suggestBid(null),
  });
  assert.match(missing.text, /"Small internal tool, budget not stated"/);
  assert.match(missing.text, /No budget is listed/);
  assert.doesNotMatch(missing.text, /Example:/);
  assert.doesNotMatch(missing.text, /\$\d/);

  const many = suggestProposal({
    title: "React site build",
    skills: ["PHP", "HTML", "CSS", "React", "Node.js", "API", "MySQL"],
    budgetLabel: "Not listed",
    suggestion: suggestBid(null),
  });
  assert.match(many.text, /React and Node\.js/);
  assert.doesNotMatch(many.text, /PHP|MySQL|The listing names these skills/);

  const logo = suggestProposal({
    title: "Modern Restaurant/Bar/Gaming Facility Logo Design",
    excerpt: "I need a distinctive logo for a new casual comfort food Restaurant/Bar/Gaming Facility. The design s",
    skills: ["Logo Design", "Illustrator"],
    budgetLabel: "$250–$750",
    suggestion: suggestBid({ min: 250, max: 750, currency: "USD", period: "fixed" }),
  });
  assert.equal(logo.label, "Outside profile");
  assert.equal(logo.copyable, false);
  assert.equal(logo.matchesProfile, false);
  assert.equal(matchesProfile({ title: "Modern Restaurant/Bar/Gaming Facility Logo Design", skills: ["Logo Design", "Illustrator"] }), false);
  assert.match(logo.text, /does not match it/);
  assert.match(logo.text, /Modern Restaurant\/Bar\/Gaming Facility Logo Design/);
  assert.doesNotMatch(logo.text, /The design s/);
  assert.doesNotMatch(logo.text, /I can do the work/);
  assert.doesNotMatch(logo.text, /I would offer/);
  assert.doesNotMatch(logo.text, /The listing names these skills/);

  const cutOff = suggestProposal({
    title: "Orders dashboard",
    excerpt: "Replace the spreadsheet the team uses today. The design s",
    skills: ["JavaScript"],
    budgetLabel: "$500–$1,500",
    suggestion,
  });
  assert.equal(cutOff.copyable, true);
  assert.match(cutOff.text, /The listing says: Replace the spreadsheet the team uses today\./);
  assert.doesNotMatch(cutOff.text, /The design s/);

  const orders = toJob({
    id: "freelancer:orders",
    boardId: "freelancer",
    site: "Freelancer",
    title: "Web app for tracking orders",
    budget: { min: 500, max: 1200, currency: "USD", period: "fixed" },
    url: "https://www.freelancer.com/projects/orders",
    source: "live",
  });
  const missingJob = toJob({
    id: "freelancer:missing",
    boardId: "freelancer",
    site: "Freelancer",
    title: "Small internal tool, budget not stated",
    budget: null,
    url: "https://www.freelancer.com/projects/missing",
    source: "live",
  });
  assert.equal(orders.source, "live");
  assert.equal(orders.matchesProfile, true);
  assert.equal(orders.bidCount, null);
  assert.equal(orders.crowded, false);
  assert.equal(missingJob.matchesProfile, true);
  const crowded = toJob({
    id: "freelancer:crowded",
    boardId: "freelancer",
    site: "Freelancer",
    title: "Web app for orders",
    skills: ["JavaScript"],
    bidCount: 213,
    budget: { min: 250, max: 750, currency: "USD", period: "fixed" },
    url: "https://www.freelancer.com/projects/crowded",
    source: "live",
  });
  assert.equal(crowded.matchesProfile, true);
  assert.equal(crowded.crowded, true);
  assert.equal(crowded.bidCount, 213);
  assert.match(orders.proposal.text, /Web app for tracking orders/);
  assert.match(orders.proposal.text, /\$775/);
  assert.match(missingJob.proposal.text, /No budget is listed/);
});

test("keeps a suggestion inside a narrow band", () => {
  const narrow = suggestBid({ min: 1000, max: 1010, currency: "USD", period: "fixed" });
  assert.ok(narrow.amount >= 1000 && narrow.amount <= 1010);
});

test("reads public price strings and ignores equity percents", () => {
  assert.deepEqual(parsePayText("$45 /hr"), { min: 45, max: 45, currency: "USD", period: "hour" });
  assert.deepEqual(parsePayText("$7.7K"), { min: 7700, max: 7700, currency: "USD", period: "fixed" });
  assert.deepEqual(parsePayText("$100k – $150k • 0.1% – 0.5%", { defaultPeriod: "year" }), { min: 100000, max: 150000, currency: "USD", period: "year" });
  assert.deepEqual(parsePayText("₹4L – ₹7L • No equity", { defaultPeriod: "year" }), { min: 400000, max: 700000, currency: "INR", period: "year" });
  assert.deepEqual(parsePayText("$7,700 Looking for a developer"), { min: 7700, max: 7700, currency: "USD", period: "fixed" });
  assert.equal(parsePayText("No budget yet"), null);
});

test("parses a Freelancer public API payload into listing links", () => {
  const jobs = parseFreelancerPayload({
    status: "success",
    result: {
      projects: [
        {
          id: 42,
          title: "Build an orders dashboard",
          seo_url: "web-app/Build-an-orders-dashboard-42",
          type: "fixed",
          budget: { minimum: 500, maximum: 1500 },
          currency: { code: "USD" },
          time_submitted: 1797448277,
          preview_description: "Replace a spreadsheet.",
          jobs: [{ id: 9, name: "JavaScript" }, { id: 10, name: "  " }, "Web Development"],
          bid_stats: { bid_count: 12 },
        },
        {
          id: 43,
          title: "Hidden",
          seo_url: "hidden",
          nonpublic: true,
          budget: { minimum: 10, maximum: 20 },
          currency: { code: "USD" },
        },
        {
          id: 44,
          title: "Hourly help",
          seo_url: "javascript/Hourly-help-44",
          type: "hourly",
          budget: { minimum: 20, maximum: 40 },
          currency: { code: "GBP" },
          time_submitted: 1797440000,
          bid_stats: { bid_count: 213 },
        },
      ],
    },
  });
  assert.equal(jobs.length, 2);
  assert.equal(jobs[0].url, "https://www.freelancer.com/projects/web-app/Build-an-orders-dashboard-42");
  assert.deepEqual(jobs[0].skills, ["JavaScript", "Web Development"]);
  assert.equal(jobs[0].bidCount, 12);
  assert.equal(jobs[1].bidCount, 213);
  assert.equal(jobs[0].budget.period, "fixed");
  assert.equal(jobs[1].budget.currency, "GBP");
  assert.equal(jobs[1].budget.period, "hour");
});

test("parses PeoplePerHour public search cards", () => {
  const html = `
    <div class="card__price foo"><span>$45 /hr</span></div>
    <h6><a class="item__url extra" href="https://www.peopleperhour.com/freelance-jobs/technology-programming/website-development/figma-to-html-css-4525946">Figma to HTML/CSS</a></h6>
    <p class="item__desc extra">Convert the design.</p>
    <div class="card__footer extra"><div><span>2 months ago</span><span>25 proposals</span></div></div>
    <div class="card__price foo"><span>$100</span></div>
    <h6><a class="item__url extra" href="https://www.peopleperhour.com/freelance-jobs/technology-programming/website-development/orders-tool-99">Orders tool</a></h6>
    <p class="item__desc extra">A small internal tool.</p>
    <div class="card__footer extra"><div><span>3 hours ago</span></div></div>
  `;
  const jobs = parsePeoplePerHourHtml(html);
  assert.equal(jobs.length, 2);
  assert.equal(jobs[0].budget.period, "hour");
  assert.equal(jobs[0].budget.min, 45);
  assert.equal(jobs[0].postedLabel, "2 months ago");
  assert.equal(jobs[0].bidCount, 25);
  assert.equal(jobs[1].bidCount, null);
  assert.equal(jobs[0].url.endsWith("4525946"), true);
  assert.equal(jobs[1].budget.min, 100);
  assert.equal(jobs[1].budget.period, "fixed");
});

test("parses Arc and Wellfound public page data and Gun.io role cards", () => {
  const arc = parseArcHtml(`<script id="__NEXT_DATA__" type="application/json">${JSON.stringify({
    props: {
      pageProps: {
        arcJobs: [{
          randomKey: "abc123",
          title: "DevOps Engineer",
          urlString: "devops-engineer",
          jobType: "contract",
          experienceLevel: "senior",
          postedAt: 1797368261,
          minHourlyRate: 35,
          maxHourlyRate: 50,
        }],
        externalJobs: [{
          randomKey: "ext1",
          title: "Support lead",
          urlString: "support-lead",
          postedAt: 1796688000,
          company: { name: "Lever" },
        }],
      },
    },
  })}</script>`);
  assert.equal(arc[0].url, "https://arc.dev/remote-jobs/details/devops-engineer-abc123");
  assert.equal(arc[0].budget.period, "hour");
  assert.equal(arc[1].url, "https://arc.dev/remote-jobs/j/support-lead-ext1");
  assert.equal(arc[1].budget, null);

  const wellfound = parseWellfoundHtml(`<script id="__NEXT_DATA__" type="application/json">${JSON.stringify({
    props: {
      pageProps: {
        apolloState: {
          data: {
            "Startup:9": { __typename: "Startup", id: "9", name: "Ligatrix", slug: "ligatrix" },
            "JobListing:2": {
              __typename: "JobListing",
              id: "2",
              slug: "sales-lead",
              title: "Sales lead",
              compensation: "$80k – $120k",
              liveStartAt: 1797500000,
              remote: true,
              startup: { __ref: "Startup:9" },
            },
            "JobListing:1": {
              __typename: "JobListing",
              id: "1",
              slug: "backend-engineer",
              title: "Backend engineer",
              compensation: "$100k – $150k • 0.1% – 0.5%",
              liveStartAt: 1797400000,
              remote: true,
              primaryRole: { slug: "backend-engineer" },
              startup: { __ref: "Startup:9" },
            },
          },
        },
      },
    },
  })}</script>`);
  assert.equal(wellfound[0].title, "Backend engineer");
  assert.equal(wellfound[0].url, "https://wellfound.com/jobs/1-backend-engineer");
  assert.equal(wellfound[0].budget.max, 150000);
  assert.equal(wellfound[0].excerpt, "Ligatrix · Remote");
  assert.deepEqual(wellfound[0].skills, ["backend engineer"]);

  const gun = parseGunHtml(`
    <h2>Ignore this heading</h2>
    <div class="card-default flex">
      <h2>AI/ML backend engineer</h2>
      <p class="text-16">You&#039;ll own the pipelines.</p>
      <div class="flex flex-wrap"><span>Python</span></div>
    </div>
  `);
  assert.equal(gun.length, 1);
  assert.equal(gun[0].title, "AI/ML backend engineer");
  assert.match(gun[0].excerpt, /You'll own the pipelines/);
  assert.match(gun[0].excerpt, /Python/);
  assert.deepEqual(gun[0].skills, ["Python"]);
  assert.equal(gun[0].url, "https://gun.io/jobs/");
  assert.equal(gun[0].budget, null);
});

function responseFor(body, { json = false, status = 200 } = {}) {
  return {
    ok: status >= 200 && status < 300,
    status,
    json: async () => (json ? body : JSON.parse(body)),
    text: async () => (json ? JSON.stringify(body) : body),
  };
}

function liveFetch(url, init) {
  const href = String(url);
  assert.equal(init.headers["User-Agent"], USER_AGENT);
  assert.equal(init.headers.Authorization, undefined);
  assert.equal(init.headers["freelancer-oauth-v1"], undefined);
  if (href.includes("freelancer.com/api")) {
    const parsed = new URL(href);
    assert.equal(parsed.searchParams.get("sort_field"), null);
    assert.ok(parsed.searchParams.get("query"));
    assert.equal(parsed.searchParams.get("job_details"), "true");
    return responseFor({
      status: "success",
      result: {
        projects: [{
          id: 42,
          title: "Build a web app for orders",
          seo_url: "web-app/Build-an-orders-dashboard-42",
          type: "fixed",
          budget: { minimum: 500, maximum: 1500 },
          currency: { code: "USD" },
          time_submitted: 1797448277,
          preview_description: "Replace a spreadsheet.",
          jobs: [{ name: "JavaScript" }],
          bid_stats: { bid_count: 8 },
        }, {
          id: 77,
          title: "Another web app",
          seo_url: "web-app/Another-web-app-77",
          type: "fixed",
          budget: { minimum: 400, maximum: 800 },
          currency: { code: "USD" },
          time_submitted: 1797448000,
          preview_description: "A web app for the team.",
          jobs: [{ name: "React" }],
          bid_stats: { bid_count: 213 },
        }, {
          id: 99,
          title: "Astrology chart reading",
          seo_url: "other/Astrology-chart-reading-99",
          type: "fixed",
          budget: { minimum: 50, maximum: 80 },
          currency: { code: "USD" },
          time_submitted: 1797449000,
          preview_description: "Nightly star notes.",
        }],
      },
    }, { json: true });
  }
  if (href.includes("peopleperhour.com")) {
    assert.match(href, /keyword=/);
    return responseFor(`
      <div class="card__price"><span>$100</span></div>
      <a class="item__url" href="https://www.peopleperhour.com/freelance-jobs/technology-programming/website-development/orders-tool-99">Orders web app</a>
      <p class="item__desc">A tool.</p>
      <div class="card__footer"><span>today</span></div>
      <div class="card__price"><span>$40</span></div>
      <a class="item__url" href="https://www.peopleperhour.com/freelance-jobs/design/logo-77">Logo refresh</a>
      <p class="item__desc">A new mark.</p>
      <div class="card__footer"><span>today</span></div>
    `);
  }
  if (href.includes("arc.dev")) {
    return responseFor(`<script id="__NEXT_DATA__">${JSON.stringify({ props: { pageProps: { arcJobs: [{ randomKey: "abc", title: "Web app engineer", urlString: "web-app-engineer", jobType: "contract", minHourlyRate: 35, maxHourlyRate: 50, postedAt: 1797368261, categories: [{ name: "React" }] }, { randomKey: "sales", title: "Support lead", urlString: "support-lead", jobType: "fulltime", postedAt: 1797000000 }], externalJobs: [] } } })}</script>`);
  }
  if (href.includes("wellfound.com")) {
    return responseFor(`<script id="__NEXT_DATA__">${JSON.stringify({ props: { pageProps: { apolloState: { data: { "JobListing:1": { __typename: "JobListing", id: "1", slug: "web-app-engineer", title: "Web app engineer", compensation: "$100k – $150k", liveStartAt: 1797400000, remote: true, primaryRole: { slug: "backend-engineer" } }, "JobListing:2": { __typename: "JobListing", id: "2", slug: "sales-lead", title: "Sales lead", compensation: "$80k – $90k", liveStartAt: 1797500000, remote: true } } } } } })}</script>`);
  }
  if (href.includes("gun.io")) {
    return responseFor(`
      <div class="card-default"><h2>Web app engineer</h2><p>Ships the product.</p><div><span>React</span></div></div>
      <div class="card-default"><h2>Copywriter</h2><p>Writes emails.</p><div><span>Marketing</span></div></div>
    `);
  }
  throw new Error(`unexpected url ${href}`);
}

test("collects live jobs without sending credentials", async () => {
  const body = await collectJobs({ query: "web app", fetchImpl: liveFetch });
  assert.equal(body.submitsBids, false);
  assert.equal(body.query, "web app");
  const liveBoards = body.boards.filter((board) => board.mode === "live");
  assert.deepEqual(liveBoards.map((board) => board.status), ["live", "live", "live", "live", "live"]);
  const freelancer = body.jobs.find((job) => job.id === "freelancer:42");
  assert.equal(freelancer.source, "live");
  assert.equal(freelancer.suggestion.amount, 900);
  assert.equal(freelancer.excerpt, "Replace a spreadsheet.");
  assert.deepEqual(freelancer.skills, ["JavaScript"]);
  assert.equal(freelancer.proposal.label, "Suggestion");
  assert.equal(freelancer.matchesProfile, true);
  assert.equal(freelancer.bidCount, 8);
  assert.equal(freelancer.crowded, false);
  const crowdedJob = body.jobs.find((job) => job.id === "freelancer:77");
  assert.equal(crowdedJob.crowded, true);
  assert.equal(crowdedJob.bidCount, 213);
  assert.match(freelancer.proposal.text, /Build a web app for orders/);
  assert.match(freelancer.proposal.text, /Replace a spreadsheet/);
  assert.match(freelancer.proposal.text, /JavaScript/);
  assert.match(freelancer.proposal.text, /\$900/);
  assert.doesNotMatch(freelancer.proposal.text, /^Hi\b/);
  assert.equal(freelancer.url, "https://www.freelancer.com/projects/web-app/Build-an-orders-dashboard-42");
  assert.equal(body.jobs.some((job) => job.id === "freelancer:99"), false);
  assert.equal(body.jobs.some((job) => job.title === "Logo refresh"), false);
  assert.equal(body.jobs.some((job) => job.title === "Support lead"), false);
  assert.equal(body.jobs.some((job) => job.title === "Sales lead"), false);
  assert.equal(body.jobs.some((job) => job.title === "Copywriter"), false);
  assert.equal(body.jobs.every((job) => job.source === "live"), true);
  assert.equal(body.boards.some((board) => ["upwork", "fiverr", "guru", "contra", "toptal"].includes(board.id)), false);
  assert.equal(body.jobs.some((job) => job.source === "example"), false);
});

test("keeps a live job only when every search word appears, and ranks title matches first", () => {
  assert.deepEqual(queryWords("validation for the engineer"), ["validation", "engineer"]);
  const jobs = [
    { id: "excerpt", title: "QA role", excerpt: "Needs a validation engineer for lab work.", skills: [] },
    { id: "split", title: "Engineer doing validation work", excerpt: "", skills: [] },
    { id: "phrase", title: "Validation Engineer", excerpt: "Device work.", skills: [] },
    { id: "skills", title: "Night shift", excerpt: "On call.", skills: ["Validation", "Engineering"] },
    { id: "miss", title: "Validation checklist", excerpt: "A form.", skills: ["Excel"] },
    { id: "happy", title: "Happy path review", excerpt: "Notes.", skills: [] },
    { id: "application", title: "Mobile application", excerpt: "", skills: [] },
  ];
  assert.deepEqual(rankJobs(jobs, "validation engineer").map((job) => job.id), ["phrase", "split", "excerpt", "skills"]);
  assert.deepEqual(rankJobs(jobs, "app").map((job) => job.id), ["application"]);
  assert.equal(rankJobs([{ title: "Happy path", excerpt: "Notes.", skills: [] }], "app").length, 0);
  assert.equal(rankJobs([{ title: "Kitchen appliances", excerpt: "Camper parts.", skills: [] }], "app").length, 0);
  assert.equal(rankJobs([{ title: "Marketing website", excerpt: "", skills: [] }], "web").length, 1);
  assert.equal(rankJobs([{ title: "Contract engineering", excerpt: "", skills: [] }], "engineer").length, 1);
});

test("says when a live board has no match and does not invent rows", async () => {
  const body = await collectJobs({ query: "validation engineer", fetchImpl: liveFetch });
  const liveBoards = body.boards.filter((board) => board.mode === "live");
  assert.ok(liveBoards.every((board) => board.status === "empty"));
  assert.ok(liveBoards.every((board) => board.jobCount === 0));
  assert.ok(liveBoards.every((board) => board.note.includes('No public listings matched "validation engineer".')));
  assert.equal(body.jobs.length, 0);
  assert.equal(body.jobs.some((job) => job.title === "Build a web app for orders"), false);
});

test("shows no rows when a public feed fails", async () => {
  const body = await collectJobs({
    query: "dashboard",
    fetchImpl: async () => {
      throw new Error("blocked");
    },
  });
  for (const board of body.boards) {
    assert.equal(board.status, "unavailable");
    assert.match(board.error, /blocked/);
    assert.equal(board.jobCount, 0);
  }
  assert.equal(body.jobs.length, 0);
});

test("hono entry returns live jobs", async () => {
  let calls = 0;
  const app = createWebApp({
    fetchImpl: async (url, init) => {
      calls += 1;
      return liveFetch(url, init);
    },
  });
  const response = await app.request("http://localhost/api/jobs?q=web%20app");
  assert.equal(response.status, 200);
  assert.equal(response.headers.get("cache-control"), "no-store");
  const payload = await response.json();
  assert.equal(payload.submitsBids, false);
  assert.equal(payload.jobs.some((job) => job.source === "live" && job.url.startsWith("https://www.freelancer.com/projects/")), true);
  assert.equal(payload.jobs.some((job) => job.source === "example"), false);
  const afterFirst = calls;
  await app.request("http://localhost/api/jobs?q=web%20app");
  assert.equal(calls, afterFirst);
  const page = await app.request("http://localhost/");
  assert.equal(page.status, 200);
  assert.match(await page.text(), /never submits one/);
  const missing = await app.request("http://localhost/secret");
  assert.equal(missing.status, 404);
});

test("serves the page and the jobs API", async () => {
  let calls = 0;
  const server = createApp({
    fetchImpl: async (url, init) => {
      calls += 1;
      return liveFetch(url, init);
    },
  });
  const listening = once(server, "listening");
  server.listen(0, "127.0.0.1");
  await listening;
  const { port } = server.address();
  try {
    const page = await fetch(`http://127.0.0.1:${port}/`);
    const html = await page.text();
    assert.equal(page.status, 200);
    assert.match(html, /never submits one/);
    assert.match(html, /suggested bid/i);
    assert.match(html, /Describe your proposal/);
    assert.match(html, /For my skills/);

    const first = await fetch(`http://127.0.0.1:${port}/api/jobs?q=web%20app`);
    const payload = await first.json();
    assert.equal(payload.jobs.some((job) => job.url.startsWith("https://www.freelancer.com/projects/")), true);
    const liveJob = payload.jobs.find((job) => job.id === "freelancer:42");
    assert.match(liveJob.proposal.text, /Replace a spreadsheet/);
    assert.equal(liveJob.proposal.label, "Suggestion");
    const afterFirst = calls;
    await fetch(`http://127.0.0.1:${port}/api/jobs?q=web%20app`);
    assert.equal(calls, afterFirst);
    await fetch(`http://127.0.0.1:${port}/api/jobs?q=web%20app&fresh=1`);
    assert.ok(calls > afterFirst);
    const missing = await fetch(`http://127.0.0.1:${port}/secret`);
    assert.equal(missing.status, 404);

    const other = await fetch(`http://127.0.0.1:${port}/api/jobs?q=validation%20engineer`);
    const otherBody = await other.json();
    assert.equal(otherBody.jobs.some((job) => job.source === "live"), false);
    assert.equal(otherBody.jobs.some((job) => job.title === "Build a web app for orders"), false);
    assert.ok(otherBody.boards.every((board) => board.status === "empty"));
    assert.equal(otherBody.jobs.length, 0);
  } finally {
    server.close();
    await once(server, "close");
  }
});
