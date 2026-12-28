// Two cards that join for a chain effect (prototype cards_join; web/js/game/cardjoin.js): a half stands over a foe exactly as
// long as its coat, the halves close only when the engine set the chain off, and the engine knows nothing of it.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { CHAINS, CHAIN_IDS, COATS, COAT_S, coatFoe, coatNow, newCombos } from "../../web/js/game/advcombo.js";
import { JOIN, half, halvesOf, newJoins, waitingHalf } from "../../web/js/game/cardjoin.js";
import { SMALL } from "../../web/js/game/papyruscard.js";
import { PROTOTYPES } from "../../web/js/prototype.js";

const read = (p) => readFileSync(new URL(`../../${p}`, import.meta.url), "utf8");
const pen = () => { const cells = new Map(); return { cells, n: 0, globalAlpha: 1, fillStyle: "", save() {}, restore() {}, fillRect(x, y, w, h) { this.n++; for (let i = 0; i < w; i++) for (let j = 0; j < h; j++) cells.set(`${x + i},${y + j}`, this.fillStyle); } }; };

test("the two halves make one whole card, nothing twice, nothing missing", () => {
  const p = pen(); half(p, 0, 0, 0, COATS.oil); const left = p.cells.size; half(p, 0, 0, 1, COATS.fire);
  assert.equal(p.cells.size, SMALL.w * SMALL.h); assert.equal(p.n, SMALL.w * SMALL.h);
  assert.ok(left > 80 && left < 140);
  const seen = new Set(p.cells.values()); for (const c of [COATS.oil.colour, COATS.fire.colour]) assert.ok(seen.has(c), "both colours on it");
});

test("every chain a player can find has its two halves; one that another set off has none", () => {
  for (const id of CHAIN_IDS.filter((x) => CHAINS[x].built)) { const two = halvesOf({ chain: id, coat: "wet" }); assert.equal(two.length, 2, id); assert.notEqual(two[0].colour, two[1].colour); assert.equal(halvesOf({ chain: id, coat: "wet", more: true }), null); }
  assert.equal(halvesOf({ chain: "nope" }), null); assert.equal(halvesOf(null), null); assert.equal(halvesOf({ chain: "splash", coat: "nope" }), null);
});

test("they fly, close and burn in under half a second, then nothing is left; less movement: one card fading in its place", () => {
  assert.ok(JOIN.fly + JOIN.close + JOIN.burn <= 500);
  let now = 0;
  for (const calm of [false, true]) {
    const j = newJoins({ clock: () => now, calm: () => calm }); now = 0;
    assert.ok(j.met({ chain: "blaze", x: 100, y: 100 }, { x: 20, y: 40 }));
    const at = (t) => { now = t; const p = pen(); j.draw(p); return [...p.cells.keys()].map((k) => Number(k.split(",")[0])); };
    const early = at(10); assert.equal(Math.min(...early) < 60, !calm);
    assert.ok(Math.min(...at(JOIN.fly + JOIN.close + 1)) >= 90);
    assert.equal(at(600).length, 0); assert.equal(j.on(), false);
  }
});

test("the half over a foe is the engine's coat, for as long as that, with its mark on it", () => {
  const a = { combos: newCombos(() => {}), inst: { time: 0, mine: [{ atk: 20 }], me: 0 }, foes: [], seq: 0, run: {} }, f = { id: 1, x: 0, y: 0, def: 10 };
  a.foes.push(f); coatFoe(a, f, "wet", []);
  a.inst.time = COAT_S - 0.1; assert.equal(coatNow(a, f), "wet"); a.inst.time = COAT_S + 0.1; assert.equal(coatNow(a, f), null);
  const DRAW = read("web/js/game/adventure-draw.js");
  assert.equal((DRAW.match(/foeCoat\(x - \d+/g) || []).length, 4, "every kind of foe");
  assert.match(DRAW, /const foeCoat = \(x, y, id, now\) => \(JOIN \? waitingHalf\([^\n]* : coatMark\(x, y, id\)\);/);
  let marks = 0; waitingHalf(pen(), 0, 0, "wet", 0, true, () => marks++); assert.equal(marks, 1);
  waitingHalf(pen(), 0, 0, "nope", 0, true, () => marks++); assert.equal(marks, 1);
});

test("hidden; only the engine's own event closes the halves; warnings stay on top", () => {
  assert.equal(PROTOTYPES.cards_join.released, false);
  const LIVE = read("web/js/game/livebattle-ui.js");
  assert.equal((LIVE.match(/JOINS\.met\(/g) || []).length, 1);
  assert.match(LIVE, /case "chain": \{\n\s+if \(JOINS\) JOINS\.met\(ev,/);
  assert.match(LIVE, /const joinUnder = !!JOINS && JOINS\.on\(\) && warned\(\);/);
  assert.ok(!/cardjoin|cards_join/.test(read("web/js/game/advcombo.js") + read("web/js/game/advbattle.js")));
});
