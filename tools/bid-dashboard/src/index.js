import { createApp } from "./server.js";

const port = Number(process.env.PORT) || 3080;
const server = createApp();

server.listen(port, () => {
  console.log(`Bid dashboard running at http://localhost:${port}`);
});
