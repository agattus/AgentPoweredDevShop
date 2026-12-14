import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { openStore, validateOrder } from "../src/orders.js";
import { ordersToCsv } from "../src/csv.js";
import { isUrgent, localToday } from "../public/urgency.js";

const validInput = {
  customer: "  Ada Lovelace ",
  item: "Chocolate cake",
  quantity: "2",
  dueDate: "2026-12-20",
};

test("validateOrder accepts a valid order and trims text", () => {
  const { order, errors } = validateOrder(validInput);
  assert.deepEqual(errors, {});
  assert.equal(order.customer, "Ada Lovelace");
  assert.equal(order.quantity, 2);
  assert.equal(order.phone, "");
});

test("validateOrder reports each invalid field", () => {
  const { errors } = validateOrder({ customer: " ", item: "", quantity: "0", dueDate: "2026-02-30" });
  assert.deepEqual(Object.keys(errors).sort(), ["customer", "dueDate", "item", "quantity"]);
});

test("validateOrder rejects fractional quantities and non-date strings", () => {
  assert.ok(validateOrder({ ...validInput, quantity: "1.5" }).errors.quantity);
  assert.ok(validateOrder({ ...validInput, dueDate: "tomorrow" }).errors.dueDate);
});

test("store lists orders by due date and filters by status and search", () => {
  const store = openStore(":memory:");
  store.create(validateOrder({ ...validInput, customer: "Zoe", dueDate: "2026-12-22" }).order);
  const early = store.create(validateOrder({ ...validInput, customer: "Bob Smith", dueDate: "2026-12-15" }).order);
  store.create(validateOrder({ ...validInput, customer: "100%_club", dueDate: "2026-12-18" }).order);

  assert.equal(early.status, "new");
  assert.deepEqual(store.list().map((o) => o.customer), ["Bob Smith", "100%_club", "Zoe"]);
  assert.deepEqual(store.list({ search: "smith" }).map((o) => o.customer), ["Bob Smith"]);
  assert.deepEqual(store.list({ search: "%_" }).map((o) => o.customer), ["100%_club"]);

  store.setStatus(early.id, "ready");
  assert.deepEqual(store.list({ status: "ready" }).map((o) => o.id), [early.id]);
  assert.equal(store.setStatus(9999, "ready"), null);
  store.close();
});

test("store keeps orders after reopening the database file", () => {
  const dir = mkdtempSync(join(tmpdir(), "orders-"));
  const path = join(dir, "nested", "orders.db");
  try {
    const first = openStore(path);
    first.create(validateOrder(validInput).order);
    first.close();

    const second = openStore(path);
    assert.equal(second.list().length, 1);
    second.close();
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("isUrgent flags open orders due today or earlier", () => {
  const today = "2026-12-14";
  assert.equal(isUrgent({ status: "new", dueDate: "2026-12-14" }, today), true);
  assert.equal(isUrgent({ status: "in progress", dueDate: "2026-12-01" }, today), true);
  assert.equal(isUrgent({ status: "new", dueDate: "2026-12-15" }, today), false);
  assert.equal(isUrgent({ status: "collected", dueDate: "2026-12-01" }, today), false);
  assert.equal(isUrgent({ status: "cancelled", dueDate: "2026-12-14" }, today), false);
});

test("localToday formats the local date", () => {
  assert.equal(localToday(new Date(2026, 0, 5, 23, 30)), "2026-01-05");
});

test("ordersToCsv writes a header, quotes special characters and neutralizes formulas", () => {
  const csv = ordersToCsv([
    { id: 1, customer: 'Ann "A"', phone: "", item: "Cake, large", quantity: 1, dueDate: "2026-12-20", status: "new", notes: "=SUM(A1)", createdAt: "x" },
  ]);
  const [header, row] = csv.trim().split("\r\n");
  assert.equal(header, "ID,Customer,Phone,Item,Quantity,Due date,Status,Notes,Created at");
  assert.equal(row, `1,"Ann ""A""",,"Cake, large",1,2026-12-20,new,'=SUM(A1),x`);
});
