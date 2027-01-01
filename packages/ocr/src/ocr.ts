import { createWorker, OEM, PSM } from "tesseract.js";
import {
  candidate,
  numberInfo,
  type Candidate,
  type Source,
} from "@taaruf/shared/domain";
import type { Measurement } from "@taaruf/shared/diagnostics";
import { cropQuality } from "./photos";
import { readLayout } from "./layout";
export function contactScore(card: Candidate) {
  const f = card.fields;
  if (card.employeeNumber !== undefined)
    return (
      Number(!!f.name) * 2 +
      Number(!!f.title) +
      Number(!!card.employeeNumber) * 2
    );
  const valid = f.phones.filter((p) => numberInfo(p.value, f.country)).length;
  const identified =
    !!(f.name && f.title) ||
    f.details?.some((d) => d.label && d.value && !d.uncertain);
  return (
    Math.min(valid, 2) * 3 + Number(!!f.email) * 2 + (identified ? 0.5 : 0)
  );
}

// Load one local engine at a time. Unsupported browsers can still use the
// smaller English worker. Never retry a cancelled photo or send it off-device.
export function scannerEngine(
  signal: AbortSignal,
  status: (message: string) => void,
  compressedLanguage = true,
) {
  let primary:
    Awaited<ReturnType<typeof import("./paddle").paddle>> | undefined;
  let backup: Awaited<ReturnType<typeof reader>> | undefined;
  let unavailable = false;
  async function close() {
    const current = primary ?? backup;
    primary = backup = undefined;
    await current?.close();
  }
  return {
    close,
    async read(
      source: Source,
      metrics: Measurement | undefined,
      sparse: boolean,
      badge: boolean,
      alternate = false,
    ) {
      if (!alternate && !unavailable) {
        try {
          if (!primary) {
            await close();
            status("Loading the card reader…");
            const { paddle } = await import("./paddle");
            signal.throwIfAborted();
            primary = await paddle("PP-OCRv6_tiny", signal);
            if (signal.aborted) await close();
            signal.throwIfAborted();
          }
          status("Reading text…");
          return await primary!.read(source, badge, metrics);
        } catch {
          signal.throwIfAborted();
          unavailable = true;
        }
      }
      if (!backup) {
        await close();
        signal.throwIfAborted();
        status("Loading the backup reader…");
        backup = await reader(
          (n) => status(Math.round(100 * n) + "%"),
          compressedLanguage,
        );
        if (signal.aborted) await close();
        signal.throwIfAborted();
      }
      return backup!.read(source, metrics, sparse, badge);
    },
  };
}

export async function reader(
  progress: (n: number) => void,
  compressedLanguage = true,
) {
  const base = new URL("ocr/", document.baseURI).href;
  let fail!: () => void;
  const failed = new Promise<never>((_, reject) => {
    fail = () => reject(Error("OCR unavailable"));
  });
  const worker = await Promise.race([
    failed,
    createWorker("eng", OEM.LSTM_ONLY, {
      workerPath: base + "worker.min.js",
      corePath: base.slice(0, -1),
      langPath: base.slice(0, -1),
      gzip: compressedLanguage,
      workerBlobURL: false,
      cacheMethod: "none",
      errorHandler: fail,
      logger: (m) => {
        if (m.status === "recognizing text") progress(m.progress);
      },
    }),
  ]);
  let lastMode: PSM | undefined;
  return {
    close: () => worker.terminate(),
    async read(
      source: Source,
      metrics?: Measurement,
      sparse = false,
      badge = false,
    ) {
      const mode = sparse ? PSM.SPARSE_TEXT : PSM.SINGLE_BLOCK;
      if (mode !== lastMode) {
        await worker.setParameters({ tessedit_pageseg_mode: mode });
        lastMode = mode;
      }
      const { data } = await worker.recognize(
        source.crop,
        {},
        { text: true, blocks: true },
      );
      const lines = (data.blocks ?? []).flatMap((b) =>
        b.paragraphs.flatMap((p) => p.lines),
      );
      const layout = readLayout(data.text, data.confidence, lines, badge);
      const result = candidate(layout.fields, source, data.text);
      result.readings = layout.readings;
      result.engine = "Tesseract";
      // A failed quality hint must never discard a successful backup reading.
      Object.assign(result, await cropQuality(source.crop).catch(() => ({})));
      result.employeeNumber = result.initialEmployeeNumber =
        layout.employeeNumber;
      result.confidence = Math.max(
        0,
        Math.min(100, Math.round(data.confidence) || 0),
      );
      if (metrics) {
        const score = (n: number) =>
          Math.max(0, Math.min(100, Math.round(n) || 0));
        const geometry = lines.slice(0, 32).map((line) => {
          const { x0, y0, x1, y1 } = line.bbox;
          return [
            x0,
            y0,
            x1,
            y1,
            score(line.confidence),
            Math.min(100, line.text.match(/\d/g)?.length ?? 0),
          ];
        });
        result.measurement = {
          ...metrics,
          stage: "complete",
          confidence: score(data.confidence),
          lines: geometry,
        };
      }
      return result;
    },
  };
}
