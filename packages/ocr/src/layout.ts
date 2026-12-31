import { extract, numberInfo, type Fields } from "@taaruf/shared/domain";

import { pairLines, recoverDetails, type Line } from "./discover";

const staffLabel =
  /^(?:(?:employee|staff|emp\.?|personnel|badge)\s*(?:[il1]\.?\s*d\.?|no\.?|number|code|#)|id\s*(?:no\.?|number|code|#))(?=\s|[:.#-]|$)[. :#-]*/i;
const badgeHeader = /^(?:staff|employee|identity|id) card$/i;
const code = /^(?=[a-z\d./-]*\d)[a-z\d][a-z\d./-]{1,23}$/i;
const year = /^(?:19|20)\d\d$/;
const clean = (line: Line) => line.text.trim();

function employeeNumber(lines: Line[], label?: Line) {
  if (!label) return "";
  const inline = clean(label).replace(staffLabel, "").trim();
  if (code.test(inline)) return inline;
  const { x0, y0, x1, y1 } = label.bbox;
  const h = Math.max(y1 - y0, 1);
  const matches = lines.filter((line) => {
    if (line === label || !code.test(clean(line)) || year.test(clean(line)))
      return false;
    const b = line.bbox;
    const below =
      b.y0 >= y1 - h * 0.25 && b.y0 <= y1 + h * 2.5 && b.x0 < x1 && b.x1 > x0;
    const right =
      Math.abs(b.y0 - y0) < h * 0.65 && b.x0 >= x1 && b.x0 - x1 < h * 5;
    return below || right;
  });
  return matches.length === 1 ? clean(matches[0]) : "";
}

// A badge can have a logo, a portrait and two columns below the name.
// Use only nearby, aligned lines as a pair. Leave ambiguous values for review.
function aligned(l: Line, other: Line) {
  const a = l.bbox,
    b = other.bbox;
  const h = Math.max(1, a.y1 - a.y0, b.y1 - b.y0);
  return (
    Math.abs(a.x0 - b.x0) <= h || Math.abs((a.x0 + a.x1 - b.x0 - b.x1) / 2) <= h
  );
}
function badgeIdentity(lines: Line[], fields: Fields, standardLines: string[]) {
  const above = lines.slice().sort((a, b) => a.bbox.y0 - b.bbox.y0);
  const explicitName = standardLines.some((s) =>
    /^(?:(?:full|employee) )?name:/i.test(s),
  );
  for (let i = above.length - 1; i > 0; i--) {
    const role = above[i];
    const name = above.slice(0, i).findLast((l) => aligned(l, role));
    if (!name) continue;
    const a = name.bbox,
      b = role.bbox;
    const h = Math.max(1, a.y1 - a.y0, b.y1 - b.y0);
    if (b.y0 < a.y1 - h * 0.2 || b.y0 - a.y1 > h * 2.5) continue;
    const n = clean(name),
      t = clean(role);
    if (
      !/^[\p{L}\p{M}.'’ -]{3,70}$/u.test(n) ||
      !n.includes(" ") ||
      !/^[\p{L}\p{M} .,&()/’-]{3,80}$/u.test(t) ||
      n === fields.company ||
      t === fields.company
    )
      continue;
    if (fields.title && t !== fields.title) continue;
    if (
      /^(?:name|company|department|branch|designation|location|staff|employee|id|date|valid|expiry|blood)\b/i.test(
        t,
      )
    )
      continue;
    // Reading order alone can place an unrelated two-word caption immediately
    // before the title. Prefer the aligned name without replacing a printed label.
    const inMargin = above.some(
      (l) => l.text === fields.name && !aligned(l, role),
    );
    if (!explicitName && (!fields.name || fields.name === t || inMargin))
      fields.name = n;
    if (fields.name === n) {
      fields.title ||= t;
      // A single aligned masthead above a complete identity can supply the
      // organization. Competing captions and marginal text stay editable.
      const headings = above.filter(
        (l) => l.bbox.y1 <= a.y0 && aligned(l, name),
      );
      if (!fields.company && headings.length === 1) {
        const heading = headings[0];
        if (
          /^[\p{L}\p{M} .&'’()-]{3,80}$/u.test(heading.text) &&
          heading.text.includes(" ") &&
          heading.text !== t &&
          heading.text !== n &&
          !(
            heading.meaning &&
            heading.meaning.score >= 0.43 &&
            heading.meaning.margin >= 0.065 &&
            ["heading", "location", "title"].includes(heading.meaning.kind)
          ) &&
          !fields.address.includes(heading.text)
        )
          fields.company = heading.text;
      }
    }
    return;
  }
}

// Join fragments across a small same-row gap only when the result is a
// complete contact value. Preserve the original OCR separately for review.
function rejoin(lines: Line[]) {
  const ordered = lines.slice().sort((a, b) => a.bbox.x0 - b.bbox.x0);
  const consumed = new Set<Line>();
  const joined = new Map<Line, Line>();
  for (let i = 0; i < Math.min(ordered.length, 96); i++) {
    const l = ordered[i],
      a = l.bbox,
      h = Math.max(a.y1 - a.y0, 1);
    if (consumed.has(l)) continue;
    const r = ordered
      .slice(i + 1, 96)
      .find(
        (o) =>
          !consumed.has(o) &&
          Math.abs(o.bbox.y0 - a.y0) < h * 0.45 &&
          o.bbox.x0 >= a.x1 - h * 0.12 &&
          o.bbox.x0 - a.x1 < h * 1.3,
      );
    if (!r) continue;
    let text = "";
    const mobile = l.text.match(
      /^(?:tel|mobile|phone|cell|fax|work|office|mob)[.: ]+(\+?[\d(][\d ().-]*)$/i,
    );
    if (
      mobile &&
      !numberInfo(mobile[1], "PK") &&
      /^[\d ()-]+$/.test(r.text) &&
      numberInfo(mobile[1] + " " + r.text, "PK")
    )
      text = l.text + " " + r.text;
    else if (
      /^(?:(?:email|e-mail)[: ]+)?[\w.+-]+@(?:[\w-]+\.)?$/i.test(l.text) &&
      /^[\w.-]+$/.test(r.text) &&
      /@[\w.-]+\.[a-z]{2,}$/i.test(l.text + r.text)
    )
      text = l.text + r.text;
    if (text) {
      consumed.add(r);
      joined.set(l, {
        text,
        confidence: Math.min(l.confidence, r.confidence),
        bbox: { ...a, x1: r.bbox.x1, y1: Math.max(a.y1, r.bbox.y1) },
      });
    }
  }
  return lines.filter((l) => !consumed.has(l)).map((l) => joined.get(l) ?? l);
}

export function readLayout(
  text: string,
  confidence: number,
  lines: Line[],
  forceBadge = false,
) {
  if (!lines.length)
    lines = text.split(/\r?\n/).map((text, i) => ({
      text,
      confidence,
      bbox: { x0: 0, y0: i * 30, x1: 100, y1: i * 30 + 20 },
    }));
  lines = lines.map((l) => ({ ...l, text: clean(l) })).filter((l) => l.text);
  lines = rejoin(lines);
  const reliable = lines.filter((l) => l.confidence >= 65);
  const label = lines.find((l) => staffLabel.test(clean(l)));
  const badge =
    forceBadge || !!label || lines.some((l) => badgeHeader.test(clean(l)));
  const number = badge ? employeeNumber(reliable, label) : undefined;
  const { details, standardLines, rest } = pairLines(
    lines.filter((l) => !badgeHeader.test(l.text)),
    label,
    number,
  );
  const identity = rest.filter((l) => l.confidence >= 65 && !/\d/.test(l.text));
  const above = identity.filter((l) => !label || l.bbox.y1 <= label.bbox.y0);
  const header = above.length >= 2 ? above : identity;
  // Unlabelled local fragments cannot be dialed safely. Keep them available
  // in the unassigned details instead of creating a blocking invalid phone.
  const content = badge
    ? header
    : rest.filter((l) => !/^\d{7,8}$/.test(l.text));
  const role = content.find(
    (l) =>
      l.meaning?.kind === "title" &&
      l.meaning.score >= 0.43 &&
      l.meaning.margin >= 0.065 &&
      l.confidence >= 65 &&
      !/[\d@]/.test(l.text),
  );
  const organization = content.find(
    (l) =>
      l.meaning?.kind === "company" &&
      l.meaning.score >= 0.51 &&
      l.meaning.margin >= 0.09 &&
      l.confidence >= 65 &&
      !/[\d@]/.test(l.text),
  );
  function contactText(group: Line[]) {
    return [
      ...group.map((l) =>
        l === role
          ? "Title: " + l.text
          : l === organization
            ? "Company: " + l.text
            : l.text,
      ),
      ...standardLines,
    ].join("\n");
  }
  const fields = extract(contactText(content));
  if (badge) badgeIdentity(header, fields, standardLines);
  if (confidence < 55 && !badge) {
    const clear = extract(
      contactText(content.filter((l) => l.confidence >= 65)),
    );
    for (const k of ["name", "title", "company", "address"] as const)
      fields[k] = clear[k];
  }
  recoverDetails(fields, details, rest, text);
  const readings = [
    fields.name,
    fields.title,
    fields.company,
    fields.email,
    fields.website,
    fields.address,
    number,
    ...fields.phones.map((p) => p.value),
  ].flatMap((value) => {
    if (!value) return [];
    const matches = lines.filter((l) => l.text.includes(value));
    if (!matches.length) return [];
    return [
      {
        value,
        score: Math.max(
          0,
          Math.min(100, ...matches.map((l) => Math.round(l.confidence))),
        ),
      },
    ];
  });
  return { fields, employeeNumber: number, readings };
}
