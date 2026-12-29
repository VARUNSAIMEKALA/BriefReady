import { defineConfig } from "@playwright/test";
import { existsSync } from "node:fs";
const baseURL = process.env.BASE_URL || "http://localhost:3100";
export default defineConfig({
  testDir: "tests/e2e",
  timeout: 120000,
  expect: { timeout: 20000 },
  workers: 1,
  use: {
    baseURL,
    launchOptions: {
      executablePath: existsSync("/usr/bin/chromium")
        ? "/usr/bin/chromium"
        : undefined,
    },
    screenshot: "only-on-failure",
  },
  webServer: {
    command: "npm run start -- -p 3100",
    url: baseURL,
    reuseExistingServer: true,
    timeout: 90000,
  },
});
