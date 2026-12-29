import { spawnSync } from "node:child_process";
import { readFileSync, mkdirSync, writeFileSync } from "node:fs";
import assert from "node:assert/strict";
export async function run(path, ...args) {
  const result = spawnSync(process.execPath, [path, ...args], {
    timeout: 600000,
    stdio: "inherit",
  });
  if (result.error) throw result.error;
  assert.equal(result.status, 0, path + " " + args.join(" "));
}
export async function unit(id) {
  mkdirSync("output", { recursive: true });
  const file = "output/" + id + ".json";
  writeFileSync(file, "");
  await run(
    "node_modules/vitest/vitest.mjs",
    "run",
    "tests/" + id + ".test.ts",
    "--reporter=json",
    "--outputFile=" + file,
  );
  const r = JSON.parse(readFileSync(file));
  assert(
    r.numPassedTests > 0 && r.numPassedTests === r.numTotalTests && r.success,
  );
  console.log(r.numPassedTests, "tests");
}
export async function browser(id, both = false) {
  const path = "output/" + id + "-browser.json";
  writeFileSync(path, "");
  process.env.PLAYWRIGHT_JSON_OUTPUT_FILE = path;
  await run(
    "node_modules/playwright/cli.js",
    "test",
    id + ".spec.ts",
    "--reporter=list,json",
    ...(both ? [] : ["--project=chromium"]),
  );
  const { stats, suites } = JSON.parse(readFileSync(path));
  for (const project of both ? ["chromium", "webkit"] : ["chromium"])
    assert(
      suites.some((s) =>
        s.specs.some((spec) =>
          spec.tests.some((t) => t.projectName === project),
        ),
      ),
    );
  assert(
    stats.expected > 0 && !stats.skipped && !stats.unexpected && !stats.flaky,
  );
}
