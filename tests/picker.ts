import { test } from "@playwright/test";
import { copyFileSync, statSync, utimesSync } from "node:fs";
import { basename } from "node:path";

// Windows WebKit can reject disk-backed reads at whole-second mtimes
// (e.g. extracted archives), even on a bare file input. Keep path-based
// picker coverage and never change the source fixture or its contents.
export function pickerPath(path: string, browserName: string) {
  if (process.platform !== "win32" || browserName !== "webkit") return path;
  const { mtimeMs } = statSync(path);
  if (Math.floor(mtimeMs) % 1000 !== 0) return path;
  const copy = test.info().outputPath("picker-" + basename(path));
  copyFileSync(path, copy);
  const stamp = Math.floor(mtimeMs / 1000) + 0.5;
  utimesSync(copy, stamp, stamp);
  return copy;
}
