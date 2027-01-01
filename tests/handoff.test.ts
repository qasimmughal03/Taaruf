import { mkdirSync, writeFileSync } from "node:fs";
import { it, expect } from "vitest";
import ICAL from "ical.js";
import { blank, candidate } from "@taaruf/shared/domain";
import { introduction } from "@taaruf/shared/profile";
import { vcards } from "@taaruf/shared/export";

// Synthetic import fixtures. No address book, device, transport or messaging API.
it("builds separate, independently readable contact sets and a recipient introduction", () => {
  const dir = "output/handoff";
  mkdirSync(dir, { recursive: true });
  for (const count of [10, 9]) {
    const cards = Array.from({ length: 10 }, (_, i) => {
      const id = String(100 + count * 10 + i);
      const fields = {
        ...blank(),
        name: "Test " + (i === 0 ? "نور " : "") + "Cedar " + id,
        title: "Sales Manager",
        company: "Cedar Works",
        email: "cedar" + id + "@example.org",
        phones: [
          {
            label: "Mobile" as const,
            value: "+923000000" + id.padStart(3, "0"),
            ext: "",
          },
          {
            label: "Work" as const,
            value: "+922130000" + id.padStart(3, "0"),
            ext: "42",
          },
        ],
        details: [{ label: "Private", value: "EXCLUDED" }],
      };
      return {
        ...candidate(fields),
        reviewed: true,
        selected: count === 10 || i !== 1,
      };
    });
    const data = vcards(cards);
    const approved = cards.filter((c) => c.selected).map((c) => c.fields);
    const records = data.match(/BEGIN:VCARD[\s\S]+?END:VCARD/g) ?? [];
    expect(records).toHaveLength(count);
    expect(
      records.map((r) =>
        new ICAL.Component(ICAL.parse(r)).getFirstPropertyValue("fn"),
      ),
    ).toEqual(approved.map((f) => f.name));
    expect(data).not.toContain("EXCLUDED");
    writeFileSync(dir + "/Corrected" + count + ".vcf", data);
    if (count === 10) {
      writeFileSync(dir + "/ImportMe.vcf", records[0] + "\r\n");
      const text = introduction({ ...approved[0], name: "Cedar Example" });
      expect(text).not.toContain("EXCLUDED");
      expect(text).toContain("Cedar Works");
      writeFileSync(dir + "/introduction.txt", text);
    }
  }
});
