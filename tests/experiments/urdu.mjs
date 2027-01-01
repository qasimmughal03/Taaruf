// Isolated recognition comparison, no production assets or card uploads.
// Run after scan-coverage.spec.ts. --fetch only downloads pinned model data.
import { createCanvas } from "@napi-rs/canvas";
import { fileURLToPath } from "node:url";
import { createHash } from "node:crypto";
import { existsSync, readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { createWorker, OEM, PSM } from "tesseract.js";
import assert from "node:assert/strict";

const samples = [
  ["english", "Amber Birch", "Cedar Works", "Sales Manager"],
  ["urdu", "نور احمد", "روشن مرکز", "سیلز مینیجر"],
  ["mixed", "نور احمد", "Cedar Works", "Sales Manager"],
];
// Separate synthetic transfer set. Vary typography, placement and digits
// independently of the three browser samples and frozen accuracy fixtures.
const extra = [
  ["زین علی", "گل مرکز", "استاد", "0300 9248410"],
  ["سارہ خان", "Birch Studio", "Designer", "0311 9248421"],
  ["علی رضا", "نیا سفر", "وکیل", "0322 9248432"],
  ["مریم نور", "River Labs", "Engineer", "0333 9248443"],
  ["حسن عمر", "ستارہ گروپ", "منیجر", "0344 9248454"],
  ["عائشہ گل", "Fern Works", "Director", "0300 9248465"],
];
const extended = process.argv.includes("--extended");
if (extended) {
  extra.forEach(([name, company, title, phone], i) => {
    const canvas = createCanvas(1056, 600),
      g = canvas.getContext("2d");
    g.fillStyle = i % 3 === 1 ? "#f4f1e8" : "#fff";
    g.fillRect(0, 0, 1056, 600);
    g.fillStyle = "#13294b";
    if (i % 3 === 2) g.rotate(0.021);
    const order =
      i % 3 === 1
        ? [company, name, title, phone]
        : [name, title, company, phone];
    order.forEach((line, j) => {
      const rtl = /\p{Script=Arabic}/u.test(line);
      g.font =
        (line === name ? "bold 60px " : "46px ") +
        (i % 3 === 0 ? "Arial" : "Tahoma");
      g.direction = rtl ? "rtl" : "ltr";
      g.textAlign = i % 3 === 0 ? "center" : rtl ? "right" : "left";
      g.fillText(line, i % 3 === 0 ? 528 : rtl ? 970 : 80, 110 + 119 * j);
    });
    const script = "transfer-" + i;
    writeFileSync(
      "output/" + script + "-sample.png",
      canvas.toBuffer("image/png"),
    );
    samples.push([script, name, company, title, phone]);
  });
}
// Only transliterate literal digit shapes. A misplaced or absent digit fails.
const ascii = (s) =>
  s.replace(/[۰-۹٠-٩]/gu, (c) => String(c.charCodeAt(0) % 16));
const models = [
  [
    "fast",
    "88169441a5a6de8aa40939d709b3db1ab4270774",
    "62e8250ce2a994106e313a82e26a516a39e2cf159d0ce3c5b5008387fd0d555f",
  ],
  [
    "best",
    "62367fe704461011109aafb29855b0ebb74b6f3d",
    "65af3f6e50a3c3df15d7b405aab5d467e53433207745c8f5be5b8ff1a58a67c8",
  ],
];
const results = [];
for (const [variant, commit, digest] of models) {
  const dir = "output/language-" + variant;
  mkdirSync(dir, { recursive: true });
  const path = dir + "/urd.traineddata";
  if (!existsSync(path) && process.argv.includes("--fetch")) {
    const url =
      "https://raw.githubusercontent.com/tesseract-ocr/tessdata_" +
      variant +
      "/" +
      commit +
      "/urd.traineddata";
    const response = await globalThis.fetch(url);
    assert(response.ok);
    const bytes = Buffer.from(await response.arrayBuffer());
    assert.equal(createHash("sha256").update(bytes).digest("hex"), digest);
    writeFileSync(path, bytes);
  }
  const model = readFileSync(path);
  assert.equal(createHash("sha256").update(model).digest("hex"), digest);
  writeFileSync(
    dir + "/eng.traineddata",
    gunzipSync(readFileSync("apps/web/dist/ocr/eng.traineddata.gz")),
  );
  const passes = ["urd", "urd+eng"];
  // Run the bundled English control once. Neither Urdu variant changes it.
  if (extended && variant === "fast") passes.push("eng");
  for (const languages of passes) {
    const reader = await createWorker(languages, OEM.LSTM_ONLY, {
      workerPath: fileURLToPath(
        new URL("./scalar-worker.mjs", import.meta.url),
      ),
      langPath: dir,
      gzip: false,
      cacheMethod: "none",
    });
    try {
      await reader.setParameters({ tessedit_pageseg_mode: PSM.SINGLE_BLOCK });
      for (const [
        script,
        name,
        company,
        title,
        phone = "0300 9248468",
      ] of samples) {
        const start = performance.now();
        const { data } = await reader.recognize(
          readFileSync("output/" + script + "-sample.png"),
        );
        const lines = data.text
          .normalize("NFC")
          .replace(/\p{Cf}/gu, "")
          .split(/\r?\n/)
          .map((l) => l.trim());
        const target = phone.replace(/\s/g, "");
        const compact = lines.map((l) => l.replace(/\s/g, ""));
        const row = {
          variant: languages === "eng" ? "control" : variant,
          languages,
          script,
          addedUrduBytes: languages === "eng" ? 0 : model.length,
          name: lines.includes(name),
          company: lines.includes(company),
          title: lines.includes(title),
          phone: compact.includes(target),
          transliteratedPhone: compact.map(ascii).includes(target),
          fullDigitSequence: lines.some(
            (l) => ascii(l).replace(/\D/g, "") === target,
          ),
          ms: Math.round(performance.now() - start),
        };
        console.log(JSON.stringify(row));
        results.push(row);
      }
    } finally {
      await reader.terminate();
    }
  }
}
assert.equal(
  results.length,
  samples.length * (models.length * 2 + Number(extended)),
);
writeFileSync("output/urdu-prototype.json", JSON.stringify(results, null, 2));
