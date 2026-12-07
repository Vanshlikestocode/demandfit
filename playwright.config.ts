import { defineConfig, devices } from "@playwright/test";
const live = process.env.BASE_URL;
export default defineConfig({
  testDir: "e2e", workers: 1, retries: 0, reporter: "line",
  use: { baseURL: live ?? "http://127.0.0.1:3914", trace: "retain-on-failure" },
  webServer: live ? undefined : { command: "node scripts/serve.mjs", url: "http://127.0.0.1:3914", reuseExistingServer: true },
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"], channel: "chromium", viewport: { width: 1440, height: 900 } } },
    { name: "phone", use: { ...devices["Desktop Chrome"], channel: "chromium", viewport: { width: 375, height: 812 }, hasTouch: true } },
  ],
});
