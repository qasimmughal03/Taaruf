import { copyFileSync, mkdirSync, readdirSync } from "node:fs";
import { defineConfig } from "vitest/config";
import { diagnostics } from "./diagnostic-preview.ts";
mkdirSync("public/ocr", { recursive: true });
for (const file of ["minilm.onnx", "tokenizer.json", "tokenizer_config.json"])
  copyFileSync("models/" + file, "public/ocr/" + file);
copyFileSync("models/LICENSE", "public/ocr/MiniLM-LICENSE.txt");
copyFileSync("models/LICENSE", "public/ocr/PaddleOCR-LICENSE.txt");
for (const part of ["det", "rec"]) {
  const file = "PP-OCRv6_tiny_" + part + ".tar";
  copyFileSync("models/" + file, "public/ocr/" + file);
}
for (const ext of ["mjs", "wasm"]) {
  const file = "ort-wasm-simd-threaded.jsep." + ext;
  copyFileSync(
    "node_modules/onnxruntime-web/dist/" + file,
    "public/ocr/" + file,
  );
}
const core = "node_modules/tesseract.js-core/";
for (const file of readdirSync(core).filter((f) => f.endsWith("lstm.wasm.js")))
  copyFileSync(core + file, "public/ocr/" + file);
copyFileSync(
  "node_modules/tesseract.js/dist/worker.min.js",
  "public/ocr/worker.min.js",
);
copyFileSync(
  "node_modules/@tesseract.js-data/eng/4.0.0_best_int/eng.traineddata.gz",
  "public/ocr/eng.traineddata.gz",
);
export default defineConfig({
  base: "./",
  plugins: [diagnostics],
  worker: { format: "es" },
  test: { include: ["tests/*.test.ts"] },
});
