import { createApp } from "./app.js";
import { openStore } from "./orders.js";

const port = Number(process.env.PORT) || 3000;
const databasePath = process.env.DATABASE_PATH || "data/orders.db";

const store = openStore(databasePath);
const server = createApp(store).listen(port, () => {
  console.log(`Order tracker running at http://localhost:${port}`);
});

function shutdown() {
  server.close(() => {
    store.close();
    process.exit(0);
  });
}

process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);
