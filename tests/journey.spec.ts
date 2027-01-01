import { test, expect, type Page, type BrowserContext } from "@playwright/test";
import { readFileSync } from "node:fs";
import ICAL from "ical.js";
import { parsePhoneNumberFromString } from "libphonenumber-js/max";
import { pickerPath } from "./picker";
import truth from "./truth.json" with { type: "json" };
async function contacts(page: Page) {
  const download = page.waitForEvent("download");
  await page.getByText("Download contacts", { exact: true }).click();
  const bytes = readFileSync(await (await download).path(), "utf8");
  expect(bytes.replaceAll("\r\n", "")).not.toContain("\n");
  return ICAL.parse(bytes).map((v: unknown[]) => new ICAL.Component(v));
}
async function intercept(page: Page, context: BrowserContext) {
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
  return { external, unexpected, errors };
}
test("ten through UI, selected export, sender, one intercepted draft and clear", async ({
  context,
  page,
  browserName,
}) => {
  test.setTimeout(240000);
  const { external, unexpected, errors } = await intercept(page, context);
  await page.goto("/");
  const photos = [
    ...truth.filter((t) => t.group === "multi"),
    ...truth.filter((t) => t.group === "clean").slice(0, 8),
  ];
  const people = photos.flatMap((p) => p.cards);
  const chooser = page.waitForEvent("filechooser");
  await page
    .getByRole("button", { name: "Choose photos", exact: true })
    .click();
  const picker = await chooser;
  expect(picker.isMultiple()).toBe(true);
  await picker.setFiles(
    photos.map((t) => pickerPath("tests/images/" + t.file, browserName)),
  );
  await expect(page.getByText("Card 1 of 10")).toBeVisible({ timeout: 120000 });
  for (const [i, p] of people.entries()) {
    await expect(page.getByText("Card " + (i + 1) + " of 10")).toBeVisible();
    const name = page.getByLabel("Name or display label");
    if ((await name.inputValue()) !== p.name) await name.fill(p.name);
    if (i === 0) await name.fill("نور, Demo");
    // Printed order varies by layout. Compare by number before correcting
    // anything so an office-first card cannot acquire a mobile label on its landline.
    const rows = page.locator(".editor .phone");
    await expect(rows).toHaveCount(p.phones.length);
    const remaining = [...p.phones];
    const unmatched: number[] = [];
    for (const index of p.phones.keys()) {
      const field = page.getByLabel("Phone " + (index + 1), { exact: true });
      const current = parsePhoneNumberFromString(
        (await field.inputValue()).replace(/^00/, "+"),
        "PK",
      )?.number;
      const match = remaining.findIndex((phone) => phone === current);
      if (match === -1) unmatched.push(index);
      else remaining.splice(match, 1);
    }
    for (const [j, index] of unmatched.entries())
      await page
        .getByLabel("Phone " + (index + 1), { exact: true })
        .fill(remaining[j]);
    for (const index of p.phones.keys()) {
      const row = rows.nth(index);
      const value = await row.locator("input[type=tel]").inputValue();
      const current = parsePhoneNumberFromString(
        value.replace(/^00/, "+"),
        "PK",
      )?.number;
      expect(p.phones).toContain(current);
      await expect(row.locator("select")).toHaveValue(
        current === p.phones[0] ? "Mobile" : "Work",
      );
    }
    await expect(page.getByText("Confirm card", { exact: true })).toBeEnabled();
    await page.getByText("Confirm card", { exact: true }).click();
  }
  const expected = people.map((person, i) => ({
    name: i === 0 ? "نور, Demo" : person.name,
    company: person.company,
    email: person.email,
    phones: person.phones.slice().sort(),
  }));
  function fields(card: ICAL.Component) {
    for (const tel of card.getAllProperties("tel")) {
      const number = String(tel.getFirstValue());
      const type = String(tel.getParameter("type")).toUpperCase();
      expect(type.split(",")).toContain(
        number.startsWith("+923") ? "CELL" : "WORK",
      );
    }
    return {
      name: card.getFirstPropertyValue("fn"),
      company: card.getFirstPropertyValue("org"),
      email: card.getFirstPropertyValue("email"),
      phones: card
        .getAllProperties("tel")
        .map((p) => p.getFirstValue())
        .sort(),
    };
  }
  expect((await contacts(page)).map(fields)).toEqual(expected);
  await page.getByLabel("Include card 2", { exact: true }).uncheck();
  expect((await contacts(page)).map(fields)).toEqual(
    expected.filter((_, i) => i !== 1),
  );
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
  await page
    .getByLabel("Website or catalogue", { exact: true })
    .fill("https://example.org");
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

test("draft return preserves one reviewed recipient and isolates sender and batch changes", async ({
  page,
  context,
  browserName,
}) => {
  const { external, unexpected, errors } = await intercept(page, context);
  const button = (name: string) =>
    page.getByRole("button", { name, exact: true });
  const click = (name: string) => button(name).click();
  const input = (name: string) => page.getByLabel(name, { exact: true });
  const message = page.getByRole("textbox", {
    name: "Introduction",
    exact: true,
  });
  const number = page.getByRole("combobox", { name: "Recipient mobile" });
  const open = button("Open WhatsApp draft");
  const pair = {
    name: "pair.png",
    mimeType: "image/png",
    buffer: readFileSync("tests/images/pair.png"),
  };
  const custom = "Robin + اردو? & #1\nhttps://example.org/catalogue";
  const first = button("Share back").first();
  const second = button("Share back").nth(1);
  const owner = "Test Owner";
  const original = "Hello, it was a pleasure meeting you.";
  await page.goto("/");
  await page.locator("input[multiple]").setInputFiles(pair);
  await click("Add phone");
  await input("Phone 3").fill("0300 1580298");
  await page
    .getByRole("combobox", { name: "Type" })
    .nth(2)
    .selectOption("Mobile");
  await click("Confirm card");
  await click("Confirm card");
  await input("Include card 2").uncheck();
  await first.click();
  await expect(open).toBeDisabled();
  await number.selectOption({ label: "+923001580298" });
  await message.fill(custom);
  await click("My card");
  await click("Enter manually");
  await input("Name or display label").fill("Cancelled");
  await click("Cancel");
  await click("Collect cards");
  await expect(message).toHaveValue(custom, { timeout: 2000 });
  await expect(number.locator("option:checked")).toHaveText("+923001580298");
  await click("Create My card");
  await click("Enter manually");
  await input("Name or display label").fill(owner);
  await input("Services").fill("Parts");
  await input("Website or catalogue").fill("https://example.org/catalogue");
  await click("Add field");
  await input("Field label").fill("Locker");
  await input("Value for Locker").fill("Secret");
  await expect(page.locator("pre")).not.toContainText("Secret");
  await click("Confirm my card");
  await expect(message).toHaveValue(custom);
  await click("Back to cards");
  await expect(page.getByText("2 cards · 1 selected")).toBeVisible();
  await first.click();
  await expect(message).toHaveValue(custom);
  await expect(number.locator("option:checked")).toHaveText("+923001580298");
  await page.getByText("Preview contact file", { exact: true }).click();
  await expect(page.locator("pre")).toContainText("Parts");
  await expect(page.locator("pre")).not.toContainText("Secret");
  await expect(page.locator("body")).not.toContainText("Kiran");
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(360);
  await page.screenshot({
    path: "output/playwright/" + browserName + "-reply.png",
    fullPage: true,
  });
  const download = page.waitForEvent("download");
  await click("Download contacts");
  const raw = readFileSync(await (await download).path(), "utf8");
  expect(raw.match(/^BEGIN:VCARD$/gm)).toHaveLength(1);
  const card = new ICAL.Component(ICAL.parse(raw));
  expect(card.getFirstPropertyValue("fn")).toBe(owner);
  expect(card.getFirstPropertyValue("note")).toBe("Parts");
  expect(card.getFirstPropertyValue("url")).toBe(
    "https://example.org/catalogue",
  );
  expect(raw).not.toMatch(/Locker|Secret|Robin|Kiran|TEL:/);
  expect(external).toEqual([]);
  await open.click();
  await expect
    .poll(() => external)
    .toEqual(["https://wa.me/923001580298?text=" + encodeURIComponent(custom)]);
  await click("Back to cards");
  await second.click();
  const approved =
    "Hello, I’m Test Owner.\nParts\nhttps://example.org/catalogue";
  await expect(message).toHaveValue(approved);
  await expect(number.locator("option:checked")).toHaveText("+923003116820");
  await message.fill("Kiran only");
  await click("Correct recipient");
  await input("Phone 1").fill("0300 3116821");
  await click("All cards");
  await expect(button("Share back")).toHaveCount(1);
  await page.getByRole("button", { name: /Kiran Moon.*Review/ }).click();
  await click("Confirm card");
  await second.click();
  await expect(number.locator("option:checked")).toHaveText("+923003116821");
  await expect(message).toHaveValue(approved);
  await message.fill("Personal introduction by Test Owner");
  await click("My card");
  await click("Forget");
  await click("Back to reply");
  await expect(message).toHaveValue(original);
  await expect(button("Download contacts")).toHaveCount(0);
  await click("Create My card");
  await click("Enter manually");
  await input("Name or display label").fill("New Owner");
  await click("Confirm my card");
  await expect(message).toHaveValue("Hello, I’m New Owner.");
  await message.fill("Discard on clear");
  await click("Back to cards");
  await click("Clear cards");
  await page.locator("input[multiple]").setInputFiles(pair);
  await click("Confirm card");
  await click("Confirm card");
  await second.click();
  await expect(message).toHaveValue("Hello, I’m New Owner.");
  expect(
    await page.evaluate(() => [localStorage.length, sessionStorage.length]),
  ).toEqual([0, 0]);
  expect(external).toHaveLength(1);
  expect(unexpected).toEqual([]);
  expect(errors).toEqual([]);
});
