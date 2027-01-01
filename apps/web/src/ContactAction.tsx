import { useLayoutEffect, useState, useRef } from "react";
import { Download, UserRoundPlus } from "lucide-react";
import { contactFile, download } from "@taaruf/shared/export";
import type { Candidate } from "@taaruf/shared/domain";

import { installedApp, openContact } from "./contactEditor";

export type Handoff = "sheet" | "file" | "saved";

function supportsVCard() {
  try {
    const file = new File([], "contacts.vcf", {
      type: "text/vcard;charset=utf-8",
    });
    return !!navigator.share && !!navigator.canShare?.({ files: [file] });
  } catch {
    return false;
  }
}

export function ContactAction({
  cards,
  disabled,
  retry,
  start,
  finish,
}: {
  cards: Candidate[];
  disabled: boolean;
  retry?: boolean;
  start?: () => void;
  finish: (via: Handoff) => void;
}) {
  const [supported] = useState(() => !installedApp && supportsVCard());
  const [issue, setIssue] = useState("");
  const [pending, setPending] = useState(false);
  // A delayed sheet result must never confirm a newer correction or selection.
  const request = useRef(0);
  useLayoutEffect(() => {
    setPending(false);
    setIssue("");
    return () => {
      request.current++;
    };
  }, [cards]);
  const share = supported && !retry;
  const add = installedApp || share;
  function saveFile() {
    download(cards);
    finish("file");
  }
  async function choose() {
    if (!add) return saveFile();
    const attempt = ++request.current;
    setIssue("");
    setPending(true);
    try {
      if (installedApp) {
        start?.();
        const status = await openContact(cards[0]);
        if (attempt !== request.current) return;
        if (status === "saved") finish("saved");
        else
          setIssue(
            status === "cancelled"
              ? "Cancelled. Your edits are still here."
              : "Save unconfirmed. Check Contacts before trying again.",
          );
        return;
      }
      const files = [contactFile(cards)];
      if (!navigator.canShare({ files }))
        throw new Error("Unsupported contact file");
      await navigator.share({ files });
    } catch (error) {
      if (attempt === request.current)
        setIssue(
          installedApp
            ? "Couldn’t open Contacts. Your edits are still here."
            : error instanceof DOMException && error.name === "AbortError"
              ? "Sharing cancelled."
              : "Sharing unavailable.",
        );
      return;
    } finally {
      if (attempt === request.current) setPending(false);
    }
    if (attempt === request.current) finish("sheet");
  }
  return (
    <>
      <button
        className={retry && !installedApp ? "outline" : "primary"}
        disabled={disabled || pending}
        onClick={choose}
      >
        {add ? <UserRoundPlus /> : <Download />}
        {add
          ? !installedApp && cards.length > 1
            ? "Add " + cards.length + " contacts"
            : "Add to Contacts"
          : "Download contacts"}
      </button>
      {installedApp && (issue || cards.length > 1) && (
        <span className="contact-help" role="status">
          {issue || "Next · " + cards[0].fields.name + " · Save one at a time"}
        </span>
      )}
      {!add && !retry && (
        <span className="contact-help">
          Tap Open on <b>contacts.vcf</b>, then import in Contacts.
        </span>
      )}
      {share && (
        <div className="contact-help" role="status">
          {issue || "Choose Contacts if listed."}{" "}
          <button disabled={disabled || pending} onClick={saveFile}>
            Download .vcf
          </button>
        </div>
      )}
    </>
  );
}
