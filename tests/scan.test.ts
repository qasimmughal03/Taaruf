import { it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { dimensions, regions } from "@taaruf/ocr/photos";
import { readLayout } from "@taaruf/ocr/layout";

const line = (text: string, x = 0, y = 0, width = 135) => ({
  text,
  confidence: 96,
  bbox: { x0: x, y0: y, x1: x + width, y1: y + 20 },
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
