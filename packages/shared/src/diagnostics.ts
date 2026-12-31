import type { Box, Candidate } from "./domain.ts";
import { numberInfo } from "./domain.ts";
export const issues = {
  crop: "Card cut off",
  missed: "Missed or extra cards",
  rotation: "Sideways or upside down",
  text: "Text read incorrectly",
  phone: "Missing or wrong number",
  fields: "Text assigned to wrong field",
  failure: "Scan failed",
  other: "Other",
};
export const affectedFields = {
  unspecified: "Prefer not to say",
  name: "Name",
  company: "Company",
  title: "Job title",
  employee: "Employee number",
  phone: "Phone",
  email: "Email",
  other: "Another field",
  multiple: "Several fields",
};
export type AffectedField = keyof typeof affectedFields;
export type Stage =
  "prepare" | "crop" | "load" | "recognize" | "complete" | "cancelled";
export type Measurement = {
  stage: Stage;
  mode: "auto" | "whole" | "manual";
  boxes: Box[];
  input: number[];
  resized: number[];
  crop: number[];
  turn: number;
  lines: number[][];
  confidence: number;
  elapsedMs: number;
  attempts: number;
};
export function startMeasurement(mode: Measurement["mode"]): Measurement {
  return {
    stage: "prepare",
    mode,
    boxes: [],
    input: [],
    resized: [],
    crop: [],
    turn: 0,
    lines: [],
    confidence: -1,
    elapsedMs: 0,
    attempts: 0,
  };
}
const percent = (n: number) => Math.round(n * 1000);
export function makeReport(
  m: Measurement,
  issue: keyof typeof issues,
  card?: Candidate,
  affected: AffectedField = "unspecified",
) {
  const f = card?.original;
  const phones = f?.phones ?? [];
  return {
    version: 2,
    affected,
    hasEmployeeNumber: !!card?.initialEmployeeNumber,
    additionalFields: Math.min(100, f?.details?.length ?? 0),
    hasNumericDetail: !!f?.details?.some((d) => /\d/.test(d.value)),
    issue,
    stage: m.stage,
    mode: m.mode,
    input: m.input,
    resized: m.resized,
    crop: m.crop,
    turn: m.turn,
    attempts: m.attempts,
    boxes: m.boxes.map((b) => [b.x, b.y, b.w, b.h].map(percent)),
    confidence: m.confidence,
    elapsedMs: Math.min(3600000, Math.max(0, Math.round(m.elapsedMs))),
    lines: m.lines,
    phones: Math.min(100, phones.length),
    validPhones: Math.min(
      100,
      phones.filter((p) => numberInfo(p.value, f!.country)).length,
    ),
    hasEmail: !!f?.email,
    hasCompany: !!f?.company,
    hasName: !!f?.name,
    hasTitle: !!f?.title,
    hasSite: !!f?.website,
    hasAddress: !!f?.address,
  };
}
