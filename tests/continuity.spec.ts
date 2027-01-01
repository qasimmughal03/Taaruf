import { test, expect } from "@playwright/test";
import { readFileSync } from "node:fs";
import ICAL from "ical.js";

const photo = (name: string) => ({
  name,
  mimeType: "image/png",
  buffer: readFileSync("tests/images/" + name),
});

test("late decode after cancellation and deletion cannot replace the next edited person", async ({
  page,
}) => {
  await page.addInitScript(() => {
    const decode = window.createImageBitmap;
    window.createImageBitmap = new Proxy(decode, {
      apply(target, self, args) {
        if (args[0] instanceof File && args[0].name === "delayed.png") {
          return new Promise((resolve) => {
            Reflect.set(window, "finishDecode", async () => {
              const bitmap = await Reflect.apply(target, self, args);
              resolve(bitmap);
            });
          });
        }
        return Reflect.apply(target, self, args);
      },
    });
  });
  await page.goto("/");
  const input = page.locator("input[multiple]");
  const name = page.getByLabel("Name or display label");
  const delayed = { ...photo("pair.png"), name: "delayed.png" };
  await input.setInputFiles([photo("single.png"), delayed]);
  await page.waitForFunction(
    () => typeof Reflect.get(window, "finishDecode") === "function",
  );
  await page.getByText("Cancel", { exact: true }).click();
  await expect(name).toHaveValue("Amber Birch");
  await page.getByText("Remove card", { exact: true }).click();
  await input.setInputFiles(photo("single.png"));
  await name.fill("New corrected person");
  await page.evaluate(() => Reflect.get(window, "finishDecode")());
  await page.getByText("Confirm card", { exact: true }).click();
  const pending = page.waitForEvent("download");
  await page.getByRole("button", { name: "Download contacts" }).click();
  const text = readFileSync(await (await pending).path(), "utf8");
  expect(text.match(/^BEGIN:VCARD$/gm)).toHaveLength(1);
  expect(new ICAL.Component(ICAL.parse(text)).getFirstPropertyValue("fn")).toBe(
    "New corrected person",
  );
  await expect(page.getByText("1 card · 1 selected")).toBeVisible();
});

test("rotating a sideways scan restores the text without changing the other person", async ({
  page,
}) => {
  const { createCanvas, loadImage } = await import("@napi-rs/canvas");
  const img = await loadImage(photo("single.png").buffer);
  const c = createCanvas(img.height, img.width);
  const g = c.getContext("2d");
  g.translate(0, img.width);
  g.rotate(-Math.PI / 2);
  g.drawImage(img, 0, 0);
  await page.goto("/");
  await page.getByLabel(/whole photo/i).check();
  await page
    .locator("input[multiple]")
    .setInputFiles([
      photo("single.png"),
      {
        name: "side.png",
        mimeType: "image/png",
        buffer: c.toBuffer("image/png"),
      },
    ]);
  const name = page.getByLabel("Name or display label");
  await name.fill("Keep this person");
  await page.getByText("Confirm card", { exact: true }).click();
  await expect(page.getByText("Card 2 of 2")).toBeVisible();
  await page.getByText("Rotate", { exact: true }).click();
  await expect(name).toHaveValue("Amber Birch");
  await expect(page.getByLabel("Email", { exact: true })).toHaveValue(
    "amber@example.org",
  );
  await page.getByLabel("Previous card").click();
  await expect(name).toHaveValue("Keep this person");
});

test("oversized header and corrupted PNG recover without losing an unrelated card or retaining retries after clear", async ({
  page,
}) => {
  await page.goto("/");
  const header = photo("single.png").buffer.subarray(0, 30);
  const big = Buffer.from(header);
  big.writeUInt32BE(30000, 16);
  await page
    .locator("input[multiple]")
    .setInputFiles([
      { name: "oversized.png", mimeType: "image/png", buffer: big },
      { name: "truncated.png", mimeType: "image/png", buffer: header },
      photo("single.png"),
    ]);
  await expect(page.getByText(/20 megapixels/)).toBeVisible();
  await expect(page.getByText(/Damaged image/)).toBeVisible();
  await expect(page.getByLabel("Name or display label")).toHaveValue(
    "Amber Birch",
  );
  await page.getByText("Confirm card", { exact: true }).click();
  await expect(page.getByText("Retry photo")).toHaveCount(2);
  await page.getByText("Clear cards", { exact: true }).click();
  await expect(page.getByText("Retry photo")).toHaveCount(0);
  await expect(page.getByText(/20 megapixels|Damaged image/)).toHaveCount(0);
});

test("skip one photo, continue, retry only that photo, reorder and clear", async ({
  page,
}) => {
  await page.goto("/");
  const picker = page.locator("input[multiple]");
  const name = page.getByLabel("Name or display label");
  await picker.setInputFiles(photo("single.png"));
  await name.fill("First correction");
  await page.getByText("Confirm card", { exact: true }).click();
  await page.getByText("Add photos", { exact: true }).click();
  await picker.setInputFiles([photo("pair.png"), photo("single.png")]);
  await page.getByRole("button", { name: "Skip this photo" }).click();
  await expect(page.getByText(/Photo 1 of 2 · Skipped/)).toBeVisible();
  await expect(page.getByText("Card 2 of 2")).toBeVisible();
  await name.fill("Second correction");
  await page.getByText("Confirm card", { exact: true }).click();
  await page.getByRole("button", { name: "Retry photo" }).click();
  await expect(page.getByText("Card 3 of 4")).toBeVisible();
  await expect(name).toHaveValue("Robin Jade");
  await page.getByText("Confirm card", { exact: true }).click();
  await expect(name).toHaveValue("Kiran Moon");
  await page.getByRole("button", { name: "Skip", exact: true }).click();
  await page.getByLabel("Include card 2").uncheck();
  await page.getByLabel("Move card 3 up").click();
  await page.getByLabel("Move card 2 up").click();
  await expect(page.getByText("4 cards · 2 selected")).toBeVisible();
  await expect(page.getByLabel("Include card 3")).not.toBeChecked();
  await expect(page.getByText(/Second correction · Edit/)).toBeVisible();
  const file = page.waitForEvent("download");
  await page.getByRole("button", { name: "Download contacts" }).click();
  const data = readFileSync(await (await file).path(), "utf8");
  expect(
    ICAL.parse(data).map((v: unknown[]) =>
      new ICAL.Component(v).getFirstPropertyValue("fn"),
    ),
  ).toEqual(["Robin Jade", "First correction"]);
  expect(data).not.toMatch(/Kiran|Second correction/);
  await expect(page.locator("#clear-scope")).toContainText("My card");
  await page.getByText("Clear cards").click();
  await expect(page.getByText("Retry photo")).toHaveCount(0);
  await expect(page.getByText(/First correction/)).toHaveCount(0);
});

test("a transient decode failure retries from memory and a permanent failure can be dismissed", async ({
  page,
}) => {
  await page.addInitScript(() => {
    const decode = window.createImageBitmap;
    let fail = true;
    window.createImageBitmap = new Proxy(decode, {
      apply(target, self, args) {
        if (fail && args[0] instanceof File) {
          fail = false;
          return Promise.reject(new Error("temporary"));
        }
        return Reflect.apply(target, self, args);
      },
    });
  });
  await page.goto("/");
  await page.locator("input[multiple]").setInputFiles([
    photo("single.png"),
    {
      name: "broken.png",
      mimeType: "image/png",
      buffer: Buffer.from("invalid"),
    },
  ]);
  await expect(page.getByText(/Damaged image/)).toBeVisible();
  await expect(page.getByText(/Convert HEIC/)).toBeVisible();
  await page.getByRole("button", { name: "Retry photo" }).first().click();
  await expect(page.getByLabel("Name or display label")).toHaveValue(
    "Amber Birch",
  );
  await expect(page.getByText(/Damaged image/)).toHaveCount(0);
  await page.getByRole("button", { name: "Dismiss", exact: true }).click();
  await expect(page.getByText("Retry photo")).toHaveCount(0);
});
