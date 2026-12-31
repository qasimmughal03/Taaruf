import { test, expect } from "@playwright/test";
import { readFileSync } from "node:fs";
test("replace a name and download in three taps, with undo and isolated edits", async ({
  page,
}) => {
  await page.goto("/");
  const picker = page.locator("input[multiple]");
  await picker.setInputFiles("tests/images/single.png");
  const name = page.getByLabel("Name or display label");
  await expect(name).toHaveValue("Amber Birch");
  await name.fill("Misread");
  const save = page.getByRole("button", {
    name: "Download contacts",
    exact: true,
  });
  await page.setViewportSize({ width: 360, height: 420 });
  for (const control of [page.getByLabel("Zoom in"), name, save]) {
    await control.scrollIntoViewIfNeeded();
    await expect(control).toBeInViewport();
  }
  await page.setViewportSize({ width: 360, height: 800 });
  const correct = async () => {
    await page.getByText("Text from photo", { exact: true }).tap();
    await page.getByRole("button", { name: "Amber Birch", exact: true }).tap();
    await expect(name).toHaveValue("Amber Birch");
  };
  await correct();
  await page.getByRole("button", { name: "Undo", exact: true }).tap();
  await expect(name).toHaveValue("Misread");
  await correct();
  const file = page.waitForEvent("download");
  await save.tap();
  expect(readFileSync(await (await file).path(), "utf8")).toContain(
    "FN:Amber Birch",
  );
  await page.getByText("Add photos").click();
  await picker.setInputFiles("tests/images/single.png");
  await expect(page.getByText("Card 2 of 2")).toBeVisible();
  await name.fill("Neighbor");
  await page.getByLabel("Previous card").click();
  await page.getByText("Text from photo", { exact: true }).tap();
  await page.getByRole("button", { name: "Cedar Works", exact: true }).tap();
  await expect(name).toHaveValue("Cedar Works");
  await page.getByText("All cards").click();
  await expect(page.getByLabel("Include card 1")).toBeDisabled();
  await expect(page.getByRole("button", { name: /Neighbor/ })).toBeVisible();
});
test("mobile first use, errors, cancellation, duplicates and editing", async ({
  page,
  browserName,
}) => {
  if (browserName === "chromium") {
    const session = await page.context().newCDPSession(page);
    await session.send("Emulation.setCPUThrottlingRate", { rate: 4 });
  }
  await page.goto("/");
  const shot = async (name: string) => {
    await page.screenshot({
      path: "output/playwright/" + browserName + name + ".png",
      fullPage: true,
    });
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBeLessThanOrEqual(360);
  };
  await shot("home");
  await expect(page.locator("input[type=file]:visible")).toHaveCount(0);
  await page.keyboard.press("Tab");
  await expect(page.locator(":focus")).toBeVisible();
  for (const b of await page.getByRole("button").all())
    expect((await b.boundingBox())!.height).toBeGreaterThanOrEqual(44);
  const picker = page.locator("input[multiple]");
  await picker.setInputFiles("tests/images/pair.png");
  await page.getByText("Cancel", { exact: true }).click();
  await expect(page.getByText(/Scan cancelled/)).toBeVisible();
  const img = {
    name: "card.png",
    mimeType: "image/png",
    buffer: (await import("node:fs")).readFileSync("tests/images/single.png"),
  };
  await picker.setInputFiles([
    { name: "bad.heic", mimeType: "image/heic", buffer: Buffer.from("bad") },
    img,
    img,
  ]);
  await expect(page.getByText(/Convert HEIC/)).toBeVisible();
  await expect(page.getByText(/Possible duplicate/)).toBeVisible();
  await shot("review");
  await page.getByLabel("Zoom in").click();
  await page.getByLabel("Zoom out").click();
  const name = page.getByLabel("Name or display label");
  await name.fill("نور Lee");
  await page.getByLabel("Next card").click();
  await page.getByLabel("Previous card").click();
  await expect(name).toHaveValue("نور Lee");
  await page.getByText("Confirm card").click();
  await page.getByText("Skip", { exact: true }).click();
  await expect(page.getByText(/2 cards · 1 selected/)).toBeVisible();
  await page.getByText("Add photos").click();
  await picker.setInputFiles("tests/images/single.png");
  await page.getByText("All cards").click();
  await expect(page.getByText(/نور Lee/)).toBeVisible();
  await page.getByText("Clear cards").click();
  await expect(
    page.getByRole("button", { name: "Choose photos", exact: true }),
  ).toBeVisible();
});
