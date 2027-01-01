import { it, expect } from "vitest";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { Editor } from "@taaruf/ui/Fields";
import { readFileSync } from "node:fs";
import {
  possibleGlare,
  projection,
  dimensions,
  regions,
  softFocus,
  frameGuide,
} from "@taaruf/ocr/photos";
import { readLayout } from "@taaruf/ocr/layout";

import { candidate, blank } from "@taaruf/shared/domain";
import { combineSides } from "@taaruf/shared/sides";

it("suggests a split only with similar peers, two ink blocks and a clean gutter", () => {
  const pixels = new Uint8ClampedArray(400 * 400 * 4);
  function rect(x: number, y: number, w: number, h: number, value: number) {
    for (let row = y; row < y + h; row++)
      pixels.fill(value, 4 * (row * 400 + x), 4 * (row * 400 + x + w));
  }
  const split = () =>
    regions(pixels, 400, 400).filter((box) => box.suggestedSplit);
  rect(30, 20, 310, 90, 255);
  rect(65, 40, 75, 15, 0);
  rect(221, 40, 75, 15, 0);
  expect(split()).toHaveLength(0);
  for (const x of [25, 211])
    for (const y of [140, 270]) rect(x, y, 165, 90, 255);
  expect(split()).toHaveLength(2);
  rect(127, 40, 100, 15, 0);
  expect(split()).toHaveLength(0);
  rect(30, 20, 310, 90, 255);
  expect(split()).toHaveLength(0);
});
import { vcards } from "@taaruf/shared/export";
import { remember } from "@taaruf/shared/profile";
import { makeReport, startMeasurement } from "@taaruf/shared/diagnostics";
it("distinguishes a clipped spot from unmarked white paper or an isolated pixel", () => {
  const pixels = new Uint8ClampedArray(200 * 200 * 4).fill(255);
  expect(possibleGlare(pixels, 200, 200)).toBe(false);
  pixels.fill(140);
  pixels.fill(255, 80400, 80404);
  expect(possibleGlare(pixels, 200, 200)).toBe(false);
  for (let y = 90; y < 111; y++)
    pixels.fill(255, (y * 200 + 90) * 4, (y * 200 + 111) * 4);
  expect(possibleGlare(pixels, 200, 200)).toBe(true);
});
it("maps a trapezoid without crossing edges and rejects degenerate crops", () => {
  const points: [number, number][] = [
    [0.1, 0.1],
    [0.9, 0.1],
    [1, 0.9],
    [0, 0.9],
  ];
  const map = projection(points)!;
  [
    [0, 0],
    [1, 0],
    [1, 1],
    [0, 1],
  ].forEach(([x, y], i) =>
    map(x, y).forEach((v, j) => expect(v).toBeCloseTo(points[i][j], 8)),
  );
  expect(map(0.5, 0.5)[1]).toBeCloseTo(0.45555555, 6);
  expect(
    projection([points[0], points[2], points[1], points[3]]),
  ).toBeUndefined();
  expect(
    projection([points[0], points[1], points[2], points[2]]),
  ).toBeUndefined();
});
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

it("reassembles adjacent OCR fragments only with matching context and retains the weakest score", () => {
  const lines = [
    line("Mobile: 0300", 5, 10, 120),
    { ...line("1234567", 131, 12, 97), confidence: 76 },
    line("ivy@", 5, 61, 45),
    line("example.org", 55, 60, 120),
    line("Desk token: 0091", 5, 110),
    line("1234567", 450, 110),
  ];
  const result = readLayout(lines.map((l) => l.text).join("\n"), 96, lines);
  expect(result.fields.phones.map((p) => p.value)).toEqual(["0300 1234567"]);
  expect(result.fields.email).toBe("ivy@example.org");
  expect(result.readings).toContainEqual({ value: "0300 1234567", score: 76 });
  expect(result.fields.details).toContainEqual(
    expect.objectContaining({ label: "Desk token", value: "0091" }),
  );
});
it("never completes an ID or combines numbers from unrelated columns", () => {
  const lines = [
    line("Mobile: 0300", 0, 0),
    line("1234567", 450, 0),
    line("Employee ID: 0300", 0, 60),
    line("1245867", 140, 60),
  ];
  const result = readLayout("", 92, lines);
  expect(result.employeeNumber).toBe("0300");
  expect(result.fields.phones).toHaveLength(0);
});
it("waits for a full, sharp, stable card and resets on motion or multiple cards", () => {
  const box = { x: 0.12, y: 0.25, w: 0.76, h: 0.5 };
  const step = frameGuide();
  expect(step([box], true, 0).ready).toBe(false);
  for (let t = 150; t <= 900; t += 150) step([box], true, t);
  expect(step([box], true, 1050).ready).toBe(true);
  expect(step([{ ...box, x: 0.18 }], true, 1200).ready).toBe(false);
  expect(step([box], false, 1350).ready).toBe(false);
  expect(step([box, box], true, 1500).ready).toBe(false);
  expect(step([{ ...box, x: 0 }], true, 2400).ready).toBe(false);
});
it("combines both sides only once while preserving edits, ID privacy and normalized numbers", () => {
  const front = candidate({
    ...blank(),
    name: "Old",
    phones: [{ label: "Mobile", value: "03001234567", ext: "" }],
  });
  front.fields.name = "Corrected";
  front.reviewed = true;
  const back = candidate({
    ...blank(),
    name: "Other",
    company: "Desk Group",
    phones: [{ label: "Other", value: "+92 300 1234567", ext: "" }],
    details: [{ label: "Zone", value: "Blue", include: true }],
  });
  back.employeeNumber = "00821";
  const cleared = {
    ...front,
    employeeNumber: "",
    initialEmployeeNumber: "0100",
  };
  expect(combineSides(cleared, back, new Set()).employeeNumber).toBe("");
  expect(
    combineSides(cleared, back, new Set(["employeeNumber"])).employeeNumber,
  ).toBe("00821");
  const merged = combineSides(front, back, new Set());
  expect(merged.fields.name).toBe("Corrected");
  expect(merged.fields.company).toBe("Desk Group");
  expect(merged.fields.phones).toHaveLength(1);
  expect(merged.reviewed).toBe(false);
  expect(merged.sides?.front.fields).toEqual(front.fields);
  expect(combineSides(front, back, new Set(["name"])).fields.name).toBe(
    "Other",
  );
  const text = vcards([{ ...merged, selected: true, reviewed: true }]);
  expect(text).not.toMatch(/00821|Blue|Old|Other/);
  expect(text.match(/BEGIN:VCARD/g)).toHaveLength(1);
});

it("shows only weak readings and removes the cue after a correction", () => {
  const render = (value: string) =>
    renderToStaticMarkup(
      createElement(Editor, {
        fields: {
          ...blank(),
          name: "Ivy Lane",
          company: "Coast Lab",
          phones: [{ value, label: "Mobile", ext: "" }],
        },
        compact: true,
        readings: [
          { value: "Ivy Lane", score: 96 },
          { value: "03001234567", score: 91 },
        ],
        onChange: () => {},
      }),
    );
  const before = render("03001234567");
  expect(before.match(/check-read/g)).toHaveLength(1);
  expect(before).toContain("Check photo");
  expect(before).toContain("OCR score 91/100");
  expect(before).not.toContain("91%");
  expect(render("03001234568")).not.toContain("check-read");
});
