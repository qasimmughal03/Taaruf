import { numberInfo, type Candidate } from "./domain";
export const sideLabels = {
  name: "Name",
  title: "Job title",
  company: "Company",
  email: "Email",
  website: "Website",
  address: "Address",
  services: "Services",
};
export const sideKeys = Object.keys(sideLabels) as (keyof typeof sideLabels)[];
export function combineSides(
  front: Candidate,
  back: Candidate,
  preferBack: Set<string>,
): Candidate {
  const fields = structuredClone(front.fields);
  for (const key of sideKeys) {
    const value = back.fields[key];
    if (
      value &&
      (preferBack.has(key) || (!fields[key] && !front.original[key]))
    )
      fields[key] = value;
  }
  const phoneKey = (p: (typeof fields.phones)[number]) =>
    (numberInfo(p.value, fields.country)?.number ?? p.value.trim()) +
    "#" +
    p.ext;
  const seen = new Set(
    [...front.original.phones, ...fields.phones].map(phoneKey),
  );
  for (const phone of back.fields.phones) {
    if (!seen.has(phoneKey(phone))) {
      fields.phones.push({ ...phone });
      seen.add(phoneKey(phone));
    }
  }
  for (const d of back.fields.details ?? []) {
    if (
      !fields.details?.some(
        (other) => other.label === d.label && other.value === d.value,
      )
    )
      (fields.details ??= []).push({ ...d, include: false });
  }
  return {
    ...front,
    fields,
    sides: { front, back },
    reviewed: false,
    selected: false,
    raw: [front.raw, back.raw].filter(Boolean).join("\n"),
    readings: [...(front.readings ?? []), ...(back.readings ?? [])],
    glare: front.glare || back.glare,
    softFocus: front.softFocus || back.softFocus,
    employeeNumber: preferBack.has("employeeNumber")
      ? back.employeeNumber
      : front.employeeNumber || front.initialEmployeeNumber
        ? front.employeeNumber
        : (back.employeeNumber ?? front.employeeNumber),
  };
}
