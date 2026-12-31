import { useEffect, useRef, useState } from "react";
import { Camera, Images, X } from "lucide-react";
import { frameGuide, liveFrame } from "@taaruf/ocr/photos";

export function LiveCamera({
  badge,
  onPick,
  onCapture,
  onClose,
}: {
  badge: boolean;
  onPick: (library: boolean) => void;
  onCapture: (file: File) => void;
  onClose: () => void;
}) {
  const video = useRef<HTMLVideoElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const trigger = useRef<() => void>(() => {});
  const [auto, setAuto] = useState(true);
  const automatic = useRef(true);
  const [error, fail] = useState("");
  const [guide, show] = useState<ReturnType<ReturnType<typeof frameGuide>>>();
  const [saving, save] = useState(false);
  useEffect(() => {
    const player = video.current!,
      modal = dialog.current!;
    modal.showModal();
    const probe = document.createElement("canvas");
    const ctx = probe.getContext("2d", { willReadFrequently: true })!;
    let stream: MediaStream | undefined,
      timer = 0,
      closed = false,
      taken = false;
    const track = frameGuide();
    function stop() {
      window.clearTimeout(timer);
      stream?.getTracks().forEach((t) => t.stop());
      player.srcObject = null;
    }
    function unavailable() {
      if (closed) return;
      stop();
      fail(
        "Camera unavailable. Allow camera access in your browser or choose a photo below.",
      );
    }
    function hide() {
      if (document.hidden) {
        closed = true;
        stop();
        onClose();
      }
    }
    function capture() {
      if (taken || closed || !player.videoWidth || player.readyState < 2)
        return;
      taken = true;
      save(true);
      const image = document.createElement("canvas");
      const scale = Math.min(
        1,
        3200 / Math.max(player.videoWidth, player.videoHeight),
      );
      image.width = Math.round(player.videoWidth * scale);
      image.height = Math.round(player.videoHeight * scale);
      try {
        image
          .getContext("2d")!
          .drawImage(player, 0, 0, image.width, image.height);
        stop();
        image.toBlob(
          (blob) => {
            if (closed) return;
            if (!blob) return unavailable();
            onCapture(new File([blob], "camera.jpg", { type: blob.type }));
          },
          "image/jpeg",
          0.95,
        );
      } catch {
        unavailable();
      }
    }
    trigger.current = capture;
    function tick() {
      if (closed || taken) return;
      if (player.videoWidth && player.readyState >= 2) {
        const scale = 420 / Math.max(player.videoWidth, player.videoHeight);
        probe.width = Math.round(player.videoWidth * scale);
        probe.height = Math.round(player.videoHeight * scale);
        ctx.drawImage(player, 0, 0, probe.width, probe.height);
        const { boxes, sharp } = liveFrame(
          ctx.getImageData(0, 0, probe.width, probe.height).data,
          probe.width,
          probe.height,
        );
        const status = track(boxes, sharp, performance.now());
        show(status);
        if (status.ready && automatic.current && !document.hidden)
          return capture();
      }
      timer = window.setTimeout(tick, 145);
    }
    document.addEventListener("visibilitychange", hide);
    async function start() {
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          audio: false,
          video: {
            facingMode: { ideal: "environment" },
            width: { ideal: 1920 },
            height: { ideal: 1080 },
          },
        });
        if (closed) return stop();
        stream.getVideoTracks()[0].onended = unavailable;
        player.srcObject = stream;
        await player.play();
        tick();
      } catch {
        unavailable();
      }
    }
    void start();
    return () => {
      closed = true;
      stop();
      document.removeEventListener("visibilitychange", hide);
      modal.close();
    };
  }, [onCapture, onClose]);
  const b = guide?.box;
  return (
    <dialog
      className="live"
      aria-label="Live scanner"
      ref={dialog}
      onCancel={onClose}
    >
      <div className="row spread">
        <strong>{badge ? "Scan a badge" : "Live scan"}</strong>
        <button aria-label="Close camera" onClick={onClose}>
          <X />
        </button>
      </div>
      <div className="viewfinder" hidden={!!error}>
        <video ref={video} muted playsInline />
        {!b && (
          <div
            className={"aim" + (badge ? " portrait" : "")}
            aria-hidden="true"
          >
            <i />
            <i />
            <i />
            <i />
          </div>
        )}
        {b && (
          <span
            style={{
              left: b.x * 100 + "%",
              top: b.y * 100 + "%",
              width: b.w * 100 + "%",
              height: b.h * 100 + "%",
            }}
          />
        )}
      </div>
      {error ? (
        <div className="camera-recovery">
          <Camera size={42} aria-hidden="true" />
          <p role="alert">{error}</p>
          <button className="primary" onClick={() => onPick(false)}>
            Take photo
          </button>
          <button onClick={() => onPick(true)}>Choose photos</button>
        </div>
      ) : (
        <>
          <progress
            value={guide?.progress ?? 0}
            max="1"
            aria-label="Steadiness"
          />
          <p role="status">
            {saving ? "Capturing…" : (guide?.message ?? "Starting camera…")}
          </p>
          <div className="camera-controls">
            <label className="row">
              <input
                type="checkbox"
                checked={auto}
                onChange={(e) => {
                  automatic.current = e.target.checked;
                  setAuto(e.target.checked);
                }}
              />
              Auto-capture
            </label>
            <button
              className="shutter"
              aria-label="Capture"
              disabled={!guide || saving}
              onClick={() => trigger.current()}
            >
              <Camera />
            </button>
            <button className="from-library" onClick={() => onPick(true)}>
              <Images /> Photos
            </button>
          </div>
        </>
      )}
    </dialog>
  );
}
