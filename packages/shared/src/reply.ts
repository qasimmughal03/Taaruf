import { numberInfo, type Candidate } from "./domain";
export function mobiles(c: Candidate) {
  if (!c.reviewed) return [];
  return [
    ...new Set(
      c.fields.phones.flatMap((p) => {
        const n = numberInfo(p.value, c.fields.country);
        return p.label === "Mobile" &&
          n &&
          ["MOBILE", "FIXED_LINE_OR_MOBILE"].includes(n.getType() || "") &&
          /^\+[1-9]\d{6,14}$/.test(n.number)
          ? [String(n.number)]
          : [];
      }),
    ),
  ];
}
export function link(c: Candidate, index: number, text: string) {
  const mobile = mobiles(c)[index];
  return mobile && text.trim()
    ? "https://wa.me/" + mobile.slice(1) + "?text=" + encodeURIComponent(text)
    : "";
}
