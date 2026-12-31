import { test, expect } from "@playwright/test";
import { readFileSync } from "node:fs";
import ICAL from "ical.js";
import { createCanvas, loadImage } from "@napi-rs/canvas";
test("local language model reads a new occupation and the printed labels become editable private fields", async ({
  page,
}) => {
  const c = createCanvas(1200, 780);
  const g = c.getContext("2d");
  g.fillStyle = "white";
  g.fillRect(0, 0, 1200, 780);
  g.fillStyle = "#10254b";
  g.font = "bold 56px Arial";
  g.fillText("June Ash", 100, 120);
  g.font = "42px Arial";
  [
    "Marine Biologist",
    "Habitat zone: Coral Bay",
    "Dive code: 00438",
    "june@example.org",
  ].forEach((s, i) => g.fillText(s, 100, 215 + i * 115));
  const requests: string[] = [];
  page.on("request", (r) => requests.push(r.url()));
  await page.goto("/diagnostics");
  await page.locator("input[multiple]").setInputFiles({
    name: "fictional.png",
    mimeType: "image/png",
    buffer: c.toBuffer("image/png"),
  });
  await expect(page.locator("[data-region]")).toBeVisible({ timeout: 60000 });
  await expect(page.getByText(/MiniLM helped/)).toBeVisible({ timeout: 2500 });
  await expect(page.getByLabel("Name or display label")).toHaveValue(
    "June Ash",
  );
  await expect(page.getByLabel("Job title", { exact: true })).toHaveValue(
    "Marine Biologist",
  );
  await expect(page.getByLabel("Value for Habitat zone")).toHaveValue(
    "Coral Bay",
  );
  await expect(page.getByLabel("Value for Dive code")).toHaveValue("00438");
  await page.getByLabel("Value for Habitat zone").fill("North Reef");
  await page.getByLabel("Include in contact notes").first().check();
  await page.getByLabel("What went wrong?").selectOption("fields");
  const posted = page.waitForRequest((r) => r.method() === "POST");
  await page.getByText("Send report to laptop").click();
  expect((await posted).postData()).not.toMatch(
    /June|00438|Coral|Dive|Habitat|Biologist|Reef/i,
  );
  await expect(page.getByText(/Report received/)).toBeVisible();
  const download = page.waitForEvent("download");
  await page
    .getByRole("button", { name: "Download contacts", exact: true })
    .click();
  const bytes = readFileSync(await (await download).path(), "utf8");
  expect(bytes).toContain("NOTE:Habitat zone: North Reef");
  expect(bytes).not.toMatch(/00438|Dive code/);
  expect(requests.some((url) => url.endsWith("/ocr/minilm.onnx"))).toBe(true);
  expect(
    requests.filter(
      (u) => !u.startsWith("blob:") && !u.startsWith("http://127.0.0.1:4198/"),
    ),
  ).toEqual([]);
});
test("single card can be corrected and downloaded directly from review", async ({
  page,
}) => {
  await page.goto("/");
  await page
    .locator("input[multiple]")
    .setInputFiles("tests/images/single.png");
  const name = page.getByLabel("Name or display label");
  await expect(name).toHaveValue("Amber Birch");
  const action = page.getByRole("button", {
    name: "Download contacts",
    exact: true,
  });
  await name.fill("");
  await expect(action).toBeDisabled({ timeout: 1500 });
  await name.fill("Edited Label");
  const file = page.waitForEvent("download");
  await action.click();
  const bytes = readFileSync(await (await file).path(), "utf8");
  expect(bytes).toContain("FN:Edited Label");
  await expect(page.getByText(/Open the downloaded file/)).toBeVisible();
});
test("a low scoring semantic guess cannot erase the printed badge organization", async ({
  page,
}) => {
  const c = createCanvas(900, 1500),
    ctx = c.getContext("2d");
  ctx.fillStyle = "#fff";
  ctx.fillRect(0, 0, 900, 1500);
  ctx.fillStyle = "#21436a";
  ctx.textAlign = "center";
  ctx.font = "bold 75px Arial";
  ctx.fillText("Pine Labs", 450, 122);
  ctx.fillStyle = "#d4dded";
  ctx.fillRect(215, 195, 470, 500);
  ctx.fillStyle = "#162a44";
  ctx.font = "bold 56px Arial";
  ctx.fillText("Avery Noor", 450, 815);
  ctx.font = "45px Arial";
  ctx.fillText("Site Engineer", 450, 883);
  ctx.font = "36px Arial";
  ctx.fillText("Employee ID", 220, 1050);
  ctx.fillText("01234", 220, 1110);
  ctx.fillText("Wing pass", 680, 1050);
  ctx.fillText("Violet", 680, 1110);
  ctx.font = "28px Arial";
  ctx.fillText("Exit", 840, 820);
  await page.goto("/diagnostics");
  await page
    .locator("input[multiple]")
    .setInputFiles({
      name: "fictional.png",
      mimeType: "image/png",
      buffer: c.toBuffer("image/png"),
    });
  await expect(page.getByText(/MiniLM helped/)).toBeVisible({ timeout: 60000 });
  for (const [label, value] of [
    ["Name or display label", "Avery Noor"],
    ["Job title", "Site Engineer"],
    ["Company", "Pine Labs"],
    ["Employee number", "01234"],
    ["Value for Wing pass", "Violet"],
  ]) {
    const field = page.getByLabel(label, { exact: true });
    await expect(field).toBeVisible();
    await expect(field).toHaveValue(value);
  }
});
test("staff badge keeps name and role, separates the employee number from the year and excludes it from downloads and reports", async ({
  page,
}) => {
  const c = createCanvas(900, 1600);
  const ctx = c.getContext("2d");
  ctx.fillStyle = "white";
  ctx.fillRect(0, 0, 900, 1600);
  ctx.fillStyle = "#103663";
  ctx.fillRect(0, 0, 900, 220);
  ctx.fillStyle = "#dddddd";
  ctx.fillRect(235, 290, 430, 555);
  ctx.fillStyle = "#162a44";
  ctx.textAlign = "center";
  ctx.font = "bold 52px Arial";
  ctx.fillText("Amber Birch", 450, 990);
  ctx.font = "40px Arial";
  ctx.fillText("Software Developer", 450, 1060);
  ctx.textAlign = "left";
  ctx.font = "36px Arial";
  ctx.fillText("Employee ID", 120, 1220);
  ctx.fillText("Location", 580, 1220);
  ctx.fillText("00438", 120, 1280);
  ctx.fillText("Karachi", 580, 1280);
  ctx.fillText("2026", 410, 1440);
  await page.goto("/diagnostics");
  await page.locator("input[multiple]").setInputFiles({
    name: "badge.jpg",
    mimeType: "image/jpeg",
    buffer: c.toBuffer("image/jpeg", 91),
  });
  await expect(page.getByText("Card 1 of 1")).toBeVisible();
  await expect(page.locator("[data-region]")).toBeVisible();
  await expect(page.getByText(/PP-OCRv6 Tiny · OCR confidence/)).toBeVisible();
  await expect(page.getByLabel("Employee number", { exact: true })).toHaveValue(
    "00438",
    { timeout: 1500 },
  );
  await expect(page.getByLabel("Name or display label")).toHaveValue(
    "Amber Birch",
  );
  await expect(page.getByLabel("Job title", { exact: true })).toHaveValue(
    "Software Developer",
  );
  await expect(page.locator('input[type="tel"]')).toHaveCount(0);
  await page.getByLabel("What went wrong?").selectOption("fields");
  await page.getByLabel("Affected field (optional)").selectOption("employee");
  const pending = page.waitForRequest((r) => r.method() === "POST");
  await page.getByText("Send report to laptop").click();
  expect((await pending).postDataJSON()).toMatchObject({
    version: 2,
    affected: "employee",
    hasEmployeeNumber: true,
  });
  expect((await pending).postData()).not.toMatch(
    /00438|Amber|Birch|Developer|Karachi/,
  );
  await expect(page.getByText(/Report received/)).toBeVisible();
  await page.getByLabel("Employee number", { exact: true }).fill("00991");
  await page.getByText("Confirm card").click();
  const file = page.waitForEvent("download");
  await page
    .getByRole("button", { name: "Download contacts", exact: true })
    .click();
  const bytes = readFileSync(await (await file).path(), "utf8");
  expect(bytes).toContain("FN:Amber Birch");
  expect(bytes).toContain("TITLE:Software Developer");
  expect(bytes).not.toMatch(/00438|00991|2026|TEL;/);
  await page.getByText("Clear cards").click();
  await page.getByLabel("Staff ID badge").check();
  await page.locator("input[multiple]").setInputFiles({
    name: "badge.jpg",
    mimeType: "image/jpeg",
    buffer: c.toBuffer("image/jpeg", 91),
  });
  await expect(page.getByLabel("Employee number", { exact: true })).toHaveValue(
    "00438",
  );
  await expect(page.getByLabel("Name or display label")).toHaveValue(
    "Amber Birch",
  );
  await expect(page.getByLabel("Job title", { exact: true })).toHaveValue(
    "Software Developer",
  );
  await page.getByLabel("Employee number", { exact: true }).fill("");
  await page.getByText("Text from photo", { exact: true }).click();
  await page
    .getByLabel("Fill a field from a line")
    .selectOption("employeeNumber");
  await page.getByRole("button", { name: "00438", exact: true }).click();
  await expect(page.getByLabel("Employee number", { exact: true })).toHaveValue(
    "00438",
  );
  await expect(page.getByLabel("Name or display label")).toHaveValue(
    "Amber Birch",
  );
});
test("portrait camera frame preserves an upright horizontal card when edge detection falls back", async ({
  page,
}) => {
  const canvas = createCanvas(2268, 4032);
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#fafafa";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  const img = await loadImage("tests/images/single.png");
  ctx.drawImage(img, 60, 60, 1000, 560, 134, 1456, 2000, 1120);
  await page.goto("/diagnostics");
  await page.locator("input[multiple]").setInputFiles({
    name: "portrait.jpg",
    mimeType: "image/jpeg",
    buffer: canvas.toBuffer("image/jpeg", 90),
  });
  await expect(page.locator("[data-region]")).toHaveAttribute(
    "data-region",
    JSON.stringify({ x: 0, y: 0, w: 1, h: 1 }),
  );
  await expect(page.getByText("OCR input · 0°")).toBeVisible({ timeout: 1500 });
  await expect(page.getByLabel("Name or display label")).toHaveValue(
    "Amber Birch",
  );
  await expect(page.getByLabel("Phone 1", { exact: true })).toHaveValue(
    "0300 9248468",
  );
  await expect(page.getByLabel("Phone 2", { exact: true })).toHaveValue(
    "021 38242229",
  );
  await expect(page.getByLabel("Email", { exact: true })).toHaveValue(
    "amber@example.org",
  );
});
test("diagnosis only shares bounded scan metrics after a tap", async ({
  page,
  request,
}) => {
  const sent: string[] = [];
  page.on("request", (req) => {
    if (req.method() === "POST") sent.push(req.postData() ?? "");
  });
  await page.goto("/");
  await expect(page.getByText("Diagnostic mode", { exact: true })).toHaveCount(
    0,
  );
  await page.goto("/diagnostics");
  await expect(page.getByText("Diagnostic mode", { exact: true })).toBeVisible({
    timeout: 3000,
  });
  await page
    .locator("input[multiple]")
    .setInputFiles("tests/images/single.png");
  await expect(page.getByLabel("Name or display label")).toHaveValue(
    "Amber Birch",
  );
  await expect(page.getByText(/OCR confidence/)).toBeVisible();
  await expect(
    page.getByAltText("Photo with detected boundaries"),
  ).toBeVisible();
  await expect(page.getByAltText("Image read by OCR")).toBeVisible();
  await page.getByLabel("What went wrong?").selectOption("crop");
  expect(sent).toEqual([]);
  await page.getByText("Send report to laptop").click();
  await expect(page.getByText(/Report received/)).toBeVisible();
  expect(sent).toHaveLength(1);
  expect(sent[0]).not.toMatch(
    /Amber|Birch|example|Cedar|9248468|38242229|single.png|data:image/i,
  );
  const metrics = JSON.parse(sent[0]);
  expect(metrics).toMatchObject({
    issue: "crop",
    stage: "complete",
    phones: 2,
    validPhones: 2,
    hasEmail: true,
  });
  expect(metrics).toMatchObject({
    version: 2,
    affected: "unspecified",
    hasEmployeeNumber: false,
  });
  for (const override of [
    { version: 1 },
    { affected: "private" },
    { additionalFields: 101 },
    { hasEmployeeNumber: "private" },
    { hasNumericDetail: 1 },
  ]) {
    const bad = await request.post("/__scan-report", {
      headers: { origin: "http://127.0.0.1:4198" },
      data: { ...metrics, ...override },
    });
    expect(bad.status()).toBe(400);
  }
  expect(metrics.lines.length).toBeGreaterThan(0);
  expect(metrics.boxes).toHaveLength(1);
  const local = await request.get("/__scan-report", {
    headers: { "x-taaruf-read": "local" },
  });
  expect((await local.json()).at(-1).report).toEqual(metrics);
  expect((await request.get("/__scan-report")).status()).toBe(403);
  expect(
    (
      await request.get("/__scan-report", {
        headers: { "x-taaruf-read": "local", origin: "http://example.org" },
      })
    ).status(),
  ).toBe(403);
  expect(
    (
      await request.post("/__scan-report", {
        headers: { origin: "http://127.0.0.1:4198" },
        data: { ...metrics, lines: [[1, 2, 3, 4, 95, "private"]] },
      })
    ).status(),
  ).toBe(400);
  expect(
    (
      await request.post("/__scan-report", {
        headers: { origin: "http://127.0.0.1:4198" },
        data: { ...metrics, raw: "private" },
      })
    ).status(),
  ).toBe(400);
  await page.getByText("All cards").click();
  await page.getByText("Clear cards").click();
  await page.locator("input[multiple]").setInputFiles({
    name: "private.heic",
    mimeType: "image/heic",
    buffer: Buffer.from("bad"),
  });
  await page.getByText("Send report to laptop").click();
  await expect(page.getByText(/Report received/)).toBeVisible();
  expect(JSON.parse(sent[1])).toMatchObject({ stage: "prepare", phones: 0 });
  expect(sent[1]).not.toContain("private");
});
test("full photo mode preserves every edge and reads one contact", async ({
  page,
}) => {
  await page.goto("/");
  await page.getByLabel("Scan whole photo").check({ timeout: 3000 });
  await page
    .locator("input[multiple]")
    .setInputFiles("tests/images/single.png");
  await expect(page.getByText("Card 1 of 1")).toBeVisible();
  await expect(page.locator("[data-region]")).toHaveAttribute(
    "data-region",
    JSON.stringify({ x: 0, y: 0, w: 1, h: 1 }),
  );
  await expect(page.getByLabel("Name or display label")).toHaveValue(
    "Amber Birch",
  );
  await expect(page.locator('input[type="tel"]')).toHaveCount(2);
});
test("photograph to reviewed contact", async ({ page }) => {
  await page.goto("/");
  await page
    .locator("input[multiple]")
    .setInputFiles("tests/images/single.png", { timeout: 3000 });
  await expect(page.getByLabel("Name or display label")).toHaveValue(
    "Amber Birch",
  );
  await page.getByRole("button", { name: "Confirm card" }).click();
  const pending = page.waitForEvent("download");
  await page
    .getByRole("button", { name: "Download contacts", exact: true })
    .click();
  const bytes = readFileSync(await (await pending).path(), "utf8");
  console.log(bytes);
  const card = new ICAL.Component(ICAL.parse(bytes));
  expect(card.getFirstPropertyValue("fn")).toBe("Amber Birch");
  expect(card.getAllProperties("tel")).toHaveLength(2);
});
test("unclear numeric labels require an explicit choice and never silently populate phones", async ({
  page,
}) => {
  const c = createCanvas(1000, 560),
    g = c.getContext("2d");
  g.fillStyle = "white";
  g.fillRect(0, 0, c.width, c.height);
  g.fillStyle = "#151933";
  g.font = "bold 44px Arial";
  [
    "Carla Noon",
    "Sales Director",
    "Office line: 0300 1234567",
    "Key code: 0300 7654321",
    "carla@example.org",
  ].forEach((s, i) => g.fillText(s, 60, 90 + i * 95));
  await page.goto("/");
  await page.getByLabel("Scan whole photo").check();
  await page.locator("input[multiple]").setInputFiles({
    name: "numbers.png",
    mimeType: "image/png",
    buffer: c.toBuffer("image/png"),
  });
  await expect(
    page.getByText("Check these digits against the photo"),
  ).toBeVisible();
  await expect(page.locator("input[type=tel]")).toHaveCount(0);
  const button = page.getByRole("button", { name: /Use .* as phone/ });
  await expect(button).toHaveCount(1);
  await button.click();
  await expect(page.locator("input[type=tel]")).toHaveValue(/0300\s?1234567/);
  await expect(page.getByLabel("Value for Key code")).toHaveValue(
    /0300\s?7654321/,
  );
});
test("two crops and recovery tools", async ({ page }) => {
  await page.goto("/");
  await page.locator("input[multiple]").setInputFiles("tests/images/pair.png");
  await expect(page.getByText("Card 1 of 2")).toBeVisible();
  await expect(page.getByLabel("Name or display label")).toHaveValue(
    "Robin Jade",
  );
  await page.getByRole("button", { name: "Next card" }).click();
  await expect(page.getByLabel("Name or display label")).toHaveValue(
    "Kiran Moon",
  );
  await page.getByText("Original & crop").click();
  await page.getByText("Use full photo").click();
  await page.getByLabel("Split").selectOption("horizontal");
  await page.getByText("Read crop").click();
  await expect(page.getByText("Card 2 of 3")).toBeVisible();
  await page.getByText("Retry").click();
  await expect(page.getByLabel("Name or display label")).toHaveValue(
    "Robin Jade",
  );
  await page.getByLabel("Name or display label").fill("Corrected");
  await page.getByText("Original & crop").click();
  await page.getByText("Add as new card").click();
  await expect(page.getByText("Card 4 of 4")).toBeVisible();
  await page.getByLabel("Previous card").click();
  await page.getByLabel("Previous card").click();
  await expect(page.getByLabel("Name or display label")).toHaveValue(
    "Corrected",
  );
});
