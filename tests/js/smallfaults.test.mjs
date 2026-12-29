// Small faults of the battle screens put right (2026-12-28): the steam cloud in whole pixels, one card and many cards on
// the end cards, and what the paper serpent writes beside the small card.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { FRAMES, STEAM, cloudPixels } from "../../web/js/game/steamcloud.js";
import { FRESH_UP, freshSpot, freshTop } from "../../web/js/game/advboss-page-draw.js";

const read = (p) => readFileSync(new URL(`../../${p}`, import.meta.url), "utf8").replace(/\r\n/g, "\n");

test("steam: puffs of whole pixels in four of the 68 colours, close round the rim, open where the foe stands", () => {
  const palette = read("game/palette-resurrect64.gpl").toLowerCase();
  for (const c of STEAM) assert.ok(palette.includes(c), c);
  for (let i = 0; i < FRAMES; i++) {
    const { w, h, shade } = cloudPixels(48, i), tones = new Set(shade);
    assert.deepEqual([...tones].sort(), [0, 1, 2, 3, 4]);
    let seen = 0, all = 0, puffs = 0;
    for (let y = -12; y < 12; y++) for (let x = -16; x < 16; x++) { all++; if (!shade[(h / 2 + y) * w + w / 2 + x]) seen++; }
    for (const s of shade) if (s) puffs++;
    assert.ok(seen / all > 0.6, `most of the middle is open: ${seen / all}`);
    assert.ok(puffs > 0.25 * w * h && puffs < 0.7 * w * h, `${puffs / (w * h)}`);
    for (let x = 0; x < w; x++) assert.ok(!shade[x] && !shade[(h - 1) * w + x], "nothing cut off at its picture's edge");
    for (let y = 0; y < h; y++) assert.ok(!shade[y * w] && !shade[y * w + w - 1]);
  }
  assert.notDeepEqual(cloudPixels(48, 0).shade, cloudPixels(48, 3).shade, "it billows");
  assert.match(read("web/js/game/adventure-draw.js"), /adv\.combos\.mists\) \|\| \[\]\) drawSteam\(ctx, m, now, calm\);/);
  assert.doesNotMatch(read("web/js/game/steamcloud.js"), /\.arc\(|ellipse\(/);
});

test("one card, many cards: each a sentence of its own, so every language can say it its way", () => {
  const ui = read("web/js/game/adventure-ui.js"), t = (s, ...v) => s.replace(/\{(\d)\}/g, (_, i) => v[i]);
  const cardsInFights = new Function("t", `return ${/cardsInFights = (.*);/.exec(read("web/js/game/battlecard.js"))[1]};`)(t);
  assert.equal(cardsInFights(1), "1 card answered in fights");
  assert.equal(cardsInFights(0), "0 cards answered in fights");
  assert.equal(cardsInFights(12), "12 cards answered in fights");
  const endFacts = new Function("t", `${/export (function endFacts\([\s\S]*?\n\}\n)/.exec(ui)[1]} return endFacts;`)(t);
  assert.deepEqual(endFacts(1, 1, 1), ["1 real card answered", "1 foe beaten", "1 loose letter left"]);
  assert.deepEqual(endFacts(4, 1, 0), ["4 real cards answered", "1 foe beaten", "0 loose letters left"]);
});

test("the serpent's word goes over the small card, beside it or under it, never across it, all of its way up", () => {
  const view = { x: 0, y: 0, w: 195 }, w = 118, clear = (at, big, c) => at.x + w / 2 <= c.x || at.x - w / 2 >= c.x + c.w || at.y + big <= c.y || at.y >= c.y + c.h;
  for (const page of ["stands", "lies"]) for (const big of [15, 22]) for (let cy = 0; cy < 220; cy += 10) for (let cx = 20; cx < 170; cx += 15) {
    const f = { x: 60, y: 300, show: { page } }, q = { x: 97, y: 200 }, card = { x: cx, y: cy, w: 24, h: 34, view }, ats = [];
    for (let up = FRESH_UP[0]; up <= FRESH_UP[1]; up += 4) { const at = freshSpot(f, q, up, big, w, card); assert.ok(clear(at, big, card), `${page} ${big} ${cx},${cy} up ${up}`); ats.push(at); }
    assert.ok(Math.abs(ats[0].y - ats.at(-1).y) <= 16 && ats[0].x === ats.at(-1).x, "no hop");
  }
  const f = { x: 60, y: 300, show: { page: "stands" } }, q = { x: 97, y: 200 };
  assert.deepEqual(freshSpot(f, q, 30, 15, w, null), { x: 97, y: freshTop(f, q, 30, 15) }, "no card: where it always was");
  assert.match(read("web/js/game/livebattle-ui.js"), /v\.adv\.cardBox = SHOWS && SHOWS\.on\(\) && SHOWS\.box\(\)/);
});

test("the hand's key letters stand in the middle of a card's top edge, clear of the next card's seal in its corner", () => {
  assert.match(read("web/css/app.css"), /\.cards-hand \.lh-card \.lb-key \{ position: absolute; top: [^;]+; left: 50%; right: auto; translate: -50% 0; \}/);
});
