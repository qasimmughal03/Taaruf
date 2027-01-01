import { test, expect } from "@playwright/test";
import { readFileSync } from "node:fs";
import ICAL from "ical.js";

const contact = {
  name: "selected.vcf",
  mimeType: "text/vcard",
  buffer: Buffer.from(
    [
      "BEGIN:VCARD",
      "VERSION:3.0",
      "FN:Amber Birch",
      "ORG:Cedar Works",
      "EMAIL:private@example.org",
      "TEL;TYPE=CELL:03000000001",
      "TEL;TYPE=WORK:+922130000001 ext. 42",
      "NOTE:Private note",
      "URL:javascript:alert(1)",
      "END:VCARD",
    ].join("\r\n"),
  ),
};
test("one selected file opens a private editable preview and only approved details are shared", async ({
  page,
}) => {
  await page.goto("/");
  await page.getByRole("button", { name: "My card", exact: true }).click();
  const picker = page.waitForEvent("filechooser");
  await page.getByRole("button", { name: "Import contact" }).click();
  await (await picker).setFiles(contact);
  await expect(page.getByLabel("Name or display label")).toHaveValue(
    "Amber Birch",
  );
  await expect(page.locator("pre")).toHaveText("Hello, I’m Amber Birch.");
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(360);
  await page.screenshot({
    path: "output/playwright/" + test.info().project.name + "-import.png",
    fullPage: true,
  });
  await expect(page.getByLabel("Website or catalogue")).toHaveValue("");
  await expect(page.getByLabel("Include Mobile 03000000001")).not.toBeChecked();
  await page.getByLabel("Include Company").check();
  await page.getByLabel("Include Work +922130000001").check();
  await page.getByLabel("Name or display label").fill("نور Birch");
  await page.getByText("Confirm my card", { exact: true }).click();
  await expect(page.locator("pre")).toContainText("ext. 42");
  const waiting = page.waitForEvent("download");
  await page.getByRole("button", { name: "Download contacts" }).click();
  const data = readFileSync(await (await waiting).path(), "utf8");
  const c = new ICAL.Component(ICAL.parse(data));
  expect(c.getFirstPropertyValue("fn")).toBe("نور Birch");
  expect(c.getAllProperties("tel").map((t) => t.getFirstValue())).toEqual([
    "+922130000001",
  ]);
  expect(c.getFirstPropertyValue("note")).toContain("ext. 42");
  expect(data).not.toMatch(/private|03000000001|javascript|Amber/i);
  expect(await page.evaluate(() => Object.keys(localStorage))).toEqual([]);
  await page.reload();
  await page.getByRole("button", { name: "My card", exact: true }).click();
  await expect(page.getByText("Enter manually")).toBeVisible();
});
test("malformed and oversized files allow retry, cancellation and manual entry", async ({
  page,
}) => {
  await page.goto("/");
  await page.getByRole("button", { name: "My card", exact: true }).click();
  const picker = page.getByLabel("Choose a vCard");
  for (const buffer of [Buffer.from("invalid"), Buffer.alloc(262145)]) {
    await picker.setInputFiles({ ...contact, buffer });
    await expect(page.getByRole("alert")).toContainText("Choose one");
  }
  await picker.setInputFiles(contact);
  await page.getByText("Cancel", { exact: true }).click();
  await page.getByText("Enter manually").click();
  await expect(page.getByLabel("Name or display label")).toHaveValue("");
  await expect(page.getByLabel("Company", { exact: true })).toHaveValue("");
});
