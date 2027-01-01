import { defineConfig } from "@playwright/test";
export default defineConfig({
  testDir: "./experiments",
  testMatch: "**/*.lab.ts",
  outputDir: "../output/lab-results",
  workers: 1,
  webServer: {
    command:
      "node node_modules/vite/bin/vite.js preview apps/web --host 127.0.0.1 --port 4321 --strictPort",
    url: "http://127.0.0.1:4321",
    cwd: process.cwd(),
  },
  use: {
    baseURL: "http://127.0.0.1:4321",
    viewport: { width: 360, height: 800 },
    acceptDownloads: true,
  },
  projects: [
    { name: "chromium", use: { browserName: "chromium" } },
    { name: "webkit", use: { browserName: "webkit" } },
  ],
});
