import type { Fields, Candidate } from "@taaruf/shared/domain";
import { Share } from "./Mine";
import { introduction } from "@taaruf/shared/profile";
import { link, mobiles } from "@taaruf/shared/reply";
export type Draft = {
  id: string;
  open: boolean;
  mobile: string;
  // Undefined follows My card until the first edit, including a deliberate blank.
  editedText?: string;
};
export function Reply({
  draft,
  change,
  createSender,
  contact,
  sender,
  close,
}: {
  draft: Draft;
  change: (next: Draft) => void;
  createSender: () => void;
  contact: Candidate;
  sender?: Fields;
  close: (edit: boolean) => void;
}) {
  const text =
    draft.editedText ??
    (sender ? introduction(sender) : "Hello, it was a pleasure meeting you.");
  const numbers = mobiles(contact);
  const url = link(contact, numbers.indexOf(draft.mobile), text);
  return (
    <>
      <button onClick={() => close(false)}>Back to cards</button>
      <h1>Share back</h1>
      <section className="panel">
        <h2>{contact.fields.name}</h2>
        {numbers.length ? (
          <label>
            Recipient mobile
            <select
              value={draft.mobile}
              onChange={(e) => change({ ...draft, mobile: e.target.value })}
            >
              <option disabled value="">
                Choose one number
              </option>
              {numbers.map((n) => (
                <option key={n} value={n}>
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
        {!sender && (
          <button className="outline" onClick={createSender}>
            Create My card
          </button>
        )}
        <label>
          Introduction
          <textarea
            rows={7}
            value={text}
            onChange={(e) => change({ ...draft, editedText: e.target.value })}
          />
        </label>
        <p className="hint">
          WhatsApp will receive this number and text to open a draft. Check that
          the number uses WhatsApp before sending.{" "}
          {sender &&
            "The separate contact file keeps your confirmed My card details, even if you edit this message."}
        </p>
        <button
          className="primary"
          disabled={!url}
          onClick={() => window.open(url, "_blank", "noopener,noreferrer")}
        >
          Open WhatsApp draft
        </button>
        <p className="hint">
          If WhatsApp doesn’t open, copy the introduction below and paste it into
          the correct chat. Opening a draft never sends it.
        </p>
        {sender && (
          <details>
            <summary>Preview contact file</summary>
            <pre dir="auto">{introduction(sender)}</pre>
          </details>
        )}
        <Share sender={sender} text={text} />
      </section>
    </>
  );
}
