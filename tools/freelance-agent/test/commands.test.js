import { test } from "node:test";
import assert from "node:assert/strict";
import { loadConfig } from "../src/config.js";
import { findProjects, monitorBids, placeBid } from "../src/commands.js";
import { createFreelancerClient } from "../src/freelancer.js";
import { LABELS } from "../src/issues.js";
import { NOW, fakeGitHub, makeProject } from "./helpers.js";

const config = { ...loadConfig({}), searchQueries: ["admin dashboard", "playwright"] };
const quiet = () => {};

function fakeFreelancer({ projects = [], bids = [], placeError } = {}) {
  const placed = [];
  return {
    placed,
    async searchProjects() {
      return projects;
    },
    async getSelfId() {
      return 777;
    },
    async placeBid(args) {
      if (placeError) throw new Error(placeError);
      placed.push(args);
      return { id: 5555 };
    },
    async getMyBids() {
      return bids;
    },
  };
}

function labelsOf(issue) {
  return issue.labels.map((l) => l.name ?? l);
}

test("find opens one issue per new good fit and skips known projects", async () => {
  const github = fakeGitHub([{ number: 1, title: "[Bid] Old (#2002)", labels: [{ name: LABELS.candidate }], created_at: new Date(NOW).toISOString() }]);
  const freelancer = fakeFreelancer({
    projects: [makeProject({ id: 1001 }), makeProject({ id: 2002 }), makeProject({ id: 3003, title: "Crypto wallet" })],
  });
  const fresh = await findProjects(config, { freelancer, github, log: quiet, now: NOW });
  assert.deepEqual(fresh.map((c) => c.project.id), [1001]);
  const created = github.issues.find((issue) => issue.title.endsWith("(#1001)"));
  assert.ok(created.body.includes("Amount: 500"));
  assert.deepEqual(labelsOf(created), [LABELS.candidate]);
});

test("find closes candidates nobody approved within three days", async () => {
  const old = new Date(NOW - 4 * 24 * 3600 * 1000).toISOString();
  const github = fakeGitHub([
    { number: 1, title: "[Bid] Stale (#1)", labels: [{ name: LABELS.candidate }], created_at: old },
    { number: 2, title: "[Bid] Approved (#2)", labels: [{ name: LABELS.candidate }, { name: LABELS.approved }], created_at: old },
  ]);
  await findProjects(config, { freelancer: fakeFreelancer(), github, log: quiet, now: NOW });
  assert.equal(github.issues[0].state, "closed");
  assert.equal(github.issues[1].state, "open");
});

test("dry run prints drafts without touching GitHub", async () => {
  const lines = [];
  const fresh = await findProjects(config, { freelancer: fakeFreelancer({ projects: [makeProject()] }), github: null, dryRun: true, log: (l) => lines.push(l), now: NOW });
  assert.equal(fresh.length, 1);
  assert.ok(lines.some((l) => l.includes("I read your brief")));
});

async function approvedIssue(github, freelancer) {
  await findProjects(config, { freelancer, github, log: quiet, now: NOW });
  const issue = github.issues.at(-1);
  issue.labels.push({ name: LABELS.approved });
  return issue;
}

test("place bids from an approved issue and labels it", async () => {
  const github = fakeGitHub();
  const freelancer = fakeFreelancer({ projects: [makeProject()] });
  const issue = await approvedIssue(github, freelancer);
  issue.body = issue.body.replace(/^Amount: .*$/m, "Amount: 600");

  const result = await placeBid(config, { issueNumber: issue.number, freelancer, github, log: quiet });
  assert.equal(result.placed, true);
  assert.deepEqual(freelancer.placed[0], { projectId: 1001, bidderId: 777, amount: 600, period: 14, description: freelancer.placed[0].description });
  assert.ok(labelsOf(issue).includes(LABELS.placed));
  assert.match(issue.comments.at(-1), /bid ID 5555/);
});

test("place refuses issues not opened by the agent or not approved", async () => {
  const github = fakeGitHub([
    { number: 1, title: "[Bid] X (#1)", user: { login: "someone" }, labels: [{ name: LABELS.candidate }, { name: LABELS.approved }] },
    { number: 2, title: "[Bid] Y (#2)", user: { login: "github-actions[bot]" }, labels: [{ name: LABELS.candidate }] },
  ]);
  const freelancer = fakeFreelancer();
  assert.equal((await placeBid(config, { issueNumber: 1, freelancer, github, log: quiet })).placed, false);
  assert.equal((await placeBid(config, { issueNumber: 2, freelancer, github, log: quiet })).placed, false);
  assert.equal(freelancer.placed.length, 0);
});

test("place reports API failures and removes the approval so it can be retried", async () => {
  const github = fakeGitHub();
  const issue = await approvedIssue(github, fakeFreelancer({ projects: [makeProject()] }));
  const result = await placeBid(config, { issueNumber: issue.number, freelancer: fakeFreelancer({ placeError: "Not enough bids left" }), github, log: quiet });
  assert.equal(result.placed, false);
  assert.ok(labelsOf(issue).includes(LABELS.failed));
  assert.ok(!labelsOf(issue).includes(LABELS.approved));
  assert.match(issue.comments.at(-1), /Not enough bids left/);
});

test("monitor opens a delivery issue and emails when a bid is awarded, and closes lost bids", async () => {
  const github = fakeGitHub([
    { number: 1, title: "[Bid] Won project (#1001)", body: "**Project:** [Won project](https://www.freelancer.com/projects/x)", labels: [{ name: LABELS.candidate }, { name: LABELS.placed }] },
    { number: 2, title: "[Bid] Lost project (#2002)", body: "", labels: [{ name: LABELS.candidate }, { name: LABELS.placed }] },
    { number: 3, title: "[Bid] Pending project (#3003)", body: "", labels: [{ name: LABELS.candidate }, { name: LABELS.placed }] },
  ]);
  const freelancer = fakeFreelancer({
    bids: [
      { project_id: 1001, award_status: "awarded" },
      { project_id: 2002, award_status: "rejected" },
      { project_id: 3003, award_status: "pending" },
    ],
  });
  const emails = [];
  const outcomes = await monitorBids(config, { freelancer, github, sendEmail: async (m) => (emails.push(m), { sent: true }), log: quiet });

  assert.deepEqual(outcomes.map((o) => [o.issue, o.outcome]), [[1, "awarded"], [2, "not-won"]]);
  assert.equal(emails[0].subject, "Project won: Won project");
  assert.match(emails[0].text, /https:\/\/www\.freelancer\.com\/projects\/x/);
  const delivery = github.issues.find((i) => i.title === "Deliver: Won project");
  assert.ok(labelsOf(delivery).includes(LABELS.delivery));
  assert.ok(labelsOf(github.issues[0]).includes(LABELS.awarded));
  assert.equal(github.issues[1].state, "closed");
  assert.equal(github.issues[2].state, "open");

  const again = await monitorBids(config, { freelancer, github, sendEmail: async () => ({ sent: true }), log: quiet });
  assert.equal(again.filter((o) => o.outcome === "awarded").length, 0, "an awarded bid is only announced once");
});

test("the Freelancer client sends the token header and the bid payload", async () => {
  const requests = [];
  const fetchImpl = async (url, init) => {
    requests.push({ url: String(url), init });
    return new Response(JSON.stringify({ status: "success", result: { id: 9 } }), { status: 200 });
  };
  const client = createFreelancerClient({ apiBase: "https://api.test", token: "tok", fetchImpl });
  await client.placeBid({ projectId: 1, bidderId: 2, amount: 300, period: 7, description: "hello" });
  assert.equal(requests[0].url, "https://api.test/projects/0.1/bids/");
  assert.equal(requests[0].init.headers["freelancer-oauth-v1"], "tok");
  assert.deepEqual(JSON.parse(requests[0].init.body), { project_id: 1, bidder_id: 2, amount: 300, period: 7, milestone_percentage: 100, description: "hello" });

  const noToken = createFreelancerClient({ apiBase: "https://api.test", token: "", fetchImpl });
  await assert.rejects(noToken.getSelfId(), /FREELANCER_TOKEN is not set/);
});

test("the Freelancer client surfaces API errors", async () => {
  const fetchImpl = async () => new Response(JSON.stringify({ status: "error", message: "Invalid project" }), { status: 400 });
  const client = createFreelancerClient({ apiBase: "https://api.test", token: "tok", fetchImpl });
  await assert.rejects(client.placeBid({ projectId: 1, bidderId: 2, amount: 1, period: 1, description: "x" }), /Invalid project/);
});
