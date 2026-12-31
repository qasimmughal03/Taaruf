import { test, expect } from "@playwright/test";
import { createCanvas, loadImage } from "@napi-rs/canvas";
import { readFileSync } from "node:fs";
import jsQR from "jsqr";

test("approved contact QR decodes locally, excludes private notes and can be hidden", async ({
  page,
  browserName,
}) => {
  await page.goto("/");
  await page.getByRole("button", { name: "My card", exact: true }).click();
  await page.getByText("Enter manually").click();
  await page.getByLabel("Name or display label").fill("نور Lee");
  await page.getByLabel("Company").fill("Harbor Works");
  await page.getByLabel("Email", { exact: true }).fill("lee@example.org");
  await page.getByText("Add field", { exact: true }).click();
  await page.getByLabel("Field label").fill("Locker");
  await page.getByLabel("Value for Locker").fill("Secret");
  await page.getByText("Confirm my card").click();
  const requests: string[] = [];
  page.on("request", (req) => requests.push(req.url()));
  await page.getByText("Show QR code").click();
  await expect(page.getByAltText("Scan to save my contact")).toBeVisible();
  const event = page.waitForEvent("download");
  await page.getByText("Save QR image").click();
  const img = await loadImage(readFileSync(await (await event).path()));
  const ctx = createCanvas(img.width, img.height).getContext("2d");
  ctx.drawImage(img, 0, 0);
  const qr = jsQR(
    ctx.getImageData(0, 0, img.width, img.height).data,
    img.width,
    img.height,
  );
  expect(qr?.data).toContain("FN:نور Lee");
  expect(qr?.data).toContain("EMAIL;TYPE=INTERNET:lee@example.org");
  expect(qr?.data).not.toMatch(/Locker|Secret/);
  expect(
    requests.every(
      (u) => u.startsWith("http://127.0.0.1:") && !u.includes("?"),
    ),
  ).toBe(true);
  await page.screenshot({
    path: "output/playwright/" + browserName + "-myqr.png",
    fullPage: true,
  });
  await page.getByText("Hide QR code").click();
  await expect(page.locator(".qr-card img")).toHaveCount(0);
  await page.getByText("Edit", { exact: true }).click();
  await page.getByLabel("Services").fill("large ".repeat(300));
  await page.getByText("Confirm my card").click();
  await page.getByText("Show QR code").click();
  await expect(page.getByRole("alert")).toContainText("Download contacts");
});
test("front edits survive merging, resolving a conflict and removing the back", async ({
  page,
  browserName,
}) => {
  await page.goto("/");
  await page
    .locator("input[multiple]")
    .setInputFiles("tests/images/single.png");
  const name = page.getByLabel("Name or display label");
  await expect(name).toHaveValue("Amber Birch");
  await name.fill("Edited front");
  const c = createCanvas(1200, 680),
    ctx = c.getContext("2d");
  ctx.fillStyle = "#fff";
  ctx.fillRect(0, 0, 1200, 680);
  ctx.fillStyle = "#14325a";
  ctx.font = "bold 48px Arial";
  [
    "Robin Jade",
    "www.example.org",
    "robin@example.org",
    "Mobile: 0300 9248468",
  ].forEach((t, i) => ctx.fillText(t, 90, 120 + i * 120));
  await page.getByText("Add back", { exact: true }).click();
  await page.locator("input[aria-label='Back image']").setInputFiles({
    name: "back.png",
    mimeType: "image/png",
    buffer: c.toBuffer("image/png"),
  });
  await expect(page.getByText("Combine both sides?")).toBeVisible();
  await page
    .getByRole("combobox", { name: "Email", exact: true })
    .selectOption("back", { timeout: 5000 });
  await page.screenshot({
    path: "output/playwright/" + browserName + "-sides.png",
    fullPage: true,
  });
  await page.getByText("Combine sides", { exact: true }).click();
  await expect(name).toHaveValue("Edited front");
  await expect(page.getByText(/split the original photo/)).toHaveCount(0);
  await expect(page.getByLabel("Email", { exact: true })).toHaveValue(
    "robin@example.org",
  );
  await expect(page.getByLabel("Website or catalogue")).toHaveValue(
    "www.example.org",
  );
  await expect(page.locator("input[type=tel]")).toHaveCount(2);
  await page.getByRole("button", { name: "Back", exact: true }).click();
  await expect(page.getByAltText("Back of card")).toBeVisible();
  const file = page.waitForEvent("download");
  await page.getByText("Download contacts", { exact: true }).click();
  const vcf = readFileSync(await (await file).path(), "utf8");
  expect(vcf.match(/BEGIN:VCARD/g)).toHaveLength(1);
  expect(vcf).toContain("robin@example.org");
  await expect(page.getByText("Contact file ready")).toBeVisible();
  await expect(page.getByText("Scan another")).toBeVisible();
  await page.getByText(/Edited front.*Edit/).click();
  page.once("dialog", (d) => d.accept());
  await page.getByText("Remove back", { exact: true }).click();
  await expect(name).toHaveValue("Edited front");
  await expect(page.getByLabel("Email", { exact: true })).toHaveValue(
    "amber@example.org",
  );
  await expect(page.getByText("Add back", { exact: true })).toBeVisible();
});
test("camera denial leaves the native picker usable", async ({ page }) => {
  await page.addInitScript(() =>
    Object.defineProperty(navigator, "mediaDevices", {
      value: {
        getUserMedia: async () => {
          throw Error("denied");
        },
      },
    }),
  );
  await page.goto("/");
  await page.getByText("Live scan", { exact: true }).click();
  await expect(page.getByRole("alert")).toContainText("Camera unavailable");
  await page.getByLabel("Close camera").click();
  await expect(
    page.getByRole("button", { name: "Choose photos", exact: true }),
  ).toBeVisible();
});
test("steady synthetic camera captures once and releases the stream", async ({
  page,
  browserName,
}) => {
  const pixels = readFileSync("tests/images/single.png").toString("base64");
  await page.addInitScript((data) => {
    Object.defineProperty(navigator, "mediaDevices", {
      value: {
        getUserMedia: async () => {
          const image = new Image();
          image.src = "data:image/png;base64," + data;
          await image.decode();
          const canvas = document.createElement("canvas");
          canvas.width = image.width;
          canvas.height = image.height;
          const ctx = canvas.getContext("2d")!;
          // Playwright WebKit on Windows has no MediaStream or canvas capture.
          // Supply video frames via the same fictional card for that engine.
          if (!canvas.captureStream) {
            const track = {
              readyState: "live",
              stop() {
                this.readyState = "ended";
              },
            };
            Object.assign(window, { track });
            Object.defineProperties(HTMLVideoElement.prototype, {
              srcObject: { writable: true, value: null },
              videoWidth: { value: image.width },
              videoHeight: { value: image.height },
              readyState: { value: 4 },
              play: {
                value: async function (this: HTMLVideoElement) {
                  this.width = image.width;
                  this.height = image.height;
                  this.poster = image.src;
                },
              },
            });
            const proto = CanvasRenderingContext2D.prototype;
            const draw = proto.drawImage;
            proto.drawImage = function (
              this: CanvasRenderingContext2D,
              source: CanvasImageSource,
              ...args: number[]
            ) {
              Reflect.apply(draw, this, [
                source instanceof HTMLVideoElement ? image : source,
                ...args,
              ]);
            };
            return { getTracks: () => [track], getVideoTracks: () => [track] };
          }
          const stream = canvas.captureStream(12);
          const track = stream.getVideoTracks()[0];
          Object.assign(window, { track });
          const id = setInterval(() => {
            if (track.readyState === "ended") clearInterval(id);
            else ctx.drawImage(image, 0, 0);
          }, 80);
          return stream;
        },
      },
    });
  }, pixels);
  await page.goto("/");
  await page.getByText("Live scan", { exact: true }).click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await page.getByLabel("Auto-capture").uncheck({ timeout: 8000 });
  await expect(page.getByText("Ready", { exact: true })).toBeVisible({
    timeout: 10000,
  });
  await page.screenshot({
    path: "output/playwright/" + browserName + "-live.png",
  });
  expect(
    await page
      .getByRole("dialog")
      .evaluate((el) => el.scrollWidth <= el.clientWidth),
  ).toBe(true);
  await page.getByLabel("Auto-capture").check();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(page.getByText("Card 1 of 1")).toBeVisible();
  await expect(page.getByLabel("Name or display label")).toHaveValue(
    "Amber Birch",
  );
  expect(
    await page.evaluate(() => Reflect.get(window, "track").readyState),
  ).toBe("ended");
});

test("a late permission grant releases the camera after closing or switching away", async ({
  page,
}) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, "mediaDevices", {
      value: {
        getUserMedia: () =>
          new Promise((resolve) => {
            const track = {
              readyState: "live",
              stop() {
                this.readyState = "ended";
              },
            };
            Object.assign(window, {
              pendingTrack: track,
              grant: () => resolve({ getTracks: () => [track] }),
            });
          }),
      },
    });
  });
  await page.goto("/");
  for (const action of ["close", "hide"]) {
    await page.getByText("Live scan", { exact: true }).click();
    await page.waitForFunction(
      () => Reflect.get(window, "pendingTrack")?.readyState === "live",
    );
    if (action === "close") await page.getByLabel("Close camera").click();
    else
      await page.evaluate(() => {
        Object.defineProperty(document, "hidden", { value: true });
        document.dispatchEvent(new Event("visibilitychange"));
      });
    await expect(page.getByRole("dialog")).toHaveCount(0);
    await page.evaluate(() => Reflect.get(window, "grant")());
    await expect
      .poll(() =>
        page.evaluate(() => Reflect.get(window, "pendingTrack").readyState),
      )
      .toBe("ended");
  }
});

test("small-screen badge mode, keyboard switch and camera recovery", async ({
  page,
}) => {
  await page.addInitScript(() =>
    Object.defineProperty(navigator, "mediaDevices", {
      value: {
        getUserMedia: async () => {
          throw Error("denied");
        },
      },
    }),
  );
  await page.setViewportSize({ width: 320, height: 640 });
  await page.goto("/");
  await page.getByLabel("Business card", { exact: true }).focus();
  await page.keyboard.press("ArrowRight");
  await expect(page.getByLabel("Staff ID badge")).toBeChecked();
  await expect(
    page.getByRole("heading", { name: "Scan a badge" }),
  ).toBeVisible();
  await expect(page.getByLabel("Scan whole photo")).toHaveCount(0);
  await expect(page.getByText("Live scan", { exact: true })).toBeInViewport();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(
    320,
  );
  await page.getByText("Live scan", { exact: true }).click();
  const dialog = page.getByRole("dialog");
  await expect(dialog.getByRole("alert")).toBeVisible();
  const choose = page.waitForEvent("filechooser", { timeout: 5000 });
  await dialog.getByText("Choose photos").click();
  expect((await choose).isMultiple()).toBe(true);
  await expect(dialog).toHaveCount(0);
  await expect(page.getByLabel("Staff ID badge")).toBeChecked();
});
