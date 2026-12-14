import { mkdirSync } from "node:fs";
import { dirname } from "node:path";
import { DatabaseSync } from "node:sqlite";

export const STATUSES = ["new", "in progress", "ready", "collected", "cancelled"];
const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

function isValidDate(value) {
  if (typeof value !== "string" || !DATE_PATTERN.test(value)) return false;
  const date = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

function text(value) {
  return typeof value === "string" ? value.trim() : "";
}

export function validateOrder(input) {
  const errors = {};
  const order = {
    customer: text(input.customer),
    phone: text(input.phone),
    item: text(input.item),
    quantity: Number(input.quantity),
    dueDate: text(input.dueDate),
    notes: text(input.notes),
  };

  if (!order.customer) errors.customer = "Customer name is required.";
  if (!order.item) errors.item = "Item is required.";
  if (!Number.isInteger(order.quantity) || order.quantity < 1) {
    errors.quantity = "Quantity must be a whole number of at least 1.";
  }
  if (!isValidDate(order.dueDate)) errors.dueDate = "Due date must be a valid date (YYYY-MM-DD).";

  return { order, errors };
}

function toOrder(row) {
  return {
    id: row.id,
    customer: row.customer,
    phone: row.phone,
    item: row.item,
    quantity: row.quantity,
    dueDate: row.due_date,
    notes: row.notes,
    status: row.status,
    createdAt: row.created_at,
  };
}

export function openStore(path) {
  if (path !== ":memory:") mkdirSync(dirname(path), { recursive: true });
  const db = new DatabaseSync(path);
  db.exec(`
    CREATE TABLE IF NOT EXISTS orders (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      customer TEXT NOT NULL,
      phone TEXT NOT NULL DEFAULT '',
      item TEXT NOT NULL,
      quantity INTEGER NOT NULL CHECK (quantity >= 1),
      due_date TEXT NOT NULL,
      notes TEXT NOT NULL DEFAULT '',
      status TEXT NOT NULL DEFAULT 'new',
      created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now'))
    )
  `);

  const insert = db.prepare(
    "INSERT INTO orders (customer, phone, item, quantity, due_date, notes) VALUES (?, ?, ?, ?, ?, ?)",
  );
  const selectOne = db.prepare("SELECT * FROM orders WHERE id = ?");
  const updateStatus = db.prepare("UPDATE orders SET status = ? WHERE id = ?");

  return {
    create(order) {
      const { lastInsertRowid } = insert.run(
        order.customer,
        order.phone,
        order.item,
        order.quantity,
        order.dueDate,
        order.notes,
      );
      return toOrder(selectOne.get(lastInsertRowid));
    },

    get(id) {
      const row = selectOne.get(id);
      return row ? toOrder(row) : null;
    },

    list({ status, search } = {}) {
      const clauses = [];
      const params = [];
      if (status) {
        clauses.push("status = ?");
        params.push(status);
      }
      if (search) {
        clauses.push("customer LIKE ? ESCAPE '\\'");
        params.push(`%${search.replace(/[\\%_]/g, "\\$&")}%`);
      }
      const where = clauses.length ? `WHERE ${clauses.join(" AND ")}` : "";
      return db
        .prepare(`SELECT * FROM orders ${where} ORDER BY due_date ASC, id ASC`)
        .all(...params)
        .map(toOrder);
    },

    setStatus(id, status) {
      const { changes } = updateStatus.run(status, id);
      return changes ? toOrder(selectOne.get(id)) : null;
    },

    close() {
      db.close();
    },
  };
}
