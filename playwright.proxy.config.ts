// Playwright configuration for the proxied (production) stack. Michael Teixeira.
//
//   docker compose -f docker-compose.yml -f docker-compose.prod.yml up -d
//   npx playwright test -c playwright.proxy.config.ts
//
// The production build issues relative requests, which only resolve when the
// frontend and API share an origin. Same tests, pointed at port 80.
//
// Set before the config is defined so the specs read these values.
process.env.FRONTEND_URL = process.env.FRONTEND_URL ?? "http://localhost";
process.env.API_URL = process.env.API_URL ?? "http://localhost";

import { defineConfig, devices } from "@playwright/test";

export default defineConfig({
  testDir: "./tests",
  fullyParallel: false,
  workers: 1,
  forbidOnly: !!process.env.CI,
  retries: 0,
  reporter: [["list"]],
  timeout: 30000,
  expect: { timeout: 10000 },

  use: {
    baseURL: process.env.FRONTEND_URL,
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
  },

  projects: [
    {
      name: "chromium",
      use: { ...devices["Desktop Chrome"] },
    },
  ],
});
