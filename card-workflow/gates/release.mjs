import { run, browser } from "./tools.mjs";
import { statSync, readFileSync, readdirSync } from "node:fs";
import assert from "node:assert/strict";
import { basename } from "node:path";
import { gunzipSync } from "node:zlib";
import { createHash } from "node:crypto";
import digests from "../../models/digests.json" with { type: "json" };
const languageAssets = {
  "minilm.onnx":
    "afdb6f1a0e45b715d0bb9b11772f032c399babd23bfc31fed1c170afc848bdb1",
  "tokenizer.json":
    "da0e79933b9ed51798a3ae27893d3c5fa4a201126cef75586296df9b4d2c62a0",
  "tokenizer_config.json":
    "9261e7d79b44c8195c1cada2b453e55b00aeb81e907a6664974b4d7776172ab3",
};
for (const [file, digest] of Object.entries(languageAssets)) {
  const bytes = readFileSync("apps/web/dist/ocr/" + file);
  assert.equal(createHash("sha256").update(bytes).digest("hex"), digest);
  inspect(bytes.toString("latin1"), file);
}
await run("node_modules/typescript/bin/tsc", "--noEmit");
await run(
  "node_modules/eslint/bin/eslint.js",
  "apps",
  "packages",
  "tests",
  "card-workflow",
  "vitest.config.ts",
  "playwright.config.ts",
);
for (const name of [
  "index.html",
  "ocr/worker.min.js",
  "ocr/eng.traineddata.gz",
  "ocr/PP-OCRv6_tiny_det.tar",
  "ocr/PP-OCRv6_tiny_rec.tar",
  "ocr/ort-wasm-simd-threaded.jsep.mjs",
  "ocr/ort-wasm-simd-threaded.jsep.wasm",
  "ocr/tesseract-core-simd-lstm.wasm.js",
  "ocr/tesseract-core-relaxedsimd-lstm.wasm.js",
  "ocr/tesseract-core-lstm.wasm.js",
])
  assert(statSync("apps/web/dist/" + name).size > 0);
function inspect(content, file) {
  assert(
    !/-----BEGIN .*PRIVATE KEY-----|sk-[\w-]{30,}|AKIA[A-Z0-9]{16}|AIza[\w-]{35}|ghp_\w{30,}|googletagmanager\.com|google-analytics\.com|sentry\.io|amber@example.org/i.test(
      content,
    ),
    "Check " + file,
  );
}
// Scan the compiled bytes, not accidental token prefixes in their base64 encoding.
for (const file of readdirSync("apps/web/dist", { recursive: true }).filter(
  (f) => /\.(js|mjs|html|css|gz|wasm|tar)$/.test(f),
)) {
  const bytes = readFileSync("apps/web/dist/" + file);
  if (file.endsWith(".tar")) {
    assert.equal(
      createHash("sha256").update(bytes).digest("hex"),
      digests[basename(file)],
    );
    inspect(bytes.toString("latin1"), file);
    continue;
  }
  if (file.endsWith(".wasm")) {
    assert(
      bytes.equals(
        readFileSync(
          "node_modules/onnxruntime-web/dist/ort-wasm-simd-threaded.jsep.wasm",
        ),
      ),
    );
    inspect(bytes.toString("latin1"), file);
    continue;
  }
  if (file.endsWith(".gz")) {
    inspect(gunzipSync(bytes).toString("latin1"), file);
    continue;
  }
  let source = bytes.toString("utf8");
  const marker = "data:application/octet-stream;base64,AGFzbQ";
  if (source.includes(marker) && !file.endsWith(".wasm.js")) {
    // Compare embedded OpenCV to the locked package and scan the decoded WASM.
    const start = source.indexOf(marker) + marker.length - 6;
    const end = start + source.slice(start).search(/[^a-zA-Z0-9+/=]/);
    const encoded = source.slice(start, end);
    assert(
      encoded.length > 10000 &&
        readFileSync(
          "node_modules/@techstark/opencv-js/dist/opencv.js",
          "utf8",
        ).includes(encoded),
    );
    inspect(Buffer.from(encoded, "base64").toString("latin1"), file);
    source = source.slice(0, start) + source.slice(end);
  }
  if (file.endsWith(".wasm.js")) {
    const original = "node_modules/tesseract.js-core/" + basename(file);
    assert(bytes.equals(readFileSync(original)));
    const encoded = source.match(/AGFzbQ[A-Za-z0-9+/=]{10000,}/)?.[0];
    assert(encoded);
    const wasm = Buffer.from(encoded, "base64");
    assert(wasm.equals(readFileSync(original.slice(0, -3))));
    inspect(wasm.toString("latin1"), file);
    source = source.replace(encoded, "");
  }
  inspect(source, file);
}
await browser("release", true);
