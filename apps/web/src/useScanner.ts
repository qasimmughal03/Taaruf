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
export function useScanner(diagnose = false) {
  const [failed, setFailed] = useState<Measurement>();
  const [cards, setCards] = useState<Candidate[]>([]);
  const [pendingBack, setPendingBack] = useState<Candidate>();
  const [current, setCurrent] = useState("");
  const [busy, setBusy] = useState("");
  const [errors, setErrors] = useState<string[]>([]);
  const active = useRef<AbortController | null>(null);
  const card = cards.find((c) => c.id === current);
  function update(c: Candidate) {
    setCards((all) => all.map((a) => (a.id === c.id ? c : a)));
  }
  function clear() {
    setFailed(undefined);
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
    const controller = (active.current = new AbortController());
    const { signal } = controller;
    let count = cards.length,
      first = "",
      status = "";
    const engine = scannerEngine(signal, (message) => {
      if (!signal.aborted) setBusy(status + " · " + message);
    });
    setErrors([]);
    setBusy("Preparing photos…");
    function report(message: string) {
      setErrors((old) => [...old, message]);
    }
    const aborted = new Promise<never>((_, reject) =>
      signal.addEventListener("abort", () => reject(Error("Cancelled"))),
    );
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
        const label = "Photo " + (index + 1) + " of " + tasks.length;
        try {
          const job: Job =
            task instanceof File
              ? {
                  ...(await Promise.race([
                    prepare(task, whole, base),
                    aborted,
                  ])),
                  turn: 0,
                }
              : task;
          const { photo, boxes, replace } = job;
          for (const [i, box] of boxes.entries()) {
            if (i > 0) started = performance.now();
            details = base ? { ...base, boxes, stage: "crop" } : undefined;
            if (!attach && count >= 24 && !(replace && !i)) {
              report(
                label +
                  " · Session limit reached. Download and clear before adding the remaining cards.",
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
          signal.throwIfAborted();
          markFailure();
          report(
            label +
              " · " +
              (e instanceof Error ? e.message : "Try a smaller photo."),
          );
        }
      }
    } catch {
      if (details) details.stage = "cancelled";
      markFailure();
      report(
        "Scan cancelled. Completed cards are still here. Add any remaining photos again.",
      );
    } finally {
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
    scanBack: (file: File) => scan([file], true, false, true),
    clear,
    scan,
    busy,
    cancel,
    errors,
  };
}
export type Scanner = ReturnType<typeof useScanner>;
