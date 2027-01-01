import { useEffect, useRef, useState } from "react";
import { ContactRound } from "lucide-react";
import type { Fields } from "@taaruf/shared/domain";

export function ImportContact({
  choose,
}: {
  choose: (fields: Fields) => void;
}) {
  const picker = useRef<HTMLInputElement>(null);
  const request = useRef(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  useEffect(
    () => () => {
      request.current++;
    },
    [],
  );
  async function read(file: File) {
    const id = ++request.current;
    setError("");
    setLoading(true);
    try {
      const { readContact, maxContactBytes } =
        await import("@taaruf/shared/import");
      if (file.size > maxContactBytes) throw Error("Too large");
      const source = new TextDecoder("utf-8", { fatal: true }).decode(
        await file.arrayBuffer(),
      );
      if (request.current === id) choose(readContact(source));
    } catch {
      if (request.current === id)
        setError(
          "Choose one UTF-8 vCard (.vcf) in version 3.0 or 4.0, up to 256 KB, or enter your details manually.",
        );
    } finally {
      if (request.current === id) setLoading(false);
    }
  }
  return (
    <>
      <input
        ref={picker}
        type="file"
        hidden
        accept=".vcf,text/vcard,text/x-vcard"
        aria-label="Choose a vCard"
        onChange={(e) => {
          const file = e.currentTarget.files?.[0];
          e.currentTarget.value = "";
          if (file) void read(file);
        }}
      />
      <button
        className="outline"
        disabled={loading}
        onClick={() => picker.current?.click()}
      >
        <ContactRound />
        {loading ? "Reading contact…" : "Import contact"}
      </button>
      {error && (
        <p className="warn" role="alert">
          {error}
        </p>
      )}
    </>
  );
}
