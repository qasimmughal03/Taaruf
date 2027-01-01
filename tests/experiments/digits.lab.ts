import { test, expect } from "@playwright/test";
import { createCanvas } from "@napi-rs/canvas";
import { parsePhoneNumberFromString } from "libphonenumber-js/max";
import { readFileSync } from "node:fs";
import ICAL from "ical.js";

// Separate development cases. None of these pixels or expected values feed
// the production reader or replace the held-out benchmark.
const cases = [
  { name: "Nora Dale", mobile: "0300 1234567", mask: 0 },
  { name: "Ivy Lane", mobile: "0300 7654321", mask: 1 },
  { name: "Mira Lee", mobile: "0300 7284529", mask: 0.45 },
] as const;

function render({ name, mobile, mask }: (typeof cases)[number]) {
  const c = createCanvas(1150, 670),
    g = c.getContext("2d");
  g.fillStyle = "#fff";
  g.fillRect(0, 0, c.width, c.height);
  g.fillStyle = "#142341";
  g.font = "bold 50px Arial";
  g.fillText(name, 100, 100);
  g.font = "45px Arial";
  g.fillText("Cedar Works", 100, 205);
  const label = "Mobile: ";
  g.fillText(label + mobile, 100, 310);
  g.fillText("Tel: 021 38242229", 100, 415);
  g.fillText(name.split(" ")[0].toLowerCase() + "@example.org", 100, 520);
  if (mask) {
    const left = 100 + g.measureText(label + mobile.slice(0, 8)).width;
    g.fillStyle = "white";
    g.fillRect(
      Math.floor(left),
      310 - 40,
      g.measureText(mobile[8]).width + 1,
      44 * mask,
    );
  }
  return {
    name: "card.png",
    mimeType: "image/png",
    buffer: c.toBuffer("image/png"),
  };
}

test("obscured digit study keeps clean and uncertain colleagues separate", async ({
  page,
  browserName,
}) => {
  test.setTimeout(90000);
  await page.goto("/");
  await page.getByLabel("Scan whole photo").check();
  await page.locator("input[multiple]").setInputFiles(cases.map(render));
  await expect(page.getByText("Card 1 of 3")).toBeVisible({ timeout: 50000 });
  const results = [];
  for (const [i, item] of cases.entries()) {
    if (i === 2)
      await page
        .getByRole("button", { name: item.name + " · Review" })
        .click({ timeout: 4000 });
    await expect(page.getByLabel("Name or display label")).toHaveValue(
      item.name,
    );
    const phones = await page
      .locator("input[type=tel]")
      .evaluateAll((elements) =>
        elements.map((element) => (element as HTMLInputElement).value),
      );
    const numbers = phones
      .map((value) =>
        parsePhoneNumberFromString(value.replace(/^00/, "+"), "PK"),
      )
      .filter((n) => n?.isValid())
      .map((n) => n!.number);
    const reference = "+92" + item.mobile.slice(1).replace(" ", "");
    const wrong = numbers.filter(
      (n) => n !== reference && n !== "+922138242229",
    );
    const approve = page.getByText("Confirm card", { exact: true });
    const blocked = await approve.isDisabled();
    results.push({
      mask: item.mask,
      mobile: numbers.some((n) => n === reference),
      validWrong: wrong.length,
      blocked,
    });
    await expect(page.getByText(/Possible duplicate/)).toHaveCount(0);
    expect(numbers).toContain("+922138242229");
    if (item.mask === 1) await expect(approve).toBeDisabled();
    else expect(numbers).toContain(reference);
    if (!i) {
      await expect(approve).toBeEnabled();
      await approve.click();
    } else {
      await page.getByText("Skip", { exact: true }).click();
    }
  }
  console.log(JSON.stringify({ browserName, results }));
  await expect(page.getByText("3 cards · 1 selected")).toBeVisible();
  const pending = page.waitForEvent("download");
  await page.getByRole("button", { name: "Download contacts" }).click();
  const data = readFileSync(await (await pending).path(), "utf8");
  expect(data.match(/BEGIN:VCARD/g)).toHaveLength(1);
  const vcard = new ICAL.Component(ICAL.parse(data));
  expect(vcard.getFirstPropertyValue("fn")).toBe("Nora Dale");
  expect(
    vcard
      .getAllProperties("tel")
      .map((p) => p.getFirstValue())
      .sort(),
  ).toEqual(["+922138242229", "+923001234567"]);
  expect(data).not.toMatch(/Ivy|Mira|ivy@|mira@/);
  expect(results.filter((r) => r.validWrong && !r.blocked)).toHaveLength(0);
});
