// What a Muffle does on the way and at a boss, prototype muffle_ways (Chris, 2026-12-30: "Muffles should have ways of helping
// outside of just the boss fights"): one thing each on the way, one each at a boss; nothing while a card or the shield is up.
import { ON } from "./fixtures/before-new-year.mjs";
import { test } from "node:test";
import assert from "node:assert/strict";
import * as W from "../../web/js/game/advcrewways.js";
import { GUARDIANS } from "../../web/js/game/advfoes.js";
import { MINIBOSSES } from "../../web/js/game/advminiboss.js";
import { arrowTimes } from "../../web/js/game/bosshints-arrow.js";
const DT = 1 / 30;
/** A bare run: only what advcrewways.js asks of one. */
function run(kind, more = {}) {
  const m = { x: 100, y: 100, hp: 100, max: 100 };
  const a = { ways: true, inst: { time: 100 }, crewFx: [], fired: [], foes: [], things: [], drops: [], zones: [], engaged: null, stillFor: 0, crewApi: { stand: () => true }, crew: [{ kind, x: 80, y: 100, face: 1, state: "follow", gait: {}, winded: 0, nextAt: 0 }], ...more };
  let shut = false; const api = { me: () => m, shielded: () => shut, focused: () => false, chest: (t) => t.kind === "satchel" }, ev = [];
  return { a, m, ev, shut: (v) => { shut = v; }, go(s, each) { for (let t = 0; t < s; t += DT) { a.inst.time += DT; if (each) each(); W.tick(a, DT, ev, api); } } };
}
const boss = (id) => ({ id: 7, guardian: true, kind: id, x: 160, y: 100, hp: 100, max: 100, state: "chase" });
test("the game still loads whichever of its files comes first (a circle of imports stopped it once, 2026-12-30)", async () => {
  const { execFileSync } = await import("node:child_process");
  for (const f of ["adventure.js", "advcrew.js", "advchests.js", "advbattle.js"]) execFileSync(process.execPath, ["-e", `import(${JSON.stringify(new URL(`../../web/js/game/${f}`, import.meta.url).href)}).catch((e) => { console.error(e); process.exit(1); })`]);
});
test("the switch is there", () => assert.ok("muffle_ways" in ON));
test("Till: bread after a fight that cost health, once a minute, never while a card is up, none after a fight that cost none", () => {
  const r = run("till"), fight = (cost) => { r.a.foes = [{ id: 1, state: "chase", x: 140, y: 100, hp: 5, max: 9 }]; r.a.engaged = 1; r.go(0.5); r.m.hp -= cost; r.a.foes = []; r.a.engaged = null; };
  fight(0); r.go(4); assert.equal(r.ev.length, 0);
  fight(30); r.shut(true); r.go(3); assert.equal(r.ev.length, 0, "the shield is up"); r.shut(false); r.go(4);
  assert.deepEqual(r.ev.map((e) => e.kind), ["crew-bread"]); assert.equal(Math.round(r.m.hp), 70 + 100 * W.WAYS.bread);
  fight(20); r.go(6); assert.equal(r.ev.length, 1, "within the minute"); r.a.inst.time += 60; fight(20); r.go(6); assert.equal(r.ev.length, 2);
});
test("Biel: finds out of reach come flying, one every few seconds; the sling points once at each shut chest when you stand still", () => {
  const r = run("biel"); r.a.drops = [{ id: 1, kind: "letters", x: 220, y: 100, t: 1 }, { id: 2, kind: "item", item: "whetstone", x: 100, y: 10, t: 1 }, { id: 3, kind: "letters", x: 400, y: 100, t: 1 }];
  r.go(2.2); assert.equal(r.a.drops.filter((d) => d.fetch).length, 1); r.go(4); assert.deepEqual(r.a.drops.map((d) => !!d.fetch), [true, true, false]);
  r.a.things = [{ id: 5, kind: "satchel", x: 300, y: 100 }]; r.a.crewFx.length = 0; r.go(1); assert.ok(!r.a.crewFx.some((x) => x.kind === "aim")); r.a.stillFor = 4; r.go(6); assert.equal(r.a.crewFx.filter((x) => x.kind === "aim").length, 1);
});
test("Siraj: what the light has shown stays on the map; the dark opens wider, and a boss's small attack misses once in each half", () => {
  const f = boss("ifrit"), r = run("siraj", { things: [{ id: 5, secret: true, x: 300, y: 100 }, { id: 6, secret: true, x: 900, y: 100 }] });
  r.go(0.2); assert.deepEqual(r.a.things.map((t) => !!t.lit), [true, false]);
  const v = { adv: { hazard: { dark: { see: 100, lights: [] } } } }; W.viewWays(r.a, v); assert.ok(v.adv.hazard.dark.see > 130 && v.adv.hazard.dark.lights.length === 1);
  r.a.foes = [f]; r.a.engaged = 7; r.go(0.2);
  assert.ok(!W.blinds(r.a, f, "flare"), "never a big one"); assert.ok(W.blinds(r.a, f, "fire_cinders")); assert.ok(!W.blinds(r.a, f, "fire_cinders")); f.hp = 40; assert.ok(W.blinds(r.a, f, "fire_cinders")); assert.ok(!W.blinds(r.a, f, "fire_cinders"));
});
test("every boss and mini boss has exactly one small attack Siraj can turn", () => {
  const rows = Object.values(GUARDIANS).filter((g) => /_/.test(g.moves.join()) && g.moves.some((m) => W.SMALL.has(m))), ids = new Set(rows.map((g) => g.boss)); assert.equal(ids.size, 11, [...ids].join());
  for (const g of rows) assert.equal(g.moves.filter((m) => W.SMALL.has(m)).length, 1, g.boss);
  assert.equal(W.SMALL.size, 11 + Object.keys(MINIBOSSES).length);
});
test("Till at a boss: its fish or hat is knocked over to you, once; elsewhere bread, only when you are hurt", () => {
  const f = { ...boss("dokkaebi"), guardian: false, adv: {} }, r = run("till", { foes: [f], engaged: 7, things: [{ id: 9, kind: "magic_hat", of: 7, x: 250, y: 100 }] });
  Object.assign(r.a.crew[0], { state: "out", winded: 3 });
  r.go(0.2); assert.equal(Math.round(Math.hypot(r.a.things[0].x - 100, r.a.things[0].y - 100)), W.WAYS.gift); r.a.things[0].x = 260; r.go(1); assert.equal(r.a.things[0].x, 260, "once");
  const q = run("till", { foes: [boss("ifrit")], engaged: 7 }); q.go(20); assert.equal(q.ev.length, 0); q.m.hp = 60; q.go(30); assert.equal(q.ev.length, 1); assert.equal(Math.round(q.m.hp), 60 + 100 * W.WAYS.bread);
});
test("Biel's stone marks the thing in place of the arrow, never both, and only when the arrow comes back for somebody stuck", () => {
  const r = run("biel"), h1 = { point: { x: 300, y: 90 }, again: false }, h2 = { point: { x: 300, y: 90 }, again: true }; W.biels(r.a, h1); assert.ok(h1.point && !h1.by); W.biels(r.a, h2); assert.ok(!h2.point && h2.by.x1 === 300);
  const t = arrowTimes(); t.step(0.1, true); assert.ok(t.see > 0 && !t.again); for (let i = 0; i < 700; i++) t.step(0.1, true); assert.ok(t.again);
});
