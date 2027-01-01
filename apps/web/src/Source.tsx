import { useState, useEffect } from "react";
import { Crop, RotateCw, RefreshCw, ZoomIn, X } from "lucide-react";
import type { Box, Source as ImageSource } from "@taaruf/shared/domain";
import { full, projection } from "@taaruf/ocr/photos";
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
  const [box, setBox] = useState<Box>({
    x: s.box.x,
    y: s.box.y,
    w: s.box.w,
    h: s.box.h,
  });
  const [corners, setCorners] = useState(s.box.corners);
  const [active, setActive] = useState(0);
  const labels = ["Top left", "Top right", "Bottom right", "Bottom left"];
  function place(x: number, y: number) {
    setCorners((old) => old?.map((p, i) => (i === active ? [x, y] : p)));
  }
  function region(): Box {
    if (!corners) return box;
    const xs = corners.map((p) => p[0]),
      ys = corners.map((p) => p[1]);
    const x = Math.min(...xs),
      y = Math.min(...ys);
    return { x, y, w: Math.max(...xs) - x, h: Math.max(...ys) - y, corners };
  }
  const invalid = !!corners && !projection(corners);
  const [split, setSplit] = useState("none");
  const [ratio, setRatio] = useState(0.5);
  const vertical = split === "vertical";
  function apply() {
    const { x, y, w, h } = box;
    const parts =
      split === "none"
        ? [region()]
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
            {corners ? (
              <svg
                className="corner-guide"
                viewBox="0 0 100 100"
                preserveAspectRatio="none"
                aria-hidden="true"
                onClick={(e) => {
                  const r = e.currentTarget.getBoundingClientRect();
                  place(
                    (e.clientX - r.left) / r.width,
                    (e.clientY - r.top) / r.height,
                  );
                }}
              >
                <polygon
                  points={corners
                    .map((p) => p.map((v) => v * 100).join(","))
                    .join(" ")}
                  stroke={invalid ? "#9a2600" : "#1758ee"}
                  strokeWidth=".65"
                  fill="#3169ff22"
                />
                {corners.map(([x, y], i) => (
                  <circle
                    key={i}
                    cx={x * 100}
                    cy={y * 100}
                    r={i === active ? 2.6 : 1.6}
                    fill={i === active ? "#ffb300" : "white"}
                    stroke="#1544b5"
                    strokeWidth=".6"
                  />
                ))}
              </svg>
            ) : (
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
            )}
          </div>
          <button
            aria-pressed={!!corners}
            onClick={() => {
              setSplit("none");
              setActive(0);
              setCorners(
                corners
                  ? undefined
                  : [
                      [box.x, box.y],
                      [box.x + box.w, box.y],
                      [box.x + box.w, box.y + box.h],
                      [box.x, box.y + box.h],
                    ],
              );
            }}
          >
            Correct perspective
          </button>
          {corners ? (
            <>
              <p>
                Choose a corner and tap its position in the original photo, or
                use the sliders.
              </p>
              <label>
                Corner
                <select
                  value={active}
                  onChange={(e) => setActive(Number(e.target.value))}
                >
                  {labels.map((l, i) => (
                    <option value={i} key={l}>
                      {l}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Horizontal position
                <input
                  type="range"
                  min="0"
                  max="1"
                  step=".001"
                  value={corners[active][0]}
                  onChange={(e) =>
                    place(Number(e.target.value), corners[active][1])
                  }
                />
              </label>
              <label>
                Vertical position
                <input
                  type="range"
                  min="0"
                  max="1"
                  step=".001"
                  value={corners[active][1]}
                  onChange={(e) =>
                    place(corners[active][0], Number(e.target.value))
                  }
                />
              </label>
              {invalid && (
                <p role="alert">
                  Keep the four corners in order around the card.
                </p>
              )}
            </>
          ) : (
            <>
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
                            ? {
                                ...box,
                                [k]: n,
                                [horizontal ? "w" : "h"]: end - n,
                              }
                            : { ...box, [k]: n - start },
                        );
                      }}
                    />
                  </label>
                );
              })}
              <label>
                Split
                <select
                  value={split}
                  onChange={(e) => setSplit(e.target.value)}
                >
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
            </>
          )}
          <button disabled={invalid} onClick={apply}>
            Read crop
          </button>
          {split === "none" && (
            <button
              disabled={invalid}
              onClick={() => retry([region()], s.turn, true)}
            >
              Add as new card
            </button>
          )}
        </div>
      )}
    </section>
  );
}
