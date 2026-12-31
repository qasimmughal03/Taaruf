import { ScanLine, ContactRound, Lightbulb, ShieldCheck } from "lucide-react";
import { useState } from "react";
import { Mine } from "./Mine";
import { Reply } from "./ReplyForm";
import type { Candidate } from "@taaruf/shared/domain";
import { load } from "@taaruf/shared/profile";
import { Collect } from "./Collect";
import { useScanner } from "./useScanner";
import "@fontsource/manrope/latin-500.css";
import "@fontsource/manrope/latin-700.css";
import "@fontsource/manrope/latin-800.css";
import "./style.css";
export function App() {
  const scanner = useScanner(
      !!document.querySelector('meta[name="taaruf-diagnostics"]'),
    ),
    own = useScanner();
  const [mine, setMine] = useState(false);
  const [sender, save] = useState(() => load());
  const [target, setTarget] = useState<Candidate>();
  const [tips, show] = useState(false);
  const empty = !scanner.cards.length && !scanner.busy;
  return (
    <>
      <header>
        <div className="bar row spread">
          <div className="brand row">
            <svg
              width="38"
              height="38"
              viewBox="0 0 40 40"
              fill="none"
              aria-hidden="true"
            >
              <rect
                x="1"
                y="10"
                width="30"
                height="21"
                rx="5"
                transform="rotate(-14 1 10)"
                fill="#90b4ff"
              />
              <rect
                x="7"
                y="12"
                width="32"
                height="22"
                rx="5"
                fill="#275cf3"
                stroke="white"
                strokeWidth="2"
              />
              <path
                d="M14 20h17m-8 0v8"
                stroke="white"
                strokeWidth="3"
                strokeLinecap="round"
              />
            </svg>
            Taaruf
          </div>
          <nav className="row">
            <button
              disabled={!!own.busy}
              onClick={() => setMine(false)}
              aria-current={!mine ? "page" : undefined}
            >
              <ScanLine />
              Collect cards
            </button>
            <button
              disabled={!!scanner.busy}
              onClick={() => setMine(true)}
              aria-current={mine ? "page" : undefined}
            >
              <ContactRound />
              My card
            </button>
          </nav>
        </div>
      </header>
      <main className={(mine ? own : scanner).card ? "reading" : ""}>
        {mine ? (
          <Mine scanner={own} sender={sender} save={save} />
        ) : target ? (
          <Reply
            contact={target}
            sender={sender}
            close={(edit) => {
              if (edit) scanner.setCurrent(target.id);
              setTarget(undefined);
            }}
          />
        ) : (
          <>
            <div className="row spread">
              <h1>
                {scanner.card && !scanner.busy
                  ? "Review cards"
                  : "Collect cards"}
              </h1>
              {empty && (
                <button onClick={() => show(!tips)} aria-expanded={tips}>
                  <Lightbulb />
                  Photo tips
                </button>
              )}
            </div>
            {empty && (
              <p className="lead">Turn visiting cards into phone contacts.</p>
            )}
            {tips && empty && (
              <div className="hint">
                Lay one or two cards flat on a dark surface with space between
                them. Keep all edges in view and avoid glare. Scan more photos
                for a larger batch. English text recognition only. JPEG or PNG
                up to 14 MB each.{" "}
                {window.isSecureContext
                  ? "For Live scan, hold one card steady until the shutter fires."
                  : "Live scan needs HTTPS or localhost. Use Take photo on this connection."}
              </div>
            )}
            <Collect
              scanner={scanner}
              reply={(c) => {
                setTarget(c);
                window.scrollTo(0, 0);
              }}
            />
            {empty && (
              <div className="privacy row">
                <ShieldCheck />
                Photos stay on this device
              </div>
            )}
          </>
        )}
      </main>
    </>
  );
}
