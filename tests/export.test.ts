import { it, expect } from "vitest";
import ICAL from "ical.js";
import { vcards, reviewedContact } from "@taaruf/shared/export";
import { candidate, extract } from "@taaruf/shared/domain";
const one = () => ({
  ...candidate({
    ...extract("Name: نور Lee\nMobile: 03000000001\nFax: 02130000001 ext 42"),
    company: "داستان, Ltd; ".repeat(20),
    address: "A, B;\nTEL:evil\\road",
    title: "Lead\r\nEND:VCARD",
  }),
  reviewed: true,
  selected: true,
});
it("passes only reviewed approved fields to the contact editor", () => {
  const c = { ...one(), raw: "private", employeeNumber: "secret" };
  c.fields.details = [
    { label: "Zone", value: "East", include: true },
    { label: "ID", value: "secret" },
  ];
  c.fields.website = "example.org";
  const payload = reviewedContact(c);
  expect(payload.notes).toBe("Zone: East");
  expect(payload.website).toBe("https://example.org");
  expect(payload.phones).toContainEqual({
    number: "+922130000001",
    label: "Fax",
    ext: "42",
  });
  expect(JSON.stringify(payload)).not.toMatch(/secret|private/);
  expect(() => reviewedContact({ ...c, selected: false })).toThrow();
  expect(() => reviewedContact({ ...c, reviewed: false })).toThrow();
  expect(() => reviewedContact({ ...c, fields: extract("") })).toThrow();
});
it("escapes, folds by bytes and round trips with ICAL", () => {
  const data = vcards([one()]);
  expect(data.endsWith("\r\n")).toBe(true);
  for (const line of data.split("\r\n"))
    expect(Buffer.byteLength(line)).toBeLessThanOrEqual(75);
  const card = new ICAL.Component(ICAL.parse(data));
  expect(card.getFirstPropertyValue("fn")).toBe("نور Lee");
  expect(card.getAllProperties("tel")).toHaveLength(2);
  expect(card.getFirstPropertyValue("adr")).toContain(one().fields.address);
  expect(data).toContain("TYPE=WORK,FAX");
  expect(data).toContain("ext. 42");
  const fax = card.getAllProperties("tel")[1];
  expect(fax.getFirstValue()).toBe("+922130000001");
  expect(fax.getParameter("x-taaruf-ext")).toBe("42");
  expect(card.getFirstPropertyValue("note")).toContain("Fax +922130000001 ext. 42");
  expect(data.split("\r\nEND:VCARD")).toHaveLength(2);
});
it("only includes selected, explicitly reviewed and named contacts", () => {
  const data = vcards([
    ...Array.from({ length: 10 }, one),
    { ...one(), selected: false },
  ]);
  expect(ICAL.parse(data)).toHaveLength(10);
  expect(() => vcards([{ ...one(), reviewed: false }])).toThrow();
  expect(() => vcards([{ ...one(), fields: extract("") }])).toThrow();
});
it("exports selected labels as escaped notes without injecting properties", () => {
  const card = one();
  card.fields.details = [
    { label: "hidden", value: "secret" },
    { label: "Zone\r\nTEL", value: "East\nORG:unsafe", include: true },
  ];
  const bytes = vcards([card]);
  expect(bytes).not.toContain("secret");
  expect(bytes).not.toContain("\r\nORG:unsafe");
  expect(
    new ICAL.Component(ICAL.parse(bytes)).getFirstPropertyValue("note"),
  ).toContain("Zone\nTEL: East\nORG:unsafe");
});
