import { test, expect } from "@playwright/test";
import { readFileSync } from "node:fs";
import ICAL from "ical.js";
import { meeting } from "./room";

test("measure synthetic join overhead for two and ten guest contexts", async ({
  browser,
  browserName,
}) => {
  // Fixed clock isolates browser setup from the separate expiry test. Do not
  // interpret automation timings as human setup, consent or networking time.
  for (const count of [2, 10]) {
    const start = performance.now();
    const room = await meeting(() => 0);
    let joined = 0;
    try {
      for (let i = 0; i < count; i++) {
        const context = await browser.newContext();
        try {
          const guest = await context.newPage();
          await guest.goto(room.origin + "/#" + room.guest);
          await expect(guest.getByLabel("Aster 20")).toBeVisible();
          await expect(guest.getByLabel("Aster 60")).toHaveCount(0);
          await guest.getByLabel("Aster 40").check();
          await guest.getByRole("button", { name: "details" }).click();
          await expect(guest.locator("pre")).toContainText("Robin Jade");
          await expect(guest.locator("pre")).not.toContainText(
            /June|Hidden|discount/,
          );
          joined++;
        } finally {
          await context.close();
        }
      }
      expect(joined).toBe(count);
      console.log(
        JSON.stringify({
          browserName,
          joined,
          elapsedMs: Math.round(performance.now() - start),
        }),
      );
    } finally {
      await room.close();
    }
  }
});

test("two clients · product choice, approved variants, subset export, withdrawal and expiry", async ({
  browser,
  page: guest,
}) => {
  let now = 0;
  const room = await meeting(() => now);
  const host = await browser.newPage();
  try {
    await guest.goto(room.origin + "/#1234");
    await expect(guest.getByText("Access unavailable")).toBeVisible();
    await host.goto(room.origin + "/#" + room.host);
    await guest.goto("about:blank");
    await guest.goto(room.origin + "/#" + room.guest);
    await expect(guest.getByLabel("Aster 20")).toBeVisible();
    await expect(guest.locator("body")).not.toContainText(
      /60|June|Robin|Hidden|private|mm/,
    );
    const headers = { authorization: "Bearer " + room.guest, "x-models": "p3" };
    expect(
      (await guest.request.post(room.origin + "/export", { headers })).status(),
    ).toBe(403);
    expect(
      (
        await guest.request.post(room.origin + "/withdraw", {
          headers: { ...headers, "x-models": "p1" },
        })
      ).status(),
    ).toBe(403);
    await guest.getByLabel("Aster 20").check();
    await guest.getByText("details", { exact: true }).click();
    await expect(guest.locator("pre")).toContainText("June Ash");
    await expect(guest.locator("pre")).not.toContainText(
      /Robin|mm|price|discount|drawing/,
    );
    await guest.getByLabel("Engineering details").check();
    await guest.getByText("details", { exact: true }).click();
    await expect(guest.locator("pre")).toContainText("Aster 20 · 20 mm");
    const save = guest.waitForEvent("download");
    await guest.getByText("export", { exact: true }).click();
    const path = await (await save).path();
    const data = readFileSync(path, "utf8");
    expect(data.match(/BEGIN:VCARD/g) ?? []).toHaveLength(1);
    const card = new ICAL.Component(ICAL.parse(data));
    expect(card.getFirstPropertyValue("fn")).toBe("June Ash");
    expect(card.getFirstPropertyValue("note")).toBe("Aster 20 · 20 mm");
    expect(data).not.toMatch(/Robin|Hidden|private|discount|drawing/);
    await host.getByLabel("Aster 20").check();
    await host.getByText("withdraw", { exact: true }).click();
    await expect(host.getByText("Withdrawn")).toBeVisible();
    await guest.getByText("export", { exact: true }).click();
    await expect(guest.getByText("Access unavailable")).toBeVisible();
    await guest.reload();
    await expect(guest.getByLabel("Aster 40")).toBeVisible();
    await expect(guest.getByLabel("Aster 20")).toHaveCount(0);
    now = 60000;
    await guest.reload();
    await expect(guest.getByText("Access unavailable")).toBeVisible();
    expect(
      (
        await guest.request.post(room.origin + "/export", {
          headers: { ...headers, "x-models": "p2" },
        })
      ).status(),
    ).toBe(410);
    expect(readFileSync(path, "utf8")).toBe(data);
  } finally {
    await host.close();
    await room.close();
  }
});
