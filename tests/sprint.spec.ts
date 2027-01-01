import { test, expect } from "@playwright/test";
import { createCanvas, loadImage } from "@napi-rs/canvas";
import { readFileSync } from "node:fs";
import jsQR from "jsqr";
import ICAL from "ical.js";
import { pickerPath } from "./picker";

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
  await page.getByLabel("Services", { exact: true }).fill("Private code");
  await page.getByLabel("Include Services").uncheck();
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
  expect(qr?.data).not.toMatch(/Locker|Secret|Private code/);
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
  // Start editing at the first opportunity. A delayed focus on the card
  // counter used to redirect the next keystroke away from this input.
  await page.evaluate(() => {
    const observer = new MutationObserver(() => {
      const input = document.querySelector<HTMLInputElement>(
        'input[aria-label="Name or display label"]',
      );
      if (!input) return;
      observer.disconnect();
      input.focus();
      input.select();
    });
    observer.observe(document.body, { childList: true, subtree: true });
  });
  await page
    .locator("input[multiple]")
    .setInputFiles(pickerPath("tests/images/single.png", browserName));
  const name = page.getByLabel("Name or display label");
  await expect(name).toHaveValue("Amber Birch");
  await page.keyboard.insertText("Edited front");
  await expect(name).toHaveValue("Edited front", { timeout: 2000 });
  await expect(name).toBeFocused();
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
  const front = page.getByRole("combobox", { name: "Name", exact: true });
  await expect(front).toHaveValue("front");
  await expect(front.locator("option:checked")).toHaveText(
    "Front · Edited front",
  );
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
  const result = new ICAL.Component(ICAL.parse(vcf));
  expect(result.getFirstPropertyValue("fn")).toBe("Edited front");
  expect(result.getFirstPropertyValue("email")).toBe("robin@example.org");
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

for (const initial of [true, false]) {
  test(
    "sender consent survives Cancel when initially " +
      (initial ? "remembered" : "temporary"),
    async ({ page }) => {
      await page.goto("/");
      const button = (name: string) =>
        page.getByRole("button", { name, exact: true });
      const consent = page.getByLabel("Remember on this browser");
      const stored = () =>
        page.evaluate(() => localStorage.getItem("taaruf.sender.v1"));
      await page.evaluate(() => localStorage.setItem("unrelated", "keep"));
      await button("My card").click();
      await button("Enter manually").click();
      await page.getByLabel("Name or display label").fill("Test Owner");
      await consent.setChecked(initial);
      await button("Confirm my card").click();
      await button("Edit").click();
      await consent.setChecked(!initial);
      await button("Cancel").click();
      await expect
        .soft(
          page.getByText(
            initial ? /Remembered on/ : "Available for this session only.",
          ),
        )
        .toBeVisible({ timeout: 1200 });
      if (!initial) {
        await button("Edit").click();
        await expect.soft(consent).not.toBeChecked({ timeout: 1200 });
        await page.getByLabel("Company").fill("Cedar Works");
        await button("Confirm my card").click();
        expect(await stored()).toBeNull();
      }
      await button("Forget").click();
      expect(await stored()).toBeNull();
      await page.reload();
      await button("My card").click();
      await expect(button("Enter manually")).toBeVisible();
      expect(await page.evaluate(() => localStorage.getItem("unrelated"))).toBe(
        "keep",
      );
    },
  );
}

test("sender consent removal failure keeps recovery available and guest work intact", async ({
  page,
}) => {
  await page.goto("/");
  const click = (name: string) =>
    page.getByRole("button", { name, exact: true }).click();
  await page.locator("input[multiple]").setInputFiles({
    name: "single.png",
    mimeType: "image/png",
    buffer: readFileSync("tests/images/single.png"),
  });
  await click("Confirm card");
  await click("My card");
  await click("Enter manually");
  await page.getByLabel("Name or display label").fill("Test Owner");
  await page.getByLabel("Remember on this browser").check();
  await click("Confirm my card");
  await click("Edit");
  await page.getByLabel("Remember on this browser").uncheck();
  await click("Cancel");
  await click("Edit");
  await expect(page.getByLabel("Remember on this browser")).toBeChecked();
  await click("Cancel");
  await page.evaluate(() => {
    const remove = Storage.prototype.removeItem;
    Storage.prototype.removeItem = function () {
      Storage.prototype.removeItem = remove;
      throw new DOMException("blocked", "SecurityError");
    };
  });
  await click("Forget");
  await expect(page.getByText(/Could not remove data/)).toBeVisible();
  await expect(page.getByText(/Remembered on/)).toBeVisible();
  expect(
    await page.evaluate(() => localStorage.getItem("taaruf.sender.v1")),
  ).toContain("Test Owner");
  await click("Edit");
  await page.getByLabel("Remember on this browser").uncheck();
  await click("Confirm my card");
  expect(
    await page.evaluate(() => localStorage.getItem("taaruf.sender.v1")),
  ).toBeNull();
  await click("Forget");
  await click("Collect cards");
  await expect(page.getByText("1 card · 1 selected")).toBeVisible();
  await expect(page.getByRole("button", { name: /Amber Birch/ })).toBeVisible();
});

test("sender consent permits clearing a temporary sender when storage is blocked", async ({
  page,
}) => {
  await page.addInitScript(() =>
    Object.defineProperty(window, "localStorage", {
      get() {
        throw new DOMException("blocked", "SecurityError");
      },
    }),
  );
  await page.goto("/");
  const click = (name: string) =>
    page.getByRole("button", { name, exact: true }).click();
  await click("My card");
  await click("Enter manually");
  await page.getByLabel("Name or display label").fill("Temporary Owner");
  await click("Confirm my card");
  await expect(
    page.getByText("Available for this session only."),
  ).toBeVisible();
  await click("Forget");
  await expect(page.getByText("Enter manually")).toBeVisible();
  await expect(
    page.getByText(/Browser storage could not be cleared/),
  ).toBeVisible();
  await expect(page.locator("body")).not.toContainText("Temporary Owner");
});

test("contact handoff offers a native sheet, preserves corrections on cancel and never downloads silently", async ({
  page,
}) => {
  const files: string[] = [];
  const downloads: string[] = [];
  await page.exposeFunction("inspectFile", (text: string) => files.push(text));
  await page.addInitScript(() => {
    let attempt = 0;
    Object.defineProperties(navigator, {
      canShare: {
        value: ({ files }: ShareData) =>
          files?.length === 1 &&
          files[0].name.endsWith(".vcf") &&
          files[0].type.startsWith("text/vcard"),
      },
      share: {
        value: async ({ files }: ShareData) => {
          await Reflect.get(window, "inspectFile")(await files![0].text());
          if (++attempt === 1) throw new DOMException("closed", "AbortError");
        },
      },
    });
  });
  page.on("download", (d) => downloads.push(d.suggestedFilename()));
  await page.goto("/");
  await page.locator("input[multiple]").setInputFiles({
    name: "single.png",
    mimeType: "image/png",
    buffer: readFileSync("tests/images/single.png"),
  });
  const name = page.getByLabel("Name or display label");
  await expect(name).toHaveValue("Amber Birch");
  const add = page.getByRole("button", {
    name: "Add to Contacts",
    exact: true,
  });
  await expect(add).toBeVisible({ timeout: 2000 });
  await name.fill("");
  await expect(add).toBeDisabled();
  await name.fill("نور Lee");
  await add.click();
  await expect(page.getByText(/Sharing cancelled/)).toBeVisible();
  await expect(name).toHaveValue("نور Lee");
  await add.click();
  await expect(page.getByText(/Finish in Contacts/)).toBeVisible();
  expect(files).toHaveLength(2);
  expect(files[0]).toBe(files[1]);
  expect(
    new ICAL.Component(ICAL.parse(files[1])).getFirstPropertyValue("fn"),
  ).toBe("نور Lee");
  expect(downloads).toEqual([]);
  const download = page.waitForEvent("download");
  await page
    .getByRole("button", { name: "Download contacts", exact: true })
    .click();
  expect(readFileSync(await (await download).path(), "utf8")).toBe(files[1]);
});

test("keep and scan next retains the reviewed person without a download and exports only the selected batch", async ({
  page,
}) => {
  const files: string[] = [];
  const downloads: string[] = [];
  page.on("download", (d) => downloads.push(d.suggestedFilename()));
  await page.exposeFunction("inspectFile", (text: string) => files.push(text));
  await page.addInitScript(() => {
    Object.defineProperties(navigator, {
      mediaDevices: { value: undefined },
      canShare: { value: () => true },
      share: {
        value: async ({ files }: ShareData) => {
          await Reflect.get(window, "inspectFile")(await files![0].text());
          throw new DOMException("blocked", "NotAllowedError");
        },
      },
    });
  });
  await page.goto("/");
  const photo = (name: string) => ({
    name,
    mimeType: "image/png",
    buffer: readFileSync("tests/images/" + name),
  });
  await page.locator("input[multiple]").setInputFiles(photo("single.png"));
  await page.getByLabel("Name or display label").fill("First Person");
  const chooser = page.waitForEvent("filechooser");
  await page.getByText("Keep & scan next", { exact: true }).click();
  await (await chooser).setFiles(photo("pair.png"));
  await expect(page.getByText("Card 2 of 3")).toBeVisible();
  await page.getByText("Confirm card", { exact: true }).click();
  await page.getByText("Confirm card", { exact: true }).click();
  await page.getByLabel("Include card 3").uncheck();
  expect(files).toEqual([]);
  await page.getByRole("button", { name: "Add 2 contacts" }).click();
  await expect(page.getByText(/Sharing unavailable/)).toBeVisible();
  expect(files).toHaveLength(1);
  expect(files[0]).not.toMatch(/Kiran|3116820/);
  expect(
    ICAL.parse(files[0]).map((v: unknown[]) =>
      new ICAL.Component(v).getFirstPropertyValue("fn"),
    ),
  ).toEqual(["First Person", "Robin Jade"]);
  expect(downloads).toEqual([]);
  const fallback = page.waitForEvent("download");
  await page.getByRole("button", { name: "Download .vcf" }).click();
  expect(readFileSync(await (await fallback).path(), "utf8")).toBe(files[0]);
});
