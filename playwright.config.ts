import { defineConfig } from "@playwright/test";
const url = "http://127.0.0.1:4198";
export default defineConfig({
  testDir: "tests",
  testMatch: /.*\.spec\.ts/,
  workers: 1,
  timeout: 150000,
  expect: { timeout: 30000 },
  use: {
    baseURL: url,
    viewport: { width: 360, height: 800 },
    hasTouch: true,
    acceptDownloads: true,
  },
  projects: [
    { name: "chromium", use: { browserName: "chromium" } },
    { name: "webkit", use: { browserName: "webkit" } },
  ],
  webServer: {
    command:
      "node node_modules/vite/bin/vite.js preview apps/web --mode test --host 127.0.0.1 --port " +
      new URL(url).port +
      " --strictPort",
    url,
  },
});
