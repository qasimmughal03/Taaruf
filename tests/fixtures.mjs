import { createCanvas } from "@napi-rs/canvas";
import { writeFileSync, mkdirSync } from "node:fs";
import { createHash } from "node:crypto";
const dir = "tests/images/";
mkdirSync(dir, { recursive: true });
let seed = 17091;
function next() {
  seed = (seed * 16807) % 2147483647;
  return seed;
}
const names =
  "Amber Birch,Robin Jade,Kiran Moon,Tara Brook,Sam River,Nora Penn,Mira Bell,Omar Reed,Rana North,Lara Moss,Evan Shore,Zara Wood,Amal Rose,Ray Lake,Kim Blue,Noor West,Neel Grey,Dua Spring".split(
    ",",
  );
const companies = [
  "Cedar Works",
  "Delta Trading",
  "Summit Textiles",
  "Indigo Studio",
  "Ripple Industries",
  "Orchid Group",
];
const manifest = [];
function render(i, family, mixed) {
  const c = createCanvas(1000, 560),
    g = c.getContext("2d");
  g.fillStyle = "white";
  g.fillRect(0, 0, 1000, 560);
  const name = mixed ? "سحر Rose" : names[i];
  const company = companies[i % 6],
    email = names[i].split(" ")[0].toLowerCase() + "@example.org";
  const mobile = "300" + (1000000 + (next() % 8999999)),
    work = "213" + (1000000 + (next() % 8999999));
  const phones = ["+92" + mobile, "+92" + work];
  const formatted =
    ["0", "+92 ", "0092 "][i % 3] + mobile.slice(0, 3) + " " + mobile.slice(3);
  const rows = [
    name,
    "Sales Manager",
    company,
    "Mobile: " + formatted,
    "Tel: 0" + work.slice(0, 2) + " " + work.slice(2),
    email,
  ];
  const order =
    family === 1
      ? [2, 0, 1, 5, 3, 4]
      : family === 2
        ? [0, 2, 1, 4, 3, 5]
        : [0, 1, 2, 3, 4, 5];
  g.fillStyle = ["#164998", "#137361", "#633789", "#2b3d6d"][family];
  if (family === 1) g.fillRect(100, 120, 800, 6);
  else g.fillRect(family === 2 ? 950 : 30, 36, 10, 488);
  order.forEach((r, j) => {
    g.fillStyle = r === 2 ? "#134c77" : "#131827";
    g.font = (r === 0 ? "bold 52" : r === 2 ? "bold 42" : "40") + "px Arial";
    g.textAlign = ["left", "center", "right", "left"][family];
    g.fillText(rows[r], [85, 500, 900, 120][family], 94 + j * 81);
  });
  return { c, truth: { name, company, email, phones } };
}
function scene(id, group, indices, layout, effect = "", ext = "png") {
  const cols = indices.length === 10 ? 2 : 1,
    rows = Math.ceil(indices.length / cols);
  const rotated = effect === "rotate",
    w = rotated ? 560 : 1000,
    h = rotated ? 1000 : 560;
  const c = createCanvas(cols * (w + 60) + 60, rows * (h + 60) + 60),
    g = c.getContext("2d");
  g.fillStyle = "#343942";
  g.fillRect(0, 0, c.width, c.height);
  const cards = [];
  for (const [j, i] of indices.entries()) {
    const { c: card, truth } = render(i, layout, effect === "mixed");
    const x = 60 + (j % cols) * (w + 60),
      y = 60 + Math.floor(j / cols) * (h + 60);
    g.save();
    g.translate(x, y);
    if (rotated) {
      g.translate(w, 0);
      g.rotate(Math.PI / 2);
    }
    if (effect === "blur") g.filter = "blur(5px)";
    if (effect === "blank") {
      g.fillStyle = "white";
      g.fillRect(0, 0, w, h);
    } else {
      g.drawImage(card, 0, 0);
      cards.push({
        ...truth,
        box: {
          x: x / c.width,
          y: y / c.height,
          w: w / c.width,
          h: h / c.height,
        },
      });
    }
    if (effect === "glare" || effect === "shadow") {
      g.fillStyle = effect === "glare" ? "#ffffffeb" : "#00000099";
      g.rotate(-0.22);
      g.fillRect(240, 0, 190, 850);
    }
    g.restore();
  }
  const file = id + "." + ext,
    bytes = c.toBuffer("image/" + ext, 94);
  writeFileSync(dir + file, bytes);
  manifest.push({
    file,
    group,
    layout,
    cards,
    sha256: createHash("sha256").update(bytes).digest("hex"),
  });
}
scene("single", "development", [0], 3);
scene("pair", "development", [1, 2], 3);
for (let i = 0; i < 12; i++)
  scene("held" + i, "clean", [i + 3], i % 3, "", i % 2 ? "jpeg" : "png");
scene("two", "multi", [15, 16], 1, "", "jpeg");
for (const e of ["rotate", "glare", "shadow", "mixed", "blur", "blank"])
  scene(e, "difficult", [17], 2, e);
scene(
  "dense",
  "difficult",
  Array.from({ length: 10 }, (_, i) => i),
  0,
  "",
  "jpeg",
);
writeFileSync("tests/truth.json", JSON.stringify(manifest, null, 2) + "\n");
