import { useState } from "react";
import { Pencil, Share2, Copy } from "lucide-react";
import { ImportContact } from "./ImportContact";
import { CardQR } from "./CardQR";
import { Collect } from "./Collect";
import { Editor } from "@taaruf/ui/Fields";
import { blank, candidate, problems, type Fields } from "@taaruf/shared/domain";
import { forget, introduction, load, remember } from "@taaruf/shared/profile";
import { android, shareOnAndroid } from "./contactEditor";
import { contactFile, download, vcards } from "@taaruf/shared/export";
import type { Scanner } from "./useScanner";
export function Share({ sender, text }: { sender?: Fields; text: string }) {
  const [notice, set] = useState("");
  const card = sender
    ? [{ ...candidate(sender), reviewed: true, selected: true }]
    : [];
  async function share(file: boolean) {
    set("");
    try {
      if (android) {
        await shareOnAndroid(file ? { vcard: vcards(card) } : { text });
      } else {
        const payload = file ? { files: [contactFile(card)] } : { text };
        if (!navigator.share || (file && !navigator.canShare?.(payload)))
          throw new Error();
        await navigator.share(payload);
      }
      set("Check the receiving app to finish sharing.");
    } catch (error) {
      set(
        error instanceof DOMException && error.name === "AbortError"
          ? "Sharing cancelled."
          : file && !android
            ? "File sharing unavailable. Download the contact or copy the text."
            : "Sharing unavailable. Copy the text instead.",
      );
    }
  }
  return (
    <>
      <div className="row">
        <button
          disabled={!text.trim()}
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(text);
              set("Copied");
            } catch {
              set("Select the text above and copy it manually.");
            }
          }}
        >
          <Copy />
          Copy text
        </button>
        {(android || typeof navigator.share === "function") && (
          <button disabled={!text.trim()} onClick={() => share(false)}>
            <Share2 /> Share text
          </button>
        )}
        {sender && (
          <button onClick={() => share(true)}>
            <Share2 />
            Share contact
          </button>
        )}
        {sender && !android && (
          <button onClick={() => download(card)}>Download contacts</button>
        )}
      </div>
      <p role="status">{notice}</p>
    </>
  );
}
const optional = {
  title: "Job title",
  company: "Company",
  services: "Services",
  email: "Email",
  website: "Website",
  address: "Address",
} as const;
const keys = Object.keys(optional) as (keyof typeof optional)[];

export function Mine({
  scanner,
  sender,
  save,
  backToReply,
}: {
  scanner: Scanner;
  sender?: Fields;
  save: (f?: Fields) => void;
  backToReply?: () => void;
}) {
  const [form, edit] = useState<Fields>();
  const [remembered, setRemembered] = useState(() => !!load());
  const [opt, toggle] = useState(false);
  const [error, warn] = useState("");
  const [imported, setImported] = useState(false);
  const [hidden, hide] = useState<string[]>([]);
  const approved = form && {
    ...form,
    ...Object.fromEntries(
      keys.filter((k) => hidden.includes(k)).map((k) => [k, ""]),
    ),
    phones: form.phones.filter((_, i) => !hidden.includes("phone" + i)),
    details: form.details?.filter((d) => d.include === true),
  };
  function change(next: Fields) {
    // Removing an earlier number must not expose a hidden one.
    if (form && next.phones.length < form.phones.length) {
      hide([
        ...hidden.filter((k) => !k.startsWith("phone")),
        ...next.phones.flatMap((p, i) =>
          hidden.includes("phone" + form.phones.indexOf(p))
            ? ["phone" + i]
            : [],
        ),
      ]);
    }
    edit(next);
  }
  function choice(key: string, label: string) {
    return (
      <label className="row" key={key}>
        <input
          type="checkbox"
          checked={!hidden.includes(key)}
          onChange={(e) =>
            hide(
              e.target.checked
                ? hidden.filter((k) => k !== key)
                : [...hidden, key],
            )
          }
        />
        Include {label}
      </label>
    );
  }
  function beginEdit(fields: Fields, scanned = false) {
    setImported(false);
    hide(
      scanned
        ? fields.phones.flatMap((p, i) =>
            p.label === "Mobile" || p.label === "Other" ? ["phone" + i] : [],
          )
        : [],
    );
    toggle(remembered);
    edit(fields);
    warn("");
  }
  function accept(f: Fields) {
    try {
      if (remembered && !opt) forget();
      else remember(f, opt);
      setRemembered(opt);
      save(f);
      edit(undefined);
      scanner.clear();
      warn("");
      backToReply?.();
    } catch {
      warn(
        remembered && !opt
          ? "Could not remove data. Clear this site’s browser storage."
          : "Storage unavailable. Uncheck Remember and try again.",
      );
    }
  }
  return (
    <>
      {backToReply && !form && (
        <button disabled={!!scanner.busy} onClick={backToReply}>
          Back to reply
        </button>
      )}
      <h1>My card</h1>
      {error && <p className="warn">{error}</p>}
      {form && approved ? (
        <div className="panel">
          <p className="lead">
            Include only the details you want to share. Leave optional fields
            blank.
          </p>
          {imported && (
            <p className="hint" role="status">
              Check your name and select the details to include below. We import
              one email, website and address. Notes, photos and unsupported
              links stay out.
            </p>
          )}
          <Editor fields={form} mine onChange={change} />
          {(keys.some((k) => form[k]) || form.phones.length > 0) && (
            <fieldset className="sharing-fields">
              <legend>Choose what to share</legend>
              <p className="hint">
                Only checked details join your name in My card, QR, messages and
                saved profile. Unchecked details are discarded when you confirm.
              </p>
              {keys.map((k) => form[k] && choice(k, optional[k]))}
              {form.phones.map((p, i) =>
                choice("phone" + i, p.label + " " + p.value),
              )}
            </fieldset>
          )}
          <h2>Introduction</h2>
          <pre dir="auto">{introduction(approved)}</pre>
          <label className="row">
            <input
              type="checkbox"
              checked={opt}
              onChange={(e) => toggle(e.target.checked)}
            />
            Remember on this browser
          </label>
          <p>
            Only these confirmed details will stay on this device. Clearing
            browser data removes them.
          </p>
          <div className="sticky row">
            <button
              onClick={() => {
                edit(undefined);
                warn("");
                backToReply?.();
              }}
            >
              Cancel
            </button>
            <button
              className="primary"
              disabled={!!problems(approved).length}
              onClick={() => accept(approved)}
            >
              Confirm my card
            </button>
          </div>
        </div>
      ) : sender ? (
        <div className="panel">
          <h2>Introduction</h2>
          <pre>{introduction(sender)}</pre>
          <CardQR sender={sender} />
          <Share sender={sender} text={introduction(sender)} />
          <p>
            {remembered
              ? "Remembered on this device only."
              : "Available for this session only."}
          </p>
          <div className="row">
            <button onClick={() => beginEdit(sender)}>
              <Pencil />
              Edit
            </button>
            <button
              className="danger"
              onClick={() => {
                try {
                  forget();
                  warn("");
                } catch {
                  if (remembered) {
                    warn(
                      "Could not remove data. Clear this site’s browser storage.",
                    );
                    return;
                  }
                  warn(
                    "Removed from this tab. Browser storage could not be cleared. Check your site settings.",
                  );
                }
                setRemembered(false);
                save();
                scanner.clear();
              }}
            >
              Forget
            </button>
          </div>
        </div>
      ) : (
        <>
          {!scanner.cards.length && !scanner.busy && (
            <>
              <p className="lead">
                Scan your card, import one .vcf file or enter your details.
              </p>
              <div className="row">
                <ImportContact
                  choose={(fields) => {
                    beginEdit(fields);
                    setImported(true);
                    hide([
                      ...keys.filter((k) => fields[k]),
                      ...fields.phones.map((_, i) => "phone" + i),
                    ]);
                  }}
                />
                <button className="outline" onClick={() => beginEdit(blank())}>
                  <Pencil />
                  Enter manually
                </button>
              </div>
            </>
          )}
          <Collect
            scanner={scanner}
            mine
            confirm={(c) => beginEdit(c.fields, true)}
          />
        </>
      )}
    </>
  );
}
