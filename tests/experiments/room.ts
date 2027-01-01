// Isolated loopback study. No production imports of this module, persistence,
// public listener, contact uploads or external messaging. Fictional fixtures only.
import { randomUUID } from "node:crypto";
import { createServer } from "node:http";
import { once } from "node:events";
import { blank, candidate } from "@taaruf/shared/domain";
import { vcards } from "@taaruf/shared/export";
import { introduction } from "@taaruf/shared/profile";

const catalog = [
  {
    id: "p1",
    model: "Aster 20",
    name: "June Ash",
    email: "june@example.org",
    approved: true,
    spec: "20 mm",
    internal: "private price",
  },
  {
    id: "p2",
    model: "Aster 40",
    name: "Robin Jade",
    email: "robin@example.org",
    approved: true,
    spec: "40 mm",
    internal: "private discount",
  },
  {
    id: "p3",
    model: "Aster 60",
    name: "Hidden Guest",
    email: "hidden@example.org",
    approved: false,
    spec: "60 mm",
    internal: "private drawing",
  },
];

function project(item: (typeof catalog)[number], engineering: boolean) {
  return {
    ...blank(),
    name: item.name,
    email: item.email,
    company: "Cedar Works",
    services: item.model + (engineering ? " · " + item.spec : ""),
  };
}

export async function meeting(now: () => number) {
  const host = randomUUID(),
    guest = randomUUID(),
    expires = now() + 60000;
  const allowed = new Map(
    catalog.filter((item) => item.approved).map((item) => [item.id, item]),
  );
  const server = createServer((req, res) => {
    res.setHeader("Cache-Control", "no-store");
    res.setHeader("Referrer-Policy", "no-referrer");
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader(
      "Content-Security-Policy",
      "default-src 'none'; script-src 'self'; connect-src 'self'",
    );
    const path = req.url;
    const deny = (status = 403) => {
      res.writeHead(status);
      res.end("Access unavailable");
    };
    if (path === "/") {
      res.setHeader("Content-Type", "text/html;charset=utf-8");
      return res.end(
        '<!doctype html><html lang="en"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Meeting study</title><h1>Meeting study</h1><p>Choose approved models. Earlier downloads remain after expiry.</p><main></main><script src="/study.js"></script></html>',
      );
    }
    if (path === "/study.js") {
      res.setHeader("Content-Type", "text/javascript");
      return res.end("(" + client.toString() + ")()");
    }
    const key = req.headers.authorization;
    const owner = key === "Bearer " + host;
    if (!owner && key !== "Bearer " + guest) return deny();
    if (now() >= expires) {
      allowed.clear();
      return deny(410);
    }
    if (path === "/models" && req.method === "GET") {
      res.setHeader("Content-Type", "application/json");
      return res.end(
        JSON.stringify({
          owner,
          models: Array.from(allowed.values(), ({ id, model }) => ({
            id,
            model,
          })),
        }),
      );
    }
    if (req.method !== "POST") return deny();
    const ids = String(req.headers["x-models"] ?? "").split(",");
    if (
      !ids.length ||
      new Set(ids).size !== ids.length ||
      ids.some((id) => !allowed.has(id))
    )
      return deny();
    if (path === "/withdraw" && owner) {
      ids.forEach((id) => allowed.delete(id));
      return res.end("Withdrawn");
    }
    const fields = ids.map((id) =>
      project(allowed.get(id)!, req.headers["x-variant"] === "engineering"),
    );
    if (path === "/details") {
      res.setHeader("Content-Type", "text/plain;charset=utf-8");
      return res.end(fields.map(introduction).join("\n\n"));
    }
    if (path !== "/export") return deny();
    res.setHeader("Content-Type", "text/vcard;charset=utf-8");
    res.end(
      vcards(
        fields.map((f) => ({
          ...candidate(f),
          reviewed: true,
          selected: true,
        })),
      ),
    );
  });
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  const address = server.address();
  if (!address || typeof address === "string")
    throw Error("No loopback address");
  const origin = "http://127.0.0.1:" + address.port;
  return {
    origin,
    host,
    guest,
    close: async () => {
      server.close();
      server.closeAllConnections();
      await once(server, "close");
    },
  };
}

// Served only by the test server above. No personal data in a URL or HTML template.
async function client() {
  const target = document.querySelector("main")!;
  const token = location.hash.slice(1);
  const selected = new Set<string>();
  const request = (path: string, engineering = false) =>
    fetch(path, {
      method: path === "/models" ? "GET" : "POST",
      headers: {
        authorization: "Bearer " + token,
        "x-models": Array.from(selected).join(","),
        "x-variant": engineering ? "engineering" : "standard",
      },
    });
  const blocked = () => {
    target.textContent = "Access unavailable";
  };
  const response = await request("/models");
  if (!response.ok) return blocked();
  const data = await response.json();
  const details = document.createElement("pre");
  const check = (name: string, change: (on: boolean) => void) => {
    const label = document.createElement("label"),
      input = document.createElement("input");
    input.type = "checkbox";
    input.onchange = () => {
      details.textContent = "";
      change(input.checked);
    };
    label.append(input, name);
    target.append(label, document.createElement("br"));
  };
  for (const model of data.models)
    check(model.model, (on) => {
      if (on) selected.add(model.id);
      else selected.delete(model.id);
    });
  let engineering = false;
  check("Engineering details", (on) => {
    engineering = on;
  });
  for (const path of data.owner ? ["withdraw"] : ["details", "export"]) {
    const button = document.createElement("button");
    button.textContent = path;
    button.onclick = async () => {
      if (!selected.size) {
        details.textContent = "Choose a model first";
        return;
      }
      const result = await request("/" + path, engineering);
      if (!result.ok) return blocked();
      if (path !== "export") {
        details.textContent = await result.text();
        return;
      }
      const a = document.createElement("a");
      a.download = "meeting.vcf";
      a.href = URL.createObjectURL(await result.blob());
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    };
    target.append(button);
  }
  target.append(details);
}
