// Playwright configuration for the production (reverse-proxied) stack.
// Michael Teixeira.
//
//   docker compose -f docker-compose.yml -f docker-compose.prod.yml up -d
//   npx playwright test -c playwright.proxy.config.ts
//
// The production frontend is built with NEXT_PUBLIC_API_URL=same-origin, so
// the browser issues RELATIVE requests. Those only resolve when the frontend
// and API are served from the same origin — which is what nginx does on port
// 80. Loading that build directly on :3000 leaves every browser-side fetch
// hitting the frontend, which has no /api routes, and the pages stay empty.
//
// So this is not a different set of tests, it is the same tests pointed at the
// origin the production build expects. Running them here is what proves the
// proxy is wired correctly before the stack goes anywhere near a cloud host.
//
// The environment variables are set before the config is defined, so that the
// specs — which read them via playwright.config.ts — see these values rather
// than the development defaults.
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
