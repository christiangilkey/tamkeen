// Adventure's chain effects (prototype "adv_combos", the owner 2026-12-23: "one could drench them in oil and the other
// one set it on fire"; web/js/game/advcombo.js).
import { ON } from "./fixtures/before-new-year.mjs";
import { test } from "node:test";
import assert from "node:assert/strict";
import * as AB from "../../web/js/game/advbattle.js";
import * as CO from "../../web/js/game/advcombo.js";
import * as LB from "../../web/js/game/livebattle.js";
import { newBook, cleanBook, joinBooks, recordChains, recordRun } from "../../web/js/game/advbook.js";
import { fighters, wildTeam } from "../../web/js/game/battle.js";
import { moveById } from "../../web/js/game/data.js";
import { rng } from "../../web/js/game/genome.js";
import { realRules } from "../../tools/game_sim/real-rules.mjs";
import { PROTOTYPES } from "../../web/js/prototype.js";

const area = (over = {}, seed = 7) => {
  const rand = rng(seed);
  return AB.newArea({ team: fighters(null, wildTeam(rand, 3)), cards: 400, ask: null, rand, seed, ...realRules({ combos: true, cardMode: true, v2: true, ...over }) });
};
/** `n` foes in a row on dry ground beside the creature, holding still; nothing else about. */
function row(a, n = 1, gap = 30) {
  const m = LB.current(a.inst, "me"), from = a.foes.filter((f) => !f.fly && !f.guardian);
  const out = Array.from({ length: n }, (_, i) => ({ ...structuredClone({ ...from[0], guard: undefined, path: null }), id: ++a.seq, x: m.x + 40 + i * gap, y: m.y, nextAt: 1e9, max: 500, hp: 500, hidden: false }));
  a.foes.length = 0; a.foes.push(...out); a.points = -1e9;
  a.ground = { ...a.ground, terrainAt: () => null }; // (dry, plain ground: the tests that want water say so)
  return out;
}
const run = (a, s) => { const ev = []; for (let t = 0; t < s; t += 1 / 30) ev.push(...AB.step(a, 1 / 30)); return ev; };
const chains = (ev) => ev.filter((e) => e.kind === "chain").map((e) => e.chain);

test("off for everyone, and off nothing wears a coat and nothing shows", () => {
  assert.equal(ON.adv_combos, true);
  assert.equal(realRules().combos, false);
  const a = area({ combos: false }), [f] = row(a);
  assert.equal(CO.coatFoe(a, f, "oil", []), null);
  CO.onHit(a, f, "ember", []);
  assert.equal(f.coat, undefined);
  assert.equal(CO.coatGround(a, { x: 0, y: 0, id: "oil" }), null);
  const v = AB.view(a);
  assert.equal(v.adv.combos, undefined);
  assert.ok(v.adv.foes.every((x) => !("coat" in x)));
});

test("ten pairs over the six elements, each coat in three or more; every creature can leave one and splash it", () => {
  assert.equal(CO.CHAIN_IDS.length, 10);
  assert.deepEqual(CO.inPlay(), ["splash", "blaze", "shock", "steam"]);
  for (const id of CO.COAT_IDS) assert.ok(CO.CHAIN_IDS.filter((c) => Array.isArray(CO.CHAINS[c].of) && CO.CHAINS[c].of.includes(id)).length >= 2, id);
  for (const el of ["ember", "tide", "grove", "spark", "stone", "dusk"]) assert.ok(CO.coatOf(el), el);
  assert.equal(CO.coatOf("plain"), null);
  const rand = rng(3);
  for (let i = 0; i < 120; i++) for (const f of fighters(null, wildTeam(rand, 3), { wild: true })) {
    const els = f.moves.map(moveById).filter((m) => m.kind === "attack").map((m) => m.element);
    assert.ok(els.some((e) => e === "plain" || !CO.coatOf(e)) && els.some((e) => CO.coatOf(e)), `${f.moves}`);
  }
});

test("two coats set each other off in either order; the same coat only lasts longer; one not built does nothing", () => {
  for (const [x, y, want] of [["oil", "fire", "blaze"], ["wet", "charge", "shock"], ["wet", "fire", "steam"]]) {
    for (const [p, q] of [[x, y], [y, x]]) {
      const a = area(), [f] = row(a), ev = [];
      assert.equal(CO.coatFoe(a, f, p, ev), null);
      assert.equal(CO.coatFoe(a, f, p, ev), null);
      assert.equal(CO.coatFoe(a, f, q, ev), want);
      assert.deepEqual(chains(ev), [want]);
      assert.equal(CO.coatNow(a, f), null, "used up");
    }
  }
  const a = area(), [f] = row(a);
  CO.coatFoe(a, f, "dust", []);
  assert.equal(CO.coatFoe(a, f, "wet", []), null);
  assert.equal(CO.coatNow(a, f), "wet", "the new one takes its place");
});

test("Blaze hurts the foe and those by it, burns on, and takes other oily foes with it", () => {
  const a = area(), fs = row(a, 4, 40), ev = [];
  CO.coatFoe(a, fs[0], "oil", ev); CO.coatFoe(a, fs[1], "oil", ev);
  CO.coatFoe(a, fs[0], "fire", ev);
  assert.deepEqual(chains(ev), ["blaze", "blaze"]);
  assert.ok(fs[0].hp < 500 && fs[1].hp < 500 && fs[2].hp < 500, "the second one's blaze reached the third");
  assert.equal(fs[3].hp, 500);
  const hp = fs[0].hp;
  run(a, 1);
  assert.ok(fs[0].hp < hp, "still burning");
});

test("Shock stuns, and jumps only to foes that are wet or in water", () => {
  const a = area(), fs = row(a, 3, 40), ev = [];
  CO.coatFoe(a, fs[0], "wet", ev); CO.coatFoe(a, fs[2], "wet", ev);
  CO.coatFoe(a, fs[0], "charge", ev);
  assert.ok(fs[0].dizzy > 1 && fs[2].dizzy > 1);
  assert.ok(!fs[1].dizzy && fs[1].hp === 500);
  assert.equal(ev.filter((e) => e.kind === "chain-arc").length, 1);
});

test("Steam: a foe in the cloud misses its next attack, once a cloud", () => {
  const a = area(), fs = row(a, 2, 24), ev = [];
  CO.coatFoe(a, fs[0], "fire", ev); CO.coatFoe(a, fs[0], "wet", ev);
  assert.equal(AB.view(a).adv.combos.mists.length, 1);
  run(a, 0.5);
  assert.ok(fs.every((f) => f.dazed));
  run(a, 3);
  assert.equal(a.combos.mists.length, 0);
});

test("a plain attack splashes the coat on the foes close by and leaves some on the ground; foes walking in wear it", () => {
  const a = area(), fs = row(a, 4, 45), ev = [];
  CO.onHit(a, fs[0], "dusk", ev);
  assert.equal(CO.coatNow(a, fs[0]), "oil");
  CO.onHit(a, fs[0], "plain", ev);
  assert.deepEqual(chains(ev), ["splash"]);
  assert.equal(CO.coatNow(a, fs[0]), null);
  assert.equal(CO.coatNow(a, fs[1]), "oil");
  assert.equal(CO.coatNow(a, fs[2]), null, "too far");
  assert.equal(a.combos.patches.length, 1);
  Object.assign(fs[3], { x: a.combos.patches[0].x, y: a.combos.patches[0].y });
  run(a, 0.5);
  assert.equal(CO.coatNow(a, fs[3]), "oil");
  const more = [];
  CO.coatGround(a, { x: fs[0].x, y: fs[0].y, id: "fire" }, more);
  assert.ok(chains(more).includes("blaze"), "fire on an oil patch");
});

test("the place takes part: water wets, a broken barrel spills oil, and neither wipes a coat left for later", () => {
  const a = area(), [f] = row(a);
  a.ground = { ...a.ground, terrainAt: () => ({ walk: true, status: "wet" }) };
  run(a, 0.5);
  assert.equal(CO.coatNow(a, f), "wet");
  f.coat = { id: "oil", until: a.inst.time + 5 };
  run(a, 0.5);
  assert.equal(CO.coatNow(a, f), "oil");
  CO.onBreak(a, { prop: "barrel", x: f.x, y: f.y }, []);
  assert.equal(a.combos.patches[0].id, "oil");
  CO.onBreak(a, { prop: "tree", x: 0, y: 0 }, []);
  assert.equal(a.combos.patches.length, 1);
});

test("a real attack of the creature's element leaves its coat", () => {
  const a = area(), [f] = row(a), m = LB.current(a.inst, "me");
  a.engaged = f.id;
  const own = m.moves.find((id) => moveById(id).kind === "attack" && CO.coatOf(moveById(id).element));
  AB.input(a, { aimMoment: false, attack: own });
  AB.step(a, 1 / 30);
  if (a.inst.quiz) AB.cardAnswer(a, { remembered: false, ms: 3000 });
  let seen = null;
  for (let i = 0; i < 90 && !seen; i++) { AB.step(a, 1 / 30); seen = CO.coatNow(a, f); }
  assert.equal(seen, CO.coatOf(moveById(own).element));
});

test("a chain never harms the player's creature, never beats a foe past the worn line, and pays nothing", () => {
  const a = area({ finish: true }), [f, g] = row(a, 2), m = LB.current(a.inst, "me"), hp = m.hp;
  f.hp = g.hp = 110; // (the worn line of 500 is 100)
  f.x = m.x + 4; f.y = m.y;
  for (let i = 0; i < 20; i++) { f.coatRest = 0; f.coat = null; CO.coatFoe(a, f, "oil", []); CO.coatFoe(a, f, "fire", []); }
  run(a, 1);
  assert.equal(m.hp, hp);
  assert.ok(f.worn && !f.leave && f.hp > 0);
  assert.equal(CO.coatFoe(a, f, "oil", []), null, "a worn-down foe wears nothing more");
  assert.deepEqual([a.run.letters, a.run.beaten, a.run.items], [0, {}, {}]);
});

test("the Item book remembers them, joins two devices' finds, and drops what it doesn't know", () => {
  const st = { adventure: newBook() };
  assert.ok(!("chains" in cleanBook(st.adventure)), "no field until there is one");
  recordChains(st, { blaze: 1, nonsense: 3 });
  recordChains(st, { blaze: 1 });
  assert.deepEqual(st.adventure.chains, { blaze: 2 });
  recordRun(st, { items: {}, areas: 1 });
  assert.deepEqual(st.adventure.chains, { blaze: 2 }, "kept by a run's end");
  const other = { adventure: newBook() };
  recordChains(other, { steam: 1 });
  assert.deepEqual(joinBooks(st.adventure, other.adventure).chains, { blaze: 2, steam: 1 });
});
