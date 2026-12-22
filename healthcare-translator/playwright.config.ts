import { defineConfig, devices } from "@playwright/test"
import { randomBytes } from "node:crypto"

// Isolated test-only configuration. No real provider credential is read or transmitted.
const offline = "http://127.0.0.1:3100"
const live = "http://127.0.0.1:3101"
const browserEnv = process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH
const browser = {
  ...devices["Desktop Chrome"],
  launchOptions: browserEnv ? { executablePath: browserEnv } : {},
}
const unitOnly = process.argv.includes("--project=unit")
const isolatedEnv = {
  ENABLE_EXTERNAL_AI: "false",
  APP_URL: "",
  DEMO_ACCESS_CODE: "",
  GROQ_API_KEY: "",
  GROQ_MODEL: "",
  NEXT_TELEMETRY_DISABLED: "1",
}
export default defineConfig({
  testDir: "./tests",
  fullyParallel: false,
  workers: 1,
  retries: 0,
  reporter: "list",
  timeout: 30_000,
  use: { trace: "off", screenshot: "off", video: "off" },
  projects: [
    { name: "unit", testMatch: "**/*.unit.spec.ts" },
    { name: "offline", testMatch: "**/offline.spec.ts", use: { ...browser, baseURL: offline } },
    { name: "live", testMatch: "**/live.spec.ts", use: { ...browser, baseURL: live } },
  ],
  webServer: unitOnly ? undefined : [
    { command: "npm run start -- --hostname 127.0.0.1 --port 3100", url: offline, reuseExistingServer: false, env: isolatedEnv },
    { command: "npm run start -- --hostname 127.0.0.1 --port 3101", url: live, reuseExistingServer: false,
      env: { ...isolatedEnv, ENABLE_EXTERNAL_AI: "true", APP_URL: live,
        DEMO_ACCESS_CODE: randomBytes(32).toString("hex"), GROQ_API_KEY: "synthetic-test-only-not-a-provider-key" } },
  ],
})
