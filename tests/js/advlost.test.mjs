// Who waits in a hidden place (prototype hidden_foes, advlost.js; Chris, 2026-12-30: "I will walk around the secret stage for a
// while, and I haven't had a single enemy attack me."): a fixed number in the Lost Steps, never more; peace in the Quiet Market.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import * as AB from "../../web/js/game/advbattle.js";
import * as LOST from "../../web/js/game/advlost.js";
import { FOES } from "../../web/js/game/advfoes.js";
import { leaveAndBack, make, newStart, ON } from "./helpers-advresume.mjs";

const SEEDS = Array.from({ length: 40 }, (_, k) => k + 1);
const area = (id, seed, how = ON) => make(newStart(id, seed), how).a;
const me = (a) => a.inst.mine[a.inst.me];
const alive = (a) => a.foes.filter((f) => !f.leave);
const run = (a, s, ev = [], each = null) => { for (let i = 0; i < s * 30; i++) { for (const f of a.inst.mine) { f.hp = f.max; f.fainted = false; } if (each) each(i); ev.push(...AB.step(a, 1 / 30)); } return ev; };
const beatAll = (a, ev) => { for (let n = 0; n < 40 && alive(a).length; n++) { for (const f of alive(a)) { AB.hurtFoe(a, f, f.max * 50, ev, { self: true }); if (!f.leave) { f.worn = null; f.hp = 1; AB.hurtFoe(a, f, f.max * 50, ev, { self: true }); } if (!f.leave) f.leave = 1e-6; } run(a, 0.2, ev); } };
const FINDS = new Set(["satchel", "big", "cart", "cloaked", "shrine", "vault"]);
const finds = (a) => a.things.filter((t) => FINDS.has(t.kind)).length;

test("the Lost Steps: nine on every map, groups at the finds, one crowned at the best, all of them kinds with pictures", () => {
  for (const seed of SEEDS) {
    const a = area("steps", seed), m = me(a);
    assert.equal(alive(a).length, 9, `seed ${seed}`);
    assert.equal(a.foes.filter((f) => f.elite).length, 1, `seed ${seed}: one crowned`);
    assert.equal(a.foes.filter((f) => f.comes).length, 2);
    for (const f of a.foes) {
      assert.ok(!FOES[f.kind].rig && !FOES[f.kind].rooted, f.kind);
      assert.ok(Math.hypot(f.x - m.x, f.y - m.y) > 60, `seed ${seed}: ${f.kind} stands on the one who comes in`);
    }
    assert.deepEqual(LOST.view(a), { left: 9, total: 9, quiet: false });
  }
});

test("somebody attacks within ten seconds; and never one more than the nine, however long one stays", () => {
  for (const seed of [1, 2, 3, 4, 5, 6]) {
    const a = area("steps", seed), ids = new Set(a.foes.map((f) => f.id));
    let first = null;
    const ev = run(a, 10, [], () => { if (first == null && a.zones.some((z) => a.foes.some((f) => f.id === z.foe))) first = a.inst.time; });
    assert.ok(first != null && first <= 8, `seed ${seed}: nobody attacked (${first})`);
    run(a, 120, ev);
    assert.ok(alive(a).every((f) => ids.has(f.id)), `seed ${seed}: more came`);
    beatAll(a, ev);
    assert.equal(ev.filter((e) => e.kind === "place-quiet").length, 1, `seed ${seed}: said once`);
    const prize = a.things.find((t) => t.prize);
    assert.ok(prize && !prize.hidden && prize.kind === "big" && prize.free);
    assert.equal(a.things.filter((t) => t.prize).length, 1);
    run(a, 60, ev);
    assert.equal(alive(a).length, 0, `seed ${seed}: they came back`);
    assert.equal(ev.filter((e) => e.kind === "place-quiet").length, 1);
    Object.assign(me(a), { x: prize.x, y: prize.y + 8 });
    const near = AB.nearThing(a);
    assert.ok(near && near.thing === prize.id && near.cards === 1 && near.letters === 0, "one card, no letters");
    const way = a.things.find((t) => t.kind === "waystone");
    assert.ok(a.ground.safeSpotNear(a.map, way.x, way.y + 20, { type: "grove", species: null }, { from: { x: me(a).x, y: me(a).y } }), "the way on can be walked to");
  }
});

test("no more to gather than an ordinary area gives: finds, and those who drop letters", () => {
  const most = (id, f) => Math.max(...SEEDS.map((s) => f(area(id, s))));
  assert.ok(most("steps", finds) <= most("pass", finds), "finds");
  assert.ok(9 <= AB.START_FOES + 3, "as many as an ordinary area starts with, and its first few");
  for (const s of SEEDS.slice(0, 5)) assert.equal(run(area("steps", s), 5).filter((e) => e.kind === "end").length, 0);
});

test("the clock stands still there, with its nine too", () => {
  const a = area("steps", 3), was = a.run.minutes; run(a, 20); assert.equal(a.run.minutes, was);
});

test("the Quiet Market: nobody, no guarded cage, and it says so once", () => {
  for (const seed of SEEDS) {
    const a = area("market", seed);
    assert.equal(a.foes.length, 0, `seed ${seed}`);
    assert.ok(!a.things.some((t) => t.kind === "crew_cage" || t.prize));
  }
  const a = area("market", 2), ev = run(a, 30);
  assert.equal(ev.filter((e) => e.kind === "quiet-place").length, 1);
  assert.equal(a.foes.length, 0);
});

test("left and come back to: as many as were left; a run saved before there were any goes on without", () => {
  const start = newStart("steps", 5), w = make(start, ON), ev = [];
  run(w.a, 3, ev);
  for (const f of alive(w.a).slice(0, 4)) { AB.hurtFoe(w.a, f, f.max * 50, ev, { self: true }); if (!f.leave) f.leave = 1e-6; }
  run(w.a, 1.5, ev);
  const n = alive(w.a).length, back = leaveAndBack(w, start, ON);
  assert.ok(n > 0 && n < 9);
  assert.equal(alive(back.a).length, n);
  beatAll(back.a, ev);
  assert.equal(back.a.things.filter((t) => t.prize && !t.hidden).length, 1);
  const old = { ...ON }; delete old.lost;
  const o = make(start, old), b = leaveAndBack(o, start, old);
  assert.equal(b.a.lost, undefined);
  assert.equal(b.a.things.some((t) => t.prize), false);
});

test("off, both places are what they were; an ordinary area is the same with it on", () => {
  const off = { ...ON, lost: false }, look = (a) => JSON.stringify([a.things.map((t) => [t.kind, t.x, t.y]), a.foes.map((f) => [f.kind, f.x, f.y])]);
  for (const s of [1, 2, 3]) {
    assert.equal(look(area("pass", s)), look(area("pass", s, off)));
    assert.equal(area("steps", s, off).lost, undefined);
    const on = area("steps", s), was = area("steps", s, off);
    const rest = (a) => a.things.filter((t) => !t.prize && t.kind !== "waystone" && t.kind !== "brazier").map((t) => [t.kind, t.x, t.y]); // (the way on is the portal now, which needs its own room: it, and a brazier that stood there, may stand a little further on)
    assert.deepEqual(rest(on), rest(was)); assert.equal(on.things.filter((t) => t.kind === "waystone").length, 1);
  }
});

test("the words on the stone: how many are left, then that the way on is open; a found item's line is as slim as the vine", () => {
  const ui = readFileSync(new URL("../../web/js/game/adventure-ui.js", import.meta.url), "utf8"), say = readFileSync(new URL("../../web/js/game/stonesay.js", import.meta.url), "utf8");
  for (const s of ["{0} left", "Way on is open", "A quiet place. Nobody attacks you here.", "The Lost Steps are quiet again."]) assert.ok(ui.includes(`t("${s}"`), s);
  assert.match(say, /box\.dataset\.at !== "vine" \|\| box\.offsetHeight <= slot\(\) \+ 2/);
});
