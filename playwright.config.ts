// Playwright configuration. Michael Teixeira.
//
// Lives at the repo root rather than inside frontend/ or api/ because these
// tests exercise the whole running stack: a browser drives the frontend, the
// frontend calls the API, and the API writes to Postgres. A test that only
// covered one of those would not be end-to-end.
//
// The stack must already be running:  docker compose up -d
import { defineConfig, devices } from "@playwright/test";

const FRONTEND_URL = process.env.FRONTEND_URL ?? "http://localhost:3000";
export const API_URL = process.env.API_URL ?? "http://localhost:4080";

export default defineConfig({
  testDir: "./tests",
  // These tests create and delete real rows in a shared database. Running them
  // in parallel would let one test's cleanup delete another's fixture, so they
  // run one at a time.
  fullyParallel: false,
  workers: 1,
  forbidOnly: !!process.env.CI,
  retries: 0,
  reporter: [["list"], ["html", { open: "never" }]],
  timeout: 30000,
  expect: { timeout: 10000 },

  use: {
    baseURL: FRONTEND_URL,
    // Kept only for failures — a trace per passing test fills the disk quickly.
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
