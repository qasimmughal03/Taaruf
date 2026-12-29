import { expect, it } from "vitest";
import { extract, safeSite } from "@taaruf/shared/domain";
import { introduction, remember, load, forget } from "@taaruf/shared/profile";
it("keeps unchecked dynamic fields out of remembered profiles and introductions", () => {
  const f = {
    ...extract("Name: Example"),
    details: [
      { label: "Private", value: "never share" },
      { label: "Team", value: "Orchard", include: true },
    ],
  };
  let saved = "";
  remember(f, true, {
    setItem: (_, value) => {
      saved = value;
    },
    getItem: () => saved,
    removeItem: () => {},
  });
  expect(saved + introduction(f)).not.toContain("never share");
  expect(introduction(f)).toContain("Team: Orchard");
  expect(JSON.parse(saved).details).toHaveLength(1);
});
it("includes only chosen fields and rejects unsafe sites", () => {
  const f = {
    ...extract("Name: مثال\nCompany: Lab\nMobile: 03000000001"),
    services: "Parts",
    website: "https://example.org/catalogue",
  };
  expect(introduction(f)).toContain("Parts");
  expect(introduction({ ...f, company: "" })).not.toContain("Lab");
  expect(safeSite("javascript:alert(1)")).toBe(false);
  expect(safeSite("https://example.org\r\nFN:new")).toBe(false);
  expect(safeSite(f.website)).toBe(true);
});
it("stores only opted in fields, forget removes them", () => {
  const data = new Map<string, string>();
  const storage = {
    getItem: (k: string) => data.get(k) || null,
    setItem: (k: string, v: string) => data.set(k, v),
    removeItem: (k: string) => data.delete(k),
  };
  const fields = extract("Name: Example Owner");
  remember(fields, false, storage);
  expect(load(storage)).toBeUndefined();
  remember(fields, true, storage);
  expect(load(storage)).toEqual(fields);
  forget(storage);
  expect(data.size).toBe(0);
});
it("allows a session-only card when browser storage is blocked", () => {
  const blocked = () => {
    throw new Error("blocked");
  };
  const storage = { getItem: blocked, setItem: blocked, removeItem: blocked };
  expect(() => remember(extract("Name: Demo"), false, storage)).not.toThrow();
});
