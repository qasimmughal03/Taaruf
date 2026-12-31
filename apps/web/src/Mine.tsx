import { useState } from "react";
import { Pencil, Share2, Copy } from "lucide-react";
import { CardQR } from "./CardQR";
import { Collect } from "./Collect";
import { Editor } from "@taaruf/ui/Fields";
import { blank, candidate, problems, type Fields } from "@taaruf/shared/domain";
import { forget, introduction, load, remember } from "@taaruf/shared/profile";
import { contactFile, download } from "@taaruf/shared/export";
import type { Scanner } from "./useScanner";
export function Share({ sender, text }: { sender?: Fields; text: string }) {
  const [notice, set] = useState("");
  const card = sender
    ? [{ ...candidate(sender), reviewed: true, selected: true }]
    : [];
  async function share() {
    if (!sender) {
      set("Create My card to share your contact file.");
      return;
    }
    const files = [contactFile(card)];
    try {
      if (navigator.canShare?.({ files })) await navigator.share({ files });
      else {
        download(card);
        set("Attach the downloaded file separately.");
      }
    } catch {
      set("Sharing closed. You can download the file instead.");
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
        <button onClick={share}>
          <Share2 />
          Share contact
        </button>
        {sender && (
          <button onClick={() => download(card)}>Download contacts</button>
        )}
      </div>
      <p role="status">{notice}</p>
    </>
  );
}
export function Mine({
  scanner,
  sender,
  save,
}: {
  scanner: Scanner;
  sender?: Fields;
  save: (f?: Fields) => void;
}) {
  const [form, edit] = useState<Fields>();
  const [opt, toggle] = useState(() => !!load());
  const [error, warn] = useState("");
  function accept(f: Fields) {
    try {
      remember(f, opt);
      save(f);
      edit(undefined);
      scanner.clear();
      warn("");
    } catch {
      warn("Storage unavailable. Uncheck Remember and try again.");
    }
  }
  return (
    <>
      <h1>My card</h1>
      {error && <p className="warn">{error}</p>}
      {form ? (
        <div className="panel">
          <p className="lead">
            Include only the details you want to share. Leave optional fields
            blank.
          </p>
          <Editor fields={form} mine onChange={edit} />
          <h2>Introduction</h2>
          <pre>{introduction(form)}</pre>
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
            <button onClick={() => edit(undefined)}>Cancel</button>
            <button
              className="primary"
              disabled={!!problems(form).length}
              onClick={() => accept(form)}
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
            {opt
              ? "Remembered on this browser only."
              : "Available until you reload or close this tab."}
          </p>
          <div className="row">
            <button onClick={() => edit(sender)}>
              <Pencil />
              Edit
            </button>
            <button
              className="danger"
              onClick={() => {
                try {
                  if (opt) forget();
                  toggle(false);
                  save();
                  scanner.clear();
                } catch {
                  warn(
                    "Could not remove data. Clear this site’s browser storage.",
                  );
                }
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
                Create a portable introduction from your visiting card.
              </p>
              <button className="outline" onClick={() => edit(blank())}>
                <Pencil />
                Enter manually
              </button>
            </>
          )}
          <Collect scanner={scanner} mine confirm={(c) => edit(c.fields)} />
        </>
      )}
    </>
  );
}
