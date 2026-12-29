import { resolve } from "node:path";
import { defineConfig } from "vite";
import { diagnostics } from "@taaruf/api";
import { copyAssets } from "@taaruf/ocr/assets";

const root = import.meta.dirname;
export default defineConfig(({ isPreview, mode }) => {
  if (!isPreview)
    copyAssets(resolve(root, "../../models"), resolve(root, "public/ocr"));
  return {
    root,
    base: "./",
    plugins: mode === "diagnostics" || mode === "test" ? [diagnostics] : [],
    // Discover lazy worker dependencies before a first scan can trigger a dev reload.
    optimizeDeps: {
      include: [
        "@paddleocr/paddleocr-js",
        "@techstark/opencv-js",
        "@huggingface/tokenizers",
        "onnxruntime-web",
      ],
    },
    worker: { format: "es" },
  };
});
