import { test, expect } from "@playwright/test";
import { readFileSync } from "node:fs";
import ICAL from "ical.js";

test("a shared office line keeps two people separate and exports only the corrected selection", async ({
  page,
}) => {
  await page.goto("/");
  await page.locator("input[multiple]").setInputFiles("tests/images/pair.png");
  const name = page.getByLabel("Name or display label");
  const phone = (i: number) => page.getByLabel("Phone " + i, { exact: true });
  const confirm = page.getByRole("button", {
    name: "Confirm card",
    exact: true,
  });
  await expect(name).toHaveValue("Robin Jade");
  await expect(phone(1)).toHaveValue("+92 300 1580297");
  await phone(1).fill("0300 1580298");
  await phone(2).fill("021 30000001");
  await confirm.click();
  await expect(name).toHaveValue("Kiran Moon");
  await expect(phone(1)).toHaveValue("0092 300 3116820");
  await phone(2).fill("021 30000001");
  await expect(page.getByText(/Possible duplicate/)).toHaveCount(0);
  await confirm.click();
  await expect(page.getByText("2 cards · 2 selected")).toBeVisible();
  await page.getByLabel("Include card 2", { exact: true }).uncheck();
  await expect(page.getByText("2 cards · 1 selected")).toBeVisible();
  const file = page.waitForEvent("download");
  await page
    .getByRole("button", { name: "Download contacts", exact: true })
    .click();
  const text = readFileSync(await (await file).path(), "utf8");
  expect(text.match(/^BEGIN:VCARD$/gm)).toHaveLength(1);
  const card = new ICAL.Component(ICAL.parse(text));
  expect(card.getFirstPropertyValue("fn")).toBe("Robin Jade");
  expect(card.getFirstPropertyValue("email")).toBe("robin@example.org");
  expect(
    card
      .getAllProperties("tel")
      .map((p: ICAL.Property) => p.getFirstValue())
      .sort(),
  ).toEqual(["+922130000001", "+923001580298"]);
  expect(text).not.toMatch(
    /Kiran|Summit Textiles|kiran@|923003116820|923001580297/i,
  );
});
