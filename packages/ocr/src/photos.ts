import type { Box, Source } from "@taaruf/shared/domain";
import type { Measurement } from "@taaruf/shared/diagnostics";
export const full = { x: 0, y: 0, w: 1, h: 1 };
// Sample horizontal contrast transitions inside the crop, away from table
// edges. A soft edge has no sharp step even across a high-contrast stroke.
// This is only a retake hint. It never changes OCR values or export eligibility.
export function softFocus(
  pixels: Uint8ClampedArray,
  width: number,
  height: number,
) {
  let edges = 0,
    sharp = 0;
  const xMargin = Math.max(9, Math.floor(width * 0.06));
  const yMargin = Math.floor(height * 0.06);
  for (let y = yMargin; y < height - yMargin; y += 5) {
    for (let x = xMargin; x < width - xMargin; x += 4) {
      const i = (y * width + x) * 4 + 1;
      const contrast = Math.abs(pixels[i - 32] - pixels[i + 32]);
      if (contrast < 65) continue;
      edges++;
      for (let j = i - 32; j < i + 32; j += 4) {
        if (Math.abs(pixels[j + 4] - pixels[j]) > contrast * 0.24) {
          sharp++;
          break;
        }
      }
    }
  }
  return edges >= 60 && sharp / edges < 0.2;
}

function check(w: number, h: number) {
  if (!w || !h || w * h > 20000000 || Math.max(w, h) > 8500)
    throw Error("Choose a smaller photo, up to 20 megapixels.");
  return [w, h];
}
export function dimensions(bytes: Uint8Array) {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  if (
    bytes.length >= 24 &&
    view.getUint32(0) === 0x89504e47 &&
    view.getUint32(12) === 0x49484452
  )
    return check(view.getUint32(16), view.getUint32(20));
  if (bytes[0] === 255 && bytes[1] === 216) {
    let p = 2;
    while (p + 9 < bytes.length && bytes[p] === 255) {
      if (bytes[p + 1] === 255) {
        p++;
        continue;
      }
      if ([192, 193, 194].includes(bytes[p + 1]))
        return check(view.getUint16(p + 7), view.getUint16(p + 5));
      p += 2 + view.getUint16(p + 2);
    }
  }
  throw Error(
    "Use a readable JPEG or PNG. Convert HEIC first or take another photo.",
  );
}
// Estimate the surface from the frame perimeter. An absolute brightness
// cutoff alone can discard an entire column in shadow or select a pale desk.
function surface(data: Uint8ClampedArray, w: number, h: number) {
  const edge: number[] = [];
  for (let x = 0; x < w; x++) edge.push(x, (h - 1) * w + x);
  for (let y = 1; y < h - 1; y++) edge.push(y * w, (y + 1) * w - 1);
  const rgb = [0, 1, 2].map((channel) => {
    const samples = edge
      .map((i) => data[i * 4 + channel])
      .sort((a, b) => a - b);
    return samples[Math.floor(samples.length / 2)];
  });
  const distance = (i: number) =>
    Math.max(
      Math.abs(data[i * 4] - rgb[0]),
      Math.abs(data[i * 4 + 1] - rgb[1]),
      Math.abs(data[i * 4 + 2] - rgb[2]),
    );
  const noise = edge.map(distance).sort((a, b) => a - b)[
    Math.floor(edge.length * 0.8)
  ];
  return noise <= 40 ? { distance, threshold: Math.max(44, noise + 25) } : null;
}

export function regions(data: Uint8ClampedArray, w: number, h: number) {
  const desk = surface(data, w, h);
  if (desk) {
    const boxes = components(w, h, (i) => desk.distance(i) > desk.threshold);
    if (boxes.length && boxes.every((b) => b.w < 0.99 && b.h < 0.99)) {
      if (boxes.length === 1 && boxes[0].w * boxes[0].h < 0.15) return [full];
      return boxes;
    }
  }
  const boxes = components(
    w,
    h,
    (i) => data[i * 4] + data[i * 4 + 1] + data[i * 4 + 2] > 540,
  );
  if (boxes.length === 1 && boxes[0].w * boxes[0].h < 0.15) return [full];
  return boxes.length ? boxes : [full];
}
function components(w: number, h: number, foreground: (i: number) => boolean) {
  const mask = new Uint8Array(w * h),
    queue = new Int32Array(w * h);
  for (let i = 0; i < mask.length; i++) mask[i] = Number(foreground(i));
  const result: Box[] = [];
  for (let i = 0; i < mask.length; i++) {
    if (!mask[i]) continue;
    let count = 1,
      left = w,
      right = 0,
      top = h,
      bottom = 0;
    queue[0] = i;
    mask[i] = 0;
    for (let j = 0; j < count; j++) {
      const at = queue[j],
        x = at % w,
        y = Math.floor(at / w);
      left = Math.min(x, left);
      right = Math.max(x, right);
      top = Math.min(y, top);
      bottom = Math.max(y, bottom);
      for (const k of [
        at - w,
        at + w,
        x ? at - 1 : -1,
        x < w - 1 ? at + 1 : -1,
      ])
        if (mask[k]) {
          mask[k] = 0;
          queue[count++] = k;
        }
    }
    const width = right - left + 1,
      height = bottom - top + 1;
    if (
      count > w * h * 0.024 &&
      count > width * height * 0.49 &&
      width / height > 0.28 &&
      width / height < 3.6
    )
      result.push({ x: left / w, y: top / h, w: width / w, h: height / h });
  }
  return result.length && result.length <= 12
    ? result.sort((a, b) =>
        Math.abs(a.y - b.y) < 0.03 ? a.x - b.x : a.y - b.y,
      )
    : [];
}
function canvas(width: number, height: number) {
  const c = document.createElement("canvas");
  c.width = Math.max(1, Math.round(width));
  c.height = Math.max(1, Math.round(height));
  return c;
}

// A tall rectangle may be an upright badge or a sideways visiting card.
// Rows crossing many letters have more sharp transitions than a photo edge.
export function horizontalText(image: ImageBitmap) {
  const c = canvas(image.width, image.height);
  try {
    const ctx = c.getContext("2d")!;
    ctx.drawImage(image, 0, 0);
    const {
      data,
      width: w,
      height: h,
    } = ctx.getImageData(0, 0, c.width, c.height);
    const rows = new Uint16Array(h),
      cols = new Uint16Array(w);
    for (let y = 2; y < h; y++) {
      for (let x = 2; x < w; x++) {
        const p = (y * w + x) * 4;
        if (Math.abs(data[p + 1] - data[p - 8 + 1]) > 65) rows[y]++;
        if (Math.abs(data[p + 1] - data[p - 8 * w + 1]) > 65) cols[x]++;
      }
    }
    function peak(counts: Uint16Array) {
      return counts
        .sort()
        .slice(-20)
        .reduce((sum, n) => sum + n, 0);
    }
    return peak(rows) > peak(cols) * 1.15;
  } finally {
    c.width = c.height = 0;
  }
}
async function encode(c: HTMLCanvasElement) {
  try {
    return await new Promise<Blob>((resolve, reject) =>
      c.toBlob(
        (b) => (b ? resolve(b) : reject(Error("Try a smaller image."))),
        "image/jpeg",
        0.96,
      ),
    );
  } finally {
    c.width = c.height = 0;
  }
}
export async function prepare(
  file: File,
  whole = false,
  metrics?: Measurement,
) {
  if (file.size > 14 * 1024 * 1024) throw Error("Choose a photo under 14 MB.");
  dimensions(new Uint8Array(await file.slice(0, 524288).arrayBuffer()));
  const image = await createImageBitmap(file, {
    imageOrientation: "from-image",
  }).catch(() => {
    throw Error("Damaged image. Try another JPEG or PNG.");
  });
  try {
    const { width: w, height: h } = image;
    const scale = Math.min(
      1,
      3200 / Math.max(w, h),
      Math.sqrt(6000000 / (w * h)),
    );
    const c = canvas(w * scale, h * scale);
    if (metrics) {
      metrics.input = [w, h];
      metrics.resized = [c.width, c.height];
    }
    c.getContext("2d")!.drawImage(image, 0, 0, c.width, c.height);
    if (whole) return { photo: await encode(c), boxes: [full] };
    const probe = canvas(
      (w * 400) / Math.max(w, h),
      (h * 400) / Math.max(w, h),
    );
    const ctx = probe.getContext("2d")!;
    ctx.drawImage(c, 0, 0, probe.width, probe.height);
    const boxes = regions(
      ctx.getImageData(0, 0, probe.width, probe.height).data,
      probe.width,
      probe.height,
    );
    probe.width = probe.height = 0;
    return { photo: await encode(c), boxes };
  } finally {
    image.close();
  }
}
export async function crop(
  photo: Blob,
  box: Box,
  turn = 0,
  metrics?: Measurement,
): Promise<Source> {
  const image = await createImageBitmap(photo);
  try {
    const w = image.width * box.w,
      h = image.height * box.h;
    const scale = Math.min(2, 1400 / Math.max(w, h));
    const c = canvas(
      (turn % 180 ? h : w) * scale,
      (turn % 180 ? w : h) * scale,
    );
    const ctx = c.getContext("2d")!;
    if (metrics) {
      metrics.resized = [image.width, image.height];
      metrics.crop = [c.width, c.height];
      metrics.turn = turn;
    }
    ctx.translate(c.width / 2, c.height / 2);
    ctx.rotate((turn * Math.PI) / 180);
    ctx.drawImage(
      image,
      box.x * image.width,
      box.y * image.height,
      w,
      h,
      (-w * scale) / 2,
      (-h * scale) / 2,
      w * scale,
      h * scale,
    );
    return { photo, box, turn, crop: await encode(c) };
  } finally {
    image.close();
  }
}

export function frameGuide() {
  let anchor: Box | undefined,
    start = 0,
    last = 0;
  return (boxes: Box[], sharp: boolean, now: number) => {
    const box = boxes.length === 1 ? boxes[0] : undefined;
    const problem = !box
      ? "Frame one card"
      : box.x < 0.02 ||
          box.y < 0.02 ||
          box.x + box.w > 0.98 ||
          box.y + box.h > 0.98
        ? "Keep all four edges in view"
        : box.w * box.h < 0.18
          ? "Move closer"
          : !sharp
            ? "Hold still and focus"
            : "";
    if (!box || problem) {
      anchor = undefined;
      return {
        box: box?.w === 1 && box.h === 1 ? undefined : box,
        ready: false,
        progress: 0,
        message: problem,
      };
    }
    if (
      !anchor ||
      now - last > 450 ||
      Math.max(
        Math.abs(anchor.x - box.x),
        Math.abs(anchor.y - box.y),
        Math.abs(anchor.w - box.w),
        Math.abs(anchor.h - box.h),
      ) > 0.018
    ) {
      anchor = box;
      start = now;
    }
    last = now;
    const progress = Math.min(1, (now - start) / 900);
    return {
      box,
      progress,
      ready: progress === 1,
      message: progress === 1 ? "Ready" : "Hold steady",
    };
  };
}
// Check for interior detail as well as an outline so empty rectangles and
// out-of-focus surfaces cannot satisfy the automatic shutter.
export function liveFrame(data: Uint8ClampedArray, w: number, h: number) {
  const boxes = regions(data, w, h);
  const b = boxes[0];
  let strokes = 0;
  if (boxes.length === 1) {
    for (
      let y = Math.ceil((b.y + b.h * 0.08) * h);
      y < (b.y + b.h * 0.92) * h;
      y += 2
    )
      for (
        let x = Math.ceil((b.x + b.w * 0.08) * w);
        x < (b.x + b.w * 0.92) * w;
        x++
      ) {
        const k = 4 * (y * w + x) + 1;
        if (Math.abs(data[k] - data[k + 4]) > 48) strokes++;
      }
  }
  return { boxes, sharp: strokes > 65 && !softFocus(data, w, h) };
}
