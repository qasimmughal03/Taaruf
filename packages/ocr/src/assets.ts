import { copyFileSync, mkdirSync, readdirSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";

// Node-only entry point shared by the web build and the engine comparison.
const local = createRequire(import.meta.url);
export function copyAssets(models: string, output: string) {
  mkdirSync(output, { recursive: true });
  const copy = (source: string, name: string) =>
    copyFileSync(source, join(output, name));
  for (const name of [
    "minilm.onnx",
    "tokenizer.json",
    "tokenizer_config.json",
    "PP-OCRv6_tiny_det.tar",
    "PP-OCRv6_tiny_rec.tar",
  ])
    copy(join(models, name), name);
  for (const name of ["MiniLM", "PaddleOCR"])
    copy(join(models, "LICENSE"), name + "-LICENSE.txt");

  const runtime = dirname(local.resolve("onnxruntime-web"));
  for (const ext of ["mjs", "wasm"]) {
    const name = "ort-wasm-simd-threaded.jsep." + ext;
    copy(join(runtime, name), name);
  }
  const core = dirname(local.resolve("tesseract.js-core"));
  for (const name of readdirSync(core))
    if (name.endsWith("lstm.wasm.js")) copy(join(core, name), name);
  copy(local.resolve("tesseract.js/dist/worker.min.js"), "worker.min.js");
  copy(
    local.resolve("@tesseract.js-data/eng/4.0.0_best_int/eng.traineddata.gz"),
    "eng.traineddata.gz",
  );
}
