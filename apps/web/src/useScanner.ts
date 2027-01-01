import { android, detachCapture } from "./contactEditor";
import { useRef, useState } from "react";
import {
  blank,
  candidate,
  type Candidate,
  type Box,
} from "@taaruf/shared/domain";
import { crop, prepare, horizontalText } from "@taaruf/ocr/photos";
import { contactScore, scannerEngine } from "@taaruf/ocr";
import { startMeasurement, type Measurement } from "@taaruf/shared/diagnostics";
type Job = { photo: Blob; boxes: Box[]; turn: number; replace?: string };
type Retry = {
  label: string;
  task: Job | File;
  whole: boolean;
  badge: boolean;
  message: string;
};
export function useScanner(diagnose = false) {
  const [failed, setFailed] = useState<Measurement>();
  const [cards, setCards] = useState<Candidate[]>([]);
  const [pendingBack, setPendingBack] = useState<Candidate>();
  const [current, setCurrent] = useState("");
  const [busy, setBusy] = useState("");
  const [retries, setRetries] = useState<Retry[]>([]);
  const [canSkip, setCanSkip] = useState(false);
  const [errors, setErrors] = useState<string[]>([]);
  const active = useRef<AbortController | null>(null);
  const card = cards.find((c) => c.id === current);
  function update(c: Candidate) {
    setCards((all) => all.map((a) => (a.id === c.id ? c : a)));
  }
  function clear() {
    setFailed(undefined);
    setRetries([]);
    setPendingBack(undefined);
    setCards([]);
    setCurrent("");
    setErrors([]);
  }
  function cancel() {
    active.current?.abort();
  }
  async function scan(
    tasks: (File | Job)[],
    whole = false,
    badge = false,
    attach = false,
    retry?: Retry,
    retakeId?: string,
  ) {
    if (active.current) return;
    setFailed(undefined);
    if (
      tasks.length > 12 ||
      tasks.reduce((s, t) => s + (t instanceof File ? t.size : 0), 0) > 80000000
    ) {
      setErrors(["Try up to 12 photos and 80 MB at a time."]);
      if (diagnose) setFailed(startMeasurement(whole ? "whole" : "auto"));
      return;
    }
    const queued = retries.filter((r) => r !== retry);
    if (retry) setRetries([...queued]);
    // Reuse the reader between photos. Skipping interrupts this reader only.
    function startReader() {
      const controller = new AbortController();
      active.current = controller;
      const { signal } = controller;
      // AAPT expands assets ending in .gz during Android packaging.
      const engine = scannerEngine(
        signal,
        (message) => {
          if (!signal.aborted) setBusy(status + " · " + message);
        },
        !android,
      );
      const aborted = new Promise<never>((_, reject) =>
        signal.addEventListener("abort", () => reject(Error("Cancelled")), {
          once: true,
        }),
      );
      return { engine, signal, aborted };
    }
    let count = cards.length,
      first = "",
      status = "";
    let reader = startReader();
    setCanSkip(tasks.length > 1);
    setErrors([]);
    setBusy("Preparing photos…");
    function report(message: string) {
      setErrors((old) => [...old, message]);
    }
    let details: Measurement | undefined;
    let started = performance.now();
    function markFailure() {
      if (details)
        setFailed({ ...details, elapsedMs: performance.now() - started });
    }
    try {
      for (const [index, task] of tasks.entries()) {
        started = performance.now();
        const base = diagnose
          ? startMeasurement(
              task instanceof File ? (whole ? "whole" : "auto") : "manual",
            )
          : undefined;
        details = base;
        const { signal, engine, aborted } = reader;
        const label =
          retry?.label ?? "Photo " + (index + 1) + " of " + tasks.length;
        status = label;
        setBusy(label + " · Preparing photo…");
        let remaining = task;
        try {
          if (task instanceof File) remaining = await detachCapture(task);
          const job: Job =
            remaining instanceof File
              ? {
                  ...(await Promise.race([
                    prepare(remaining, whole, base),
                    aborted,
                  ])),
                  turn: 0,
                  replace: retakeId,
                }
              : remaining;
          const { photo, boxes, replace } = job;
          for (const [i, box] of boxes.entries()) {
            if (i > 0) {
              started = performance.now();
              remaining = { photo, boxes: boxes.slice(i), turn: job.turn };
            }
            details = base ? { ...base, boxes, stage: "crop" } : undefined;
            if (!attach && count >= 24 && !(replace && !i)) {
              report(
                label +
                  " · Session limit reached. Save and clear before adding the remaining cards.",
              );
              return;
            }
            status = label + " · Card " + (i + 1) + " of " + boxes.length;
            setBusy(status);
            let source = await Promise.race([
              crop(photo, box, job.turn, details),
              aborted,
            ]);
            let result: Candidate;
            try {
              if (details) details.stage = "load";
              const read = (sparse = false, alternate = false) => {
                if (details) {
                  details.stage = "recognize";
                  details.attempts++;
                }
                return engine.read(source, details, sparse, badge, alternate);
              };
              if (details) details.stage = "crop";
              // A portrait camera frame does not establish card orientation.
              // Rotate only a detected region, never the whole scene.
              const fullFrame = box.w === 1 && box.h === 1;
              let upright = false;
              if (task instanceof File && !whole && !fullFrame && !badge) {
                const img = await createImageBitmap(source.crop);
                const portrait = img.height > img.width * 1.25;
                try {
                  upright = portrait && horizontalText(img);
                } finally {
                  img.close();
                }
                if (portrait && !upright)
                  source = await crop(photo, box, 270, details);
              }
              result = await Promise.race([read(badge || upright), aborted]);
              const weak = (result.confidence ?? 0) < 55;
              const incompleteBadge =
                result.employeeNumber !== undefined && contactScore(result) < 5;
              if (!contactScore(result) || weak || incompleteBadge) {
                // Retry scattered text in the camera orientation when the card
                // wasn't isolated. Keep manual rotations under user control.
                const sparse =
                  badge ||
                  upright ||
                  incompleteBadge ||
                  fullFrame ||
                  !(task instanceof File) ||
                  !!contactScore(result);
                if (!sparse) {
                  if (details) details.stage = "crop";
                  source = await crop(
                    photo,
                    box,
                    (source.turn + 180) % 360,
                    details,
                  );
                }
                const retry = await Promise.race([
                  read(!badge && !upright && sparse, sparse),
                  aborted,
                ]);
                const improvement = contactScore(retry) - contactScore(result);
                if (
                  (retry.employeeNumber !== undefined &&
                    result.employeeNumber === undefined &&
                    !!retry.employeeNumber) ||
                  ((result.employeeNumber === undefined ||
                    retry.employeeNumber !== undefined) &&
                    (improvement > 0 ||
                      (improvement === 0 &&
                        (retry.confidence ?? 0) > (result.confidence ?? 0))))
                )
                  result = retry;
              }
            } catch {
              signal.throwIfAborted();
              result = candidate(blank(), source);
              if (details) result.measurement = { ...details };
              report(
                status +
                  " · Could not read text. Retry or enter details manually.",
              );
            }
            signal.throwIfAborted();
            if (result.measurement && details) {
              result.measurement.elapsedMs = performance.now() - started;
              result.measurement.attempts = details.attempts;
            }
            if (attach) {
              setPendingBack(result);
              window.scrollTo(0, 0);
              return;
            }
            if (retakeId && !result.raw.trim()) {
              report(
                "No readable text in the retake. Your original card is still here.",
              );
              return;
            }
            const next = replace && !i ? { ...result, id: replace } : result;
            if (replace && !i) update(next);
            else {
              setCards((all) => [...all, next]);
              count++;
            }
            if (!first) {
              first = next.id;
              setCurrent(first);
            }
          }
        } catch (e) {
          const skipped = signal.aborted && signal.reason === "skip";
          if (skipped) {
            void engine.close();
            reader = startReader();
          } else signal.throwIfAborted();
          markFailure();
          const message = skipped
            ? "Skipped. Completed cards are still here."
            : e instanceof Error
              ? e.message
              : "Try a smaller photo.";
          const size = (item: Retry["task"]) =>
            item instanceof File ? item.size : item.photo.size;
          if (retakeId) report(message + " Your original card is still here.");
          else if (attach || (!(task instanceof File) && !retry))
            report(label + " · " + message);
          else {
            // Keep a bounded, in-memory retry queue. Never replay completed crops.
            if (
              queued.length >= 12 ||
              queued.reduce((sum, r) => sum + size(r.task), size(remaining)) >
                80000000
            ) {
              report(
                label +
                  " · " +
                  message +
                  " Retry storage full. Dismiss failed photos and choose this one again.",
              );
            } else {
              queued.push({ label, task: remaining, whole, badge, message });
              setRetries([...queued]);
            }
          }
        }
      }
    } catch {
      if (details) details.stage = "cancelled";
      markFailure();
      report(
        "Scan cancelled. Completed cards are still here. Add any remaining photos again.",
      );
    } finally {
      const { signal, engine } = reader;
      setCanSkip(false);
      if (signal.aborted) void engine.close();
      else await engine.close();
      active.current = null;
      setBusy("");
    }
  }
  return {
    diagnose,
    failed,
    cards,
    card,
    setCards,
    update,
    setCurrent,
    pendingBack,
    setPendingBack,
    retake: (file: File, original: Candidate) =>
      scan(
        [file],
        true,
        original.employeeNumber !== undefined,
        false,
        undefined,
        original.id,
      ),
    scanBack: (file: File) => scan([file], true, false, true),
    clear,
    scan,
    busy,
    cancel,
    canSkip,
    skipPhoto: () => active.current?.abort("skip"),
    retries,
    retryPhoto: (r: Retry) => scan([r.task], r.whole, r.badge, false, r),
    dismiss: (r: Retry) =>
      setRetries((old) => old.filter((item) => item !== r)),
    errors,
  };
}
export type Scanner = ReturnType<typeof useScanner>;
