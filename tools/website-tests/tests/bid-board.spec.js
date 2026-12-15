import { expect, test } from "@playwright/test";

const waiting = {
  number: 12,
  title: "[Bid] Inventory dashboard for a clinic (#39100221)",
  state: "open",
  html_url: "https://github.com/agattus/AgentPoweredDevShop/issues/12",
  updated_at: "2026-12-14T22:00:00Z",
  labels: [{ name: "bid-candidate" }],
  body: `**Project:** [Inventory dashboard for a clinic](https://www.freelancer.com/projects/javascript/inventory-dashboard)
**Budget:** $300 to $800 USD (about $300 to $800 USD)
**Bids so far:** 6
**Fit:** internal-tool, score 9 (matched: dashboard, inventory)

Amount: 450
Currency: USD
Delivery days: 14

<!-- bid-text-start -->
I read your brief for the inventory dashboard and can build it as a small web app with tests.
<!-- bid-text-end -->`,
};

function mockGitHub(page, issues, runs = []) {
  return page.route("https://api.github.com/**", (route) => {
    const url = route.request().url();
    if (url.includes("/issues")) return route.fulfill({ json: issues });
    if (url.includes("/runs")) return route.fulfill({ json: { workflow_runs: runs } });
    return route.fulfill({ status: 404, body: "{}" });
  });
}

test("shows a real bid, the approve link, and an empty filter", async ({ page }) => {
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await mockGitHub(page, [waiting], [
    {
      status: "completed",
      conclusion: "success",
      created_at: "2026-12-15T03:17:00Z",
      html_url: "https://github.com/agattus/AgentPoweredDevShop/actions/runs/1",
    },
  ]);
  await page.goto("/");

  await expect(page.getByRole("heading", { level: 1, name: "Bids" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Inventory dashboard for a clinic" })).toBeVisible();
  await expect(page.getByText("$450 · ready in 14 days")).toBeVisible();
  await expect(page.getByText(/These three cards are examples/)).toHaveCount(0);
  await expect(page.getByRole("link", { name: "Approve this bid" })).toHaveAttribute(
    "href",
    "https://github.com/agattus/AgentPoweredDevShop/issues/12",
  );
  await expect(page.getByRole("link", { name: "See the project" })).toHaveAttribute(
    "href",
    "https://www.freelancer.com/projects/javascript/inventory-dashboard",
  );

  await page.locator("summary", { hasText: "Read the full bid" }).click();
  await expect(page.getByText(/small web app with tests/)).toBeVisible();

  await page.getByRole("tab", { name: "Won" }).click();
  await expect(page.getByText("Nothing in Won.")).toBeVisible();
  await page.getByRole("tab", { name: "Needs you" }).click();
  await expect(page.getByRole("heading", { name: "Inventory dashboard for a clinic" })).toBeVisible();

  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  expect(errors).toEqual([]);
});

test("labels example cards when GitHub has no bids", async ({ page }) => {
  await mockGitHub(page, []);
  await page.goto("/");
  await expect(page.getByText(/These three cards are examples/)).toBeVisible();
  await expect(page.getByRole("link", { name: "Approve this bid" })).toHaveCount(0);
  await expect(page.getByText("Example only").first()).toBeVisible();
  await page.getByRole("tab", { name: "Sent" }).click();
  await expect(page.getByRole("heading", { name: "Playwright tests for a booking site" })).toBeVisible();
});
