import { test } from "node:test";
import assert from "node:assert/strict";
import { loadConfig } from "../src/config.js";
import { bidAmount, draftBid } from "../src/draft.js";
import { candidateBody, candidateTitle, parseBid, projectIdFromTitle } from "../src/issues.js";
import { scoreProject } from "../src/score.js";
import { NOW, makeProject } from "./helpers.js";

const config = loadConfig({});

function candidateFor(project) {
  return { project, ...scoreProject(project, config, NOW) };
}

test("bid amount sits in the client's range and respects our floor", () => {
  assert.equal(bidAmount(makeProject({ budget: { minimum: 250, maximum: 750 } }), config), 500);
  assert.equal(bidAmount(makeProject({ budget: { minimum: 100, maximum: 300 } }), config), 250);
  assert.equal(bidAmount(makeProject({ budget: { minimum: 30, maximum: 200 } }), config), 200);
  assert.equal(bidAmount(makeProject({ currency: { code: "INR", exchange_rate: 0.0108 }, budget: { minimum: 12500, maximum: 37500 } }), config), 25000);
});

test("draft cites the brief, links the portfolio and stays within Freelancer's limit", () => {
  const bid = draftBid(candidateFor(makeProject()), config);
  assert.equal(bid.projectId, 1001);
  assert.equal(bid.period, 14);
  assert.match(bid.text, /Admin dashboard for our inventory/);
  assert.match(bid.text, /We track stock in Google Sheets/);
  assert.match(bid.text, /examples\/order-tracker/);
  assert.ok(bid.text.length <= 1500);
});

test("issue body round-trips through parseBid, including edits", () => {
  const project = makeProject();
  const bid = draftBid(candidateFor(project), config);
  const body = candidateBody(candidateFor(project), bid);
  assert.equal(projectIdFromTitle(candidateTitle(project)), 1001);

  const parsed = parseBid(body);
  assert.deepEqual(parsed.errors, []);
  assert.equal(parsed.amount, bid.amount);
  assert.equal(parsed.period, bid.period);
  assert.equal(parsed.text, bid.text);

  const edited = parseBid(body.replace(/^Amount: .*$/m, "Amount: 640").replace(/^Delivery days: .*$/m, "Delivery days: 9"));
  assert.equal(edited.amount, 640);
  assert.equal(edited.period, 9);
});

test("parseBid reports broken edits", () => {
  const { errors } = parseBid("Amount: abc\nDelivery days: 0\n<!-- bid-text-start -->\nshort\n<!-- bid-text-end -->");
  assert.equal(errors.length, 3);
});

test("a project title with brackets still yields the project ID", () => {
  assert.equal(projectIdFromTitle(candidateTitle(makeProject({ id: 42, title: "Fix (urgent) dashboard" }))), 42);
});
