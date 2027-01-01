import { test, expect, type Page } from "@playwright/test";
import { readFileSync } from "node:fs";

async function editor(page: Page, results: string[]) {
  const calls: { name: string; phones: { number: string }[] }[] = [];
  await page.exposeFunction(
    "recordContact",
    (payload: (typeof calls)[number]) => {
      calls.push(payload);
      return results.shift();
    },
  );
  await page.addInitScript((ios) => {
    if (ios) Reflect.set(window, "webkit", { messageHandlers: { bridge: {} } });
    else Reflect.set(window, "androidBridge", {});
    Reflect.set(window, "Capacitor", {
      PluginHeaders: [
        {
          name: "ContactEditor",
          methods: [{ name: "open", rtype: "promise" }],
        },
      ],
      nativePromise: async (
        plugin: string,
        method: string,
        payload: unknown,
      ) => {
        if (plugin !== "ContactEditor" || method !== "open")
          throw Error("Unexpected call");
        const status = await Reflect.get(window, "recordContact")(payload);
        if (status === "missing") throw Error("Unavailable");
        return { status };
      },
    });
  }, test.info().project.name === "webkit");
  const downloaded: string[] = [];
  page.on("download", (d) => downloaded.push(d.suggestedFilename()));
  await page.goto("/");
  return { calls, downloaded };
}
const photo = (name: string) => ({
  name,
  mimeType: "image/png",
  buffer: readFileSync("tests/images/" + name),
});

test("installed app opens only the reviewed contact, keeps corrections on cancellation and never downloads", async ({
  page,
}) => {
  const { calls, downloaded } = await editor(page, [
    "cancelled",
    "unknown",
    "missing",
    "saved",
  ]);
  await page.locator("input[multiple]").setInputFiles(photo("single.png"));
  const name = page.getByLabel("Name or display label");
  await expect(name).toHaveValue("Amber Birch");
  const add = page.getByRole("button", { name: "Add to Contacts" });
  await name.fill("");
  await expect(add).toBeDisabled();
  await name.fill("نور Lee");
  await page.getByLabel("Phone 1", { exact: true }).fill("0300 1580298");
  expect(calls).toHaveLength(0);
  await add.click();
  await expect(page.getByText(/Cancelled. Your edits/)).toBeVisible();
  await expect(name).toHaveValue("نور Lee");
  await add.click();
  await expect(page.getByText(/Save unconfirmed/)).toBeVisible();
  await add.click();
  await expect(page.getByText(/Couldn’t open Contacts/)).toBeVisible();
  await expect(page.getByText("Saved to Contacts")).toHaveCount(0);
  await add.scrollIntoViewIfNeeded();
  await page.screenshot({
    path: "output/playwright/native-" + test.info().project.name + ".png",
  });
  await add.click();
  await expect(page.getByText("Saved to Contacts")).toBeVisible();
  await expect(page.getByText("1 card · 0 selected")).toBeVisible();
  await expect(
    page.getByRole("button", { name: /Download|Add to Contacts/ }),
  ).toHaveCount(0);
  expect(calls).toHaveLength(4);
  for (const payload of calls) {
    expect(payload.name).toBe("نور Lee");
    expect(payload.phones[0].number).toBe("+923001580298");
    expect(Object.keys(payload).sort()).toEqual([
      "address",
      "company",
      "email",
      "name",
      "notes",
      "phones",
      "title",
      "website",
    ]);
  }
  expect(downloaded).toEqual([]);
});

test("installed batch advances only after confirmation and honors exclusions", async ({
  page,
}) => {
  const { calls, downloaded } = await editor(page, [
    "saved",
    "cancelled",
    "saved",
  ]);
  await page
    .locator("input[multiple]")
    .setInputFiles([photo("pair.png"), photo("single.png")]);
  for (let i = 0; i < 3; i++)
    await page.getByText("Confirm card", { exact: true }).click();
  await page.getByLabel("Include card 2").uncheck();
  const add = page.getByRole("button", { name: "Add to Contacts" });
  await expect(page.getByText(/Next · Robin Jade/)).toBeVisible();
  await add.click();
  await expect(page.getByText("3 cards · 1 selected")).toBeVisible();
  await add.click();
  await expect(page.getByText(/Cancelled. Your edits/)).toBeVisible();
  await expect(page.getByText("Saved to Contacts")).toHaveCount(0);
  await expect(page.getByLabel("Include card 3")).toBeChecked();
  await add.click();
  await expect(page.getByText("3 cards · 0 selected")).toBeVisible();
  expect(calls.map((c) => c.name)).toEqual([
    "Robin Jade",
    "Amber Birch",
    "Amber Birch",
  ]);
  expect(downloaded).toEqual([]);
});
