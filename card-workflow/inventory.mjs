import { readFileSync } from "node:fs";
import assert from "node:assert/strict";

const lines = (file) =>
  readFileSync(new URL("../" + file, import.meta.url), "utf8")
    .trimEnd()
    .split(/\r?\n/);
const requirements = lines("PRODUCT-DESIGN.md")
  .filter((line) => /^\| [A-Z]{3}\d{2} \| /.test(line))
  .map((line) =>
    line
      .split("|")
      .slice(1, -1)
      .map((s) => s.trim()),
  );
assert.equal(requirements.length, 83, "Check the complete approved register");
assert.equal(
  new Set(requirements.map((r) => r[0])).size,
  requirements.length,
  "Duplicate requirement",
);
const [header, ...entries] = lines("FEATURE-AUDIT.csv");
assert.equal(entries.length, requirements.length, "One row per requirement");
// The inventory uses a single physical line per requirement, with all fields quoted.
function fields(line) {
  const parts = Array.from(line.matchAll(/"((?:[^"]|"")*)"/g));
  assert.equal(parts.map((m) => m[0]).join(","), line, "Malformed quoted CSV");
  return parts.map((m) => m[1].replaceAll('""', '"'));
}
const keys = fields(header);
assert.deepEqual(
  keys,
  "ID Tier Capability Acceptance Status Evidence Test_or_command Observed_result Platform Gap Severity Effort Dependencies Next_action".split(
    " ",
  ),
);
const rows = entries.map((line, i) => {
  const values = fields(line);
  assert.deepEqual(
    values.slice(0, 4),
    requirements[i],
    "Register drift at " + requirements[i][0],
  );
  assert.equal(values.length, keys.length, "Missing columns for " + values[0]);
  assert.ok(
    values.every((v) => v.trim()),
    "Empty evidence for " + values[0],
  );
  const [id, tier, , , status] = values;
  assert.ok(
    [
      "VERIFIED",
      "PRESENT_UNVERIFIED",
      "PARTIAL",
      "BROKEN",
      "ABSENT",
      "BLOCKED",
      "DEFERRED",
    ].includes(status),
    id + " needs a valid decision",
  );
  assert.equal(
    status === "DEFERRED",
    ["D", "R"].includes(tier),
    id + " has incorrect delivery scope",
  );
  return { id, tier, status };
});
for (const tier of ["P0", "P1", "P2", "R", "D"]) {
  const group = rows.filter((r) => r.tier === tier);
  const counts = {};
  for (const { status } of group) counts[status] = (counts[status] ?? 0) + 1;
  console.log(tier, group.length, JSON.stringify(counts));
  if (tier === "P0")
    console.log(
      "P0 still open",
      group
        .filter((r) => r.status !== "VERIFIED")
        .map((r) => r.id)
        .join(" "),
    );
}
