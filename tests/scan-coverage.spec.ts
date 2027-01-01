import { test, expect, type Page } from "@playwright/test";
import { createCanvas } from "@napi-rs/canvas";
import { writeFileSync } from "node:fs";
import { parsePhoneNumberFromString } from "libphonenumber-js/max";
import { score, type RecordData } from "./score";

// Development-only measurements. Expected values are never supplied to the scanner.
async function scan(page: Page, buffer: Buffer) {
  await page.goto("/");
  await page
    .locator("input[multiple]")
    .setInputFiles({ name: "study.png", mimeType: "image/png", buffer });
  await expect(page.locator("[data-region]")).toBeVisible({ timeout: 120000 });
}
async function current(page: Page): Promise<RecordData> {
  const phones = await page
    .locator("input[type=tel]")
    .evaluateAll((elements) =>
      elements.map((el) => (el as HTMLInputElement).value),
    );
  return {
    box: JSON.parse(
      (await page.locator("[data-region]").getAttribute("data-region"))!,
    ),
    name: await page.getByLabel("Name or display label").inputValue(),
    company: await page.getByLabel("Company", { exact: true }).inputValue(),
    email: await page.getByLabel("Email", { exact: true }).inputValue(),
    phones: phones.map(
      (n) =>
        parsePhoneNumberFromString(n.replace(/^00/, "+"), "PK")?.number ?? n,
    ),
    warned: await page.locator("#number-checks").isVisible(),
  };
}

test("English, Urdu and mixed print retain the source and manual corrections", async ({
  page,
}) => {
  test.setTimeout(240000);
  const measurements = [];
  for (const [script, name, company, title] of [
    ["english", "Amber Birch", "Cedar Works", "Sales Manager"],
    ["urdu", "نور احمد", "روشن مرکز", "سیلز مینیجر"],
    ["mixed", "نور احمد", "Cedar Works", "Sales Manager"],
  ]) {
    const c = createCanvas(1080, 640),
      g = c.getContext("2d");
    g.fillStyle = "#ffffff";
    g.fillRect(0, 0, c.width, c.height);
    g.fillStyle = "#13294b";
    g.font = "bold 58px Arial";
    for (const [i, line] of [name, title, company, "0300 9248468"].entries()) {
      const rtl = /\p{Script=Arabic}/u.test(line);
      g.direction = rtl ? "rtl" : "ltr";
      g.textAlign = rtl ? "right" : "left";
      g.fillText(line, rtl ? 980 : 86, 122 + 125 * i);
    }
    const bytes = c.toBuffer("image/png");
    writeFileSync("output/" + script + "-sample.png", bytes);
    await scan(page, bytes);
    const raw = await current(page);
    const record = {
      script,
      name: raw.name === name,
      company: raw.company === company,
      phone: raw.phones.length === 1 && raw.phones[0] === "+923009248468",
      wrong: raw.phones.filter((p) => p !== "+923009248468").length,
    };
    measurements.push(record);
    expect(record).toMatchObject({ phone: true, wrong: 0 });
    if (script === "english")
      expect(record).toMatchObject({ name: true, company: true, phone: true });
    await page.getByRole("button", { name: "Original & crop" }).click();
    await expect(page.getByAltText("Original photo")).toBeVisible();
    await page.getByRole("button", { name: "Original & crop" }).click();
    const field = page.getByLabel("Name or display label");
    await field.fill(name);
    await page.getByLabel("Company", { exact: true }).fill(company);
    await page.getByText("All cards", { exact: true }).click();
    await page.locator(".entry button").first().click();
    await expect(field).toHaveValue(name);
    await expect(page.getByLabel("Company", { exact: true })).toHaveValue(
      company,
    );
    await expect(page.getByAltText("Detected card")).toBeVisible();
  }
  console.log(JSON.stringify(measurements));
  writeFileSync("output/scripts-study.json", JSON.stringify(measurements));
});

test("count separate and overlapping cards against ten independent source regions", async ({
  page,
}) => {
  test.setTimeout(300000);
  const report = [];
  for (const overlap of [false, true]) {
    const c = createCanvas(1740, 2200),
      g = c.getContext("2d");
    g.fillStyle = "#222839";
    g.fillRect(0, 0, c.width, c.height);
    const truth: RecordData[] = [];
    for (let i = 0; i < 10; i++) {
      const x = 60 + (i % 2) * 840 - (overlap && i === 1 ? 155 : 0);
      const y = 50 + Math.floor(i / 2) * 425,
        w = 780,
        h = 390;
      const name = [
        "Amber Birch",
        "Robin Jade",
        "Kiran Moon",
        "Mira Lee",
        "Hazel Park",
        "Olive Dale",
        "Cedar Hill",
        "Rose Swan",
        "Jade Elm",
        "Nora Finch",
      ][i];
      const company = "Cedar " + String.fromCharCode(65 + i) + " Works";
      const email = "person" + i + "@example.org";
      const phone = "+92300924846" + i;
      truth.push({
        name,
        company,
        email,
        phones: [phone],
        box: {
          x: x / c.width,
          y: y / c.height,
          w: w / c.width,
          h: h / c.height,
        },
      });
      g.fillStyle = "white";
      g.fillRect(x, y, w, h);
      g.fillStyle = "#13294b";
      g.font = "bold 37px Arial";
      [name, "Sales Manager", company, "Mobile: " + phone, email].forEach(
        (line, n) => g.fillText(line, x + 44, y + 65 + n * 65),
      );
    }
    await scan(page, c.toBuffer("image/png"));
    const result: RecordData[] = [];
    await expect(page.getByText(/take smaller batches/)).toBeVisible();
    if (overlap) {
      await expect(page.getByText(/Possible overlap/)).toBeVisible();
      await expect(
        page.getByText("Confirm card", { exact: true }),
      ).toBeDisabled();
    }
    for (;;) {
      result.push(await current(page));
      if (await page.getByLabel("Next card").isDisabled()) break;
      await page.getByLabel("Next card").click();
    }
    const r = score(truth, result);
    console.log(JSON.stringify({ overlap, ...r }));
    report.push({ overlap, ...r });
    expect(r.cards).toBe(10);
    expect(r.matched + r.missing).toBe(10);
    expect(r).toMatchObject({
      matched: 10,
      missing: 0,
      duplicates: 0,
      wrong: 0,
      unwarned: 0,
      companies: 10,
      reportedPhones: 10,
      leaked: 0,
      phones: 10,
      emails: 10,
      names: 10,
    });
  }
  writeFileSync("output/dense-study.json", JSON.stringify(report));
});
