import { expect, test } from "@playwright/test";

test("only the diagnostics preview enables reporting", async ({ request }) => {
  for (const port of [4305, 4306, 4307]) {
    const url = `http://127.0.0.1:${port}`;
    const page = await request.get(url + "/diagnostics");
    expect(page.ok()).toBe(true);
    expect((await page.text()).includes('name="taaruf-diagnostics"')).toBe(
      port === 4307,
    );
    const response = await request.get(url + "/__scan-report", {
      headers: { "x-taaruf-read": "local" },
    });
    if (port === 4307) expect(await response.json()).toEqual([]);
    else
      expect(response.headers()["content-type"] ?? "").not.toContain(
        "application/json",
      );
  }
});

test("first dev scan survives lazy worker imports", async ({ page }) => {
  let navigations = 0;
  page.on("framenavigated", (frame) => {
    if (frame === page.mainFrame()) navigations++;
  });
  await page.goto("http://127.0.0.1:4305/");
  await page
    .locator("input[multiple]")
    .setInputFiles("tests/images/single.png");
  await expect(page.getByLabel("Name or display label")).toHaveValue(
    "Amber Birch",
    { timeout: 80000 },
  );
  expect(navigations).toBe(1);
});
