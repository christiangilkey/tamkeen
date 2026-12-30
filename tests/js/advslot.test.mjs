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
  assert.match(SAY, /el\.dataset\.slot \? "slot" : "fight"/);
  assert.match(SAY, /\.lb-ground\.small:not\(\.none\), \.adv-relic/);
});

test("the ground: its name the first time only and beside no other line; what it does once on the stone, then on the satchel's page", () => {
  assert.match(LB, /const first = !groundsSeen\.has\(tr\.id\) && !\(says && says\.up\(\)\);/);
  assert.match(LB, /!known\.includes\(tr\.id\) && quiet && !says\.up\(\) && !el\.dataset\.slot/, "what it does: once ever, with no foe near");
  assert.match(read("js/game/advbag-ui.js"), /t\("The ground here: \{0\}", ground\)/, "after that on the satchel's page");
  assert.match(LB, /if \(!STONE\) box\.append\(tip\);/);
});

test("the relic is as small as the ground's square, it takes no tap beyond what one sees and 4 px, its seconds over its picture", () => {
  const box = rule(".lb-arena > .adv-relic:is(button"), ground = rule(".lb-arena > .lb-ground {");
  assert.match(box, /width: calc\(8 \* var\(--st\)\); height: calc\(8 \* var\(--st\)\)/); assert.match(ground, /height: calc\(8 \* var\(--st\)\)/);
  assert.match(box, /inset-inline-end: calc\(3 \* var\(--st\)\); bottom: calc\(3 \* var\(--st\)\)/);
  assert.match(rule(".adv-relic::after"), /inset: calc\(0px - var\(--s-8\)\); clip-path: inset\(var\(--s-4\)\)/);
  assert.match(UI, /relic\.setAttribute\("aria-label", wait > 0/);
});

test("the satchel: a button of its own at the bar's start, open after a find until it has been looked at", () => {
  assert.match(UI, /sack\.setAttribute\("aria-label", t\("Your items"\)\);/);
  assert.match(UI, /case "item": \{ found\(\);/); assert.match(UI, /case "relic": found\(\);/);
  assert.match(UI, /sack\.classList\.remove\("new"\);\n[^\n]*\n\s*const m = \(inFrame \? openBagPage : openBag\)/);
  assert.match(UI, /prefers-reduced-motion: reduce\) \{ \.adv-sack\.new img \{ animation: none; \} \}/);
  for (const f of ["satchel", "satchel_open"]) { const png = readFileSync(new URL(`../../web/game-art/adventure/ui/${f}.png`, import.meta.url)); assert.deepEqual([png.readUInt32BE(16), png.readUInt32BE(20)], [16, 16]); }
});

test("in the window only the item's square and the small map take a tap; a tap anywhere else walks (the owner, 2026-12-29)", () => {
  const off = CSS.match(/\.lb-arena > :is\(([^)]*)\) \{ pointer-events: none; \}/)[1].split(", ");
  for (const c of [".lb-ground", ".lb-banner", ".adv-say", ".lb-walk"]) assert.ok(off.includes(c), c);
  assert.match(rule(".st-say { position"), /pointer-events: none/);
  assert.match(LB, /box\.setAttribute\("role", more && !STONE \? "button" : "status"\);/);
  assert.doesNotMatch(CSS, /\.lb-ground::after/);
});

test("what can be pressed is teal, what only tells something or can't be pressed yet is dark stone; its words are easy to read", async () => {
  const { TEAL } = await import("../../web/js/game/stonelook.js");
  assert.match(CSS, /:is\(\.adv-act:not\(\.cant\), \.adv-relic:not\(\.wait\), \.lb-potion\)[^{]*:not\(:disabled\) \{ border-image-source: var\(--act-teal-up\); color: var\(--st-pressink\); \}/);
  assert.doesNotMatch(rule(".st-say"), /teal/);
  const lum = (h) => { const [r, g, b] = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
  const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); }, ink = /--st-pressink: (#[0-9a-f]{6})/.exec(CSS)[1];
  assert.ok(ratio(TEAL.up.face, ink) >= 6.5, ratio(TEAL.up.face, ink)); assert.ok(ratio(TEAL.down.face, ink) >= 4.5, ratio(TEAL.down.face, ink));
  assert.equal(TEAL.up.face, /data-theme="dark"[\s\S]*?--teal: (#[0-9a-f]{6})/.exec(read("css/app.css"))[1], "the menus' own teal");
  assert.match(CSS, /prefers-reduced-motion: reduce\) \{ \.live-wrap\.stone\.stone\.stone > \.adv-act:not\(\.cant\)::before \{ content: none; \} \}/);
});
