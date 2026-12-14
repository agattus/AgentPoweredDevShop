import express from "express";
import { fileURLToPath } from "node:url";
import { ordersToCsv } from "./csv.js";
import { STATUSES, validateOrder } from "./orders.js";

const publicDir = fileURLToPath(new URL("../public", import.meta.url));

function parseFilters(query) {
  const status = typeof query.status === "string" ? query.status : "";
  const search = typeof query.search === "string" ? query.search.trim() : "";
  if (status && !STATUSES.includes(status)) return { error: `Unknown status "${status}".` };
  return { filters: { status, search } };
}

function parseId(value) {
  const id = Number(value);
  return Number.isInteger(id) && id > 0 ? id : null;
}

export function createApp(store) {
  const app = express();
  app.use(express.json({ limit: "20kb" }));
  app.use(express.static(publicDir));

  app.get("/api/statuses", (req, res) => {
    res.json(STATUSES);
  });

  app.get("/api/orders", (req, res) => {
    const { filters, error } = parseFilters(req.query);
    if (error) return res.status(400).json({ error });
    res.json(store.list(filters));
  });

  app.get("/api/orders.csv", (req, res) => {
    const { filters, error } = parseFilters(req.query);
    if (error) return res.status(400).json({ error });
    const date = new Date().toISOString().slice(0, 10);
    res.attachment(`orders-${date}.csv`);
    res.type("text/csv").send(ordersToCsv(store.list(filters)));
  });

  app.post("/api/orders", (req, res) => {
    const { order, errors } = validateOrder(req.body ?? {});
    if (Object.keys(errors).length) return res.status(400).json({ errors });
    res.status(201).json(store.create(order));
  });

  app.patch("/api/orders/:id/status", (req, res) => {
    const id = parseId(req.params.id);
    if (!id) return res.status(404).json({ error: "Order not found." });
    const status = req.body?.status;
    if (!STATUSES.includes(status)) {
      return res.status(400).json({ error: `Status must be one of: ${STATUSES.join(", ")}.` });
    }
    const updated = store.setStatus(id, status);
    if (!updated) return res.status(404).json({ error: "Order not found." });
    res.json(updated);
  });

  app.use("/api", (req, res) => {
    res.status(404).json({ error: "Not found." });
  });

  // Express needs all four parameters to treat this as an error handler.
  // eslint-disable-next-line no-unused-vars
  app.use((err, req, res, next) => {
    if (err.type === "entity.parse.failed") {
      return res.status(400).json({ error: "Request body must be valid JSON." });
    }
    console.error(err);
    res.status(500).json({ error: "Something went wrong." });
  });

  return app;
}
