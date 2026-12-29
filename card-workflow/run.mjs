import { readFileSync, existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
process.chdir(fileURLToPath(new URL("../", import.meta.url)));
const graph = JSON.parse(readFileSync("card-workflow/graph.json"));
const [action, node] = process.argv.slice(2);
const done = new Set();
async function visit(id, stack = []) {
  if (done.has(id)) return;
  if (!Object.hasOwn(graph, id) || stack.includes(id))
    throw Error("Invalid node " + id);
  for (const dep of graph[id]) await visit(dep, [...stack, id]);
  console.log("Checking", id);
  await import("./gates/" + id + ".mjs");
  done.add(id);
  console.log("PASS", id);
}
if (action === "status")
  for (const id in graph)
    console.log(
      id,
      existsSync("card-workflow/gates/" + id + ".mjs")
        ? "gate present"
        : "missing",
      "requires",
      graph[id].join(",") || "none",
    );
else if (action === "verify") for (const id in graph) await visit(id);
else if (action === "check") await visit(node);
else throw Error("Use status | check NODE | verify");
