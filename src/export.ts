import {
  numberInfo,
  problems,
  includedDetails,
  type Candidate,
} from "./domain";
const escape = (s: string) =>
  s
    .replace(/\\/g, "\\\\")
    .replace(/\r\n?|\n/g, "\\n")
    .replace(/[,;]/g, "\\$&")
    .replace(/\p{Cc}/gu, "");
function fold(line: string) {
  let n = 0,
    out = "";
  const encoder = new TextEncoder();
  for (const char of line) {
    const size = encoder.encode(char).length;
    if (n + size > 75) {
      out += "\r\n ";
      n = 1;
    }
    out += char;
    n += size;
  }
  return out + "\r\n";
}
export function vcards(cards: Candidate[]) {
  const selected = cards.filter((c) => c.selected);
  if (!selected.length) throw Error("Select a card");
  return selected
    .map(({ reviewed, fields: f }) => {
      if (!reviewed || problems(f).length) throw Error("Review required");
      const notes = [f.services, ...includedDetails(f)]
        .filter(Boolean)
        .join("\n");
      return [
        "BEGIN:VCARD",
        "VERSION:3.0",
        "FN:" + escape(f.name),
        "N:" + escape(f.name) + ";;;;",
        f.company && "ORG:" + escape(f.company),
        f.title && "TITLE:" + escape(f.title),
        ...f.phones.map(
          (p) =>
            "TEL;TYPE=" +
            {
              Fax: "WORK,FAX",
              Work: "WORK,VOICE",
              Mobile: "CELL",
              Other: "VOICE",
            }[p.label] +
            ":" +
            numberInfo(p.value, f.country)!.number +
            (p.ext ? " ext. " + p.ext : ""),
        ),
        f.email && "EMAIL;TYPE=INTERNET:" + escape(f.email),
        f.website &&
          "URL:" +
            (/^https?:\/\//i.test(f.website)
              ? f.website
              : "https://" + f.website),
        f.address && "ADR;TYPE=WORK:;;" + escape(f.address) + ";;;;",
        notes && "NOTE:" + escape(notes),
        "END:VCARD",
      ]
        .filter(Boolean)
        .map(fold)
        .join("");
    })
    .join("");
}
export const contactFile = (cards: Candidate[]) =>
  new File([vcards(cards)], "contacts.vcf", {
    type: "text/vcard;charset=utf-8",
  });
export function download(cards: Candidate[]) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(contactFile(cards));
  a.download = "contacts.vcf";
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1500);
}
