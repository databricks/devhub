import { defineConfig } from "@playwright/test";

const PORT = 4173;

export default defineConfig({
  testDir: "tests/e2e",
  fullyParallel: true,
  retries: 0,
  workers: 1,
  reporter: "list",
  use: {
    baseURL: `http://localhost:${PORT}`,
    trace: "on-first-retry",
  },
  projects: [
    {
      name: "chromium",
      use: { browserName: "chromium" },
    },
  ],
  webServer: {
    command: `pnpm exec next start -p ${PORT}`,
    port: PORT,
    reuseExistingServer: true,
    // Keep the OneTrust banner off for pages rendered on demand, even when
    // .env.local sets ONETRUST_ENV. The test scripts do the same for the build.
    env: { ONETRUST_ENV: "" },
    timeout: 30_000,
  },
});
