import { test, expect } from "@playwright/test";
import { readFileSync } from "node:fs";
import { createCanvas } from "@napi-rs/canvas";
import ICAL from "ical.js";

const card = {
  name: "card.png",
  mimeType: "image/png",
  buffer: readFileSync("tests/images/single.png"),
};

test("allocation failure retries once at reduced size, preserves good records and clears retry data", async ({
  page,
}) => {
  await page.addInitScript(() => {
    window.createImageBitmap = new Proxy(window.createImageBitmap, {
      apply(target, self, args) {
        const [file, options] = args;
        if (
          file instanceof File &&
          (file.name === "fail.png" || !options?.resizeWidth)
        )
          return Promise.reject(new RangeError("allocation failed"));
        if (file instanceof File)
          Reflect.set(window, "decodedWidth", options.resizeWidth);
        return Reflect.apply(target, self, args);
      },
    });
  });
  await page.goto("/");
  await page
    .locator("input[multiple]")
    .setInputFiles([card, { ...card, name: "fail.png" }]);
  await expect(page.getByLabel("Name or display label")).toHaveValue(
    "Amber Birch",
  );
  expect(
    await page.evaluate(() => Reflect.get(window, "decodedWidth")),
  ).toBeGreaterThan(0);
  await expect(page.getByText(/Low memory/)).toBeVisible();
  await page.getByText("Confirm card", { exact: true }).click();
  await page.getByText("Clear cards", { exact: true }).click();
  await expect(page.getByText("Retry photo")).toHaveCount(0);
  await page
    .locator("input[multiple]")
    .setInputFiles({ ...card, name: "fail.png" });
  await page.getByText("Clear failed photos and reports").click();
  await expect(page.getByText(/Low memory/)).toHaveCount(0);
  await expect(page.getByText("Retry photo")).toHaveCount(0);
});

test("unreadable photo can be retaken, failed retake keeps corrections and successful retake requires fresh review", async ({
  page,
}) => {
  await page.goto("/");
  const c = createCanvas(800, 480);
  const ctx = c.getContext("2d");
  ctx.fillStyle = "white";
  ctx.fillRect(0, 0, 800, 480);
  await page
    .locator("input[multiple]")
    .setInputFiles({ ...card, buffer: c.toBuffer("image/png") });
  const name = page.getByLabel("Name or display label");
  await name.fill("Keep until replacement");
  const photo = page.locator(".retake input");
  await photo.setInputFiles({ ...card, buffer: Buffer.from("invalid") });
  await expect(page.getByText(/original card is still here/)).toBeVisible();
  await expect(name).toHaveValue("Keep until replacement");
  await photo.setInputFiles(card);
  await expect(name).toHaveValue("Amber Birch");
  await page.getByText("Review field sources").click();
  await expect(page.getByText("Awaiting review")).toBeVisible();
  await name.fill("Am");
  await name.fill("Amber Birch");
  await expect(page.getByText("name · Edited", { exact: true })).toBeVisible();
  await page.setViewportSize({ width: 320, height: 425 });
  await page.getByLabel("Phone 1", { exact: true }).fill("3009248468");
  await page.getByText("Review flagged numbers to continue").click();
  await page.keyboard.press("Tab");
  const check = page.getByLabel("I checked the flagged numbers and types");
  await expect(check).toBeFocused();
  expect(
    await check.evaluate((el) => getComputedStyle(el).outlineStyle),
  ).not.toBe("none");
  expect(
    await check.evaluate(
      (el) => el.parentElement!.getBoundingClientRect().height,
    ),
  ).toBeGreaterThanOrEqual(44);
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(320);
  await page.keyboard.press("Space");
  await expect(page.getByText("Confirm card", { exact: true })).toBeEnabled();
});

test("share plain introduction separately, preserve it on cancel and require an explicit file download", async ({
  page,
  context,
}) => {
  const downloads: string[] = [];
  page.on("download", (d) => downloads.push(d.suggestedFilename()));
  await page.addInitScript(() => {
    Object.defineProperties(navigator, {
      clipboard: {
        value: {
          writeText: async (text: string) => {
            if (Reflect.has(window, "copied"))
              throw new DOMException("Denied", "NotAllowedError");
            Reflect.set(window, "copied", text);
          },
        },
      },
      canShare: { value: () => false },
      share: {
        value: async (payload: ShareData) => {
          if (Reflect.has(window, "payload"))
            throw new DOMException("cancel", "AbortError");
          Reflect.set(window, "payload", payload);
        },
      },
    });
  });
  await page.goto("/");
  await page.getByRole("button", { name: "My card", exact: true }).click();
  await page.getByText("Enter manually").click();
  await page.getByLabel("Name or display label").fill("Amber Birch");
  await page.getByLabel("Company", { exact: true }).fill("Cedar Works");
  await page.getByLabel("Email", { exact: true }).fill("amber@example.org");
  await page.getByText("Confirm my card", { exact: true }).click();
  await page.getByText("Share text", { exact: true }).click();
  const payload = await page.evaluate(() => Reflect.get(window, "payload"));
  expect(Object.keys(payload)).toEqual(["text"]);
  expect(payload.text).toContain("amber@example.org");
  const copy = page.getByText("Copy text", { exact: true });
  await copy.click();
  expect(await page.evaluate(() => Reflect.get(window, "copied"))).toBe(
    payload.text,
  );
  await copy.click();
  await expect(page.getByText(/copy it manually/)).toBeVisible();
  // Isolated recipient surface, no social app, account or outgoing message.
  const recipient = await context.newPage();
  await recipient.setContent(
    "<main style='white-space:pre-wrap'></main><textarea aria-label='Forward draft'></textarea>",
  );
  await recipient.locator("main").evaluate((el, t) => {
    el.textContent = t;
  }, payload.text);
  await expect(recipient.getByText("Cedar Works")).toBeVisible();
  await recipient.locator("main").selectText();
  await recipient
    .getByLabel("Forward draft")
    .fill(await recipient.evaluate(() => String(getSelection())));
  await expect(recipient.getByLabel("Forward draft")).toHaveValue(payload.text);
  await recipient.close();
  await page.getByText("Share text", { exact: true }).click();
  await expect(page.getByText("Sharing cancelled.")).toBeVisible();
  await page.getByText("Share contact", { exact: true }).click();
  await expect(page.getByText(/File sharing unavailable/)).toBeVisible();
  expect(downloads).toEqual([]);
  const pending = page.waitForEvent("download");
  await page.getByText("Download contacts", { exact: true }).click();
  const data = readFileSync(await (await pending).path(), "utf8");
  expect(new ICAL.Component(ICAL.parse(data)).getFirstPropertyValue("fn")).toBe(
    "Amber Birch",
  );
});

test("backup OCR warns about glare and offers a retake when the main worker cannot start", async ({
  page,
}) => {
  const requests: string[] = [];
  page.on("request", (req) => requests.push(req.url()));
  await page.route("**/paddle.worker-*.js", (route) => route.abort());
  const c = createCanvas(1100, 700);
  const g = c.getContext("2d");
  g.fillStyle = "#aabbcc";
  g.fillRect(0, 0, 1100, 700);
  g.fillStyle = "white";
  g.fillRect(820, 320, 90, 90);
  g.fillStyle = "#10254b";
  g.font = "bold 55px Arial";
  g.fillText("Amber Birch", 130, 160);
  g.fillText("Sales Manager", 130, 260);
  g.fillText("Mobile: 0300 9248468", 130, 430);
  await page.goto("/");
  await page.getByLabel("Scan whole photo").check();
  await page
    .locator("input[multiple]")
    .setInputFiles({ ...card, buffer: c.toBuffer("image/png") });
  await expect(page.getByText(/Possible glare/)).toBeVisible();
  expect(requests.some((url) => url.endsWith("/ocr/worker.min.js"))).toBe(true);
  await expect(page.getByText("Retake photo", { exact: true })).toBeEnabled();
  await expect(page.getByText("Confirm card", { exact: true })).toBeDisabled();
});
