// Make a local print kit from the same ten fictional contacts as journey.spec.ts.
import { mkdirSync, writeFileSync } from "node:fs";
import { createCanvas, loadImage } from "@napi-rs/canvas";
import truth from "./truth.json" with { type: "json" };
import assert from "node:assert/strict";

const contacts = [];
const cards = [];
for (const scene of [
  ...truth.filter((t) => t.group === "multi"),
  ...truth.filter((t) => t.group === "clean").slice(0, 8),
]) {
  const image = await loadImage("tests/images/" + scene.file);
  for (const card of scene.cards) {
    const { x, y, w, h } = card.box;
    const c = createCanvas(1000, 560);
    c.getContext("2d").drawImage(
      image,
      Math.round(image.width * x),
      Math.round(image.height * y),
      Math.round(image.width * w),
      Math.round(image.height * h),
      0,
      0,
      c.width,
      c.height,
    );
    cards.push(
      '<img alt="Fictional card" src="' +
        c.toDataURL("image/jpeg", 0.97) +
        '">',
    );
    contacts.push(card);
  }
}
assert.equal(contacts.length, 10);
const escape = (s) =>
  String(s)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");
const row = (cols) =>
  "<tr>" + cols.map((v) => "<td>" + escape(v) + "</td>").join("") + "</tr>";
const devices = ["iPhone Safari", "Android Chrome"];
const steps = [
  "Camera allow and deny, upright orientation",
  "Gallery selection, cancellation, retry",
  "Ten cards, boundaries, rotate, correction",
  "Import all ten, labels, digits and email",
  "Unicode name and work extension",
  "Nine after deselection, single file fallback",
  "Opt-in profile, edit, forget",
  "File sharing and clipboard fallback",
  "Isolated draft cancelled, edits retained",
  "Remove contacts, files and saved profile",
];
const runs = Array.from({ length: 5 }, (_, i) => {
  const order = i % 2 ? ["Scan", "Type"] : ["Type", "Scan"];
  return order
    .map((method, j) =>
      row(["P" + (i + 1), j + 1, method, "", "", "", "", "", "", ""]),
    )
    .join("");
}).join("");
const html = `<!doctype html><html lang="en"><meta charset="utf-8">
<title>Taaruf · Phone test kit</title>
<style>
@page{size:A4;margin:11mm}
*{box-sizing:border-box}
body{font:10pt/1.4 Arial,sans-serif;color:#182747;margin:0}
section{max-width:188mm;margin:auto;break-after:page}
section:last-child{break-after:auto}
header{border-bottom:1px solid #95a4bd;padding:1mm 0 2mm;display:flex;justify-content:space-between;font-size:10pt;color:#204faa}
h1{font-size:18pt;margin:5mm 0 2mm}h2{font-size:13pt;margin:6mm 0 2mm}
p{margin:2mm 0 4mm}
.cards{display:grid;grid-template-columns:repeat(2,85mm);justify-content:center;gap:3mm;margin:4mm auto}
img{width:85mm;height:47.6mm;outline:.2mm dashed #93a2be}
table{width:100%;border-collapse:collapse;font-size:9pt}th,td{border:1px solid #a9b8cd;padding:1.6mm;text-align:left}th{background:#edf3ff}
.sheet td{height:11mm}.runs td{height:12mm}
@media screen{body{background:#e5ebf5}section{background:white;margin:18px auto;padding:8mm;max-width:208mm;overflow:auto}}
</style>
<section><header><strong>TAARUF / 01</strong> Fictional cards · A4 · Print at 100%</header>
<div class="cards">${cards.join("")}</div>
<p>Cut along the lines. Use an isolated test address book. Never call or message these numbers.</p></section>
<section><header><strong>TAARUF / 02</strong> Facilitator copy · Keep separate from the cards</header>
<h1>Native import check</h1>
<p>Build ____________   iOS / Safari ______________   Android / Chrome ______________</p>
<table><tr><th>Name</th><th>Company</th><th>Mobile</th><th>Work</th><th>Email</th></tr>
${contacts.map((c) => row([c.name, c.company, ...c.phones, c.email])).join("")}</table>
<p>Every title is Sales Manager. Compare normalized digits. For native testing only, change the first name to نور Demo and set work extension 42. Deselect the second card on the repeat import.</p>
<table class="sheet"><tr><th>Step</th>${devices.map((d) => "<th>" + d + "</th>").join("")}</tr>${steps.map((s) => row([s, "", ""])).join("")}</table>
<p>Record pass, fail or blocked for every step. Use a controlled test destination for drafts, cancel before sending and record only anonymized observations.</p></section>
<section><header><strong>TAARUF / 03</strong> Facilitator copy · Five-person pilot</header>
<h1>Does scanning save time?</h1>
<p>Begin after native import passes. Use the original ten cards without the native test edits. Each volunteer uses their own phone for both methods. Shuffle the cards and reset the isolated address book between runs. Use participant codes only.</p>
<h2>Read the same goal each time</h2>
<p>“Save all ten contacts with their names, titles, organizations, both numbers and email. Let me know when you’re done.”</p>
<p>Give no coaching. Start at first touch. At first check count incorrect digits and missed cards. Stop when all ten contacts are independently verified. At 900 seconds stop and mark unfinished runs incomplete. Include corrections made during verification.</p>
<table class="runs"><tr><th>ID</th><th>Run</th><th>Method</th><th>Device</th><th>Seconds</th><th>Wrong digits</th><th>Missed cards</th><th>Edits</th><th>Done?</th><th>Unaided?</th></tr>${runs}</table>
<h2>Compare paired runs</h2>
<p>For each completed pair subtract scan seconds from typing seconds. Positive values mean time saved. Report the median paired difference and number of pairs. List incomplete runs and errors for both methods, including attempts outside completed pairs.</p>
<p>Largest recurring obstacle and reproduction steps</p><hr><br><hr><br><hr></section></html>`;
mkdirSync("output", { recursive: true });
writeFileSync("output/phone-kit.html", html);
console.log("Open output/phone-kit.html and print all three sheets on A4.");
