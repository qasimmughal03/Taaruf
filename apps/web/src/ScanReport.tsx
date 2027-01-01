import { useState } from "react";
import { Activity, Send } from "lucide-react";
import type { Candidate } from "@taaruf/shared/domain";
import {
  affectedFields,
  type AffectedField,
  issues,
  makeReport,
  type Measurement,
} from "@taaruf/shared/diagnostics";
import { Picture } from "./Source";

export function Diagnostics({
  measurement: m,
  card,
}: {
  measurement: Measurement;
  card?: Candidate;
}) {
  const [issue, choose] = useState<keyof typeof issues | "">(
    m.stage === "complete" ? "" : "failure",
  );
  const [state, set] = useState("");
  const [pending, sending] = useState(false);
  const [receipt, received] = useState("");
  const [affected, setAffected] = useState<AffectedField>("unspecified");
  const askField = issue === "fields" || issue === "text";
  const report = issue
    ? makeReport(m, issue, card, askField ? affected : "unspecified")
    : undefined;
  const source = card?.source;
  async function send() {
    if (!report || pending) return;
    sending(true);
    set("");
    const stop = new AbortController();
    const timer = setTimeout(() => stop.abort(), 10000);
    try {
      const res = await fetch("/__scan-report", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(report),
        credentials: "omit",
        redirect: "error",
        signal: stop.signal,
      });
      if (res.status === 400) {
        set(
          "Report format not accepted. Check that your laptop and phone are on the same build.",
        );
        return;
      }
      if (!res.ok) throw Error();
      const data = await res.json();
      if (!/^[0-9a-f]{8}$/.test(data.id)) throw Error();
      received(data.id);
    } catch {
      set("No receipt from the laptop. Check Wi-Fi and try again.");
    } finally {
      clearTimeout(timer);
      sending(false);
    }
  }
  return (
    <div className="diagnostic">
      <h2>
        <Activity size={20} /> Scan diagnostics
      </h2>
      {source && (
        <>
          <div className="figures">
            <figure>
              <div className="overlay">
                <Picture
                  blob={source.photo}
                  alt="Photo with detected boundaries"
                />
                {m.boxes.map((b, i) => (
                  <span
                    key={i}
                    className={source.box === b ? "chosen" : ""}
                    style={{
                      left: b.x * 100 + "%",
                      top: b.y * 100 + "%",
                      width: b.w * 100 + "%",
                      height: b.h * 100 + "%",
                    }}
                  />
                ))}
              </div>
              <figcaption>
                Original · {m.boxes.length}{" "}
                {m.boxes.length === 1 ? "region" : "regions"}
              </figcaption>
            </figure>
            <figure>
              <Picture blob={source.crop} alt="Image read by OCR" />
              <figcaption>OCR input · {m.turn}°</figcaption>
            </figure>
          </div>
          <p>
            {card.engine} · OCR confidence{" "}
            {m.confidence < 0 ? "unavailable" : m.confidence + "/100"} ·{" "}
            {Math.round(m.elapsedMs)} ms
          </p>
          {card.interpreted && (
            <small>MiniLM helped interpret the text on this device.</small>
          )}
          <small>
            This OCR score is not a probability of accuracy. Check every digit.
          </small>
          <details>
            <summary>Recognized text and fields on this phone</summary>
            <pre>{card.raw || "No text found"}</pre>
            {card.initialEmployeeNumber !== undefined && (
              <p>
                <b>Employee number</b> ·{" "}
                {card.initialEmployeeNumber || "Check the photo"}
              </p>
            )}
            {Object.entries(card.original)
              .filter(
                ([k, v]) =>
                  k !== "country" && k !== "phones" && k !== "details" && v,
              )
              .map(([k, v]) => (
                <p key={k}>
                  <b>{k}</b> · {String(v)}
                </p>
              ))}
            {card.original.details?.map((d, i) => (
              <p key={"detail" + i}>
                <b>{d.label || "Unassigned"}</b> · {d.value}
              </p>
            ))}
            {card.original.phones.map((p, i) => (
              <p key={i}>
                <b>{p.label}</b> · {p.value} {p.ext}
              </p>
            ))}
          </details>
        </>
      )}
      {!source && <p>Last scan stage · {m.stage}</p>}
      {receipt ? (
        <p role="status" className="hint">
          Report received · <b>{receipt}</b>. Tell Codex this code in chat.
        </p>
      ) : (
        <>
          <label>
            What went wrong?
            <select
              value={issue}
              onChange={(e) => choose(e.target.value as keyof typeof issues)}
            >
              <option value="" disabled>
                Choose an issue
              </option>
              {Object.entries(issues).map(([key, label]) => (
                <option key={key} value={key}>
                  {label}
                </option>
              ))}
            </select>
          </label>
          {askField && (
            <label>
              Affected field (optional)
              <select
                value={affected}
                onChange={(e) => setAffected(e.target.value as AffectedField)}
              >
                {Object.entries(affectedFields).map(([key, label]) => (
                  <option key={key} value={key}>
                    {label}
                  </option>
                ))}
              </select>
            </label>
          )}
          <p>
            Your laptop receives the issue, selected category, scan
            measurements, field presence (including employee number), extra
            field count and whether extras contain digits. Photos, text, labels
            and values stay on this phone. Reports expire after one hour.
          </p>
          {report && (
            <details>
              <summary>See exact report</summary>
              <pre>{JSON.stringify(report, null, 2)}</pre>
            </details>
          )}
          <button
            className="primary"
            disabled={!issue || pending}
            onClick={send}
          >
            <Send />
            {pending ? "Sending…" : "Send report to laptop"}
          </button>
          {state && <p role="alert">{state}</p>}
        </>
      )}
    </div>
  );
}
