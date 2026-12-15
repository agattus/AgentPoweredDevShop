import { defineConfig, devices } from "@playwright/test";

const port = 8100;

export default defineConfig({
  testDir: "tests",
  testIgnore: "**/bid-board.spec.js",
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? "github" : "list",
  use: {
    baseURL: `http://127.0.0.1:${port}`,
  },
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"] } },
    { name: "mobile", use: { ...devices["Pixel 7"] } },
  ],
  webServer: {
    command: `python3 -m http.server ${port} --bind 127.0.0.1 --directory ../../website`,
    url: `http://127.0.0.1:${port}`,
    reuseExistingServer: false,
  },
});
