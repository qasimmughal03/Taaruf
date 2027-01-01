type Point = [number, number];

// Clockwise corners of the card, starting at the top left of the original.
export function projection(points: Point[]) {
  if (
    points.length !== 4 ||
    points.some(([x, y]) => !(x >= 0 && y >= 0 && x <= 1 && y <= 1))
  )
    return;
  for (let i = 0; i < 4; i++) {
    const [ax, ay] = points[i],
      [bx, by] = points[(i + 1) % 4],
      [cx, cy] = points[(i + 2) % 4];
    if ((bx - ax) * (cy - by) - (by - ay) * (cx - bx) < 0.0025) return;
  }
  // Inverse map from the unit square to the photographed quadrilateral.
  const [[x0, y0], [x1, y1], [x2, y2], [x3, y3]] = points;
  const dx = x0 - x1 + x2 - x3,
    dy = y0 - y1 + y2 - y3;
  const det = (x1 - x2) * (y3 - y2) - (x3 - x2) * (y1 - y2);
  const g = (dx * (y3 - y2) - dy * (x3 - x2)) / det;
  const h = ((x1 - x2) * dy - (y1 - y2) * dx) / det;
  const a = x1 * (1 + g) - x0,
    b = x3 * (1 + h) - x0,
    d = y1 * (1 + g) - y0,
    e = y3 * (1 + h) - y0;
  return (u: number, v: number): Point => {
    const w = 1 + g * u + h * v;
    return [(x0 + a * u + b * v) / w, (y0 + d * u + e * v) / w];
  };
}

export function rectify(image: ImageBitmap, points: Point[]) {
  const sample = projection(points);
  if (!sample) throw Error("Keep the four corners in order around the card.");
  const w = image.width,
    h = image.height;
  const side = (i: number, j: number) =>
    Math.hypot(
      (points[i][0] - points[j][0]) * w,
      (points[i][1] - points[j][1]) * h,
    );
  const width = Math.max(side(0, 1), side(2, 3)),
    height = Math.max(side(0, 3), side(1, 2));
  const scale = Math.min(2, 1400 / Math.max(width, height));
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const ctx = c.getContext("2d")!;
  ctx.drawImage(image, 0, 0);
  const src = ctx.getImageData(0, 0, w, h).data;
  c.width = Math.max(1, Math.round(width * scale));
  c.height = Math.max(1, Math.round(height * scale));
  const out = ctx.createImageData(c.width, c.height);
  for (let j = 0; j < c.height; j++)
    for (let i = 0; i < c.width; i++) {
      const [u, v] = sample((i + 0.5) / c.width, (j + 0.5) / c.height);
      const x = Math.min(w - 1, Math.max(0, u * w - 0.5)),
        y = Math.min(h - 1, Math.max(0, v * h - 0.5));
      const l = Math.floor(x),
        t = Math.floor(y),
        dx = x - l,
        dy = y - t;
      const p = 4 * (t * w + l),
        right = l < w - 1 ? 4 : 0,
        down = t < h - 1 ? w * 4 : 0;
      const k = 4 * (j * c.width + i);
      for (let channel = 0; channel < 3; channel++) {
        const q = p + channel;
        out.data[k + channel] =
          (1 - dy) * ((1 - dx) * src[q] + dx * src[q + right]) +
          dy * ((1 - dx) * src[q + down] + dx * src[q + down + right]);
      }
      out.data[k + 3] = 255;
    }
  ctx.putImageData(out, 0, 0);
  return c;
}
