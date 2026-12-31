import { randomBytes } from "node:crypto";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import type { Plugin } from "vite";
import {
  affectedFields,
  issues,
  type makeReport,
} from "@taaruf/shared/diagnostics";
type Report = ReturnType<typeof makeReport>;
const int = (n: unknown, max: number, min = 0) =>
  typeof n === "number" && Number.isInteger(n) && n >= min && n <= max;
const row = (a: unknown, n: number, max: number) =>
  Array.isArray(a) && a.length === n && a.every((v) => int(v, max));
const dims = (a: unknown) => row(a, 2, 8500) || row(a, 0, 0);
const flag = (x: unknown) => typeof x === "boolean";
// Validate every field, including nested arrays. No free text or binary attachments.
const checks: Record<keyof Report, (x: unknown) => boolean> = {
  version: (x) => x === 2,
  affected: (x) => typeof x === "string" && Object.hasOwn(affectedFields, x),
  hasEmployeeNumber: flag,
  additionalFields: (x) => int(x, 100),
  hasNumericDetail: flag,
  issue: (x) => typeof x === "string" && Object.hasOwn(issues, x),
  stage: (x) =>
    typeof x === "string" &&
    ["prepare", "crop", "load", "recognize", "complete", "cancelled"].includes(
      x,
    ),
  mode: (x) => x === "auto" || x === "manual" || x === "whole",
  input: dims,
  resized: dims,
  crop: dims,
  turn: (x) => [0, 90, 180, 270].some((v) => v === x),
  attempts: (x) => int(x, 2),
  confidence: (x) => int(x, 100, -1),
  elapsedMs: (x) => int(x, 3600000),
  boxes: (x) =>
    Array.isArray(x) && x.length <= 12 && x.every((b) => row(b, 4, 1000)),
  lines: (x) =>
    Array.isArray(x) &&
    x.length <= 32 &&
    x.every((l) => row(l, 6, 1400) && int(l[4], 100) && int(l[5], 100)),
  phones: (x) => int(x, 100),
  validPhones: (x) => int(x, 100),
  hasEmail: flag,
  hasCompany: flag,
  hasName: flag,
  hasTitle: flag,
  hasSite: flag,
  hasAddress: flag,
};
function valid(report: unknown): report is Report {
  return (
    !!report &&
    typeof report === "object" &&
    Object.keys(report).length === Object.keys(checks).length &&
    Object.entries(checks).every(
      ([k, check]) => Object.hasOwn(report, k) && check(Reflect.get(report, k)),
    )
  );
}
export const diagnostics: Plugin = {
  name: "local-scan-diagnostics",
  configurePreviewServer(server) {
    if (!["diagnostics", "test"].includes(server.config.mode)) return;
    const reports = new Map<string, Report>();
    server.middlewares.use(async (req, res, next) => {
      if (req.url === "/diagnostics" && req.method === "GET") {
        res.setHeader("Content-Type", "text/html; charset=utf-8");
        res.setHeader("Cache-Control", "no-store");
        res.end(
          readFileSync(
            resolve(
              server.config.root,
              server.config.build.outDir,
              "index.html",
            ),
            "utf8",
          ).replace(
            "<head>",
            '<head><meta name="taaruf-diagnostics" content="enabled">',
          ),
        );
        return;
      }
      if (req.url !== "/__scan-report") return next();
      res.setHeader("Cache-Control", "no-store");
      res.setHeader("Content-Type", "application/json");
      function reject(status: number) {
        res.statusCode = status;
        res.end("{}");
      }
      const socket = req.socket;
      if (req.headers.host !== socket.localAddress + ":" + socket.localPort)
        return reject(403);
      // Only a process on the laptop may read. Exclude browser and cross-origin requests.
      if (req.method === "GET") {
        if (
          socket.remoteAddress !== socket.localAddress ||
          req.headers.origin ||
          req.headers["sec-fetch-site"] ||
          req.headers["x-taaruf-read"] !== "local"
        )
          return reject(403);
        res.end(
          JSON.stringify(
            Array.from(reports, ([id, report]) => ({ id, report })),
          ),
        );
        return;
      }
      if (
        req.method !== "POST" ||
        req.headers.origin !== "http://" + req.headers.host ||
        req.headers["content-type"] !== "application/json"
      )
        return reject(403);
      if (!int(Number(req.headers["content-length"]), 8192, 1))
        return reject(413);
      try {
        let body = "";
        for await (const chunk of req) {
          body += chunk;
          if (body.length > 8192) return reject(413);
        }
        const report: unknown = JSON.parse(body);
        if (!valid(report)) return reject(400);
        if (reports.size >= 12) return reject(429);
        const id = randomBytes(4).toString("hex");
        reports.set(id, report);
        setTimeout(() => reports.delete(id), 3600000).unref();
        res.end(JSON.stringify({ id }));
      } catch {
        reject(400);
      }
    });
  },
};
