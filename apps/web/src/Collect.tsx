import { useRef, useState, useEffect } from "react";
import {
  Camera,
  Images,
  Check,
  Plus,
  ChevronLeft,
  ChevronRight,
  Download,
  ScanLine,
  IdCard,
  ContactRound,
  ShieldCheck,
  Lightbulb,
  CircleCheck,
} from "lucide-react";
import { LiveCamera } from "./LiveCamera";
import { BackReview, BothPhotos, SidePicker } from "./TwoSides";

import { Artwork } from "@taaruf/ui/Artwork";
import { Editor } from "@taaruf/ui/Fields";
import {
  duplicate,
  numberInfo,
  problems,
  type Candidate,
} from "@taaruf/shared/domain";
import { Source } from "./Source";
import type { Scanner } from "./useScanner";
import { download } from "@taaruf/shared/export";
import { Diagnostics } from "./ScanReport";

function PhotoText({
  card,
  update,
}: {
  card: Candidate;
  update: (c: Candidate) => void;
}) {
  const [target, choose] = useState("name");
  const [notice, say] = useState("");
  const [undo, setUndo] = useState<{ before: Candidate; after: Candidate }>();
  const panel = useRef<HTMLDetailsElement>(null);
  const lines = card.raw
    .split(/\r?\n/)
    .map((s) => s.trim())
    .filter(Boolean);
  function useLine(line: string) {
    if (target === "custom") {
      update({
        ...card,
        selected: false,
        reviewed: false,
        fields: {
          ...card.fields,
          details: [...(card.fields.details ?? []), { label: "", value: line }],
        },
      });
      say("Added below. Enter a label for the new field.");
      return;
    }
    const badge = target === "employeeNumber";
    const current = badge
      ? card.employeeNumber
      : card.fields[target as "name" | "title" | "company"];
    if (current === line) return;
    const after = {
      ...card,
      reviewed: false,
      selected: false,
      ...(badge
        ? { employeeNumber: line }
        : { fields: { ...card.fields, [target]: line } }),
    };
    update(after);
    setUndo({ before: card, after });
    say("");
    if (panel.current) {
      panel.current.open = false;
      panel.current.querySelector("summary")?.focus({ preventScroll: true });
    }
  }
  return (
    <>
      <details ref={panel} className="photo-lines">
        <summary>Text from photo</summary>
        <label htmlFor="photo-field">Fill a field from a line</label>
        <select
          id="photo-field"
          value={target}
          onChange={(e) => {
            choose(e.target.value);
            say("");
          }}
        >
          <option value="name">Name</option>
          <option value="title">Job title</option>
          <option value="employeeNumber">Employee number</option>
          <option value="company">Company</option>
          <option value="custom">New field</option>
        </select>
        <p role="status">
          {notice || "Tap a line to use it in the selected field."}
        </p>
        <div>
          {lines.map((line, i) => (
            <button key={i} dir="auto" onClick={() => useLine(line)}>
              {line}
            </button>
          ))}
        </div>
      </details>
      {undo?.after === card && (
        <div className="row spread hint" role="status">
          Field updated
          <button
            onClick={() => {
              update({ ...undo.before, reviewed: false, selected: false });
              setUndo(undefined);
            }}
          >
            Undo
          </button>
        </div>
      )}
    </>
  );
}

function UnassignedNumbers({
  card,
  update,
}: {
  card: Candidate;
  update: (card: Candidate) => void;
}) {
  const f = card.fields;
  if (card.employeeNumber !== undefined) return null;
  const details = f.details ?? [];
  const options = details.filter((d) => {
    if (
      d.include ||
      /\b(?:id|identifier|employee|badge|staff|code|account|cnic)\b/i.test(
        d.label,
      )
    )
      return false;
    const phone = numberInfo(d.value, f.country);
    return (
      phone &&
      !f.phones.some(
        (p) => numberInfo(p.value, f.country)?.number === phone.number,
      )
    );
  });
  if (!options.length) return null;
  return (
    <div className="warn">
      <strong>Check these digits against the photo</strong>
      <p>
        Only move a number from extra fields if it matches a phone number on the
        card.
      </p>
      {options.map((d, i) => (
        <div className="row spread" key={i}>
          <span dir="auto">
            {d.label} {d.value}
          </span>
          <button
            aria-label={"Use " + d.value + " as phone"}
            onClick={() =>
              update({
                ...card,
                reviewed: false,
                selected: false,
                fields: {
                  ...f,
                  details: details.filter((item) => item !== d),
                  phones: [
                    ...f.phones,
                    { value: d.value, ext: "", label: "Other" },
                  ],
                },
              })
            }
          >
            Use as phone
          </button>
        </div>
      ))}
    </div>
  );
}

export function Collect({
  scanner: s,
  mine = false,
  confirm,
  reply,
}: {
  scanner: Scanner;
  mine?: boolean;
  confirm?: (c: Candidate) => void;
  reply?: (c: Candidate) => void;
}) {
  const { cards, card, busy } = s;
  const camera = useRef<HTMLInputElement>(null),
    album = useRef<HTMLInputElement>(null);
  const [notice, setNotice] = useState("");
  const [downloaded, setDownloaded] = useState(false);
  const [drag, setDrag] = useState(false);
  const [live, setLive] = useState(false);
  const [whole, setWhole] = useState(false);
  const [badge, setBadge] = useState(false);
  const count = useRef<HTMLElement>(null);
  useEffect(() => {
    if (busy || card) setDownloaded(false);
    if (!busy && card) {
      count.current?.focus({ preventScroll: true });
      window.scrollTo(0, 0);
    }
  }, [busy, card?.id]);
  function add(files: FileList | null) {
    if (files?.length) {
      setNotice("");
      void s.scan(Array.from(files), whole || badge, badge);
    }
  }
  function select(id: string) {
    s.setCurrent(id);
    window.scrollTo(0, 0);
  }
  const i = cards.indexOf(card!);
  const selected = cards.filter((c) => c.selected && c.reviewed);
  const direct = !mine && cards.length === 1;
  const same =
    card &&
    cards.some((c) => c.id !== card.id && duplicate(c.fields, card.fields));
  function next() {
    const pending = [...cards.slice(i + 1), ...cards.slice(0, i)].find(
      (c) => !c.reviewed,
    );
    select(pending?.id || "");
  }
  function accept(c: Candidate) {
    const checked = { ...c, reviewed: true, selected: true };
    if (confirm) return confirm(checked);
    s.update(checked);
    next();
  }
  const inputs = (
    <>
      {[camera, album].map((ref, i) => (
        <input
          hidden
          key={i}
          type="file"
          ref={ref}
          multiple={!!i}
          capture={i ? undefined : "environment"}
          accept="image/*"
          onChange={(e) => {
            add(e.target.files);
            e.target.value = "";
          }}
        />
      ))}
    </>
  );
  const canLive =
    window.isSecureContext &&
    typeof navigator.mediaDevices?.getUserMedia === "function";
  const buttons = (
    <div className="capture-controls">
      <div className="mode-selector" role="radiogroup" aria-label="Card type">
        <label>
          <input
            type="radio"
            name="card-type"
            checked={!badge}
            onChange={() => setBadge(false)}
          />
          <ContactRound /> Business card
        </label>
        <label>
          <input
            type="radio"
            name="card-type"
            checked={badge}
            onChange={() => setBadge(true)}
          />
          <IdCard /> Staff ID badge
        </label>
      </div>
      <p className="mode-guide" aria-live="polite">
        {badge
          ? "Keep the badge upright with all four edges in view."
          : whole
            ? "Fit one card in the photo. We’ll keep the full image."
            : canLive
              ? "Hold one card steady for automatic capture."
              : "Take a photo or choose one from your library."}
      </p>
      {canLive && (
        <button
          className="primary live-launch"
          onClick={() => {
            setNotice("");
            setLive(true);
          }}
        >
          <ScanLine />
          Live scan
        </button>
      )}
      <div className="row actions">
        <button
          className={canLive ? "outline" : "primary"}
          onClick={() => {
            setNotice("No camera? Use Choose photos to open your library.");
            camera.current?.click();
          }}
        >
          <Camera />
          Take photo
        </button>
        <button className="outline" onClick={() => album.current?.click()}>
          <Images />
          Choose photos
        </button>
      </div>
      <div className="scan-options row">
        {!badge && (
          <label className="row whole">
            <input
              type="checkbox"
              checked={whole}
              onChange={(e) => setWhole(e.target.checked)}
            />
            Scan whole photo
          </label>
        )}
        <details className="tips">
          <summary>
            <Lightbulb /> Photo tips
          </summary>
          <p>
            Lay cards flat on a dark surface. Avoid glare and leave space
            between cards. For multiple cards, use Take photo or Choose photos.
            Choose Scan whole photo if a crop cuts off text.
          </p>
          <p>
            English text recognition. Use JPEG or PNG files up to 14 MB each.
            {!canLive &&
              " Live scan needs camera support and HTTPS or localhost."}
          </p>
        </details>
      </div>
    </div>
  );
  return (
    <>
      {inputs}
      {live && (
        <LiveCamera
          badge={badge}
          onPick={(library) => {
            setLive(false);
            (library ? album : camera).current?.click();
          }}
          onClose={() => setLive(false)}
          onCapture={(file) => {
            setLive(false);
            void s.scan([file], whole || badge, badge);
          }}
        />
      )}
      {s.diagnose && !busy && !card && !s.failed && (
        <p className="hint">
          <strong>Diagnostic mode</strong> · Scan one card, check its boundaries
          and choose what went wrong. Nothing is sent until you tap Send report
          to laptop.
        </p>
      )}
      {notice && <p role="status">{notice}</p>}
      {s.errors.map((e, i) => (
        <p role="alert" className="warn" key={i}>
          {e}
        </p>
      ))}
      {s.failed && !busy && <Diagnostics measurement={s.failed} />}
      {busy ? (
        <div role="status" className="panel loading">
          <ScanLine size={42} aria-hidden="true" />
          <h2>Reading card details…</h2>
          <progress />
          <p>{busy}</p>
          <button onClick={s.cancel}>Cancel</button>
        </div>
      ) : !cards.length ? (
        <div
          className={"drop " + (drag ? "drag" : "")}
          onDragOver={(e) => {
            e.preventDefault();
            setDrag(true);
          }}
          onDragLeave={() => setDrag(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDrag(false);
            add(e.dataTransfer.files);
          }}
        >
          <div className="scan-art">
            <Artwork badge={badge} />
            <small className="dragline">Drag and drop photos here</small>
          </div>
          <div className="scan-start">
            {mine ? (
              <h2>Scan your own card</h2>
            ) : (
              <h1>{badge ? "Scan a badge" : "Scan a card"}</h1>
            )}
            {!mine && (
              <p className="purpose">Turn a photo into a phone contact.</p>
            )}
            {buttons}
            <div className="privacy row">
              <ShieldCheck />
              Photos stay on this device
            </div>
          </div>
        </div>
      ) : card && s.pendingBack ? (
        <BackReview front={card} back={s.pendingBack} s={s} />
      ) : card ? (
        <div key={card.id}>
          <div
            className={"row spread review-nav" + (direct ? " single-nav" : "")}
          >
            {direct && <h1>Review contact</h1>}
            <button
              aria-label="Previous card"
              disabled={!i}
              onClick={() => select(cards[i - 1].id)}
            >
              <ChevronLeft />
            </button>
            <strong ref={count} tabIndex={-1}>
              Card {i + 1} of {cards.length}
            </strong>
            <button
              aria-label="Next card"
              disabled={i === cards.length - 1}
              onClick={() => select(cards[i + 1].id)}
            >
              <ChevronRight />
            </button>
            <button onClick={() => select("")}>All cards</button>
          </div>
          <div className="review">
            {card.sides ? (
              <BothPhotos card={card} update={s.update} />
            ) : (
              card.source && (
                <Source
                  source={card.source}
                  count={
                    cards.filter((c) => c.source?.photo === card.source?.photo)
                      .length
                  }
                  retry={(boxes, turn, add) => {
                    if (
                      !add &&
                      (JSON.stringify(card.fields) !==
                        JSON.stringify(card.original) ||
                        card.employeeNumber !== card.initialEmployeeNumber) &&
                      !window.confirm(
                        "Replace your edits on this card with a fresh scan?",
                      )
                    )
                      return;
                    void s.scan(
                      [
                        {
                          photo: card.source!.photo,
                          boxes,
                          turn,
                          replace: add ? undefined : card.id,
                        },
                      ],
                      false,
                      card.employeeNumber !== undefined,
                    );
                  }}
                />
              )
            )}
            <div className="review-body">
              {same && (
                <p className="warn">
                  Possible duplicate. Compare before including both.
                </p>
              )}
              {!card.sides && (card.raw.match(/@/g)?.length ?? 0) > 1 && (
                <p className="warn">
                  Multiple email addresses detected. Check for joined cards and
                  split the original photo if needed.
                </p>
              )}
              {!card.sides &&
                card.employeeNumber === undefined &&
                card.confidence !== undefined &&
                card.confidence < 55 && (
                  <p className="warn">
                    Low confidence. Use Original &amp; crop to frame just the
                    card, then tap Read crop.
                  </p>
                )}
              {card.softFocus && (
                <p className="warn">
                  Text looks blurred. Check the digits and labels. Retake the
                  photo closer in good light and tap the text to focus.
                </p>
              )}
              <UnassignedNumbers card={card} update={s.update} />
              {!card.softFocus && (
                <p
                  className={
                    "hint" +
                    (card.fields.email || card.fields.phones.length
                      ? " review-help"
                      : "")
                  }
                >
                  {card.employeeNumber !== undefined
                    ? "Check the name, title and employee number."
                    : !card.fields.email && !card.fields.phones.length
                      ? "No clear contact details. Move closer or crop out the background."
                      : "Check the digits, phone types and spelling."}
                </p>
              )}
              <div className="review-actions">
                {card.raw && (
                  <PhotoText key={card.id} card={card} update={s.update} />
                )}
                {!card.sides && <SidePicker scan={s.scanBack} />}
              </div>
              <Editor
                compact
                readings={card.readings}
                fields={card.fields}
                badge={
                  card.employeeNumber !== undefined
                    ? {
                        number: card.employeeNumber,
                        edit: (employeeNumber) =>
                          s.update({
                            ...card,
                            employeeNumber,
                            selected: false,
                            reviewed: false,
                          }),
                      }
                    : undefined
                }
                mine={mine}
                onChange={(fields) =>
                  s.update({
                    ...card,
                    fields,
                    selected: false,
                    reviewed: false,
                  })
                }
              />
              {card.measurement && card.sides && (
                <p className="hint">Diagnostics cover the front photo only.</p>
              )}
              {card.measurement && (
                <Diagnostics
                  card={card.sides?.front ?? card}
                  measurement={card.measurement}
                />
              )}
              {!card.raw && <p>No readable text</p>}
              <button
                className="danger"
                onClick={() => {
                  s.setCards(cards.filter((c) => c !== card));
                  select("");
                }}
              >
                Remove card
              </button>
            </div>
          </div>
          <div className={"row sticky" + (direct ? " direct-download" : "")}>
            {!direct && (
              <button
                onClick={() => {
                  s.update({ ...card, selected: false });
                  select("");
                }}
              >
                Skip
              </button>
            )}
            <button
              className={direct ? "" : "primary"}
              title={direct ? "Keep for a batch or share back" : undefined}
              disabled={!!problems(card.fields).length}
              onClick={() => accept(card)}
            >
              {!direct && <Check />}
              Confirm card
            </button>
            {direct && (
              <button
                className="primary"
                disabled={!!problems(card.fields).length}
                onClick={() => {
                  download([{ ...card, reviewed: true, selected: true }]);
                  setDownloaded(true);
                  accept(card);
                }}
              >
                <Download />
                Download contacts
              </button>
            )}
          </div>
        </div>
      ) : (
        <>
          {downloaded && (
            <div role="status" className="import-notice">
              <CircleCheck />
              <div>
                <strong>Contact file ready</strong>
                <p>
                  Open the downloaded file and choose Add to Contacts to finish
                  saving.
                </p>
              </div>
            </div>
          )}
          <h2>
            {cards.length} {cards.length === 1 ? "card" : "cards"} ·{" "}
            {selected.length} selected
          </h2>
          {cards.map((c, j) => (
            <div className="row entry" key={c.id}>
              <input
                type="checkbox"
                aria-label={"Include card " + (j + 1)}
                disabled={!c.reviewed}
                checked={c.selected}
                onChange={() => {
                  setDownloaded(false);
                  s.update({ ...c, selected: !c.selected });
                }}
              />
              <button onClick={() => select(c.id)}>
                {c.fields.name || "Card " + (j + 1)} ·{" "}
                {c.reviewed ? "Edit" : "Review"}
              </button>
              {c.reviewed && (
                <>
                  <button
                    aria-label={"Download card " + (j + 1)}
                    onClick={() => download([{ ...c, selected: true }])}
                  >
                    <Download />
                  </button>
                  {reply && (
                    <button onClick={() => reply(c)}>Share back</button>
                  )}
                </>
              )}
            </div>
          ))}
          {!mine && (
            <>
              {!downloaded && (
                <p>Open the downloaded file in Contacts to finish saving.</p>
              )}
              <div className="sticky row">
                {downloaded && (
                  <button
                    className="primary"
                    onClick={() =>
                      canLive ? setLive(true) : camera.current?.click()
                    }
                  >
                    <ScanLine />
                    Scan another
                  </button>
                )}
                <button
                  className={downloaded ? "outline" : "primary"}
                  disabled={!selected.length}
                  onClick={() => {
                    download(selected);
                    setDownloaded(true);
                    window.scrollTo(0, 0);
                  }}
                >
                  <Download />
                  Download contacts
                </button>
              </div>
            </>
          )}
          <details className="add-photos">
            <summary>
              <Plus />
              Add photos
            </summary>
            {buttons}
          </details>
          <button
            className="danger"
            onClick={() => {
              s.clear();
              setDownloaded(false);
            }}
          >
            Clear cards
          </button>
        </>
      )}
    </>
  );
}
