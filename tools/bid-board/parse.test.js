import assert from "node:assert/strict";
import test from "node:test";
import { matchesFilter, plainBudget, plainFit, safeUrl, statusFor, summarize, toCard } from "./parse.js";

const body = `**Project:** [Clinic inventory](https://www.freelancer.com/projects/web-development/clinic)
**Budget:** $300 to $800 USD (about $300 to $800 USD)
**Bids so far:** 6
**Fit:** internal-tool, score 9 (matched: dashboard)

Amount: 450
Currency: USD
Delivery days: 14

<!-- bid-text-start -->
I read your brief and would build the inventory app with tests.
<!-- bid-text-end -->`;

test("a candidate issue becomes a card that needs you", () => {
  const card = toCard({
    number: 12,
    state: "open",
    title: "[Bid] Clinic inventory (#99)",
    html_url: "https://github.com/agattus/AgentPoweredDevShop/issues/12",
    labels: [{ name: "bid-candidate" }],
    body,
    updated_at: "2026-12-14T22:00:00Z",
  });
  assert.equal(card.status, "waiting");
  assert.equal(card.title, "Clinic inventory");
  assert.equal(card.amount, "$450");
  assert.equal(card.days, "14");
  assert.equal(card.bids, "6");
  assert.equal(card.budget, "$300 to $800");
  assert.equal(card.fit, "Internal tool. Matched dashboard.");
  assert.equal(plainFit("test-automation, score 8 (matched: playwright, end to end)"), "Test automation. Matched playwright and end to end.");
  assert.equal(plainBudget("₹5000 to ₹9000 INR (about $60 to $110 USD)"), "₹5000 to ₹9000 INR (about $60 to $110)");
  assert.match(card.bidText, /inventory app/);
  assert.equal(card.projectUrl, "https://www.freelancer.com/projects/web-development/clinic");
});

test("awarded outranks placed, and a closed candidate is skipped", () => {
  assert.equal(statusFor(["bid-candidate", "bid-placed", "awarded"], "open", "[Bid] A"), "won");
  assert.equal(statusFor(["bid-candidate"], "closed", "[Bid] A"), "skipped");
  assert.equal(statusFor(["delivery"], "open", "Deliver: A"), "delivery");
  assert.equal(statusFor(["bug"], "open", "Something else"), "");
});

test("pull requests and unsafe links are dropped", () => {
  assert.equal(toCard({ pull_request: {}, labels: [{ name: "bid-candidate" }], title: "[Bid] A" }), null);
  assert.equal(safeUrl("javascript:alert(1)"), "");
  assert.equal(safeUrl("https://evil.example/phish"), "");
  assert.equal(safeUrl("https://github.com/other/repo/issues/1"), "");
});

test("filters and summary counts group the board", () => {
  const cards = [
    { status: "waiting" },
    { status: "failed" },
    { status: "placed" },
    { status: "won" },
    { status: "skipped" },
  ];
  assert.deepEqual(summarize(cards), { needs: 2, sent: 1, won: 1, passed: 1 });
  assert.equal(matchesFilter("failed", "needs"), true);
  assert.equal(matchesFilter("placed", "needs"), false);
  assert.equal(matchesFilter("won", "all"), true);
});
