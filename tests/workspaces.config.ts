import { defineConfig } from "@playwright/test";

// Exercise the public root commands and argument forwarding on isolated ports.
export default defineConfig({
  testDir: ".",
  testMatch: "workspaces.smoke.ts",
  workers: 1,
  timeout: 120000,
  webServer: ["dev", "preview", "diagnose"].map((script, i) => {
    const port = 4305 + i;
    const flags = script === "dev" ? " --force --strictPort" : "";
    return {
      cwd: process.cwd(),
      command: `npm run ${script} -- --host 127.0.0.1 --port ${port}${flags}`,
      url: `http://127.0.0.1:${port}`,
      timeout: 90000,
    };
  }),
});
