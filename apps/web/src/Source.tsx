import { useState, useEffect } from "react";
import { Crop, RotateCw, RefreshCw, ZoomIn, X } from "lucide-react";
import type { Box, Source as ImageSource } from "@taaruf/shared/domain";
import { full } from "@taaruf/ocr/photos";
export function Picture({ blob, alt }: { blob: Blob; alt: string }) {
  const [url, setURL] = useState("");
  useEffect(() => {
    const u = URL.createObjectURL(blob);
    setURL(u);
    return () => URL.revokeObjectURL(u);
  }, [blob]);
  return url ? <img src={url} alt={alt} /> : null;
}
export function Source({
  source: s,
  count,
  retry,
}: {
  source: ImageSource;
  count: number;
  retry: (boxes: Box[], turn: number, add?: boolean) => void;
}) {
  const [zoom, setZoom] = useState(false);
  const [edit, setEdit] = useState(false);
  const [box, setBox] = useState(s.box);
  const [split, setSplit] = useState("none");
  const [ratio, setRatio] = useState(0.5);
  const vertical = split === "vertical";
  function apply() {
    const { x, y, w, h } = box;
    const parts =
      split === "none"
        ? [box]
        : vertical
          ? [
              { ...box, w: w * ratio },
              { ...box, x: x + w * ratio, w: w * (1 - ratio) },
            ]
          : [
              { ...box, h: h * ratio },
              { ...box, y: y + h * ratio, h: h * (1 - ratio) },
            ];
    retry(parts, s.turn);
  }
  return (
    <section data-region={JSON.stringify(s.box)}>
      <button
        className={"preview " + (zoom ? "zoom" : "")}
        aria-label={zoom ? "Zoom out" : "Zoom in"}
        onClick={() => setZoom(!zoom)}
      >
        <Picture blob={s.crop} alt="Detected card" />
        <span>{zoom ? <X /> : <ZoomIn />}</span>
      </button>
      <div className="row tools">
        <button onClick={() => setEdit(!edit)}>
          <Crop />
          Original & crop
        </button>
        <button onClick={() => retry([s.box], (s.turn + 90) % 360)}>
          <RotateCw />
          Rotate
        </button>
        <button onClick={() => retry([s.box], s.turn)}>
          <RefreshCw />
          Retry
        </button>
      </div>
      {edit && (
        <div className="cut">
          <p>
            {count} {count === 1 ? "card" : "cards"} from this photo. Adjust the
            edges to recover a missed card.
          </p>
          <div className="frame">
            <Picture blob={s.photo} alt="Original photo" />
            <div
              style={{
                left: box.x * 100 + "%",
                top: box.y * 100 + "%",
                width: box.w * 100 + "%",
                height: box.h * 100 + "%",
              }}
            >
              {split !== "none" && (
                <i
                  style={
                    vertical
                      ? { left: ratio * 100 + "%", height: "100%" }
                      : { top: ratio * 100 + "%", width: "100%" }
                  }
                />
              )}
            </div>
          </div>
          <button onClick={() => setBox(full)}>Use full photo</button>
          {(["x", "y", "w", "h"] as const).map((k, i) => {
            const horizontal = i % 2 === 0;
            const end = horizontal ? box.x + box.w : box.y + box.h;
            const start = horizontal ? box.x : box.y;
            return (
              <label key={k}>
                {["Left", "Top", "Right", "Bottom"][i]}
                <input
                  type="range"
                  min={i < 2 ? 0 : start + 0.05}
                  max={i < 2 ? end - 0.05 : 1}
                  step=".005"
                  value={i < 2 ? start : end}
                  onChange={(e) => {
                    const n = Number(e.target.value);
                    setBox(
                      i < 2
                        ? { ...box, [k]: n, [horizontal ? "w" : "h"]: end - n }
                        : { ...box, [k]: n - start },
                    );
                  }}
                />
              </label>
            );
          })}
          <label>
            Split
            <select value={split} onChange={(e) => setSplit(e.target.value)}>
              <option value="none">One card</option>
              <option value="vertical">Side by side</option>
              <option value="horizontal">Top and bottom</option>
            </select>
          </label>
          {split !== "none" && (
            <label>
              Divider
              <input
                type="range"
                min=".1"
                max=".9"
                step=".01"
                value={ratio}
                onChange={(e) => setRatio(Number(e.target.value))}
              />
            </label>
          )}
          <button onClick={apply}>Read crop</button>
          {split === "none" && (
            <button onClick={() => retry([box], s.turn, true)}>
              Add as new card
            </button>
          )}
        </div>
      )}
    </section>
  );
}
