// Stunned bosses (game/advstun.js): Chris, 2026-12-29: "Here it's not really clear that the boss is stunned and not glitched".
// Which pictures, the times, and the leviathan washed up at its island's edge. Run with: node --test tests/js/advstun.test.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { AB, ON, make, newStart } from "./helpers-advresume.mjs";
import { walkIn } from "./helpers-places.mjs";
import { LOW, STUN, goesOn, lowOf, lowPose, shakes, sunk } from "../../web/js/game/advstun.js";
import { STAR } from "../../web/js/game/stundraw.js";
import { STRIPS } from "../../web/js/game/bossstrips.js";
import { wetAt } from "../../web/js/game/advboss-tide.js";

const DT = 1 / 30;
let clock = 1e6;
const me = (a) => a.inst.mine[a.inst.me], boss = (a) => a.foes.find((f) => f.id === a.guardian && !f.leave);
const run = (a, s, each = () => {}) => { const ev = []; for (let t = 0; t < s - 1e-9; t += DT) { for (const m of a.inst.mine) { m.hp = m.max; m.fainted = false; } ev.push(...AB.step(a, DT)); each(boss(a)); } return ev; };
function island(seed) {
  const a = make(newStart("shore", seed), ON, { roads: () => [{ area: "mistmere", label: { title: "moon" } }] }).a, w = a.things.find((t) => t.kind === "waystone");
  a.foes = []; a.points = -1e9; Object.assign(me(a), { x: w.x, y: w.y + 18, vx: 0, vy: 0 }); assert.ok(AB.openSeal(a, w.id).ok);
  for (let k = 0; k < 40 && a.seal; k++) { AB.sealAnswer(a, { remembered: true }, (clock += 9000)); if (a.seal && a.seal.got >= a.seal.need) AB.closeSeal(a); }
  walkIn(a); for (let k = 0; k < 400 && a.place.state !== "arena"; k++) AB.step(a, DT);
  run(a, 1.4); return a;
}
const wearDown = (a) => { const f = boss(a); for (let k = 0; k < 900 && (f.under || f.hidden || (f.show && f.show.leap)); k++) run(a, DT); for (let k = 0; k < 90 && !f.worn; k++) { a.paid = { foe: f.id, till: a.inst.time + 1 }; AB.hurtFoe(a, f, f.max * 0.1, a.fired); } a.paid = null; assert.ok(f.worn); return f; }; // (`paid`: a blow that counts wherever it lands, advtrick.js)

test("the star's picture and every strip named are there, with the pictures asked of them", () => {
  const size = (f) => { const b = readFileSync(`web/game-art/${f}`); return [b.readUInt32BE(16), b.readUInt32BE(20)]; };
  assert.deepEqual(size(STAR.file), [32, 16]);
  const dir = { marid: "boss/marid_free/", mumbler: "boss/mumbler_long/", geode_warden: "boss/geode_beast/", static: "boss/static_junk/", blank_page: "boss/papyrus_serpent/", nasnas: "boss/nasnas_reed/", collector_book: "boss/collector_book/" }, cell = { marid: 142, mumbler: 212, geode_warden: 128, static: 128, blank_page: 248, nasnas: 128, collector_book: 128 };
  for (const [id, L] of Object.entries(LOW)) {
    const f = `${STRIPS[id] ? STRIPS[id].dir : dir[id]}${L.strip}.png`; assert.ok(existsSync(`web/game-art/${f}`), f);
    const n = size(f)[0] / (STRIPS[id] ? 128 : cell[id]); assert.ok(Math.max(...L.fall.filter(Number.isInteger), ...L.hold) < n, `${id}: ${n} pictures`);
  }
});

test("it goes down, never stands still while it is down, and gets up the way it fell", () => {
  for (const id of Object.keys(LOW)) {
    const seen = new Set(); for (let now = 0; now < 4000; now += 50) seen.add(lowPose(id, { worn: 0.5, down: 3 }, now).i);
    assert.equal(seen.size, new Set(LOW[id].hold).size, id);
    assert.equal(new Set([0, 300, 900].map((now) => lowPose(id, { worn: 0.5, down: 3 }, now, true).i)).size, 1, "less movement: still");
    if (LOW[id].fall.length) { assert.equal(lowPose(id, { worn: 1, down: 0 }, 0).i, [LOW[id].fall[0]].flat().at(-1)); assert.equal(lowPose(id, { up: 0 }, 0).i, [LOW[id].fall.at(-1)].flat().at(-1)); }
    assert.ok(LOW[id].hold.length > 1 || LOW[id].breath, `${id}: it breathes`);
    assert.equal(lowPose(id, { up: 0.7 }, 0), null, "on its feet again"); assert.equal(lowPose(id, { line: 0.5 }, 0), null);
  }
  const k = [0, 400, 1200, 2000].map((now) => sunk({ worn: 0.5, down: 2 }, now).k); assert.ok(new Set(k).size > 2 && k.every((q) => q > 0.6 && q <= 1));
  assert.equal(sunk({ up: 0.9 }, 0).k, 0); assert.ok(shakes({ up: 0.6 }, 0) !== 0); assert.equal(shakes({ up: 0.6 }, 0, true), 0);
});

test("each boss has its own look for it in each of its shapes, but one that lies there already", () => {
  const f = (boss, o = {}) => lowOf({ boss, fin: { worn: 1 }, ...o });
  for (const id of ["ifrit", "silat", "marid", "mumbler", "geode_warden", "nasnas", "static", "blank_page", "tide_leviathan"]) assert.equal(f(id), LOW[id], id);
  assert.equal(f("word_collector", { stage: 0 }), LOW.collector_book); assert.equal(f("word_collector", { stage: 1 }), LOW.word_collector); assert.equal(f("word_collector", { stage: 2 }), LOW.collector_storm);
  assert.equal(f("static", { show: { junk: "spark" } }), null); assert.equal(f("blank_page", { show: { page: "lies" } }), null);
  assert.deepEqual([0, 0.5, 1].map((t) => goesOn(t, 8, 5)), [5, 6, 7]); assert.equal(goesOn(0, 8), 0);
});

test("the leviathan is washed up at its island's edge, never on you; it heaves itself off and swims on", () => {
  for (const seed of [77, 7919, 5]) {
    const a = island(seed), f = wearDown(a), s = f.adv; run(a, STUN.fall + 0.2);
    const wasDry = s.mode === "dry"; assert.ok(wasDry || s.mode === "fell"); assert.equal(f.under, false); assert.ok(!f.hidden);
    if (!wasDry) { assert.ok(!wetAt(a, s, f.x + f.face * 34, f.y), `${seed}: its head on the sand`); assert.ok(wetAt(a, s, f.x - f.face * 24, f.y), `${seed}: its tail in the water`); }
    assert.ok(Math.abs(me(a).x - f.x) > 20 || Math.abs(me(a).y - f.y) > 12);
    const v = AB.view(a).adv.foes.find((q) => q.id === f.id); assert.ok(v.fin.worn > 0.8 && v.fin.down > 0.5 && !v.moving);
    const at = [f.x, f.y], ev = run(a, 4); assert.ok(!ev.some((e) => e.kind === "foe-move")); assert.deepEqual([f.x, f.y], at, "it stays there");
    f.worn.until = a.inst.time; const up = run(a, STUN.up); assert.ok(up.some((e) => e.kind === "foe-up") && !up.some((e) => e.kind === "foe-move"), "nobody is hit as it gets up");
    run(a, 3); assert.ok(!f.worn && s.mode !== "fell" && s.mode !== "back", `${seed}: ${s.mode}`);
  }
});
