import { PaddleOCR } from "@paddleocr/paddleocr-js";
import cvModule from "@techstark/opencv-js";

self.onmessage = async ({ data: { model, base } }) => {
  try {
    const ocr = await PaddleOCR.create({
      worker: false,
      textDetectionModelName: model + "_det",
      textRecognitionModelName: model + "_rec",
      textDetectionModelAsset: { url: base + model + "_det.tar" },
      textRecognitionModelAsset: { url: base + model + "_rec.tar" },
      ortOptions: {
        backend: "wasm",
        wasmPaths: base,
        numThreads: 1,
        proxy: false,
      },
    });
    // Capture the initialized engine and its own OpenCV instance after all
    // runtime imports have resolved. WebKit can re-evaluate the worker entry.
    const cv = cvModule instanceof Promise ? await cvModule : cvModule;
    let classify:
      ReturnType<typeof import("./semantics").languageModel> | undefined;
    self.onmessage = async ({ data }) => {
      if (data.phrases) {
        try {
          classify ??= import("./semantics").then((m) => m.languageModel(base));
          const predict = await classify;
          self.postMessage({ result: await predict(data.phrases) });
        } catch {
          // An unavailable language asset must not drop an already-read card.
          self.postMessage({ result: [] });
        }
        return;
      }
      try {
        const pixels = cv.matFromArray(
          data.height,
          data.width,
          cv.CV_8UC4,
          data.rgba,
        );
        try {
          const [result] = await ocr.predict(pixels);
          self.postMessage({ result });
        } finally {
          pixels.delete();
        }
      } catch {
        self.postMessage({ failed: true });
      }
    };
    self.postMessage({ ready: true });
  } catch {
    self.postMessage({ failed: true });
  }
};
