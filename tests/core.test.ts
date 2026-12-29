import { it, expect, vi } from "vitest";
import {
  blank,
  candidate,
  numberInfo,
  duplicate,
  extract,
} from "@taaruf/shared/domain";
it("separates identity from staff labels and never turns an employee code into a phone", () => {
  const fields = extract(
    "Cedar Technologies\nAmber Birch\nSoftware Developer\nEmployee ID\nDepartment\n12345\nTechnology\n2026",
  );
  expect(fields).toMatchObject({
    name: "Amber Birch",
    title: "Software Developer",
    company: "Cedar Technologies",
    phones: [],
  });
  expect(
    extract(
      "Employee No: 03000000001\nDesignation: Support Lead\nFull Name: Robin Jade",
    ),
  ).toMatchObject({
    phones: [],
    title: "Support Lead",
    name: "Robin Jade",
  });
  expect(
    extract("Employee ID\n03000000001\nValid Until\n2027").phones,
  ).toHaveLength(0);
  expect(extract("Cedar House\nAmber Birch").name).toBe("");
});
it("keeps distinct card IDs on a Wi-Fi origin without randomUUID", () => {
  vi.stubGlobal("crypto", {});
  try {
    expect(candidate(blank()).id).not.toBe(candidate(blank()).id);
  } finally {
    vi.unstubAllGlobals();
  }
});
it("compares Pakistan formats without appending extensions", () => {
  for (const s of ["0300 000 0001", "+92 3000000001", "0092 3000000001"])
    expect(numberInfo(s, "PK")?.number).toBe("+923000000001");
  expect(numberInfo("020 7946 0123", "GB")?.number).toBe("+442079460123");
  expect(numberInfo("+1 202-555-0123", "PK")?.number).toBe("+12025550123");
  expect(numberInfo("030O0000001", "PK")).toBeUndefined();
});
it("keeps unknown fields blank and keeps original spelling", () => {
  expect(extract("")).toEqual(blank());
  const fields = extract(
    "Name: نور Lee\nTel: 021 3000 0001 ext 44\nFax: 02130000002\nMobile: 03000000001",
  );
  expect(fields.name).toBe("نور Lee");
  expect(fields.company).toBe("");
  expect(fields.phones.map((p) => p.label)).toEqual(["Work", "Fax", "Mobile"]);
  expect(fields.phones[0].ext).toBe("44");
  expect(extract("sales@example.org").name).toBe("");
});
it("does not equate colleagues at a switchboard", () => {
  const a = extract("Name: Lee\nTel: 02130000001");
  expect(duplicate(a, { ...a, name: "نور" })).toBe(false);
  expect(duplicate(a, { ...a })).toBe(true);
});
