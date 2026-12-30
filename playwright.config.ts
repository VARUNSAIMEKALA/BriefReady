import { defineConfig } from "@playwright/test";
import { existsSync } from "node:fs";
const port = process.env.PW_PORT || "3100";
const baseURL = "http://127.0.0.1:" + port;
const executablePath = [
  process.env.CHROMIUM_PATH,
  "/usr/bin/chromium",
  "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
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
    command:
      "node node_modules/next/dist/bin/next start -p " + port + " -H 127.0.0.1",
    url: baseURL,
    reuseExistingServer: false,
    env: {
      BR_LOCAL_AUTH: "true",
      BR_LOCAL_DIR: ".briefready/e2e-" + Date.now(),
      GEMINI_API_KEY: "",
      LOCAL_AI_URL: "",
      LOCAL_TRANSCRIPTION_URL: "",
      NEXT_PUBLIC_SUPABASE_URL: "",
      NEXT_PUBLIC_APP_URL: "",
      CRON_SECRET: "",
    },
    timeout: 90000,
  },
});
