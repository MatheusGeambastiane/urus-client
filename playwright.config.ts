import { defineConfig } from "@playwright/test";

const baseURL = "http://127.0.0.1:3200";
const api = "http://127.0.0.1:4200";

export default defineConfig({
  testDir: "./tests/e2e",
  forbidOnly: !!process.env.CI,
  timeout: 60_000,
  expect: { timeout: 15_000 },
  use: { baseURL, serviceWorkers: "block" },
  webServer: {
    command: "npm run dev -- --hostname 127.0.0.1 --port 3200",
    port: 3200,
    env: {
      TZ: "UTC",
      API_BASE_URL: api,
      NEXT_PUBLIC_API_BASE_URL: api,
      NEXTAUTH_URL: baseURL,
      NEXTAUTH_SECRET: "isolated-playwright-only",
    },
  },
});
