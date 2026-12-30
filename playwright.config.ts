import { defineConfig } from "@playwright/test";
import { existsSync } from "node:fs";
const baseURL = "http://localhost:3100";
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
