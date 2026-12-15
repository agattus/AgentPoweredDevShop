import { test } from "node:test";
import assert from "node:assert/strict";
import { loadConfig } from "../src/config.js";
import { budgetUsd, pickCandidates, scoreProject } from "../src/score.js";
import { NOW, makeProject } from "./helpers.js";

const config = loadConfig({});

test("a fresh, well-paid internal tool project is a good fit", () => {
  const result = scoreProject(makeProject(), config, NOW);
  assert.equal(result.eligible, true);
  assert.equal(result.service, "internal-tool");
  assert.ok(result.matched.includes("admin dashboard"));
});

test("a Playwright project maps to test automation", () => {
  const result = scoreProject(
    makeProject({ title: "Playwright end-to-end tests for our SaaS", description: "We need Playwright test automation for 8 user journeys, running in GitHub Actions on every pull request. Our app is React with a REST API. Please share similar automated testing work you have done before." }),
    config,
    NOW,
  );
  assert.equal(result.eligible, true);
  assert.equal(result.service, "test-automation");
});

test("excluded topics, wrong type, low budget, too many bids and old posts are rejected", () => {
  const cases = [
    [{ title: "Crypto admin dashboard" }, /excluded: crypto/],
    [{ type: "hourly" }, /project type hourly/],
    [{ budget: { minimum: 30, maximum: 100 } }, /budget below/],
    [{ bid_stats: { bid_count: 120 } }, /120 bids/],
    [{ time_submitted: NOW / 1000 - 72 * 3600 }, /posted 72h ago/],
    [{ frontend_project_status: "closed" }, /not open/],
  ];
  for (const [overrides, reason] of cases) {
    const result = scoreProject(makeProject(overrides), config, NOW);
    assert.equal(result.eligible, false, JSON.stringify(overrides));
    assert.match(result.reasons[0], reason);
  }
});

test("keywords match whole words only", () => {
  const result = scoreProject(makeProject({ description: `${makeProject().description} Built for a robotics lab.` }), config, NOW);
  assert.equal(result.eligible, true, "'robotics' must not trigger the 'bot' exclusion");
});

test("budgets convert to USD with the API's exchange rate", () => {
  assert.deepEqual(budgetUsd(makeProject({ currency: { code: "INR", exchange_rate: 0.0108 }, budget: { minimum: 25000, maximum: 50000 } })), { min: 270, max: 540 });
});

test("pickCandidates dedupes and sorts by score", () => {
  const strong = makeProject({ id: 1, title: "Internal tool: admin panel and admin dashboard" });
  const weaker = makeProject({ id: 2 });
  const picked = pickCandidates([weaker, strong, strong], config, NOW);
  assert.deepEqual(picked.map((c) => c.project.id), [1, 2]);
});
