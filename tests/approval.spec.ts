import { test, expect } from "@playwright/test";
import { createCanvas, loadImage } from "@napi-rs/canvas";
import { readFileSync } from "node:fs";
import ICAL from "ical.js";

const single = {
  name: "single.png",
  mimeType: "image/png",
  buffer: readFileSync("tests/images/single.png"),
};

test("a four-corner correction reads the slanted photo and retains the original for retry", async ({
  page,
}) => {
  const source = await loadImage(single.buffer);
  const c = createCanvas(1000, 650);
  const g = c.getContext("2d");
  g.fillStyle = "#292f45";
  g.fillRect(0, 0, 1000, 650);
  // Independent synthetic trapezoid with a shorter top edge.
  for (let y = 0; y < 520; y++) {
    const t = y / 520,
      x = 150 - 100 * t;
    g.drawImage(
      source,
      0,
      t * source.height,
      source.width,
      source.height / 520,
      x,
      65 + y,
      1000 - 2 * x,
      1,
    );
  }
  await page.goto("/");
  await page.locator("input[multiple]").setInputFiles({
    name: "angled.png",
    mimeType: "image/png",
    buffer: c.toBuffer("image/png"),
  });
  await page.getByText("Original & crop").click();
  await page.getByText("Use full photo").click();
  await page.getByText("Correct perspective").click();
  const set = async (label: string, value: number) =>
    page.getByLabel(label).evaluate((el, value) => {
      const input = el as HTMLInputElement;
      Object.getOwnPropertyDescriptor(
        HTMLInputElement.prototype,
        "value",
      )!.set!.call(input, String(value));
      input.dispatchEvent(new Event("input", { bubbles: true }));
    }, value);
  await set("Horizontal position", 1);
  await expect(page.getByText("Read crop")).toBeDisabled();
  for (const [i, [x, y]] of [
    [0.15, 0.1],
    [0.85, 0.1],
    [0.95, 0.9],
    [0.05, 0.9],
  ].entries()) {
    await page
      .getByRole("combobox", { name: "Corner", exact: true })
      .selectOption(String(i));
    await set("Horizontal position", x);
    await set("Vertical position", y);
  }
  await page.getByText("Read crop").click();
  await expect(page.locator("[data-region]")).toHaveAttribute(
    "data-region",
    /corners/,
  );
  await expect(page.getByLabel("Name or display label")).toHaveValue(
    "Amber Birch",
  );
  await expect(page.getByLabel("Email", { exact: true })).toHaveValue(
    "amber@example.org",
  );
  await page.getByText("Original & crop").click();
  await expect(page.getByAltText("Original photo")).toBeVisible();
  await expect(page.getByLabel("Horizontal position")).toHaveValue("0.15");
});

test("bright spot warns before saving and missing values stay empty", async ({
  page,
}) => {
  const image = createCanvas(1100, 700);
  const g = image.getContext("2d");
  g.fillStyle = "#aabbcc";
  g.fillRect(0, 0, 1100, 700);
  g.fillStyle = "#fff";
  g.fillRect(820, 320, 90, 90);
  g.fillStyle = "#10254b";
  g.font = "bold 55px Arial";
  g.fillText("Amber Birch", 130, 160);
  g.fillText("Sales Manager", 130, 260);
  g.fillText("Mobile: 0300 9248468", 130, 430);
  await page.goto("/");
  await page.locator("input[multiple]").setInputFiles({
    name: "highlight.png",
    mimeType: "image/png",
    buffer: image.toBuffer("image/png"),
  });
  await expect(page.getByLabel("Name or display label")).toHaveValue(
    "Amber Birch",
  );
  await expect(page.getByText(/Possible glare/)).toBeVisible({ timeout: 2500 });
  for (const label of ["Website or catalogue", "Email", "Address", "Company"])
    await expect(page.getByLabel(label, { exact: true })).toHaveValue("", {
      timeout: 2500,
    });
  await expect(page.getByText("Confirm card", { exact: true })).toBeDisabled();
  await page.getByLabel("Name or display label").fill("Edited name");
  await page.getByText("Review field sources").click();
  await expect(page.getByText("name · Edited", { exact: true })).toBeVisible();
  await expect(
    page.getByText("email · Missing", { exact: true }),
  ).toBeVisible();
  await page.getByLabel("I checked the flagged numbers and types").check();
  await expect(page.getByText("Confirm card", { exact: true })).toBeEnabled();
});

test("ambiguous number needs verification, resets after edits and can be omitted", async ({
  page,
}) => {
  await page.goto("/");
  await page.locator("input[multiple]").setInputFiles(single);
  const first = page.getByLabel("Phone 1", { exact: true });
  await first.fill("+1 202 555 0142");
  await expect(page.getByText(/Phone 1 · verify the phone type/)).toBeVisible();
  await expect(
    page.getByText(/Phone 2 · check the local region/),
  ).toBeVisible();
  const confirm = page.getByText("Confirm card", { exact: true });
  const download = page.getByRole("button", { name: "Download contacts" });
  await expect(confirm).toBeDisabled();
  await page.getByText("Review flagged numbers to continue").click();
  await expect(page.locator("#number-checks")).toBeFocused();
  await expect(download).toBeDisabled();
  await expect(page.getByText("Keep & scan next")).toBeDisabled();
  await page.getByLabel("I checked the flagged numbers and types").check();
  await expect(download).toBeEnabled();
  await first.fill("+1 202 555 0143");
  await expect(download).toBeDisabled();
  await page.getByLabel("Remove phone").first().click();
  await expect(download).toBeEnabled();
  const pending = page.waitForEvent("download");
  await download.click();
  const text = readFileSync(await (await pending).path(), "utf8");
  expect(text).not.toContain("1202555");
  expect(text).toContain("+922138242229");
});

test("scanned private numbers stay out of sender, storage and file even after removing another phone", async ({
  page,
}) => {
  await page.goto("/");
  await page.getByText("My card", { exact: true }).click();
  await page.locator("input[multiple]").setInputFiles(single);
  await page.getByText("Confirm card", { exact: true }).click();
  await expect(page.getByLabel(/Include Mobile/)).not.toBeChecked();
  await page.getByLabel(/Include Work/).uncheck();
  await page.getByLabel("Remove phone").first().click();
  await expect(page.getByLabel(/Include Work/)).not.toBeChecked();
  await page.getByLabel("Include Email").uncheck();
  await page.getByLabel("Remember on this browser").check();
  await page.getByText("Confirm my card").click();
  await page.reload();
  await page.getByText("My card", { exact: true }).click();
  const privateData = /9248468|38242229|amber@/;
  await expect(page.locator("pre")).not.toContainText(privateData);
  const stored = await page.evaluate(() =>
    localStorage.getItem("taaruf.sender.v1"),
  );
  expect(stored).toContain("Amber Birch");
  expect(stored).not.toMatch(privateData);
  const pending = page.waitForEvent("download");
  await page.getByRole("button", { name: "Download contacts" }).click();
  const output = readFileSync(await (await pending).path(), "utf8");
  const card = new ICAL.Component(ICAL.parse(output));
  expect(card.getFirstPropertyValue("fn")).toBe("Amber Birch");
  expect(card.getAllProperties("tel")).toHaveLength(0);
  expect(card.getAllProperties("email")).toHaveLength(0);
});

test("actual pixels expose seven editable fields and the services note before export", async ({
  page,
}) => {
  const image = createCanvas(1300, 970);
  const ctx = image.getContext("2d");
  ctx.fillStyle = "white";
  ctx.fillRect(0, 0, 1300, 970);
  ctx.fillStyle = "#142341";
  ctx.font = "bold 50px Arial";
  [
    "Amber Birch",
    "Sales Manager",
    "Cedar Works",
    "Mobile: 0300 9248468",
    "amber@example.org",
    "www.example.org",
    "Address: 12 River Road",
    "Services: Office supplies",
  ].forEach((line, i) => ctx.fillText(line, 90, 100 + i * 106));
  await page.goto("/");
  await page.locator("input[multiple]").setInputFiles({
    name: "office.png",
    mimeType: "image/png",
    buffer: image.toBuffer("image/png"),
  });
  await expect(page.getByLabel("Name or display label")).toHaveValue(
    "Amber Birch",
  );
  const expected = {
    "Job title": "Sales Manager",
    Company: "Cedar Works",
    "Phone 1": "0300 9248468",
    Email: "amber@example.org",
    "Website or catalogue": "www.example.org",
    Address: "12 River Road",
    "Services · saved in Notes": "Office supplies",
  };
  for (const [label, value] of Object.entries(expected)) {
    const field = page.getByLabel(label, { exact: true });
    await expect(field).toHaveValue(value, { timeout: 2500 });
    await expect(field).toBeEditable();
  }
  await page.getByLabel("Services · saved in Notes").fill("Approved service");
  const pending = page.waitForEvent("download");
  await page.getByRole("button", { name: "Download contacts" }).click();
  const output = readFileSync(await (await pending).path(), "utf8");
  const card = new ICAL.Component(ICAL.parse(output));
  expect(card.getFirstPropertyValue("note")).toBe("Approved service");
  expect(output).not.toContain("Office supplies");
});
