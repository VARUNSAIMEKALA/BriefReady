import { defineConfig } from "@playwright/test";
import { existsSync } from "node:fs";
const baseURL = process.env.BASE_URL || "http://localhost:3100";
const executablePath = [
  process.env.CHROMIUM_PATH,
  "/usr/bin/chromium",
  "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
  "C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe",
  process.env.LOCALAPPDATA
    ? process.env.LOCALAPPDATA + "\\Google\\Chrome\\Application\\chrome.exe"
    : undefined,
  "C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe",
  "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe",
].find((candidate) => candidate && existsSync(candidate));
export default defineConfig({
  testDir: "tests/e2e",
  timeout: 120000,
  expect: { timeout: 20000 },
  workers: 1,
  use: {
    baseURL,
    launchOptions: {
      executablePath,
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
