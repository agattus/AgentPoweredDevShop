import { test } from "node:test";
import assert from "node:assert/strict";
import { validateRequired } from "../src/validate.js";

test("returns no missing fields for a complete record", () => {
  assert.deepEqual(validateRequired({ name: "Ada", email: "ada@example.com" }, ["name", "email"]), []);
});

test("reports missing, null and blank fields", () => {
  assert.deepEqual(validateRequired({ name: " ", email: null }, ["name", "email", "phone"]), ["name", "email", "phone"]);
});
