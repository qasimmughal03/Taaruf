import { useState } from "react";
import type { Fields, Candidate } from "@taaruf/shared/domain";
import { Share } from "./Mine";
import { introduction } from "@taaruf/shared/profile";
import { link, mobiles } from "@taaruf/shared/reply";
export function Reply({
  contact,
  sender,
  close,
}: {
  contact: Candidate;
  sender?: Fields;
  close: (edit: boolean) => void;
}) {
  const [text, setText] = useState(
    sender ? introduction(sender) : "Hello, it was a pleasure meeting you.",
  );
  const numbers = mobiles(contact);
  const [index, select] = useState(numbers.length === 1 ? 0 : -1);
  const url = link(contact, index, text);
  return (
    <>
      <button onClick={() => close(false)}>Back to cards</button>
      <h1>Share back</h1>
      <section className="panel">
        <h2>{contact.fields.name}</h2>
        {numbers.length ? (
          <label>
            Recipient mobile
            <select value={index} onChange={(e) => select(+e.target.value)}>
              <option disabled value={-1}>
                Choose one number
              </option>
              {numbers.map((n, i) => (
                <option key={n} value={i}>
                  {n}
                </option>
              ))}
            </select>
          </label>
        ) : (
          <p className="warn">
            No verified mobile format. Check the number, type and country.
          </p>
        )}
        <button onClick={() => close(true)}>Correct recipient</button>
        <label>
          Introduction
          <textarea
            rows={7}
            value={text}
            onChange={(e) => setText(e.target.value)}
          />
        </label>
        <p className="hint">
          WhatsApp will receive this number and text to open a draft. Check that
          the number uses WhatsApp before sending. Share your contact file
          separately.
        </p>
        <button
          className="primary"
          disabled={!url}
          onClick={() => window.open(url, "_blank", "noopener,noreferrer")}
        >
          Open WhatsApp draft
        </button>
        <Share sender={sender} text={text} />
      </section>
    </>
  );
}
