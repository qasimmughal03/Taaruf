import { it, expect } from "vitest";
import { score } from "./score";
it("counts missing records and cross-card leakage even when swapped phones look correct", () => {
  const a = {
    box: { x: 0, y: 0, w: 1, h: 0.5 },
    phones: ["1"],
    email: "a",
    name: "A",
    company: "One",
  };
  const b = {
    box: { x: 0, y: 0.5, w: 1, h: 0.5 },
    phones: ["2"],
    email: "b",
    name: "B",
    company: "Two",
  };
  const r = score([a, b], [{ ...a, phones: ["2"] }]);
  expect(r.missing).toBe(1);
  expect(r.leaked).toBe(1);
  expect(r.phones).toBe(0);
  expect(r.totalPhones).toBe(2);
  expect(r.unwarned).toBe(1);
  expect(score([a], [a, a]).duplicates).toBe(1);
});
