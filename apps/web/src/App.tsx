import { ScanLine, ContactRound } from "lucide-react";
import { useEffect, useState } from "react";
import { Mine } from "./Mine";
import { Reply, type Draft } from "./ReplyForm";
import { mobiles } from "@taaruf/shared/reply";
import { introduction, load } from "@taaruf/shared/profile";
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
  const [draft, setDraft] = useState<Draft>();
  const target =
    draft && scanner.cards.find((c) => c.id === draft.id && c.reviewed);
  // Re-read the current reviewed card. A retry, edit, removal or clear
  // must not leave a usable draft pointing at an old recipient.
  useEffect(() => {
    if (draft && !target) setDraft(undefined);
  }, [target, draft]);
  function returnToReply() {
    setMine(false);
    window.scrollTo(0, 0);
  }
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
      <main
        className={
          (mine ? own : scanner).card
            ? "reading"
            : !mine && empty
              ? "start"
              : ""
        }
      >
        {mine ? (
          <Mine
            scanner={own}
            sender={sender}
            backToReply={draft?.open && target ? returnToReply : undefined}
            save={(next) => {
              // First-time setup keeps custom text. A removed or replaced
              // profile must not leave its details in a personalized draft.
              if (
                draft &&
                sender &&
                (!next || introduction(sender) !== introduction(next))
              )
                setDraft({ ...draft, editedText: undefined });
              save(next);
            }}
          />
        ) : draft?.open && target ? (
          <Reply
            contact={target}
            draft={draft}
            change={setDraft}
            createSender={() => {
              setMine(true);
              window.scrollTo(0, 0);
            }}
            sender={sender}
            close={(edit) => {
              if (edit) scanner.setCurrent(target.id);
              setDraft({ ...draft, open: false });
            }}
          />
        ) : (
          <>
            {!empty && !scanner.busy && !scanner.card && <h1>Your cards</h1>}
            <Collect
              scanner={scanner}
              reply={(c) => {
                const numbers = mobiles(c);
                if (
                  draft?.id === c.id &&
                  (!draft.mobile || numbers.includes(draft.mobile))
                ) {
                  setDraft({ ...draft, open: true });
                } else {
                  setDraft({
                    id: c.id,
                    mobile: numbers.length === 1 ? numbers[0] : "",
                    open: true,
                  });
                }
                window.scrollTo(0, 0);
              }}
            />
          </>
        )}
      </main>
    </>
  );
}
