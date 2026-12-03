// A sync uploads the library only when its content differs from the copy in Drive (the phones: sync.js `content`; the
// computer: app/sync/engine.py `_content`). Everything the library carries must count there, or a change to it alone
// never leaves the device: lesson_state was missing until 2026-12-03, so a lesson's new answers or questions stayed put.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const read = (p) => readFileSync(new URL(`../../${p}`, import.meta.url), "utf8");
const NOT_CONTENT = new Set(["format", "device"]); // (who wrote it and in what format: not the library)

test("the phones: everything in the library they send counts in whether it changed", () => {
  const src = read("mobile/src/js/sync.js");
  const snap = src.slice(src.indexOf("export function snapshot() {"));
  const body = snap.slice(snap.indexOf("return {"), snap.indexOf("\n  };\n"));
  const sent = [...body.matchAll(/^ {4}(\w+):/gm)].map((m) => m[1]).filter((k) => !NOT_CONTENT.has(k));
  const start = src.indexOf("const content = (l) => canonical({");
  const counted = new Set([...src.slice(start, src.indexOf("});", start)).matchAll(/(\w+):/g)].map((m) => m[1]));
  assert.ok(sent.length > 15, `read the snapshot's keys (${sent.length})`);
  assert.deepEqual(sent.filter((k) => !counted.has(k)), [], "sent but not counted");
  assert.ok(counted.has("lessons") && counted.has("file_folders"));
});

test("the computer: everything in the library it sends counts in whether it changed", () => {
  const src = read("app/sync/engine.py");
  const snap = src.slice(src.indexOf("def snapshot("), src.indexOf("def _folder_list("));
  const body = snap.slice(snap.indexOf("return {"));
  const sent = [...body.matchAll(/"(\w+)":/g)].map((m) => m[1]).filter((k) => !NOT_CONTENT.has(k));
  const content = src.slice(src.indexOf("def _content("), src.indexOf("# ------", src.indexOf("def _content(")));
  const counted = new Set([...content.matchAll(/"(\w+)"/g), ...content.matchAll(/content\["(\w+)"\]/g)].map((m) => m[1]));
  assert.ok(sent.length > 15, `read the snapshot's keys (${sent.length})`);
  assert.deepEqual(sent.filter((k) => !counted.has(k)), [], "sent but not counted");
});
