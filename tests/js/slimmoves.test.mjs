// Slimmer move buttons, and the Jump bar in Adventure (prototype slim_moves; the owner, 2026-12-25: "the buttons on this
// are too fat, and also the charging bar doesn't fit inside the icons ... a blue bar on the top, which could be a jump
// button"). With the switch off nothing changes: every new rule waits for the class the switch adds.
import { ON } from "./fixtures/before-new-year.mjs";
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { PROTOTYPES } from "../../web/js/prototype.js";

const read = (p) => readFileSync(new URL(`../../${p}`, import.meta.url), "utf8");
const css = read("web/css/app.css"), LIVE = read("web/js/game/livebattle-ui.js"), ADV = read("web/js/game/adventure-ui.js");
const from = css.indexOf("slimmer move buttons (prototype slim_moves)"), part = css.slice(from, css.indexOf("the raid boss (friends-game.js;"));

test("it waits for the owner behind its own switch", () => {
  assert.equal(ON.slim_moves, true);
  assert.match(LIVE, /const SLIM = SAME \|\| feature\("slim_moves"\);/);
  assert.match(LIVE, /if \(SLIM\) el\.classList\.add\("slim-moves", `charge-\$\{CHARGE_LOOK\}`\);/);
  assert.match(ADV, /const BAR = JUMPS && \(feature\("slim_moves"\) \|\| feature\("battle_same"\)\);/, "the bar only where the jump is");
});

test("off, the stylesheet is as before: each new rule needs a class only the switch adds", () => {
  assert.ok(from > 0);
  const rules = part.replace(/\/\*[\s\S]*?\*\//g, "").replace(/@keyframes[^{]*\{[^{}]*\{[^{}]*\}\s*\}/g, "");
  let seen = 0;
  for (const m of rules.matchAll(/([^{}]+)\{[^{}]*\}/g)) {
    for (const one of m[1].trim().split(/,(?![^(]*\))/)) { seen++; assert.match(one, /\.slim-moves|\.charge-fill|\.charge-strip/, one.trim()); }
  }
  assert.ok(seen > 12);
  assert.doesNotMatch(css.slice(0, from) + css.slice(from + part.length), /\.slim-moves|\.charge-fill|\.charge-strip/);
});

test("a finger's size at least, and lower than before", () => {
  assert.match(part, /@media \(orientation: portrait\) and \(max-width: 600px\) \{\s*\.slim-moves \.lb-moves \.lb-move \{ min-height: 56px;/);
  const rows = part.match(/\.live-wrap\.slim-moves\.adv-cards \.lb-moves \{ --row: min\((\d+(?:\.\d+)?)vh, (\d+)px\);[^}]*grid-auto-rows: minmax\(var\(--s-48\), var\(--row\)\);/);
  assert.ok(rows, "Adventure: never under 48 px");
  const high = (h) => Math.min((Number(rows[1]) / 100) * h, Number(rows[2]));
  // (measured before, in Edge: 95 px on a 360 x 640 screen, 135 on 360 x 800, 150 on 390 x 844)
  for (const [h, was] of [[800, 135], [844, 150]]) assert.ok(high(h) <= was * 0.7 && high(h) >= 70, `${h}: ${high(h)}`);
  assert.match(part, /\.slim-moves \.adv-jump\.bar \{ height: clamp\(48px,/, "and the bar never under a finger's size");
});

test("one jump, in one place: the bar over the moves, or the corner's button, never both", () => {
  assert.equal((ADV.match(/class="adv-jump"/g) || []).length, 1, "one button in the code");
  assert.match(ADV, /wrap\.querySelector\("\.lb-moves"\)\.before\(jumpBtn\);/);
  assert.match(ADV, /arena\.append\([^;]*\.\.\.\(JUMPS && !BAR \? \[jumpBtn\] : \[\]\)\);/);
  // the same button, so the same press (as the finger touches it), the same hold and letting go
  assert.match(ADV, /pressNow\(jumpBtn, doJump\);\n\s+for \(const ev of \["pointerup", "pointercancel", "pointerleave"\]\) jumpBtn\.addEventListener\(ev, letGo\);/);
  assert.match(ADV, /word\.textContent = t\("Jump"\);/);
  const bar = ADV.match(/\n\.adv-jump\.bar \{[^}]*\}/)[0];
  assert.match(bar, /position: static;[^}]*width: 100%; max-width: 640px;/, "as wide as the moves");
  assert.doesNotMatch(bar, /height|background/, "48 px high and its blue, as the corner's button");
});

test("the freed corner: nothing in the arena makes room for a jump button that isn't there", () => {
  assert.match(ADV, /const by = !jumpBtn\.hidden && !BAR;/, "the use button is centred, with its whole width");
  assert.match(ADV, /if \(JUMPS && !BAR\) jumpBtn\.style\.top =/);
  assert.match(ADV, /\[\.\.\.\(SLOT \? \[\] : \[btn\]\), relic, \.\.\.\(BAR \? \[\] : \[jumpBtn\]\)\]\.filter\(/, "the progress pop-up keeps clear of what is in the arena only");
});

test("the charge never leaves the button: the fill wears the face's own shape, both ways round", () => {
  const shape = (rule) => [rule.match(/border-radius: ([^;]*);/)[1], rule.match(/clip-path: ([^;]*);/)[1]];
  const rule = (text, sel) => { const at = text.indexOf(`\n${sel} {`); assert.ok(at >= 0, sel); return text.slice(at, text.indexOf("}", at)); };
  assert.deepEqual(shape(rule(part, ".charge-fill .lb-charge")), shape(rule(css, ".lb-move::before")));
  assert.deepEqual(shape(rule(part, 'html[dir="rtl"] .charge-fill .lb-charge')), shape(rule(css, 'html[dir="rtl"] .lb-move::before, html[dir="rtl"] .lb-move::after')));
  assert.match(part, /\.charge-fill \.lb-charge \{ inset: 3px;/);
});

test("the strip lies inside the round end and the slant at every height a button has", () => {
  const m = part.match(/\.charge-strip \.lb-charge > i \{ position: absolute; bottom: var\(--s-(\d+)\); inset-inline: calc\((\d+)cqh - var\(--s-(\d+)\)\) calc\(var\(--cut\) \+ var\(--s-(\d+)\)\);/);
  assert.ok(m);
  const [, d, share, less, end] = m.map(Number);
  assert.ok(end > 4, "short of the slant, which only leans away above the button's foot");
  for (let h = 48; h <= 130; h++) {
    const r = h / 2 - 3, foot = d - 3; // (the face: 3 px inside the button)
    const curve = 3 + r - Math.sqrt(Math.max(0, 2 * r * foot - foot * foot)); // where the round end is at the strip's foot
    const start = (share / 100) * h - less;
    assert.ok(start + 2 >= curve, `${h} px high: starts at ${start.toFixed(1)}, the curve is at ${curve.toFixed(1)}`); // (2 px: the strip's own round end)
  }
});

test("full is said in a word and a shape, not only a lighter colour", () => {
  assert.match(LIVE, /if \(SLIM\) showFull\(p\.id\); use\(p\.slot, true\);/, "as the heavy version goes, and nothing waits for it");
  assert.match(LIVE, /pill\.textContent = t\("Heavy"\);/);
  assert.match(part, /\.slim-moves \.lb-move\.full \{ background: var\(--game-on\);/, "the rim round its outline");
  for (const lang of ["ar", "ru", "es", "fa"]) { const cat = JSON.parse(read(`web/i18n/${lang}.json`)); assert.ok(cat.Heavy && cat.Jump, lang); }
});

test("the height the buttons gave up goes to the arena's picture, not to an empty band round the ground's line", () => {
  // (the picture's box takes the room left: flex 1 1 0 in adventure-ui.js; the side under it is only as tall as what is in it)
  assert.match(part, /\.live-wrap\.slim-moves\.adv-cards:not\(\.rp-on\) > \.lb > \.lb-side \{ flex: 0 1 auto; \}/);
  assert.doesNotMatch(part, /\.lb-groundrow/, "nothing pushes the ground's line away from the picture and the bar");
  assert.match(ADV, /\.live-wrap\.adv-cards:not\(\.rp-on\) > \.lb > \.lb-stage \{ flex: 1 1 0; min-height: 0; \}/);
});
