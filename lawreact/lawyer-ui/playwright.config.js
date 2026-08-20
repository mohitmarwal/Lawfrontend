import { defineConfig, devices } from "@playwright/test";

// Runs against the already-running local dev servers (npm run dev on
// :5173, backend on :8080) rather than starting its own - this repo's dev
// workflow already keeps both up via scripts/run-local.sh, and spinning up
// a second instance here would just fight over the same ports/DB.
export default defineConfig({
  testDir: "./tests",
  fullyParallel: false,
  retries: 0,
  workers: 1,
  reporter: [["list"], ["html", { open: "never" }]],
  use: {
    baseURL: "http://localhost:5173",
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
