import { useEffect, useState } from "react";
import { Download, QrCode } from "lucide-react";
import { candidate, type Fields } from "@taaruf/shared/domain";
import { vcards } from "@taaruf/shared/export";

function Code({ sender }: { sender: Fields }) {
  const [image, setImage] = useState<string>();
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    let active = true;
    async function generate() {
      const payload = vcards([
        { ...candidate(sender), reviewed: true, selected: true },
      ]);
      if (new TextEncoder().encode(payload).length > 1400)
        throw Error("Too large for a phone display");
      const { default: qr } = await import("qrcode");
      const png = await qr.toDataURL(payload, {
        width: 768,
        margin: 4,
        errorCorrectionLevel: "M",
        color: { dark: "#112344", light: "#ffffff" },
      });
      if (active) setImage(png);
    }
    void generate().catch(() => {
      if (active) setFailed(true);
    });
    return () => {
      active = false;
    };
  }, [sender]);
  return (
    <section className="qr-card" aria-label="Personal QR card">
      <strong dir="auto">{sender.name}</strong>
      <p dir="auto">
        {[sender.title, sender.company].filter(Boolean).join(" · ")}
      </p>
      {failed ? (
        <p role="alert">
          Couldn’t create a readable QR code. Shorten your details or use
          Download contacts.
        </p>
      ) : image ? (
        <>
          <img src={image} alt="Scan to save my contact" />
          <a className="qr-save" href={image} download="taaruf-contact.png">
            <Download size={18} />
            Save QR image
          </a>
        </>
      ) : (
        <p role="status">Preparing code…</p>
      )}
    </section>
  );
}
export function CardQR({ sender }: { sender: Fields }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="qr-section">
      <button
        className="primary"
        aria-expanded={open}
        onClick={() => setOpen(!open)}
      >
        <QrCode />
        {open ? "Hide QR code" : "Show QR code"}
      </button>
      <small>
        Anyone scanning the code gets your confirmed contact details, including
        any selected notes.
      </small>
      {open && <Code sender={sender} />}
    </div>
  );
}
