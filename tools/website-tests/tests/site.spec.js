import { expect, test } from "@playwright/test";

async function fillContact(page, { name = "Jordan Lee", email = "jordan@example.com", message = "Our stock levels live in a spreadsheet and it keeps breaking." } = {}) {
  await page.getByLabel("Your name").fill(name);
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Company (optional)").fill("Acme & Co");
  await page.getByLabel("What do you need?").selectOption("Internal tool");
  await page.getByLabel("The problem you want solved").fill(message);
}

test("loads every section with no errors or horizontal overflow", async ({ page }) => {
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
  await page.goto("/");

  await expect(page.getByRole("heading", { level: 1 })).toContainText("Internal tools and test suites");
  for (const name of ["How it works", "Services", "Example work: Order tracker", "Pricing", "Questions", "Tell us what you need"]) {
    await expect(page.getByRole("heading", { level: 2, name })).toBeVisible();
  }
  await expect(page.locator("img").first()).toHaveJSProperty("complete", true);
  expect(await page.locator("img").first().evaluate((img) => img.naturalWidth)).toBeGreaterThan(0);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  expect(errors).toEqual([]);
});

test("demo video and links point at real files", async ({ page, request }) => {
  await page.goto("/");
  const src = await page.locator("video").getAttribute("src");
  expect((await request.get(src)).status()).toBe(200);
  await expect(page.getByRole("link", { name: "See the spec, code and tests" })).toHaveAttribute(
    "href",
    /github\.com\/agattus\/AgentPoweredDevShop\/tree\/main\/examples\/order-tracker/,
  );
});

test("contact form shows errors for missing fields", async ({ page }) => {
  await page.goto("/");
  await page.getByLabel("Email").fill("not-an-email");
  await page.getByRole("button", { name: "Send" }).click();
  await expect(page.locator("#name-error")).toHaveText("Please enter your name.");
  await expect(page.locator("#email-error")).toHaveText("Please enter a valid email address.");
  await expect(page.locator("#message-error")).toHaveText("Please describe the problem in a sentence or two.");
  await expect(page.locator("#form-result")).toBeEmpty();
});

test("without a contact email, the form points visitors to GitHub", async ({ page }) => {
  await page.goto("/");
  await fillContact(page);
  await page.getByRole("button", { name: "Send" }).click();
  await expect(page.locator("#form-result")).toContainText("Online enquiries open soon");
  await expect(page.locator("#mailto-link")).toHaveAttribute("href", "https://github.com/agattus/AgentPoweredDevShop");
});

test("with a contact email, the form builds a pre-filled email", async ({ page }) => {
  await page.route("**/site.config.js", (route) =>
    route.fulfill({
      contentType: "text/javascript",
      body: 'export const site = { name: "Test Shop", contactEmail: "hello@test.example", githubUrl: "https://github.com/agattus/AgentPoweredDevShop" };',
    }),
  );
  await page.goto("/");
  await expect(page.locator(".brand")).toHaveText("Test Shop");
  await page.evaluate(() => {
    window.addEventListener("beforeunload", (e) => e.preventDefault());
  });
  await fillContact(page);
  await page.getByRole("button", { name: "Send" }).click();

  const href = await page.locator("#mailto-link").getAttribute("href");
  const url = new URL(href);
  expect(url.protocol).toBe("mailto:");
  expect(url.pathname).toBe("hello@test.example");
  expect(url.searchParams.get("subject")).toBe("Project enquiry: Internal tool (Acme & Co)");
  expect(url.searchParams.get("body")).toContain("Name: Jordan Lee");
  expect(url.searchParams.get("body")).toContain("Our stock levels live in a spreadsheet");
});
