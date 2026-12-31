import { test, expect, type Page } from "@playwright/test";
import { readFileSync } from "node:fs";
import ICAL from "ical.js";
import truth from "./truth.json" with { type: "json" };
async function contacts(page: Page) {
  const download = page.waitForEvent("download");
  await page.getByText("Download contacts", { exact: true }).click();
  const bytes = readFileSync(await (await download).path(), "utf8");
  expect(bytes.replaceAll("\r\n", "")).not.toContain("\n");
  return ICAL.parse(bytes).map((v: unknown[]) => new ICAL.Component(v));
}
test("ten through UI, selected export, sender, one intercepted draft and clear", async ({
  context,
  page,
  browserName,
}) => {
  test.setTimeout(240000);
  const external: string[] = [],
    unexpected: string[] = [],
    errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await context.route("**/*", (route) => {
    const req = route.request(),
      u = new URL(req.url());
    if (
      u.protocol === "blob:" &&
      u.origin === "http://127.0.0.1:4198" &&
      /^blob:http:\/\/127\.0\.0\.1:4198\/[a-f0-9-]{36}$/.test(u.href) &&
      req.method() === "GET"
    )
      return route.continue();
    if (u.origin === "http://127.0.0.1:4198") {
      if (
        req.method() !== "GET" ||
        u.search ||
        !/^\/(?:assets\/[^/]+|ocr\/[^/]+|favicon.ico)?$/.test(u.pathname)
      )
        unexpected.push(u.pathname);
      return route.continue();
    }
    external.push(u.href);
    return route.abort();
  });
  await page.goto("/");
  const photos = [
    ...truth.filter((t) => t.group === "multi"),
    ...truth.filter((t) => t.group === "clean").slice(0, 8),
  ];
  const people = photos.flatMap((p) => p.cards);
  await page
    .locator("input[multiple]")
    .setInputFiles(photos.map((t) => "tests/images/" + t.file));
  await expect(page.getByText("Card 1 of 10")).toBeVisible({ timeout: 120000 });
  for (const [i, p] of people.entries()) {
    await expect(page.getByText("Card " + (i + 1) + " of 10")).toBeVisible();
    const name = page.getByLabel("Name or display label");
    if ((await name.inputValue()) !== p.name) await name.fill(p.name);
    if (i === 0) await name.fill("نور, Demo");
    for (const [index, phone] of p.phones.entries()) {
      const field = page.getByLabel("Phone " + (index + 1), { exact: true });
      if (
        !(await field.inputValue()).replace(/\D/g, "").endsWith(phone.slice(3))
      )
        await field.fill(phone);
    }
    await page.getByText("Confirm card", { exact: true }).click();
  }
  const all = await contacts(page);
  expect(all).toHaveLength(10);
  for (const [i, p] of people.entries()) {
    expect(all[i].getFirstPropertyValue("fn")).toBe(
      i === 0 ? "نور, Demo" : p.name,
    );
    expect(
      all[i]
        .getAllProperties("tel")
        .map((x: ICAL.Property) => x.getFirstValue())
        .sort(),
    ).toEqual(p.phones.slice().sort());
  }
  await page.getByLabel("Include card 2", { exact: true }).uncheck();
  const subset = await contacts(page);
  expect(subset).toHaveLength(9);
  expect(
    subset.map((c: ICAL.Component) => c.getFirstPropertyValue("fn")),
  ).not.toContain(people[1].name);
  await page.screenshot({
    path: "output/playwright/" + browserName + "list.png",
    fullPage: true,
  });
  expect(await page.evaluate(() => Object.keys(localStorage))).toEqual([]);
  expect(external).toEqual([]);
  await page.getByRole("button", { name: "My card", exact: true }).click();
  await page.getByText("Enter manually").click();
  await page.getByLabel("Name or display label").fill("Test Owner");
  await page.getByLabel("Services").fill("A & B + اردو?");
  await page.getByLabel("Website").fill("javascript:alert(1)");
  await expect(page.getByText("Confirm my card")).toBeDisabled();
  await page.getByLabel("Website").fill("https://example.org");
  await page.getByLabel("Remember on this browser").check();
  await page.getByText("Confirm my card").click();
  await expect(page.getByText("Forget")).toBeVisible();
  await page.getByRole("button", { name: "Collect cards" }).click();
  await page.getByText("Share back", { exact: true }).first().click();
  const text = page.getByLabel("Introduction");
  const msg = "Hello, I’m Test Owner.\nA & B + اردو?\nhttps://example.org";
  await expect(text).toHaveValue(msg);
  await text.fill(msg + " #1");
  await page.getByText("Open WhatsApp draft").click();
  await expect.poll(() => external.length).toBe(1);
  const url = new URL(external[0]);
  expect(url.origin + url.pathname).toBe(
    "https://wa.me/" + people[0].phones[0].slice(1),
  );
  expect(url.searchParams.get("text")).toBe(msg + " #1");
  await page.getByText("Back to cards").click();
  await expect(page.getByText(/10 cards · 9 selected/)).toBeVisible();
  await page.getByText("Clear cards").click();
  await expect(
    page.getByRole("button", { name: "Take photo", exact: true }),
  ).toBeVisible();
  expect(await page.evaluate(() => JSON.stringify(localStorage))).not.toContain(
    "Demo",
  );
  await page.reload();
  await page.getByRole("button", { name: "My card", exact: true }).click();
  await page.getByText("Forget").click();
  expect(
    await page.evaluate(() => [
      ...Object.keys(localStorage),
      ...Object.keys(sessionStorage),
    ]),
  ).toEqual([]);
  expect(unexpected).toEqual([]);
  expect(external).toHaveLength(1);
  expect(errors).toEqual([]);
});
