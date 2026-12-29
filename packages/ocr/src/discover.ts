import type { Detail, Fields } from "@taaruf/shared/domain";
import type { Meaning } from "./semantics";
export type Line = {
  text: string;
  confidence: number;
  bbox: { x0: number; y0: number; x1: number; y1: number };
  meaning?: Meaning;
};
const height = (l: Line) => Math.max(1, l.bbox.y1 - l.bbox.y0);
const mid = (l: Line) => (l.bbox.y1 + l.bbox.y0) / 2;
const sameRow = (a: Line, b: Line) =>
  Math.abs(mid(a) - mid(b)) < Math.max(height(a), height(b)) * 0.6;
const endsLabel = /[:：=]\s*$/;
const divider =
  /^([\p{L}][\p{L}\p{M}\d .&()/'’#_-]{0,60}?)(?:\s*[:：=]\s*|\s+[-–—|]\s+)(.+)$/u;
const labelLike = (s: string) =>
  /^[\p{L}][\p{L}\p{M}\d .&()/'’#_-]{0,60}[:：=]?$/u.test(s);
const emailPattern = /[\w.+-]+@[\w.-]+\.[a-z]{2,}/gi;
const standard =
  /^(?:name|full name|employee name|company|title|job title|designation|address|services)$/i;
const phone =
  /^(?:fax|mobile|cell|mob|tel|telephone|phone|office|work|whatsapp|[mft])\.?$/i;
const web = /^(?:website|web|url|site|email|e-mail|e|w)$/i;
export function pairLines(lines: Line[], staff?: Line, number?: string) {
  const used = new Set<Line>();
  const details: Detail[] = [];
  const standardLines: string[] = [];
  const ordered = lines
    .slice()
    .sort((a, b) => (sameRow(a, b) ? a.bbox.x0 - b.bbox.x0 : mid(a) - mid(b)));
  function pair(
    label: string,
    value: string,
    sources: Line[],
    inferred = false,
  ) {
    label = label.trim().replace(endsLabel, "").trim();
    value = value.trim();
    if (!value || !label) return;
    for (const source of sources) used.add(source);
    if (
      standard.test(label) ||
      (phone.test(label) && /\d/.test(value)) ||
      (web.test(label) && /[.@]/.test(value))
    ) {
      standardLines.push(label + ": " + value);
    } else {
      details.push({
        label,
        value,
        uncertain: inferred || sources.some((l) => l.confidence < 65),
      });
    }
  }
  // Explicit separators need no known label or learned category.
  for (const l of ordered) {
    if (l === staff || /^https?:\/\//i.test(l.text)) continue;
    const pieces = l.text.split(
      /\s*[|;]\s*(?=[\p{L}][\p{L}\p{M} .()/-]{0,48}[:：=])/u,
    );
    const matches = pieces.map((piece) => piece.match(divider));
    if (matches.every((m) => m !== null))
      for (const m of matches) pair(m[1], m[2], [l]);
  }
  const free = (l: Line) => !used.has(l) && l !== staff && l.text !== number;
  // Bound spatial work on unusually dense pages. Explicit labels and raw lines
  // remain available even when a page exceeds this layout budget.
  const spatial = ordered.slice(0, 96);
  for (const a of spatial) {
    if (!free(a) || !labelLike(a.text)) continue;
    const marked = endsLabel.test(a.text);
    const h = height(a);
    const nearby = spatial.filter(
      (b) => b !== a && free(b) && !endsLabel.test(b.text),
    );
    const right = nearby.find((b) => sameRow(a, b) && b.bbox.x0 >= a.bbox.x1);
    const below = nearby.filter(
      (b) =>
        b.bbox.y0 >= a.bbox.y1 - h * 0.2 &&
        b.bbox.y0 < a.bbox.y1 + h * 2.6 &&
        Math.min(a.bbox.x1, b.bbox.x1) > Math.max(a.bbox.x0, b.bbox.x0),
    );
    const underneath = below[0];
    // Two aligned columns are evidence of a header row. Do not cross columns
    // when the next OCR line happens to be the value in the opposite column.
    const parallel =
      underneath &&
      spatial.some(
        (other) =>
          other !== a &&
          sameRow(other, a) &&
          spatial.some(
            (v) =>
              v !== underneath &&
              sameRow(v, underneath) &&
              v.bbox.x0 < other.bbox.x1 &&
              v.bbox.x1 > other.bbox.x0,
          ),
      );
    const semantic =
      a.meaning &&
      a.meaning.score >= 0.42 &&
      (a.meaning.kind === "heading" || a.meaning.kind === "location");
    const inTable = staff && mid(a) >= mid(staff) - h * 0.5;
    const primary =
      standard.test(a.text) || phone.test(a.text) || web.test(a.text);
    let value: Line | undefined;
    if (parallel) value = underneath;
    else if (marked || primary || semantic || inTable)
      value = right ?? underneath;
    else if (
      right &&
      right.bbox.x0 - a.bbox.x1 > h * 2 &&
      /\d/.test(right.text)
    )
      value = right;
    if (
      !value ||
      value === staff ||
      (!marked && !primary && /[@]|https?:\/\//i.test(value.text))
    )
      continue;
    pair(a.text, value.text, [a, value], !marked);
  }
  return { details, standardLines, rest: ordered.filter(free) };
}

export function recoverDetails(
  fields: Fields,
  details: Detail[],
  rest: Line[],
  source: string,
) {
  const emails = Array.from(new Set(source.match(emailPattern) ?? [])).filter(
    (email) => !details.some((d) => d.value.includes(email)),
  );
  if (emails.length) fields.email = emails[0];
  for (const value of emails.slice(1)) details.push({ label: "Email", value });
  const known = [
    fields.name,
    fields.title,
    fields.company,
    fields.address,
    fields.services,
    fields.website,
    ...emails,
    ...fields.phones.map((p) => p.value),
  ].filter(Boolean);
  for (const l of rest) {
    const value = l.text.trim();
    if (
      !value ||
      known.some(
        (s) =>
          value === s ||
          s.split("\n").includes(value) ||
          (s.length > 3 && value.includes(s)),
      ) ||
      details.some((d) => d.value === value) ||
      !/[\p{L}\d]/u.test(value)
    )
      continue;
    const m = l.meaning;
    const suggested =
      m && m.score >= 0.45 && m.margin >= 0.06
        ? {
            title: "Job title",
            company: "Organization",
            location: "Location",
            heading: "",
            other: "",
          }[m.kind]
        : "";
    details.push({ label: suggested, value, uncertain: true });
  }
  if (details.length) fields.details = details;
}
