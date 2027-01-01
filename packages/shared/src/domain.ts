import {
  parsePhoneNumberFromString,
  type CountryCode,
} from "libphonenumber-js/max";
export type Phone = {
  label: "Mobile" | "Work" | "Fax" | "Other";
  value: string;
  ext: string;
};
export type Detail = {
  label: string;
  value: string;
  include?: boolean;
  uncertain?: boolean;
};
export type Fields = {
  details?: Detail[];
  name: string;
  title: string;
  company: string;
  email: string;
  website: string;
  address: string;
  services: string;
  country: CountryCode;
  phones: Phone[];
};
export type Box = {
  x: number;
  y: number;
  w: number;
  h: number;
  corners?: [number, number][];
  suggestedSplit?: boolean;
};
export type Source = { photo: Blob; crop: Blob; box: Box; turn: number };
export type Candidate = {
  interpreted?: boolean;
  editedFields?: string[];
  softFocus?: boolean;
  glare?: boolean;
  readings?: { value: string; score: number }[];
  sides?: { front: Candidate; back: Candidate };
  engine?: "PP-OCRv6 Tiny" | "Tesseract";
  // Review only, deliberately outside shareable and remembered Fields.
  employeeNumber?: string;
  initialEmployeeNumber?: string;
  confidence?: number;
  measurement?: import("./diagnostics").Measurement;
  id: string;
  source?: Source;
  original: Fields;
  fields: Fields;
  reviewed: boolean;
  selected: boolean;
  warnings: string[];
  raw: string;
};
export const blank = (): Fields => ({
  name: "",
  title: "",
  company: "",
  email: "",
  website: "",
  address: "",
  services: "",
  country: "PK",
  phones: [],
});
export function numberInfo(value: string, country: CountryCode) {
  const input = value.trim().replace(/^00/, "+");
  if (!/^\+?[\d ().-]+$/.test(input)) return;
  const parsed = parsePhoneNumberFromString(input, {
    defaultCountry: country,
    extract: false,
  });
  if (parsed?.isValid()) return parsed;
}
// These are review triggers, not calibrated probabilities of a wrong digit.
export function phoneChecks(card: Candidate) {
  const { fields: f } = card;
  const mixed = f.phones.some((p) => {
    const country = numberInfo(p.value, f.country)?.country;
    return country && country !== f.country;
  });
  return f.phones.flatMap((p, i) => {
    const n = numberInfo(p.value, f.country);
    if (!n) return [];
    const reasons = [];
    const digits = p.value.replace(/\D/g, "");
    const bareLocal = f.country === "PK" && !digits.startsWith("0");
    if ((mixed || bareLocal) && !/^(?:\+|00)/.test(p.value.trim()))
      reasons.push("check the local region (" + f.country + ")");
    const type = n.getType();
    if (
      !type ||
      type === "FIXED_LINE_OR_MOBILE" ||
      (type !== "MOBILE" && p.label === "Mobile")
    )
      reasons.push("verify the phone type");
    const fromScan = [card.original, card.sides?.back.original].some(
      (original) => original?.phones.some((phone) => phone.value === p.value),
    );
    if (
      fromScan &&
      (card.softFocus ||
        card.glare ||
        (card.confidence ?? 100) < 55 ||
        card.readings?.some(
          (reading) => reading.value === p.value && reading.score < 95,
        ))
    )
      reasons.push("compare every digit with the photo");
    return reasons.length
      ? ["Phone " + (i + 1) + " · " + reasons.join(" and ")]
      : [];
  });
}

export function duplicate(a: Fields, b: Fields) {
  if (a.email && a.email.toLowerCase() === b.email.toLowerCase()) return true;
  return a.phones.some((p) => {
    const n = numberInfo(p.value, a.country);
    return (
      !!n &&
      b.phones.some(
        (q) =>
          n.number === numberInfo(q.value, b.country)?.number &&
          ((p.label === "Mobile" && q.label === "Mobile") ||
            (!!a.name && a.name.toLowerCase() === b.name.toLowerCase())),
      )
    );
  });
}
export function extract(text: string) {
  const f = blank();
  const unknown: { text: string; index: number }[] = [];
  let titleAt = -1;
  let identifierNext = false;
  const lines = text
    .split(/\r?\n/)
    .map((x) => x.trim())
    .filter(Boolean);
  for (const [index, line] of lines.entries()) {
    const identifier = line.match(
      /^(?:(?:employee|staff|emp\.?|card|personnel)\s*(?:id|no|number|code)|id(?:\s*(?:no|number|code))?|cnic|nic|dob|date of birth|valid (?:through|until|till)|expiry(?: date)?|date of (?:issue|joining|expiry)|blood group)\b[. :#-]*(.*)$/i,
    );
    const afterId = identifierNext;
    identifierNext = !!identifier && !identifier[1];
    if (identifier || (afterId && /^[\d\s./-]+$/.test(line))) continue;
    if (
      /^(?:department|dept|designation|job title|full name|employee name|name|staff card|identity card|employee card|location|branch|office)[. :]*$/i.test(
        line,
      )
    )
      continue;
    const explicit = line.match(
      /^(name|full name|employee name|company|title|designation|job title|address|services)\s*[:–-]\s*(.+)/i,
    );
    if (explicit) {
      const label = explicit[1].toLowerCase();
      if (label.endsWith("name")) f.name = explicit[2];
      else if (label.endsWith("title") || label === "designation") {
        f.title = explicit[2];
        titleAt = index;
      } else f[label as "company" | "address" | "services"] = explicit[2];
      continue;
    }
    const email = line.match(/[\w.+-]+@[\w.-]+\.[a-z]{2,}/i);
    if (email) f.email = email[0];
    const site = line
      .replace(email?.[0] ?? "", "")
      .match(
        /(?:https?:\/\/|www\.)[^\s]+|\b[\w-]+\.(?:com|pk|org|net|co|biz|io|test)(?:\/\S*)?/i,
      );
    if (site) f.website = site[0];
    const matches = [
      ...line
        .replace(email?.[0] ?? "", "")
        .replace(site?.[0] ?? "", "")
        .matchAll(
          /(?:(fax|mobile|cell|mob|tel|phone|office|work|[mft])\b[. :-]*)?(\+?\(?\d[\d ().-]{5,}\d)(?:\s*(?:ext\.?|x)\s*[:.]?\s*(\d+))?/gi,
        ),
    ];
    for (const [, kind, value, ext] of matches) {
      const type = numberInfo(value, "PK")?.getType();
      const fax =
        kind?.toLowerCase().startsWith("f") ||
        (/\bfax\b/i.test(line) && (!kind || matches.length === 1));
      const label = fax
        ? "Fax"
        : /^(m|cell)/i.test(kind || "") || type === "MOBILE"
          ? "Mobile"
          : kind || type === "FIXED_LINE"
            ? "Work"
            : "Other";
      f.phones.push({ value, label, ext: ext || "" });
    }
    if (matches.length || email || site) continue;
    if (
      /\b(ltd|limited|pvt|inc|company|industries|trading|studio|enterprises|group|works|textiles|solutions|llc|technologies|systems|corporation|university|hospital|institute|bank|associates|foundation)\b/i.test(
        line,
      )
    )
      f.company = line;
    else if (
      /\b(manager|director|ceo|cto|cfo|coo|founder|engineer|designer|sales|officer|consultant|president|partner|owner|developer|analyst|executive|specialist|technician|architect|coordinator|supervisor|administrator|accountant|lead|intern|head of)\b/i.test(
        line,
      )
    ) {
      f.title = line;
      titleAt = index;
    } else if (
      /\b(street|block|road|avenue|karachi|lahore|islamabad)\b/i.test(line)
    )
      f.address = [f.address, line].filter(Boolean).join("\n");
    else if (/^[\p{L}\p{M} .'-]{3,}$/u.test(line) && line.includes(" "))
      unknown.push({ text: line, index });
  }
  if (!f.name) {
    const aboveTitle = unknown.find((item) => item.index === titleAt - 1);
    if (aboveTitle) f.name = aboveTitle.text;
    else if (unknown.length === 1) f.name = unknown[0].text;
  }
  return f;
}
export const textFields = [
  "name",
  "company",
  "title",
  "email",
  "address",
  "website",
  "services",
] as const;
export function textChecks(card: Candidate) {
  const readings = [
    ...(card.readings ?? []),
    ...(card.sides?.back.readings ?? []),
  ];
  return textFields.filter((key) => {
    const value = card.fields[key];
    return value && readings.some((r) => r.value === value && r.score < 85);
  });
}

export function safeSite(value: string) {
  if (!value || /[\s\\\p{Cc}\p{Cf}]|%(?:0[0-9a-f]|1[0-9a-f]|7f)/iu.test(value))
    return false;
  const address = value.replace(/^https?:\/\//i, "");
  const authority = address.split(/[/?#]/, 1)[0];
  if (!/^[^:@%]+(?::\d{1,5})?$/.test(authority)) return false;
  try {
    const url = new URL("https://" + address);
    const labels = url.hostname.split(".");
    return (
      labels.length >= 2 &&
      labels.every((label) =>
        /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/i.test(label),
      )
    );
  } catch {
    return false;
  }
}
export function problems(f: Fields) {
  return [
    f.details?.some((d) => d.include && (!d.label.trim() || !d.value.trim())) &&
      "Complete or uncheck the extra fields you want to include.",
    !f.name.trim() && "Enter a name or an approved display label.",
    f.phones.some(
      (p) => !numberInfo(p.value, f.country) || !/^\d*$/.test(p.ext),
    ) && "Fix or remove invalid numbers and extensions.",
    f.email &&
      (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.email) ||
        /[\p{Cc}\p{Cf}]/u.test(f.email)) &&
      "Check the email address.",
    f.website &&
      !safeSite(f.website) &&
      "Use a business website such as https://example.org.",
  ].filter(Boolean) as string[];
}
export function includedDetails(f: Fields) {
  return (f.details ?? [])
    .filter((d) => d.include === true)
    .map((d) => d.label.trim() + ": " + d.value.trim());
}
// Card IDs are scoped to this tab. LAN HTTP may lack randomUUID.
let nextCardId = 0;
export function candidate(
  fields: Fields,
  source?: Source,
  raw = "",
): Candidate {
  return {
    id: crypto.randomUUID?.() ?? `card-${++nextCardId}`,
    source,
    original: structuredClone(fields),
    fields,
    reviewed: false,
    selected: false,
    raw,
    warnings: [
      ...problems(fields),
      ...(source
        ? ["Check every digit, phone type and spelling against the photo."]
        : []),
    ],
  };
}
