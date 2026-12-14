import { expect, test } from "@playwright/test";
import { readFile } from "node:fs/promises";

function isoDate(offsetDays) {
  const date = new Date();
  date.setDate(date.getDate() + offsetDays);
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${date.getFullYear()}-${month}-${day}`;
}

async function addOrder(page, { customer, item, quantity = "1", dueDate }) {
  await page.getByLabel("Customer name").fill(customer);
  await page.getByLabel("Item", { exact: true }).fill(item);
  await page.getByLabel("Quantity").fill(quantity);
  await page.getByLabel("Due date").fill(dueDate);
  await page.getByRole("button", { name: "Add order" }).click();
  await expect(page.getByRole("status")).toHaveText(`Order for ${customer} added.`);
}

function orderRow(page, customer) {
  return page.locator("#orders-body tr", { hasText: customer });
}

test.beforeEach(async ({ page }) => {
  await page.goto("/");
});

test("creates an order that appears with status new", async ({ page }) => {
  await addOrder(page, { customer: "Create Test", item: "Lemon tart", quantity: "3", dueDate: isoDate(5) });
  const row = orderRow(page, "Create Test");
  await expect(row).toContainText("Lemon tart");
  await expect(row.getByRole("combobox")).toHaveValue("new");
});

test("shows validation errors for an incomplete order", async ({ page }) => {
  await page.getByLabel("Quantity").fill("0");
  await page.getByRole("button", { name: "Add order" }).click();
  await expect(page.locator("#customer-error")).toHaveText("Customer name is required.");
  await expect(page.locator("#item-error")).toHaveText("Item is required.");
  await expect(page.locator("#quantity-error")).toHaveText("Quantity must be a whole number of at least 1.");
});

test("changes status and filters by status", async ({ page }) => {
  await addOrder(page, { customer: "Status Test", item: "Croissants", dueDate: isoDate(3) });
  await orderRow(page, "Status Test").getByRole("combobox").selectOption("ready");
  await expect(orderRow(page, "Status Test").getByRole("combobox")).toHaveValue("ready");

  await page.getByLabel("Status", { exact: true }).selectOption("ready");
  await expect(orderRow(page, "Status Test")).toBeVisible();
  await expect(orderRow(page, "Create Test")).toHaveCount(0);
});

test("searches by part of the customer name", async ({ page }) => {
  await addOrder(page, { customer: "Searchable Person", item: "Bagels", dueDate: isoDate(2) });
  await page.getByLabel("Search customer").fill("searchable");
  await expect(page.locator("#orders-body tr")).toHaveCount(1);
  await expect(orderRow(page, "Searchable Person")).toBeVisible();
});

test("highlights open orders due today or overdue", async ({ page }) => {
  await addOrder(page, { customer: "Due Today", item: "Bread", dueDate: isoDate(0) });
  await addOrder(page, { customer: "Overdue Collected", item: "Muffins", dueDate: isoDate(-1) });
  await addOrder(page, { customer: "Next Week", item: "Pie", dueDate: isoDate(7) });
  await expect(orderRow(page, "Overdue Collected")).toHaveClass(/urgent/);
  await orderRow(page, "Overdue Collected").getByRole("combobox").selectOption("collected");

  await expect(orderRow(page, "Due Today")).toHaveClass(/urgent/);
  await expect(orderRow(page, "Overdue Collected")).not.toHaveClass(/urgent/);
  await expect(orderRow(page, "Next Week")).not.toHaveClass(/urgent/);
});

test("exports the current list as CSV", async ({ page }) => {
  await addOrder(page, { customer: "Export Test", item: "Scones", dueDate: isoDate(4) });
  const downloadPromise = page.waitForEvent("download");
  await page.getByRole("link", { name: "Export CSV" }).click();
  const download = await downloadPromise;
  expect(download.suggestedFilename()).toMatch(/^orders-\d{4}-\d{2}-\d{2}\.csv$/);
  const csv = await readFile(await download.path(), "utf8");
  expect(csv.split("\r\n")[0]).toBe("ID,Customer,Phone,Item,Quantity,Due date,Status,Notes,Created at");
  expect(csv).toContain("Export Test");
});
