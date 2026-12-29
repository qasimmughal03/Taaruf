import { test, expect } from "@playwright/test";
import { readFileSync, writeFileSync } from "node:fs";
import { cpus, totalmem, platform } from "node:os";
import { createHash } from "node:crypto";
import { parsePhoneNumberFromString } from "libphonenumber-js/max";
import { score, type RecordData } from "./score";
import truth from "./truth.json" with { type: "json" };
test("frozen pixel benchmark", async ({ page, browser }) => {
  test.setTimeout(360000);
  const rows = [];
  await page.goto("/");
  for (const { group, file, sha256, cards } of truth.filter(
    (t) => t.group !== "development",
  )) {
    const path = "tests/images/" + file;
    expect(createHash("sha256").update(readFileSync(path)).digest("hex")).toBe(
      sha256,
    );
    const start = Date.now();
    await page.locator("input[multiple]").setInputFiles(path);
    await expect(page.locator("[data-region]")).toBeVisible({ timeout: 90000 });
    const ms = Date.now() - start;
    const predictions: RecordData[] = [];
    for (;;) {
      const box = JSON.parse(
        (await page.locator("[data-region]").getAttribute("data-region"))!,
      );
      const phones = await page
        .locator("input[type=tel]")
        .evaluateAll((els) => els.map((e) => (e as HTMLInputElement).value));
      predictions.push({
        box,
        phones: phones.map(
          (n) =>
            parsePhoneNumberFromString(n.replace(/^00/, "+"), "PK")?.number ||
            n,
        ),
        name: await page.getByLabel("Name or display label").inputValue(),
        company: await page.getByLabel("Company").inputValue(),
        email: await page.getByLabel("Email", { exact: true }).inputValue(),
        warned: await page.getByText(/Check the digits/).isVisible(),
      });
      if (await page.getByLabel("Next card").isDisabled()) break;
      await page.getByLabel("Next card").click();
    }
    const row = { file, group, ms, ...score(cards, predictions) };
    console.log(JSON.stringify(row));
    rows.push(row);
    await page.getByText("All cards").click();
    await page.getByText("Clear cards").click();
  }
  const report = {
    cpu: cpus()[0].model,
    ram: totalmem(),
    platform: platform(),
    browser: browser.version(),
    rows,
  };
  writeFileSync("output/results.json", JSON.stringify(report, null, 2));
  const clean = rows.filter((r) => r.group === "clean");
  const sum = (k: keyof ReturnType<typeof score>) =>
    clean.reduce((s, r) => s + r[k], 0);
  expect(
    new Set(truth.filter((r) => r.group === "clean").map((r) => r.layout)).size,
  ).toBeGreaterThanOrEqual(3);
  expect(sum("cards")).toBeGreaterThanOrEqual(12);
  expect(sum("phones") / sum("totalPhones")).toBeGreaterThanOrEqual(0.9);
  expect(sum("emails") / sum("cards")).toBeGreaterThanOrEqual(0.9);
  expect(sum("leaked")).toBe(0);
  expect(rows.find((r) => r.group === "multi")).toMatchObject({
    outputs: 2,
    phones: 4,
    emails: 2,
    names: 2,
    companies: 2,
    leaked: 0,
  });
});
