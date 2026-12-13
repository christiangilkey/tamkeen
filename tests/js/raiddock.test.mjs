// A raid's question box sits in the moves' place, at the screen's foot. It used to hang from the moves' top edge and be
// pushed up a frame later only if already past the window's foot: on a phone (v0.91.0, the owner's Nasnas raid,
// 2026-12-12) its last row of answers ran off the bottom and the box jumped about. Now it stands on the foot of the
// battle screen (inside the safe area's padding) and grows only upward, so it fits and stays put.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const CSS = readFileSync(new URL("../../web/css/app.css", import.meta.url), "utf8");
const UI = readFileSync(new URL("../../web/js/game/livebattle-ui.js", import.meta.url), "utf8");

test("the raid's question box stands on the screen's foot and grows upward", () => {
  const rule = CSS.match(/\.lb-quiz\.dock \{[^}]*\}/)[0];
  assert.match(rule, /top: auto; bottom: 0;/);
  assert.match(rule, /align-items: flex-end;/);
  // the battle screen's foot keeps the phone's safe area
  assert.match(CSS, /\.lb \{[^}]*padding: max\(var\(--s-12\), env\(safe-area-inset-top\)\) var\(--s-16\) max\(var\(--s-12\), env\(safe-area-inset-bottom\)\);/);
});

test("nothing moves the box once it is open: no top set from the moves, no nudge a frame later", () => {
  assert.doesNotMatch(UI, /fitDock/);
  assert.doesNotMatch(UI, /box\.style\.top = /);
  assert.match(UI, /box\.style\.minHeight = `\$\{side\.clientHeight - moves\.offsetTop\}px`/);
});
