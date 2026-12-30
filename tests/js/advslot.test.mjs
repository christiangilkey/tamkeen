// The window is the game's (the owner, 2026-12-29: "boxes clipping here, overlapping, and it just looks super busy"): the button
// for the thing nearby lies on the stone under Jump, the relic and the ground are two small squares, one line at a time.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const read = (p) => readFileSync(new URL(`../../web/${p}`, import.meta.url), "utf8");
const UI = read("js/game/adventure-ui.js"), SAY = read("js/game/stonesay.js"), LB = read("js/game/livebattle-ui.js"), CSS = read("css/stone.css");
const spotFor = new Function(`${/export const CLEAR = \d+;/.exec(SAY)[0].replace("export ", "")} return ${/spotFor = (\([\s\S]*?\));\n/.exec(SAY)[1]};`)();
const rule = (sel) => CSS.split("\n").filter((l) => l.includes(sel)).join("\n");

test("the use button is in the vine's place, never in the window, and says itself what is missing", () => {
  assert.match(UI, /\.\.\.\(SLOT \? \[\] : \[btn\]\), say, relic,/, "not in the arena");
  assert.match(UI, /if \(SLOT\) wrap\.append\(btn\);/);
  assert.match(rule("> .adv-act:is(button"), /left: var\(--frieze-x\); top: var\(--frieze-y\);.*width: var\(--frieze-w\);.*height: var\(--frieze-h\);/);
  assert.match(UI, /if \(near\.kind === "guarded" \|\| \(SLOT && !near\.can\)\) \{ shake\(\); return; \}/, "no second box");
  assert.match(UI, /t\("\{0\} more letters needed: beat foes to find more"/);
  assert.doesNotMatch(rule(".adv-act"), /text-overflow|overflow: hidden/, "never cut");
});

test("a line gives the slot to the button: at the picture's foot beside the two squares, or it waits", () => {
  assert.equal(spotFor({ now: "fight", free: 0, high: 44 }), "vine");
  assert.equal(spotFor({ now: "slot", free: 120, high: 44, wide: 220 }), "foot");
  assert.equal(spotFor({ now: "slot", free: 40, high: 44, wide: 220 }), "", "no room under the creature");
  assert.match(SAY, /el\.dataset\.slot && !note\.told \? "slot" : "fight"/);
  assert.match(SAY, /\.lb-ground\.small:not\(\.none\), \.adv-relic/);
});

test("the ground: its name the first time only and beside no other line; its words on the stone after a tap", () => {
  assert.match(LB, /const first = !groundsSeen\.has\(tr\.id\) && !\(says && says\.up\(\)\);/);
  assert.match(LB, /says\.tell\(gl\.dataset\.full, 5000\)/);
  assert.match(LB, /if \(!STONE\) box\.append\(tip\);/);
});

test("the relic is as small as the ground's square, 44 px to the thumb, its seconds over its picture", () => {
  const box = rule(".lb-arena > .adv-relic:is(button"), ground = rule(".lb-arena > .lb-ground {");
  assert.match(box, /width: calc\(8 \* var\(--st\)\); height: calc\(8 \* var\(--st\)\)/); assert.match(ground, /height: calc\(8 \* var\(--st\)\)/);
  assert.match(box, /inset-inline-end: calc\(3 \* var\(--st\)\); bottom: calc\(3 \* var\(--st\)\)/);
  assert.match(rule(".adv-relic::after"), /width: 44px; height: 44px/);
  assert.match(UI, /relic\.setAttribute\("aria-label", wait > 0/);
});

test("the satchel: a button of its own at the bar's start, open after a find until it has been looked at", () => {
  assert.match(UI, /sack\.setAttribute\("aria-label", t\("Your items"\)\);/);
  assert.match(UI, /case "item": \{ found\(\);/); assert.match(UI, /case "relic": found\(\);/);
  assert.match(UI, /sack\.classList\.remove\("new"\);\n\s*const m = openBag/);
  assert.match(UI, /prefers-reduced-motion: reduce\) \{ \.adv-sack\.new img \{ animation: none; \} \}/);
  for (const f of ["satchel", "satchel_open"]) { const png = readFileSync(new URL(`../../web/game-art/adventure/ui/${f}.png`, import.meta.url)); assert.deepEqual([png.readUInt32BE(16), png.readUInt32BE(20)], [16, 16]); }
});
