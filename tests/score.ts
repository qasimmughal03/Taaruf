import type { Box } from "@taaruf/shared/domain";
export type RecordData = {
  box: Box;
  phones: string[];
  email: string;
  name: string;
  company: string;
  warned?: boolean;
};
function overlap(a: Box, b: Box) {
  const w = Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x));
  const h = Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y));
  return (w * h) / (a.w * a.h + b.w * b.h - w * h);
}
export function score(truth: RecordData[], pred: RecordData[]) {
  const used = new Set<number>();
  const r = {
    cards: truth.length,
    outputs: pred.length,
    matched: 0,
    missing: truth.length,
    duplicates: 0,
    phones: 0,
    totalPhones: truth.flatMap((c) => c.phones).length,
    emails: 0,
    reportedPhones: 0,
    wrong: 0,
    unwarned: 0,
    leaked: 0,
    names: 0,
    companies: 0,
  };
  for (const p of pred) {
    const ranked = truth
      .map((t, i) => ({ i, value: overlap(t.box, p.box) }))
      .filter((m) => m.value >= 0.5)
      .sort((a, b) => b.value - a.value);
    const match = ranked.find((m) => !used.has(m.i));
    const t = match && truth[match.i];
    if (match && t) {
      used.add(match.i);
      r.matched++;
      r.missing--;
      r.emails += Number(t.email === p.email);
      r.names += Number(t.name === p.name);
      r.companies += Number(t.company === p.company);
    } else if (ranked.length) r.duplicates++;
    const left = [...(t?.phones || [])];
    for (const n of p.phones) {
      r.reportedPhones++;
      const i = left.indexOf(n);
      if (i < 0) {
        r.wrong++;
        if (!p.warned) r.unwarned++;
      } else {
        r.phones++;
        left.splice(i, 1);
      }
    }
    if (
      truth.some(
        (other) =>
          other !== t &&
          (p.phones.some(
            (n) => other.phones.includes(n) && !t?.phones.includes(n),
          ) ||
            (["name", "company", "email"] as const).some(
              (k) => p[k] === other[k] && t?.[k] !== p[k],
            )),
      )
    )
      r.leaked++;
  }
  return r;
}
