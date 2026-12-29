import { test, expect } from "@playwright/test";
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
  await expect(page.getByText("Choose photos")).toBeVisible();
});
