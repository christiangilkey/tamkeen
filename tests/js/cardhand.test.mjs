// The four moves as a hand of cards (prototype cards_hand; web/js/game/cardhand.js, app.css "a hand of cards"): every tap
// plays the card under the finger and only that one, once; two thumbs; hold, flick and slide; sizes; hidden.
import { ON } from "./fixtures/before-new-year.mjs";
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { CROSS_PX, FLICK_MS, FLICK_PX, LOW, handFingers } from "../../web/js/game/cardhand.js";
import { SHEET } from "../../web/js/game/cardsheet.js";
import { ART_PX, GLOW, HAND_ART, picIn, pictureFor, pxOf } from "../../web/js/game/cardart.js";
import { MOVES } from "../../web/js/game/data.js";
import { PROTOTYPES } from "../../web/js/prototype.js";

const read = (p) => readFileSync(new URL(`../../${p}`, import.meta.url), "utf8");
const CSS = read("web/css/app.css"), LIVE = read("web/js/game/livebattle-ui.js"), PART = CSS.slice(CSS.indexOf("a hand of cards (prototype cards_hand)"));

/** A hand on a phone 360 wide: four strips of 86 by 120. */
function hand({ empty = [] } = {}) {
  const strips = [0, 1, 2, 3].map((i) => ({ left: 8 + i * 86, right: 8 + (i + 1) * 86, top: 500, bottom: 620 })), log = [];
  const f = handFingers({ strips: () => strips, can: (i) => !empty.includes(i), hold: (i, id) => log.push(`hold ${i}`), drop: (id) => log.push("drop"), play: (i, id) => log.push(`play ${i}`), lift: (l) => { f.lifted = l; } });
  return { f, log, strips, played: () => log.filter((x) => x.startsWith("play")).map((x) => Number(x.slice(5))) };
}

test("a thousand quick taps all over the hand: each plays its own card, once, however the finger rolls", () => {
  const { f, played, strips } = hand();
  const want = [];
  let r = 7; const rnd = () => (r = (r * 16807) % 2147483647) / 2147483647;
  for (let k = 0; k < 1000; k++) {
    const x = 9 + rnd() * 342, y = 501 + rnd() * 118, i = strips.findIndex((s) => x >= s.left && x < s.right);
    want.push(i);
    f.down(1, x, y, k * 100); f.move(1, x + (rnd() * 2 - 1) * (CROSS_PX - 1), y + rnd() * 9 - 4, k * 100 + 30); f.up(1, x, y);
  }
  assert.deepEqual(played(), want);
});

test("two thumbs at once are each their own", () => {
  const { f, played } = hand();
  f.down(1, 30, 560, 0); f.down(2, 330, 560, 20); assert.deepEqual(f.lifted, [0, 3]);
  f.up(2, 330, 560); f.down(2, 200, 560, 60); f.up(1, 30, 560); f.up(2, 200, 560);
  assert.deepEqual(played(), [3, 0, 2]);
  assert.deepEqual(f.lifted, []);
});

test("a flick up plays at once and the letting go plays nothing more; a slow drag up is a plain press", () => {
  const { f, played } = hand();
  f.down(1, 130, 560, 0); f.move(1, 134, 560 - FLICK_PX, 120); assert.deepEqual(played(), [1]);
  f.up(1, 134, 480); assert.deepEqual(played(), [1]);
  f.down(1, 130, 560, 1000); f.move(1, 130, 500, 1000 + FLICK_MS + 50); assert.deepEqual(played(), [1]); f.up(1, 130, 500); assert.deepEqual(played(), [1, 1]);
});

test("sliding picks: the next card lifts, let go it is played, let go low it goes back", () => {
  const { f, log, played, strips } = hand();
  const low = strips[0].top + 120 * LOW + 5;
  f.down(1, 80, 550, 0); f.move(1, 94 + CROSS_PX - 1, 550, 40); assert.deepEqual(f.lifted, [0], "a rolling finger keeps its card");
  f.move(1, 94 + CROSS_PX + 2, 550, 60); assert.deepEqual(f.lifted, [1]);
  assert.deepEqual(log, ["hold 0", "drop", "hold 1"], "the first stops charging, the second starts");
  f.up(1, 110, 550); assert.deepEqual(played(), [1]);
  f.down(1, 40, 550, 0); f.move(1, 200, 550, 90); f.up(1, 200, low); assert.deepEqual(played(), [1], "put back");
  f.down(1, 40, low, 0); f.up(1, 40, low); assert.deepEqual(played(), [1, 0], "a plain tap low on a card plays it");
});

test("an empty place is passed over, a finger taken away plays nothing", () => {
  const { f, played } = hand({ empty: [2] });
  assert.equal(f.down(1, 220, 560, 0), false);
  f.down(1, 130, 560, 0); f.move(1, 220, 560, 50); assert.deepEqual(f.lifted, [1]); f.cancel(1); f.up(1, 220, 560);
  f.down(1, 130, 560, 0); f.clear(); f.up(1, 130, 560);
  assert.deepEqual(played(), []);
});

test("a card that filled and went off isn't played again as the finger lets go; the click after a press is no press", () => {
  assert.match(LIVE, /const held = charging\.delete\(id\); if \(pressing && pressing\.pointer === id\) letGo\(\); else if \(!held && moveEls\[i\]\) use\(/);
  assert.match(LIVE, /if \(HAND && e\.detail > 0\) return;/);
});

test("big enough for a thumb: strips 76 by 96 at the least, side by side with no gap", () => {
  assert.match(PART, /grid-auto-columns: var\(--lh-strip\)[^}]*gap: 0;/);
  assert.match(PART, /--lh-strip: clamp\(76px, calc\(\(var\(--hand-wide\) - 116px\) \/ 3\), calc\(31 \* var\(--lh-px\)\)\);/);
  assert.match(PART, /\.live-wrap\.cards-hand \{ --lh-px: var\(--art-px\);/, "whole px: no pixel of the art larger than the next");
  assert.equal([...PART.matchAll(/--lh-px: /g)].length, 2, "and only a screen under 350 px has smaller ones");
  assert.ok(46 * 2.5 + 12 >= 96 && Number.isInteger(ART_PX));
  assert.ok((360 - 16) / 4 >= 76);
});

test("less movement: the cards change in place; right to left the fan leans the other way", () => {
  const calm = PART.slice(PART.indexOf("prefers-reduced-motion"));
  assert.match(calm, /transition: none; animation: none;/);
  for (const [i, deg] of [[1, 3], [2, 1], [3, -1], [4, -3]]) assert.ok(PART.includes(`html[dir="rtl"] .cards-hand .lb-move:nth-child(${i}) .lh-card { --lean: ${deg}deg;`));
});

test("hidden: only with its own switch and papyrus_cards, and each rule needs its class", () => {
  assert.equal(ON.cards_hand, true);
  assert.match(LIVE, /const HAND = feature\("cards_hand"\) && feature\("papyrus_cards"\) &&/);
  for (const line of PART.split("\n").filter((l) => /^[.h][^{]*\{/.test(l))) assert.match(line, /cards-hand|\.lh-|\.pc-/, line.slice(0, 80));
});

test("every move has a picture on its card, and every picture is the art team's", () => {
  for (const m of MOVES) for (const e of [m.element || "", ...(m.own ? Object.keys(GLOW) : [])]) assert.ok(SHEET[pictureFor(m, e)], `${m.id} ${e}`);
  assert.equal(new Set(MOVES.flatMap((m) => (m.own ? Object.keys(GLOW) : [m.element || ""]).map((e) => pictureFor(m, e)))).size, MOVES.length, "each move its own");
  for (const m of MOVES) assert.deepEqual(SHEET[`move_${m.id}`].slice(2), [38, 26, 2], m.id);
  for (const n of LIVE.matchAll(/partUrl\("([a-z_]+)"/g)) assert.ok(SHEET[n[1]], n[1]);
});

test("a move may have its own picture by its id; without one it has its kind's, as before", () => {
  const bite = MOVES.find((m) => m.element), none = Object.fromEntries(Object.entries(SHEET).filter(([n]) => !n.startsWith("move_"))), was = pictureFor(bite, bite.element, none);
  assert.equal(pictureFor(bite, bite.element, { ...SHEET, [`move_${bite.id}`]: [0, 0, 38, 26, 2] }), `move_${bite.id}`);
  assert.equal(pictureFor(MOVES.find((m) => m.id !== bite.id && m.element === bite.element && m.aim === bite.aim && m.style === bite.style) || bite, bite.element, none), was);
  assert.equal(pxOf(was), ART_PX);
  const { w, h } = picIn({ width: 38, height: 26 }, 2), p = HAND_ART.pic; // (at its own size: whole px, 2 each)
  assert.deepEqual([w * ART_PX, h * ART_PX, p.w * ART_PX, p.h * ART_PX, p.x * ART_PX, p.y * ART_PX].map((v) => Math.round(v * 1e6) / 1e6), [76, 52, 80, 56, 9, 10]);
  const old = picIn({ width: 25, height: 14 }); assert.ok(old.w <= p.w && old.h <= p.h, "one of the shared ones too");
});

test("how large a pixel of the cards' art is stands in one place: no 3 px, 25 x 14 or 33 x 46 of their own elsewhere", () => {
  const js = (f) => readFileSync(new URL(`../../web/js/game/${f}.js`, import.meta.url), "utf8").replace(/\/\*[\s\S]*?\*\/|\/\/.*/g, "");
  for (const f of ["cardmorph", "cardmorph-ui", "cardpaper"]) assert.doesNotMatch(js(f), /(?<![.\d])(33|46)\b|\b25, 14\b|\b(25|14) \* [rm]\b/, f);
  assert.match(js("cardpaper"), /scaleOf = \(w, h\) => \([^)]*\? ART_PX : Math\.min\(2, ART_PX\)\)/);
  assert.match(LIVE, /setProperty\("--art-px", `\$\{ART_PX\}px`\)/);
  assert.match(PART, /\.lh-pic \{ left: calc\(3 \* var\(--lh-px\)\); top: calc\(10 \/ 3 \* var\(--lh-px\)\); width: calc\(80 \/ 3 \* var\(--lh-px\)\); height: calc\(56 \/ 3 \* var\(--lh-px\)\); background: var\(--papyrus-ink\) var\(--lh-pic\) center \/ var\(--lh-picsize, contain\)/);
  assert.match(LIVE, /setProperty\("--lh-picsize", `calc\(\$\{at\.w\} \* var\(--lh-px\)\)/);
  assert.match(PART, new RegExp(`width: calc\\(${HAND_ART.w} \\* var\\(--lh-px\\)\\); height: calc\\(${HAND_ART.h} `));
});

test("all four cards are whole on a phone, leaning, ready or resting, and none hides its neighbour's name or numbers: 360 to 430 wide", () => {
  const num = (re) => Number(re.exec(PART)[1]);
  const lean = num(/nth-child\(1\) \.lh-card \{ --lean: -(\d+)deg/), low = num(/nth-child\(1\) \.lh-card \{[^}]*--low: (\d+)px/), pivot = num(/transform-origin: 50% (\d+)%/) / 100;
  for (const screen of [360, 375, 390, 412, 430]) {
    const px = ART_PX, w = 33 * px, h = 46 * px, strip = Math.max(76, Math.min(31 * px, (screen - 116) / 3)), mid = screen / 2 - 1.5 * strip, a = (-lean * Math.PI) / 180;
    assert.ok(strip >= 76 && h >= 96, "a finger's strip");
    const corners = [[-w / 2, 0], [w / 2, 0], [-w / 2, h], [w / 2, h]].map(([x, y]) => [x * Math.cos(a) - (y - pivot * h) * Math.sin(a), x * Math.sin(a) + (y - pivot * h) * Math.cos(a) + pivot * h]);
    const left = mid + Math.min(...corners.map((c) => c[0]));
    assert.ok(left >= 0, `${screen}: ${left}`);
    assert.ok(Math.max(...corners.map((c) => c[1])) + low + 8 <= h + 12 + 8, "resting: over the hand's foot"); // (--s-8 lower; --lh-high; the clip)
    const free = (y) => (w - strip + (pivot * h - y * px) * Math.sin((-2 * Math.PI) / 180)) / px; // (of the art's pixels: how much of its right side the next one covers `y` down; they lean 2 degrees apart)
    assert.ok(free(12) <= 4.6 && free(37) <= (screen < 380 ? 6 : 4), `${screen}: ${free(12)} of the picture, ${free(37)} of the numbers`);
    assert.ok(free(27) <= 5.5, `${screen}: ${free(27)} beside the name`);
  }
  assert.match(PART, /grid-template-columns: none;/, "four strips of one width: the buttons' own two columns are not kept");
});

test("a raised card lies over the Jump bar", () => {
  const jump = /\.adv-jump \{[^}]*z-index: (\d+)/.exec(read("web/js/game/adventure-ui.js"));
  const hand = /\.lb-side > \.lb-moves \{[^}]*position: relative; z-index: (\d+)/.exec(read("web/css/app.css"));
  assert.ok(Number(hand[1]) > Number(jump[1]), `${hand[1]} over ${jump[1]}`);
});
