import { build, preview } from "vite";
import { createCanvas } from "@napi-rs/canvas";
import { chromium } from "@playwright/test";
import {
  writeFileSync,
  copyFileSync,
  cpSync,
  readFileSync,
  existsSync,
} from "node:fs";
import { createHash } from "node:crypto";
import digests from "../models/digests.json" with { type: "json" };
const out = "output/compare";
await build({
  worker: { format: "es" },
  configFile: false,
  logLevel: "error",
  publicDir: false,
  build: {
    outDir: out,
    rollupOptions: {
      input: "tests/compare.ts",
      output: { entryFileNames: "entry.js" },
    },
  },
});
writeFileSync(
  out + "/index.html",
  '<script type="module" src="/entry.js"></script>',
);
cpSync("public/ocr", out + "/ocr", { recursive: true });
// Only this explicit comparison downloads extra variants. The app has no external model requests.
for (const [file, sha] of Object.entries(digests)) {
  const local = file.includes("_tiny_")
    ? "models/" + file
    : "output/models/" + file;
  const url =
    "https://paddle-model-ecology.bj.bcebos.com/paddlex/official_inference_model/paddle3.0.0/" +
    file.replace(".tar", "_onnx_infer.tar");
  const bytes = existsSync(local)
    ? readFileSync(local)
    : Buffer.from(await (await globalThis.fetch(url)).arrayBuffer());
  if (createHash("sha256").update(bytes).digest("hex") !== sha)
    throw Error("Unexpected model bytes for " + file);
  writeFileSync(out + "/ocr/" + file, bytes);
}
for (const ext of ["mjs", "wasm"])
  copyFileSync(
    "node_modules/onnxruntime-web/dist/ort-wasm-simd-threaded.jsep." + ext,
    out + "/ocr/ort-wasm-simd-threaded.jsep." + ext,
  );
const truth = [];
for (const badge of [true, false])
  for (let i = 0; i < 6; i++) {
    const c = createCanvas(badge ? 788 : 1400, badge ? 1400 : 788),
      g = c.getContext("2d");
    const name = [
        "Eva Snow",
        "Asha Reed",
        "Marco Moss",
        "Nora Fern",
        "Ruby Star",
        "Zayn Blue",
      ][i],
      title = [
        "Product Manager",
        "Software Developer",
        "Senior Analyst",
        "Sales Executive",
        "Design Lead",
        "Project Engineer",
      ][i];
    const file = (badge ? "badge" : "visit") + i + ".jpg";
    g.fillStyle = i === 4 ? "#12396e" : "#f6f7fa";
    g.fillRect(0, 0, c.width, c.height);
    g.translate(c.width / 2, c.height / 2);
    g.rotate([0, -0.065, 0.12, 0, 0.025, -0.032][i]);
    g.translate(-c.width / 2, -c.height / 2);
    if (i === 3) g.filter = "blur(2.2px)";
    const ink = i === 4 ? "#fff" : "#11274b";
    function line(text, x, y, size, align = "left", weight = "") {
      g.fillStyle = ink;
      g.font = weight + " " + size + "px " + (i === 5 ? "Georgia" : "Arial");
      g.textAlign = align;
      g.fillText(text, x, y);
    }
    if (badge) {
      g.fillStyle = "#5f8fba";
      g.fillRect(0, 0, 788, 236);
      g.fillStyle = "#a4bbd1";
      g.fillRect(220, 285, 348, 480);
      line(name, 394, 900, 45, "center", "bold");
      line(title, 394, 960, 34, "center");
      const employeeNumber = [
        "00286",
        "84073",
        "71598",
        "03926",
        "47803",
        "30874",
      ][i];
      line(
        ["Employee ID", "Staff No.", "Employee Number"][i % 3],
        87,
        1090,
        31,
      );
      line(employeeNumber, 87, 1150, 34);
      line("Office", 520, 1090, 31);
      line("Harbor", 520, 1150, 34);
      line("2026", 394, 1270, 30, "center");
      truth.push({ file, name, title, employeeNumber });
    } else {
      const email = name.split(" ")[0].toLowerCase() + "@example.org",
        digits = "300" + (1000300 + 73613 * i);
      line("Winter Technologies", 85, 115, 50, "left", "bold");
      line(name, 85, 286, 55, "left", "bold");
      line(title, 85, 355, 39);
      line(
        "Mobile: +92 " + digits.slice(0, 3) + " " + digits.slice(3),
        85,
        566,
        37,
      );
      line(email, 85, 640, 37);
      truth.push({ file, name, title, email, phones: ["+92" + digits] });
    }
    writeFileSync(out + "/" + file, c.toBuffer("image/jpeg", 83));
  }
const server = await preview({
  configFile: false,
  build: { outDir: out },
  preview: { host: "127.0.0.1", port: 4299, strictPort: true },
});
const b = await chromium.launch();
let failures = 0;
try {
  for (const model of [
    "PP-OCRv6_tiny",
    "Tesseract",
    "PP-OCRv6_small",
    "PP-OCRv5_mobile",
  ]) {
    const page = await b.newPage();
    page.on("pageerror", (e) =>
      console.log("page error", e.message.slice(0, 200)),
    );
    page.on("response", (r) => {
      if (!r.ok()) console.log(r.status(), r.url().slice(0, 110));
    });
    await page.route("**/*", (r) =>
      r.request().url().startsWith("http://127.0.0.1:4299/")
        ? r.continue()
        : r.abort(),
    );
    try {
      await page.goto("http://127.0.0.1:4299/");
      const report = await page.evaluate(
        ([model, files]) => globalThis.compare(model, files),
        [model, truth.map((t) => t.file)],
      );
      const scores = {};
      for (const k of ["name", "title", "employeeNumber", "phones", "email"]) {
        const inds = truth
          .map((t, i) => (k in t ? i : -1))
          .filter((i) => i >= 0);
        scores[k] =
          inds.filter(
            (i) =>
              JSON.stringify(report.results[i][k]) ===
              JSON.stringify(truth[i][k]),
          ).length +
          "/" +
          inds.length;
      }
      console.log(
        model,
        report.load,
        Math.round(report.results.reduce((t, r) => t + r.ms, 0) / truth.length),
        JSON.stringify(scores),
      );
      writeFileSync(
        out + "/" + model + ".json",
        JSON.stringify({ report, scores, truth }, null, 2),
      );
    } catch (e) {
      console.log(model, e.message.slice(0, 400));
      failures++;
    } finally {
      await page.close();
    }
  }
} finally {
  await b.close();
  await server.close();
}
if (failures) process.exitCode = 1;
