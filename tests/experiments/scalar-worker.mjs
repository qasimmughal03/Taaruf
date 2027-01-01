// Isolated lab only. The SIMD Node build aborts on the floating point Urdu
// model. Use the same scalar LSTM runtime for every model in the comparison.
import { parentPort } from "node:worker_threads";
import { readFile } from "node:fs/promises";
import worker from "tesseract.js/src/worker-script/index.js";
import Core from "tesseract.js-core/tesseract-core-lstm.js";

worker.setAdapter({
  getCore: async () => Core,
  readCache: readFile,
  deleteCache: async () => {},
});
parentPort.on("message", (packet) =>
  worker.dispatchHandlers(packet, (response) =>
    parentPort.postMessage(response),
  ),
);
