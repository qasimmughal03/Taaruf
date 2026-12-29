import { it, expect } from "vitest";
import { candidate, extract } from "@taaruf/shared/domain";
import { mobiles, link } from "@taaruf/shared/reply";
it("only addresses an explicitly selected reviewed mobile and encodes the exact text", () => {
  const c = candidate(
    extract(
      "Name: Test Person\nFax: 03000000001\nMobile: 03000000002 ext 56\nMobile: 03000000003\nMobile: 02130000001\nMobile: 1234567\nextra@example.org",
    ),
  );
  expect(mobiles(c)).toEqual([]);
  c.reviewed = true;
  expect(mobiles(c)).toEqual(["+923000000002", "+923000000003"]);
  const msg = "Test & +?\n# اردو";
  const url = new URL(link(c, 1, msg));
  expect(url.pathname).toBe("/923000000003");
  expect(url.searchParams.get("text")).toBe(msg);
  expect(url.href).not.toContain("extra");
  expect(link(c, 2, msg)).toBe("");
  expect(link(c, 0, " ")).toBe("");
  expect(link(c, 0, msg)).not.toContain("00256");
});
it("keeps a locally mobile-looking fax out of recipient choices even with a No. label", () => {
  const c = candidate(
    extract("Name: Test Owner\nFax No.: 03000000001\nTel / Fax: 03000000002"),
  );
  c.reviewed = true;
  expect(c.fields.phones.map((p) => p.label)).toEqual(["Fax", "Fax"]);
  expect(mobiles(c)).toEqual([]);
});
