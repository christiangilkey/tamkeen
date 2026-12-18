// Adventure's docked cards (a satchel, the Waystone) take half the screen beside the arena on a computer. The owner,
// 2026-12-18: on a 1900 px screen they got a 283 px strip, the word a few letters a line and the top row cut off,
// because the arena's canvas kept its full-screen width (a flex item's min-width is its content's) and the wide
// screen's grid kept its side column with the moves gone. These rules in adventure-ui.js's style keep it a half.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const src = readFileSync(new URL("../../web/js/game/adventure-ui.js", import.meta.url), "utf8");
const rule = (sel) => {
  const i = src.indexOf(`\n${sel} {`);
  assert.ok(i >= 0, `no rule for ${sel}`);
  return src.slice(i, src.indexOf("}", i));
};

test("the arena beside the cards can shrink to its half: no min-width from the canvas, one column", () => {
  const lb = rule(".live-wrap.rp-on > .lb");
  assert.match(lb, /flex: 1 1 0/);
  assert.match(lb, /min-width: 0/);
  assert.match(lb, /display: flex; flex-direction: column/);
});

test("the arena's picture never holds its box open", () => {
  const stage = rule(".live-wrap.rp-on > .lb > .lb-stage");
  assert.match(stage, /min-width: 0/);
  assert.match(stage, /overflow: hidden/);
});
