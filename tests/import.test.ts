import { it, expect } from "vitest";
import { readContact } from "@taaruf/shared/import";
import { candidate, blank } from "@taaruf/shared/domain";
import { vcards } from "@taaruf/shared/export";
it("round trips raw Unicode, phone types and extensions without importing notes", () => {
  const fields = {
    ...blank(),
    name: "نور Lee",
    company: "Cedar, Inc.",
    services: "Confidential",
    phones: [{ label: "Fax" as const, value: "02130000001", ext: "42" }],
  };
  const data = vcards([
    { ...candidate(fields), reviewed: true, selected: true },
  ]);
  expect(readContact(data)).toEqual({
    ...fields,
    services: "",
    phones: [{ label: "Fax", value: "+922130000001", ext: "42" }],
  });
});
it("handles folded lines and structured contact fields, excluding unsafe URLs", () => {
  const f = readContact(
    [
      "BEGIN:VCARD",
      "VERSION:4.0",
      "N:Birch;Amber;;;",
      "ORG:Cedar;Team",
      "TITLE:Managing",
      " Director",
      "ADR:;;Main St;Town;;;PK",
      "TEL;TYPE=work:tel:+923000000001;ext=14",
      "URL:javascript:alert(1)",
      "END:VCARD",
    ].join("\r\n"),
  );
  expect(f).toMatchObject({
    name: "Amber Birch",
    company: "Cedar",
    title: "ManagingDirector",
    address: "Main St, Town, PK",
    website: "",
    phones: [{ label: "Work", value: "+923000000001", ext: "14" }],
  });
});
it("rejects multiple, empty, legacy and malformed cards", () => {
  const data = "BEGIN:VCARD\nVERSION:3.0\nFN:Amber\nEND:VCARD";
  for (const bad of [
    data + "\n" + data,
    "",
    data.replace("3.0", "2.1"),
    "BEGIN:VCARD\nVERSION:3.0\nEND:VCARD",
    data.slice(0, -4),
  ])
    expect(() => readContact(bad)).toThrow();
});
