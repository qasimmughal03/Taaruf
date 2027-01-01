import ICAL from "ical.js";
import { blank, safeSite, type Fields, type Phone } from "./domain";

export const maxContactBytes = 256 * 1024;

function text(value: unknown): string {
  return typeof value === "string"
    ? value.replace(/[\p{Cc}\u202a-\u202e\u2066-\u2069]+/gu, " ").trim()
    : "";
}
function parts(value: unknown) {
  return (Array.isArray(value) ? value : [value]).map(text);
}

// Only project contact fields. Never follow a URI or treat incoming notes,
// photos, group metadata or custom fields as approval to share them.
export function readContact(input: string): Fields {
  const source = input
    .replace(/^\uFEFF/, "")
    .trim()
    .replace(/\r\n?/g, "\n");
  if (
    source.length > maxContactBytes ||
    !/^BEGIN:VCARD\n/i.test(source) ||
    !/\nEND:VCARD$/i.test(source) ||
    (source.match(/^(?:BEGIN|END):/gim)?.length ?? 0) !== 2 ||
    /^.*;ENCODING=QUOTED-PRINTABLE/im.test(source)
  )
    throw Error("Choose one UTF-8 vCard 3.0 or 4.0.");
  const card = new ICAL.Component(ICAL.parse(source));
  if (!["3.0", "4.0"].includes(String(card.getFirstPropertyValue("version"))))
    throw Error("Unsupported version");
  const get = (key: string) => card.getFirstPropertyValue(key);
  const result = blank();
  result.name = text(get("fn"));
  if (!result.name) {
    const [family, given, middle, prefix, suffix] = parts(get("n"));
    result.name = [prefix, given, middle, family, suffix]
      .filter(Boolean)
      .join(" ");
  }
  result.company = parts(get("org"))[0] || "";
  result.title = text(get("title"));
  result.address = parts(get("adr")).filter(Boolean).join(", ");
  result.email = text(get("email"));
  const site = text(get("url"));
  if (safeSite(site)) result.website = site;
  for (const tel of card.getAllProperties("tel")) {
    const types = String(tel.getParameter("type") ?? "")
      .toLowerCase()
      .split(",");
    const label: Phone["label"] = types.includes("fax")
      ? "Fax"
      : types.includes("cell")
        ? "Mobile"
        : types.includes("work")
          ? "Work"
          : "Other";
    const raw = text(tel.getFirstValue()).replace(/^tel:/i, "");
    const match = raw.match(/(?:;ext=|;\s*|\s+(?:ext\.?|x)\s*)(\d+)$/i);
    const value = match ? raw.slice(0, match.index).trim() : raw;
    const ext = match?.[1] ?? String(tel.getParameter("x-taaruf-ext") ?? "");
    if (value) result.phones.push({ value, ext, label });
  }
  if (
    result.phones.length > 24 ||
    (!result.name && !result.company && !result.email && !result.phones.length)
  )
    throw Error("Missing contact");
  return result;
}
