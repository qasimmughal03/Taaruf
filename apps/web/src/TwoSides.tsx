import { useRef, useState } from "react";
import { Camera, Images, FlipHorizontal2 } from "lucide-react";
import { combineSides, sideLabels, sideKeys } from "@taaruf/shared/sides";
import type { Candidate } from "@taaruf/shared/domain";
import type { Scanner } from "./useScanner";
import { Picture } from "./Source";

export function SidePicker({ scan }: { scan: (file: File) => void }) {
  const lens = useRef<HTMLInputElement>(null),
    album = useRef<HTMLInputElement>(null);
  return (
    <details className="side-picker">
      <summary>
        <FlipHorizontal2 />
        Add back
      </summary>
      <p>Fill the frame with the other side of this card.</p>
      <div className="row">
        <button onClick={() => lens.current?.click()}>
          <Camera />
          Photograph back
        </button>
        <button onClick={() => album.current?.click()}>
          <Images />
          Choose back
        </button>
      </div>
      {[lens, album].map((ref, i) => (
        <input
          hidden
          type="file"
          key={i}
          ref={ref}
          capture={i ? undefined : "environment"}
          accept="image/*"
          aria-label={i ? "Back image" : "Back camera"}
          onChange={(e) => {
            const file = e.target.files?.[0];
            e.target.value = "";
            if (file) scan(file);
          }}
        />
      ))}
    </details>
  );
}
export function BackReview({
  front,
  back,
  s,
}: {
  front: Candidate;
  back: Candidate;
  s: Scanner;
}) {
  const [prefer, setPrefer] = useState(new Set<string>());
  const merged = combineSides(front, back, prefer);
  const choices = sideKeys.filter(
    (k) => back.fields[k] && front.fields[k] !== back.fields[k],
  );
  const newPhones = merged.fields.phones.slice(front.fields.phones.length);
  const extras =
    (merged.fields.details?.length ?? 0) - (front.fields.details?.length ?? 0);
  function choice(key: string, label: string, old: string, value: string) {
    const conflict =
      !!old ||
      !!(key === "employeeNumber"
        ? front.initialEmployeeNumber
        : front.original[key as keyof typeof sideLabels]);
    return (
      <label key={key}>
        {label}
        {conflict ? (
          <select
            aria-label={label}
            value={prefer.has(key) ? "back" : "front"}
            onChange={(e) => {
              const next = new Set(prefer);
              if (e.target.value === "back") next.add(key);
              else next.delete(key);
              setPrefer(next);
            }}
          >
            <option value="front">Front · {old || "Blank"}</option>
            <option value="back">Back · {value}</option>
          </select>
        ) : (
          <span className="from-back" dir="auto">
            {value}
          </span>
        )}
      </label>
    );
  }
  return (
    <>
      <div className="side-pair">
        {[front, back].map((c, i) => (
          <figure key={i}>
            {c.source && (
              <Picture
                blob={c.source.crop}
                alt={i ? "Back image" : "Front image"}
              />
            )}
            <figcaption>{i ? "Back" : "Front"}</figcaption>
          </figure>
        ))}
      </div>
      <section className="combine">
        <h2>Combine both sides?</h2>
        <p>
          Check that these photos belong to the same person. Choose which
          conflicting values to keep.
        </p>
        {choices.map((k) =>
          choice(k, sideLabels[k], front.fields[k], back.fields[k]),
        )}
        {back.employeeNumber &&
          back.employeeNumber !== front.employeeNumber &&
          choice(
            "employeeNumber",
            "Employee number (review only)",
            front.employeeNumber ?? "",
            back.employeeNumber,
          )}
        {newPhones.map((p, i) => (
          <p key={i}>
            Add {p.label.toLowerCase()} number{" "}
            <b>
              {p.value}
              {p.ext && " ext. " + p.ext}
            </b>
          </p>
        ))}
        {extras > 0 && <p>{extras} extra fields will stay unchecked.</p>}
        {!back.raw && (
          <p className="warn">
            No readable text. Try another photo or keep the image for manual
            entry.
          </p>
        )}
        {back.raw && (
          <details>
            <summary>Text on back</summary>
            <pre>{back.raw}</pre>
          </details>
        )}
      </section>
      <div className="row sticky">
        <button onClick={() => s.setPendingBack(undefined)}>
          Discard back
        </button>
        <button
          className="primary"
          onClick={() => {
            s.update(merged);
            s.setPendingBack(undefined);
            window.scrollTo(0, 0);
          }}
        >
          Combine sides
        </button>
      </div>
    </>
  );
}

export function BothPhotos({
  card,
  update,
}: {
  card: Candidate;
  update: (card: Candidate) => void;
}) {
  const [back, toggle] = useState(false);
  const [zoom, setZoom] = useState(false);
  const [original, showOriginal] = useState(false);
  const sides = card.sides!;
  const current = back ? sides.back : sides.front;
  return (
    <section data-region={JSON.stringify(card.source?.box)}>
      <button
        className={"preview " + (zoom ? "zoom" : "")}
        onClick={() => setZoom(!zoom)}
        aria-label={zoom ? "Zoom out" : "Zoom in"}
      >
        {current.source && (
          <Picture
            blob={original ? current.source.photo : current.source.crop}
            alt={back ? "Back of card" : "Front of card"}
          />
        )}
      </button>
      <div className="row tools">
        <button aria-pressed={original} onClick={() => showOriginal(!original)}>
          {original ? "View crop" : "Original photo"}
        </button>
        <button aria-pressed={!back} onClick={() => toggle(false)}>
          Front
        </button>
        <button aria-pressed={back} onClick={() => toggle(true)}>
          Back
        </button>
        <button
          className="danger"
          onClick={() => {
            if (
              window.confirm(
                "Restore the front as it was before combining? Later edits will be removed.",
              )
            )
              update({ ...sides.front, selected: false, reviewed: false });
          }}
        >
          Remove back
        </button>
      </div>
    </section>
  );
}
