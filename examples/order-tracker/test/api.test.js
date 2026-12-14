import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import { createApp } from "../src/app.js";
import { openStore } from "../src/orders.js";

let server;
let baseUrl;
let store;

before(async () => {
  store = openStore(":memory:");
  server = createApp(store).listen(0);
  await new Promise((resolve) => server.once("listening", resolve));
  baseUrl = `http://localhost:${server.address().port}`;
});

after(() => {
  server.close();
  store.close();
});

function request(path, options = {}) {
  return fetch(`${baseUrl}${path}`, {
    ...options,
    headers: { "Content-Type": "application/json", ...options.headers },
  });
}

function createOrder(overrides = {}) {
  return request("/api/orders", {
    method: "POST",
    body: JSON.stringify({ customer: "Maya", item: "Birthday cake", quantity: 1, dueDate: "2026-12-20", ...overrides }),
  });
}

test("serves the web page", async () => {
  const res = await fetch(`${baseUrl}/`);
  assert.equal(res.status, 200);
  assert.match(await res.text(), /Order tracker/);
});

test("creates an order with status new", async () => {
  const res = await createOrder({ customer: "Grace Hopper" });
  assert.equal(res.status, 201);
  const order = await res.json();
  assert.equal(order.customer, "Grace Hopper");
  assert.equal(order.status, "new");
});

test("rejects an invalid order with field errors", async () => {
  const res = await createOrder({ customer: "", quantity: 0, dueDate: "nope" });
  assert.equal(res.status, 400);
  const { errors } = await res.json();
  assert.ok(errors.customer && errors.quantity && errors.dueDate);
});

test("rejects malformed JSON", async () => {
  const res = await request("/api/orders", { method: "POST", body: "{" });
  assert.equal(res.status, 400);
});

test("lists, filters and searches orders", async () => {
  const { id } = await (await createOrder({ customer: "Filter Test", dueDate: "2026-12-01" })).json();
  await request(`/api/orders/${id}/status`, { method: "PATCH", body: JSON.stringify({ status: "ready" }) });

  const all = await (await request("/api/orders")).json();
  assert.equal(all[0].customer, "Filter Test");

  const ready = await (await request("/api/orders?status=ready")).json();
  assert.deepEqual(ready.map((o) => o.id), [id]);

  const searched = await (await request("/api/orders?search=filter")).json();
  assert.deepEqual(searched.map((o) => o.id), [id]);

  const bad = await request("/api/orders?status=lost");
  assert.equal(bad.status, 400);
});

test("updates status and rejects unknown statuses and orders", async () => {
  const { id } = await (await createOrder()).json();

  const ok = await request(`/api/orders/${id}/status`, { method: "PATCH", body: JSON.stringify({ status: "in progress" }) });
  assert.equal(ok.status, 200);
  assert.equal((await ok.json()).status, "in progress");

  const badStatus = await request(`/api/orders/${id}/status`, { method: "PATCH", body: JSON.stringify({ status: "eaten" }) });
  assert.equal(badStatus.status, 400);

  const missing = await request("/api/orders/99999/status", { method: "PATCH", body: JSON.stringify({ status: "ready" }) });
  assert.equal(missing.status, 404);

  const badId = await request("/api/orders/abc/status", { method: "PATCH", body: JSON.stringify({ status: "ready" }) });
  assert.equal(badId.status, 404);
});

test("exports the filtered list as CSV", async () => {
  await createOrder({ customer: "Csv Customer" });
  const res = await request("/api/orders.csv?search=csv");
  assert.equal(res.status, 200);
  assert.match(res.headers.get("content-type"), /text\/csv/);
  assert.match(res.headers.get("content-disposition"), /attachment; filename="?orders-\d{4}-\d{2}-\d{2}\.csv"?/);
  const lines = (await res.text()).trim().split("\r\n");
  assert.equal(lines.length, 2);
  assert.match(lines[0], /^ID,Customer/);
  assert.match(lines[1], /Csv Customer/);
});

test("returns JSON 404 for unknown API routes", async () => {
  const res = await request("/api/nothing");
  assert.equal(res.status, 404);
  assert.equal((await res.json()).error, "Not found.");
});
