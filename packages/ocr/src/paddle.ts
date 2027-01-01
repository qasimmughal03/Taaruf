import type { OcrResult } from "@paddleocr/paddleocr-js";
import { softFocus, possibleGlare } from "./photos";
import { readLayout } from "./layout";
import { candidate, type Source } from "@taaruf/shared/domain";
import type { Measurement } from "@taaruf/shared/diagnostics";
import type { Meaning } from "./semantics";
export async function paddle(model: string, signal?: AbortSignal) {
  const base = new URL("ocr/", document.baseURI).href;
  const worker = new Worker(new URL("./paddle.worker.ts", import.meta.url), {
    type: "module",
  });
  function close() {
    worker.terminate();
  }
  // The scanner serializes requests. Drop every listener on completion or cancel.
  function request<T = void>(message: object, transfer: Transferable[] = []) {
    return new Promise<T>((resolve, reject) => {
      const timer = setTimeout(fail, 60000);
      function cleanup() {
        signal?.removeEventListener("abort", fail);
        clearTimeout(timer);
        worker.onerror = worker.onmessage = null;
      }
      function fail() {
        cleanup();
        close();
        reject(Error("Unable to run local OCR."));
      }
      if (signal?.aborted) return fail();
      signal?.addEventListener("abort", fail);
      worker.onerror = fail;
      worker.onmessage = ({ data }) => {
        if (data.failed) return fail();
        cleanup();
        resolve(data.result);
      };
      try {
        worker.postMessage(message, transfer);
      } catch {
        fail();
      }
    });
  }
  await request({ model, base });
  return {
    close,
    async read(source: Source, badge = false, metrics?: Measurement) {
      const bitmap = await createImageBitmap(source.crop);
      const c = document.createElement("canvas");
      const { width, height } = bitmap;
      let rgba: Uint8ClampedArray;
      try {
        c.width = width;
        c.height = height;
        const ctx = c.getContext("2d")!;
        ctx.drawImage(bitmap, 0, 0);
        rgba = ctx.getImageData(0, 0, width, height).data;
      } finally {
        bitmap.close();
        c.width = c.height = 0;
      }
      const soft = softFocus(rgba, width, height);
      const glare = possibleGlare(rgba, width, height);
      const data = await request<OcrResult>({ width, height, rgba }, [
        rgba.buffer,
      ]);
      const lines = data.items.map(({ poly, text, score }) => {
        const x = poly.map((p) => p[0]),
          y = poly.map((p) => p[1]);
        return {
          text,
          confidence: Math.round(score * 100),
          bbox: {
            x0: Math.min(...x),
            y0: Math.min(...y),
            x1: Math.max(...x),
            y1: Math.max(...y),
          },
        };
      });
      const confidence = Math.round(
        lines.reduce((n, l) => n + l.confidence, 0) / Math.max(1, lines.length),
      );
      const raw = lines.map((l) => l.text).join("\n");
      let layout = readLayout(raw, confidence, lines, badge);
      const f = layout.fields;
      let interpreted = false;
      const ambiguous = f.details?.some(
        (d) => !d.label && /\p{L}/u.test(d.value),
      );
      if (
        lines.length &&
        (ambiguous ||
          ((!f.name || !f.title) &&
            lines.some(
              (l) =>
                l.confidence >= 65 &&
                /^[\p{L}\p{M}][\p{L}\p{M} .’'&-]+$/u.test(l.text),
            )))
      ) {
        const phrases = lines.slice(0, 48).map((l) => l.text.slice(0, 200));
        const meanings = await request<Meaning[]>({ phrases }).catch(() => []);
        signal?.throwIfAborted();
        if (meanings.length) {
          layout = readLayout(
            raw,
            confidence,
            lines.map((l, i) => ({ ...l, meaning: meanings[i] })),
            badge,
          );
          interpreted = true;
        }
      }
      const card = candidate(layout.fields, source, raw);
      card.interpreted = interpreted;
      card.readings = layout.readings;
      card.softFocus = soft;
      card.glare = glare;
      card.confidence = confidence;
      card.employeeNumber = card.initialEmployeeNumber = layout.employeeNumber;
      card.engine = "PP-OCRv6 Tiny";
      if (metrics) {
        const coordinate = (n: number) =>
          Math.max(0, Math.min(1400, Math.round(n)));
        card.measurement = {
          ...metrics,
          stage: "complete",
          confidence,
          lines: lines
            .slice(0, 32)
            .map(({ bbox: b, confidence, text }) => [
              ...[b.x0, b.y0, b.x1, b.y1].map(coordinate),
              confidence,
              Math.min(100, text.match(/\d/g)?.length ?? 0),
            ]),
        };
      }
      return card;
    },
  };
}
