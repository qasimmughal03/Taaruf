import { it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { dimensions, regions, softFocus } from "@taaruf/ocr/photos";
import { readLayout } from "@taaruf/ocr/layout";

import { candidate } from "@taaruf/shared/domain";
import { vcards } from "@taaruf/shared/export";
import { remember } from "@taaruf/shared/profile";
import { makeReport, startMeasurement } from "@taaruf/shared/diagnostics";
const line = (text: string, x = 0, y = 0, width = 135) => ({
  text,
  confidence: 96,
  bbox: { x0: x, y0: y, x1: x + width, y1: y + 20 },
});
it.each(["Pine Labs", "Juniper Collective"])(
  "resolves an aligned %s badge header without absorbing margin text",
  (company) => {
    for (const interpreted of [false, true]) {
      const lines = [
        line(company, 90, 5, 185),
        line("Avery Noor", 100, 180),
        line("Site Engineer", 100, 213),
        line(interpreted ? "Side Exit" : "Exit", 600, 185),
        line("Employee ID", 30, 310),
        line("01234", 30, 340),
        line("Wing pass: Violet", 310, 310),
      ].map((l, i) =>
        interpreted && i === 2
          ? {
              ...l,
              meaning: { kind: "title" as const, score: 0.8, margin: 0.2 },
            }
          : interpreted && i === 0
            ? {
                ...l,
                meaning: { kind: "title" as const, score: 0.32, margin: 0.01 },
              }
            : l,
      );
      const { fields, employeeNumber } = readLayout(
        lines.map((l) => l.text).join("\n"),
        96,
        lines,
      );
      expect(fields).toMatchObject({
        name: "Avery Noor",
        company,
        title: "Site Engineer",
        phones: [],
      });
      expect(employeeNumber).toBe("01234");
      expect(fields.details).toContainEqual(
        expect.objectContaining({ label: "Wing pass", value: "Violet" }),
      );
      expect(fields.details).toContainEqual(
        expect.objectContaining({
          value: interpreted ? "Side Exit" : "Exit",
          uncertain: true,
        }),
      );
      expect(JSON.stringify(fields.details)).not.toContain(company);
    }
  },
);
it("keeps a misread staff identifier private even if it looks like a phone", () => {
  for (const label of ["Employee lD", "Staff 1D", "Employee ID"]) {
    const raw = "Avery Noor\nSite Engineer\n" + label + "\n03001234567";
    const { fields, employeeNumber } = readLayout(raw, 93, []);
    expect(employeeNumber).toBe("03001234567");
    expect(JSON.stringify(fields)).not.toContain(employeeNumber);
    const card = {
      ...candidate(fields),
      employeeNumber,
      initialEmployeeNumber: employeeNumber,
      reviewed: true,
      selected: true,
    };
    expect(vcards([card])).not.toMatch(/03001234567|TEL;/);
    let saved = "";
    remember(fields, true, {
      setItem: (_, s) => {
        saved = s;
      },
      getItem: () => null,
      removeItem: () => {},
    });
    expect(saved).not.toContain(employeeNumber);
  }
});
it("does not pick a company from competing headers", () => {
  const result = readLayout(
    "North Wind\nBright Cloud\nAvery Noor\nSite Engineer\nEmployee ID: 00189",
    95,
    [],
  );
  expect(result.fields.company).toBe("");
  expect(result.employeeNumber).toBe("00189");
});
it("reports initial field presence and counts without labels or user edits", () => {
  const raw = "Avery Noor\nSite Engineer\nEmployee ID: 00438\nOrbit lane: Blue";
  const { fields, employeeNumber } = readLayout(raw, 93, []);
  const card = {
    ...candidate(fields),
    initialEmployeeNumber: employeeNumber,
    employeeNumber: "",
    raw,
  };
  card.fields.details = [];
  const report = makeReport(
    startMeasurement("auto"),
    "fields",
    card,
    "employee",
  );
  expect(report).toMatchObject({
    version: 2,
    hasEmployeeNumber: true,
    additionalFields: 1,
    affected: "employee",
  });
  expect(JSON.stringify(report)).not.toMatch(/00438|Blue|Orbit|Avery/);
});
it("warns on softened strokes but not sharp edges or blank paper", () => {
  const w = 360,
    h = 240;
  const pixels = new Uint8ClampedArray(w * h * 4);
  for (const ramp of [0, 1, 14]) {
    for (let i = 0; i < w * h; i++) {
      const x = (i % w) % 48;
      pixels[i * 4 + 1] = ramp
        ? 220 * Math.min(1, x / ramp, (48 - x) / ramp)
        : 255;
    }
    expect(softFocus(pixels, w, h)).toBe(ramp === 14);
  }
});
it("keeps printed labels even on the same line and preserves unknown text for review", () => {
  const result = readLayout("Bay: Aurora | Shard: 09\nQ-94", 92, []);
  expect(result.fields.details).toMatchObject([
    { label: "Bay", value: "Aurora" },
    { label: "Shard", value: "09" },
    { value: "Q-94", uncertain: true },
  ]);
});
it("creates new fields from unseen labels and never mistakes long identifiers for phones", () => {
  const text =
    "Name: June Ash\nOrbit lane: 03000000001\nKit colour — Coral\nOrbit lane: 00258\nشیلف: الف\nhello@example.org\nbackup@example.org";
  const { fields } = readLayout(
    text,
    95,
    text.split("\n").map((s, i) => line(s, 0, i * 40)),
  );
  expect(fields.name).toBe("June Ash");
  expect(fields.phones).toEqual([]);
  expect(fields.details).toEqual(
    expect.arrayContaining([
      expect.objectContaining({ label: "Orbit lane", value: "03000000001" }),
      expect.objectContaining({ label: "Kit colour", value: "Coral" }),
      expect.objectContaining({ label: "Orbit lane", value: "00258" }),
      expect.objectContaining({ label: "شیلف", value: "الف" }),
      expect.objectContaining({ label: "Email", value: "backup@example.org" }),
    ]),
  );
  expect(fields.email).toBe("hello@example.org");
});
it("pairs labels and values in separate badge columns independent of OCR order", () => {
  const lines = [
    line("June Ash", 50, 0),
    line("Flight Pathfinder", 50, 32),
    line("Employee ID", 0, 140),
    line("Polar sector", 300, 140),
    line("North Bay", 300, 173),
    line("00423", 0, 173),
    line("Lens grade", 0, 245),
    line("Class C", 300, 245),
  ];
  const result = readLayout(
    lines.map((l) => l.text).join("\n"),
    91,
    lines,
    true,
  );
  expect(result.fields.name).toBe("June Ash");
  expect(result.fields.title).toBe("Flight Pathfinder");
  expect(result.employeeNumber).toBe("00423");
  expect(result.fields.details).toEqual(
    expect.arrayContaining([
      expect.objectContaining({ label: "Polar sector", value: "North Bay" }),
      expect.objectContaining({ label: "Lens grade", value: "Class C" }),
    ]),
  );
  expect(JSON.stringify(result.fields)).not.toContain("00423");
});
it("keeps a single card together across a dark band on a contrasting desk", () => {
  const pixels = new Uint8ClampedArray(300 * 220 * 4);
  for (let y = 40; y < 180; y++) {
    pixels.fill(
      y >= 96 && y < 120 ? 95 : 235,
      4 * (300 * y + 20),
      4 * (300 * y + 280),
    );
  }
  expect(regions(pixels, 300, 220)).toEqual([
    { x: 20 / 300, y: 40 / 220, w: 260 / 300, h: 140 / 220 },
  ]);
});
it("finds a dark card on a pale table instead of selecting the table", () => {
  const pixels = new Uint8ClampedArray(300 * 220 * 4).fill(235);
  for (let y = 40; y < 180; y++) {
    pixels.fill(35, 4 * (300 * y + 20), 4 * (300 * y + 280));
  }
  expect(regions(pixels, 300, 220)).toEqual([
    { x: 20 / 300, y: 40 / 220, w: 260 / 300, h: 140 / 220 },
  ]);
});
it("does not cut off the shadowed phone column of one card", () => {
  const pixels = new Uint8ClampedArray(300 * 220 * 4).fill(32);
  for (let y = 40; y < 180; y++) {
    pixels.fill(245, 4 * (300 * y + 20), 4 * (300 * y + 180));
    pixels.fill(145, 4 * (300 * y + 180), 4 * (300 * y + 280));
  }
  expect(regions(pixels, 300, 220)[0].w).toBe(260 / 300);
});
it("rejects oversize before decode and reads JPEG and PNG dimensions", () => {
  const bytes = readFileSync("tests/images/single.png");
  expect(dimensions(bytes)).toEqual([1120, 680]);
  bytes.writeUInt32BE(50000, 16);
  expect(() => dimensions(bytes)).toThrow();
  expect(dimensions(readFileSync("tests/images/two.jpeg"))).toEqual([
    1120, 1300,
  ]);
  expect(() => dimensions(new Uint8Array(20))).toThrow();
});
it("finds two light cards and preserves full frame for an uncertain boundary", () => {
  const pixels = new Uint8ClampedArray(300 * 400 * 4);
  expect(regions(pixels, 300, 400)).toHaveLength(1);
  for (let y = 20; y < 380; y++)
    if (y < 180 || y > 220)
      pixels.fill(255, 4 * (300 * y + 12), 4 * (300 * y + 288));
  expect(regions(pixels, 300, 400)).toHaveLength(2);
});
