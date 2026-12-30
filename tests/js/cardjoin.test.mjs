// Two cards that join for a chain effect (prototype cards_join; web/js/game/cardjoin.js): a half stands over a foe exactly as
// long as its coat, the halves close only when the engine set the chain off, and the engine knows nothing of it.
import { ON } from "./fixtures/before-new-year.mjs";
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { CHAINS, CHAIN_IDS, COATS, COAT_S, coatFoe, coatNow, newCombos } from "../../web/js/game/advcombo.js";
import { JOIN, halvesOf, newJoins, waitingHalf } from "../../web/js/game/cardjoin.js";
import { SHEET } from "../../web/js/game/cardsheet.js";
import { PROTOTYPES } from "../../web/js/prototype.js";

const read = (p) => readFileSync(new URL(`../../${p}`, import.meta.url), "utf8");
const pen = () => { const cells = new Map(); return { cells, n: 0, globalAlpha: 1, fillStyle: "", save() {}, restore() {}, translate() {}, scale() {}, fillRect(x, y, w, h) { this.n++; for (let i = 0; i < w; i++) for (let j = 0; j < h; j++) cells.set(`${x + i},${y + j}`, this.fillStyle); } }; };

test("every chain a player can find has its two halves; one that another set off has none", () => {
  for (const id of CHAIN_IDS.filter((x) => CHAINS[x].built)) { const two = halvesOf({ chain: id, coat: "wet" }); assert.equal(two.length, 2, id); assert.notEqual(two[0], two[1]); assert.equal(halvesOf({ chain: id, coat: "wet", more: true }), null); }
  assert.equal(halvesOf({ chain: "nope" }), null); assert.equal(halvesOf(null), null); assert.equal(halvesOf({ chain: "splash", coat: "nope" }), null);
});

test("they fly, close and burn in half a second at most, then nothing is left; less movement: one card fading in its place", () => {
  assert.ok(JOIN.fly + JOIN.close + JOIN.burn <= 500);
  assert.deepEqual([SHEET.joined_join[2], SHEET.joined_burn[2]], [4 * 24, 8 * 22]);
  let now = 0;
  for (const calm of [false, true]) {
    const j = newJoins({ clock: () => now, calm: () => calm }); now = 0;
    assert.ok(j.met({ chain: "blaze", x: 100, y: 100 }, { x: 20, y: 40 })); assert.equal(j.on(), true);
    now = 499; j.draw(pen()); assert.equal(j.on(), true);
    now = 501; const p = pen(); j.draw(p); assert.equal(p.cells.size, 0); assert.equal(j.on(), false);
  }
});

test("the half over a foe is the engine's coat, for as long as that, with its mark on it", () => {
  const a = { combos: newCombos(() => {}), inst: { time: 0, mine: [{ atk: 20 }], me: 0 }, foes: [], seq: 0, run: {} }, f = { id: 1, x: 0, y: 0, def: 10 };
  a.foes.push(f); coatFoe(a, f, "wet", []);
  a.inst.time = COAT_S - 0.1; assert.equal(coatNow(a, f), "wet"); a.inst.time = COAT_S + 0.1; assert.equal(coatNow(a, f), null);
  const DRAW = read("web/js/game/adventure-draw.js");
  assert.equal((DRAW.match(/foeCoat\(x - \d+/g) || []).length, 4, "every kind of foe");
  assert.match(DRAW, /const foeCoat = \(x, y, id, now, f, cx, cy\) => \(COIN \? [^\n]* : JOIN \? waitingHalf\([^\n]* : coatMark\(x, y, id\)\);/);
  let marks = 0; waitingHalf(pen(), 0, 0, "wet", 0, true, () => marks++); assert.equal(marks, 1);
  waitingHalf(pen(), 0, 0, "nope", 0, true, () => marks++); assert.equal(marks, 1);
});

test("hidden; only the engine's own event closes the halves; warnings stay on top", () => {
  assert.equal(ON.cards_join, true);
  const LIVE = read("web/js/game/livebattle-ui.js");
  assert.equal((LIVE.match(/JOINS\.met\(/g) || []).length, 1);
  assert.match(LIVE, /case "chain": \{\n\s+if \(JOINS\) JOINS\.met\(ev,/);
  assert.match(LIVE, /const joinUnder = !!JOINS && JOINS\.on\(\) && warned\(\);/);
  assert.ok(!/cardjoin|cards_join/.test(read("web/js/game/advcombo.js") + read("web/js/game/advbattle.js")));
});
