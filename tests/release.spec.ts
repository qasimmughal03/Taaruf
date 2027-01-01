import { test, expect } from "@playwright/test";
import { pickerPath } from "./picker";
import { copyFileSync, utimesSync, readFileSync } from "node:fs";
test("camera recovery, memory limits, keyboard, unsafe text and sender OCR", async ({
  page,
  browserName,
}) => {
  const logs: string[] = [];
  const requests: string[] = [];
  page.on("request", (r) => requests.push(new URL(r.url()).pathname));
  page.on("console", (msg) => logs.push(msg.text()));
  await page.addInitScript(() => {
    const live = new Set<string>();
    const create = URL.createObjectURL,
      revoke = URL.revokeObjectURL;
    URL.createObjectURL = (blob) => {
      const url = create(blob);
      live.add(url);
      return url;
    };
    URL.revokeObjectURL = (url) => {
      live.delete(url);
      revoke(url);
    };
    Object.assign(window, { live });
  });
  await page.goto("/");
  await page.setViewportSize({ width: 1280, height: 860 });
  await page.screenshot({
    path: "output/playwright/" + browserName + "desktop.png",
  });
  await page.setViewportSize({ width: 360, height: 800 });
  await expect(page.locator("input[capture]")).toHaveAttribute(
    "capture",
    "environment",
  );
  await page.getByRole("button", { name: "Take photo", exact: true }).click();
  await expect(page.getByText(/No camera/)).toBeVisible();
  await page
    .locator("input[multiple]")
    .setInputFiles(Array(13).fill("tests/images/single.png"));
  await expect(page.getByText(/12 photos/)).toBeVisible();
  await page.getByRole("button", { name: "My card", exact: true }).click();
  await page
    .locator("input[multiple]")
    .setInputFiles(pickerPath("tests/images/single.png", browserName));
  await page.getByText("Confirm card", { exact: true }).click();
  expect(requests).toContain("/ocr/PP-OCRv6_tiny_det.tar");
  expect(requests).toContain("/ocr/PP-OCRv6_tiny_rec.tar");
  expect(requests).not.toContain("/ocr/eng.traineddata.gz");
  const unsafe = "<img src=x onerror=alert(1)>";
  await page.getByLabel("Services").fill(unsafe);
  await page.getByText("Confirm my card").click();
  await expect(page.locator("pre")).toContainText(unsafe);
  await expect(page.locator("img")).toHaveCount(0);
  expect(await page.evaluate(() => Object.keys(localStorage))).toEqual([]);
  await page.getByText("Edit", { exact: true }).click();
  await expect(page.getByLabel("Name or display label")).toHaveValue(
    "Amber Birch",
  );
  await page.getByText("Cancel", { exact: true }).click();
  await page.getByText("Forget").click();
  await expect
    .poll(() => page.evaluate(() => Reflect.get(window, "live").size))
    .toBe(0);
  expect(logs.join(" ")).not.toMatch(/Amber|Birch|example.org/);
  await page.getByRole("button", { name: "Collect cards" }).click();
  await page
    .locator("input[multiple]")
    .setInputFiles(pickerPath("tests/images/blank.png", browserName));
  await expect(page.getByText("Confirm card")).toBeDisabled();
  await expect(page.getByText(/No clear contact/)).toBeVisible();
  await page.getByText("Remove card").click();
  await expect(
    page.getByRole("button", { name: "Take photo", exact: true }),
  ).toBeVisible();
  await expect
    .poll(() => page.evaluate(() => Reflect.get(window, "live").size))
    .toBe(0);
});

test("archived path and memory uploads yield the same header and decoded dimensions", async ({
  page,
  browserName,
}, info) => {
  const original = "tests/images/single.png";
  const archived = info.outputPath("archived.png");
  copyFileSync(original, archived);
  utimesSync(archived, 1700000000, 1700000000);
  const path = pickerPath(archived, browserName);
  const bytes = readFileSync(original);
  expect(readFileSync(path).equals(bytes)).toBe(true);
  await page.setContent('<input type="file" multiple>');
  const picker = page.locator("input");
  for (const source of [
    path,
    { name: "archived.png", mimeType: "image/png", buffer: bytes },
  ]) {
    await picker.setInputFiles(source);
    const result = await picker.evaluate(async (element: HTMLInputElement) => {
      const file = element.files![0];
      element.value = "";
      const header = await file.slice(0, 524288).arrayBuffer();
      const bitmap = await createImageBitmap(file, {
        imageOrientation: "from-image",
      });
      const size = [header.byteLength, bitmap.width, bitmap.height];
      bitmap.close();
      return size;
    });
    expect(result).toEqual([
      bytes.byteLength,
      bytes.readUInt32BE(16),
      bytes.readUInt32BE(20),
    ]);
  }
});
