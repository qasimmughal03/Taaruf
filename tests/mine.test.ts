import { expect, it } from "vitest";
import {
  extract,
  safeSite,
  candidate,
  blank,
  textChecks,
  phoneChecks,
} from "@taaruf/shared/domain";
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
it("rejects disguised links and unsafe authority or control characters", () => {
  for (const value of [
    "//example.org",
    "https:///example.org",
    "http://x@example.org",
    "https://@example.org",
    "https://a..test",
    "ftp://example.org",
    "data:example.org",
    "example.org/\u202Etest",
    "example.org/%0D%0A",
    "example.org/\0",
    "example.org:abc",
  ])
    expect(safeSite(value), value).toBe(false);
  for (const value of [
    "https://example.org/a?b=c",
    "example.org:8443/path",
    "مثال.إختبار",
  ])
    expect(safeSite(value), value).toBe(true);
});
it("gates uncertain readings including the reverse side and a bare Pakistani regional guess", () => {
  const f = {
    ...blank(),
    name: "Amber Birch",
    email: "test@example.org",
    phones: [{ value: "3009248468", ext: "", label: "Mobile" as const }],
  };
  const front = candidate(f),
    back = candidate(f);
  front.readings = [{ value: f.name, score: 94 }];
  back.readings = [{ value: f.email, score: 67 }];
  const card = { ...front, sides: { front, back } };
  expect(textChecks(card)).toEqual(["email"]);
  expect(phoneChecks(card).join("")).toContain("local region");
  card.fields = {
    ...f,
    email: "",
    phones: [{ ...f.phones[0], value: "+923009248468" }],
  };
  expect(textChecks(card)).toEqual([]);
  expect(phoneChecks(card)).toEqual([]);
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
