// Leaving an Adventure run in the middle of an area and carrying on later (prototype "adv_resume"): advresume.js (the area
// written down and put back) and advkeep.js (when and where). A player that does a bit of everything plays every area,
// and is stopped at many moments; the area put back must be the one that was left.
import "./fixtures/before-new-year.mjs";
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { AB, RS, A, AR, rng, AREAS, ON, OFF, TEAM, make, newStart, leaveAndBack, dump, differ, player } from "./helpers-advresume.mjs";
import { walkIn } from "./helpers-places.mjs";
import * as CH from "../../web/js/game/advchests.js";
import { joinRuns } from "../../web/js/game/adventure.js";
import {  } from "../../web/js/game/merge.js";
import { settle } from "../../web/js/game/advbattle.js";

const store = new Map();
globalThis.localStorage = { getItem: (k) => (store.has(k) ? store.get(k) : null), setItem: (k, v) => store.set(k, String(v)), removeItem: (k) => store.delete(k) };
const KEEP = await import("../../web/js/game/advkeep.js");
const src = (p) => readFileSync(new URL(`../../web/js/${p}`, import.meta.url), "utf8");
const json = (v) => JSON.parse(JSON.stringify(v));
// (worked out again from the rest, or put away by design: see settle and restore)
const AGAIN = ["max", "atk", "def", "spd", "hp", "keepCards", "telling", "kept", "cues", "nearKeep", "trail", "look", "at", "tide", "holds", "downAt"];
const share = (a) => a.inst.mine.map((f) => (f.fainted ? 0 : f.hp / f.max));
/** What the player has, to the last letter. */
const owned = (a) => ({ letters: a.run.letters, items: { ...a.run.items }, relic: a.ist.relic, cards: a.run.cards, beaten: { ...a.run.beaten }, ups: json(a.run.ups || null), crew: json(a.run.crew || null) });

test("every area is made the same again from its seed, with all prototype switches on and off", () => {
  for (const how of [ON, OFF]) for (const area of AREAS) for (const seed of [7, 90210]) {
    const start = newStart(area, seed), p = make(start, how), q = make(start, how);
    assert.equal(p.base.print, q.base.print, `${area} ${seed}`);
    assert.deepEqual(differ(dump(p.a), dump(q.a)), [], `${area} ${seed}`);
    assert.notEqual(p.base.print, make(newStart(area, seed + 1), how).base.print, "another seed, another area");
  }
});

test("left at many moments in every area and put back: the same area, and nothing gained or lost", () => {
  let n = 0, largest = 0;
  const phases = new Set(), seen = { jump: 0, cards: 0, choose: 0, guardian: 0, half: 0, out: 0 };
  for (const how of [ON, OFF]) for (const area of AREAS) {
    const start = newStart(area, 7919 * (AREAS.indexOf(area) + 3));
    let w = make(start, how);
    const play = player(AREAS.indexOf(area) + 11, { tough: true, rich: true });
    for (let k = 0; k < 10 && !w.a.over; k++) {
      play(w.a, 2 + (k * 5) % 9);
      if (w.a.over) break;
      const a = w.a, air = !!a.jump;
      phases.add(a.phase);
      if (air) seen.jump++; if (a.seal) seen.cards++; if (a.picking) seen.choose++; if (a.phase === "guardian") seen.guardian++;
      if (a.things.some((t) => t.got > 0 && !t.open)) seen.half++; if (a.inst.me) seen.out++;
      const next = leaveAndBack(w, start, how), b = next.a;
      largest = Math.max(largest, JSON.stringify(next.run).length);
      assert.deepEqual(owned(b), owned(a), `${area}: what is owned`);
      assert.ok(Math.abs(b.run.minutes - a.run.minutes) < 0.002, "the fog's clock");
      share(a).forEach((s, i) => assert.ok(Math.abs(s - share(b)[i]) <= 1 / a.inst.mine[i].max + 1e-6, `${area}: health`));
      const g = a.foes.find((f) => f.id === a.guardian), h = b.foes.find((f) => f.id === b.guardian);
      if (g) assert.ok(h && Math.abs(h.hp - g.hp) < 0.01 && Math.abs(h.max - g.max) < 0.01, `${area}: the guardian's health`);
      const parting = a.place && a.place.walks && a.place.state === "open" && !a.place.ready; // (left while the sea parts: on coming back it has parted, bossplaces.js)
      if (parting) assert.ok(b.place.ready && b.place.state === "open" && !b.place.crossed, `${area}: the path lies open`);
      else if (!air) assert.deepEqual(differ(dump(a, AGAIN), dump(b, AGAIN)), [], `${area}, moment ${k}`);
      n++;
      w = next;
    }
  }
  assert.ok(n > 200, `${n} moments`);
  assert.ok(phases.has("guardian") && seen.guardian && seen.cards && seen.half && seen.jump, JSON.stringify(seen));
  assert.ok(largest < 12000, `the run with its area: ${largest} letters at most`);
});

test("fifty times left and come back to: not a letter, item, card or bit of health more or less", () => {
  for (const area of ["willow", "mines"]) {
    const start = newStart(area, 4242);
    let w = make(start, ON);
    player(5, { tough: true, rich: true })(w.a, 40);
    if (w.a.over) continue;
    const had = owned(w.a), hp = share(w.a), foes = w.a.foes.map((f) => [f.id, Math.round(f.hp * 100)]), open = w.a.things.map((t) => [t.id, !!t.open, t.got || 0]);
    let first = 0, last = 0;
    for (let k = 0; k < 50; k++) { w = leaveAndBack(w, start, ON); last = JSON.stringify(w.run).length; first ||= last; }
    assert.deepEqual(owned(w.a), had);
    share(w.a).forEach((s, i) => assert.ok(Math.abs(s - hp[i]) < 0.02, `health ${s} was ${hp[i]}`));
    assert.deepEqual(w.a.foes.map((f) => [f.id, Math.round(f.hp * 100)]), foes);
    assert.deepEqual(w.a.things.map((t) => [t.id, !!t.open, t.got || 0]), open);
    assert.ok(last < first + 200, `the save doesn't grow: ${first}, then ${last}`);
  }
});

const chestOf = (a) => a.things.find((t) => t.kind === "satchel" && !t.open && !t.hidden);
test("a chest half answered keeps its count, and its cards are closed, not lost", (tc) => {
  const row = CH.CHEST_KINDS[chestOf(make(newStart("willow", 99), ON).a).kind], now = row.cards;
  tc.after(() => { row.cards = now; });
  for (const how of [ON, OFF]) {
    row.cards = 10; // (a run saved when a chest took ten)
    const start = newStart("willow", 99), w = make(start, how), m = w.a.inst.mine[0], c = chestOf(w.a);
    w.a.run.letters = 200;
    m.x = c.x; m.y = c.y + 6;
    AB.openSeal(w.a, c.id);
    assert.ok(w.a.seal, "its cards are open");
    for (let k = 0; k < 6 && !w.a.seal.got; k++) AB.sealAnswer(w.a, { remembered: true }, 1e6 + k * 9000);
    const got = w.a.seal.got, letters = w.a.run.letters, cards = w.a.run.cards;
    assert.ok(got === 1 && w.a.seal.need > 1, `${got} of ${w.a.seal.need}`);
    const b = leaveAndBack(w, start, how).a;
    assert.equal(b.seal, null);
    AB.openSeal(b, c.id);
    assert.equal(b.seal.got, got, "the answered card still counts");
    const cb = b.things.find((t) => t.id === c.id);
    assert.ok(b.run.letters <= letters && b.run.letters >= letters - (cb.letters || 0) - (w.a.seal.letters || 0) - 60);
    assert.equal(b.run.cards, cards);
    row.cards = now; // (put back into an app where it takes one: the next answer opens it)
    const d = leaveAndBack(w, start, how).a, cd = d.things.find((t) => t.id === c.id);
    AB.openSeal(d, c.id);
    AB.sealAnswer(d, { remembered: false }, 1e9 + 9000 + Date.now());
    assert.ok(cd.open || cd.choices, "open");
  }
});

test("a guardian already awake keeps its health, and nothing attacks in the first three seconds, unless the player does", () => {
  const start = newStart("willow", 12);
  const w = make(start, ON);
  const way = w.a.things.find((t) => t.kind === "waystone"), m = w.a.inst.mine[0];
  w.a.run.letters = 500; m.x = way.x; m.y = way.y + 8;
  AB.openSeal(w.a, way.id);
  for (let k = 0; k < 30 && w.a.seal; k++) { AB.sealAnswer(w.a, { remembered: true }, 1e6 + k * 5000); if (w.a.seal && w.a.seal.got >= w.a.seal.need) AB.closeSeal(w.a); }
  walkIn(w.a);
  for (let k = 0; k < 30 || (w.a.place && w.a.place.state !== "arena" && k < 400); k++) AB.step(w.a, 1 / 30); // (adv_boss_places: down in its own place)
  assert.equal(w.a.phase, "guardian");
  const g = w.a.foes.find((f) => f.id === w.a.guardian);
  g.hp = g.max * 0.37;
  const b = leaveAndBack(w, start, ON).a, h = b.foes.find((f) => f.id === b.guardian);
  assert.ok(Math.abs(h.hp / h.max - 0.37) < 0.001);
  const hp = b.inst.mine[0].hp;
  for (let t = 0; t < RS.QUIET_S - 0.05; t += 1 / 30) AB.step(b, 1 / 30);
  assert.equal(b.inst.mine[0].hp, hp, "not hurt while it is quiet");
  const c = leaveAndBack(w, start, ON).a;
  assert.ok(c.popUntil > c.inst.time + 2);
  AB.endQuiet(c);
  assert.ok(c.popUntil <= c.inst.time, "striking first ends the quiet");
});

test("a guardian's own place (adv_boss_places): left on the way in, in the fight, beaten, or on the road, it all goes on from there", () => {
  let places = 0, stairs = 0; const HOW = { ...ON, finish: false }, ROADS = { roads: () => [{ area: "willow", label: null }, { area: "mines", label: null }] }; // (a beaten one falls at once)
  for (const area of AREAS) {
    const start = newStart(area, 5), w = make(start, HOW, ROADS);
    if (!w.a.place) continue;
    places++;
    const way = w.a.things.find((t) => t.kind === "waystone"), m = w.a.inst.mine[w.a.inst.me], run = (a, until, most = 600) => { for (let k = 0; k < most && !until(a) && !a.over; k++) { for (const f of a.inst.mine) f.hp = f.max; AB.step(a, 1 / 30); } assert.ok(until(a), `${area}: ${a.place.state}`); };
    m.x = way.x; m.y = way.y + 18; AB.openSeal(w.a, way.id);
    for (let k = 0; k < 40 && w.a.seal; k++) { AB.sealAnswer(w.a, { remembered: true }, 1e6 + k * 5000); if (w.a.seal && w.a.seal.got >= w.a.seal.need) AB.closeSeal(w.a); }
    const bases = new Map([[w.a, w.base]]);
    const again = (x, state) => { const b = leaveAndBack({ a: x, base: bases.get(x) }, start, HOW, ROADS); bases.set(b.a, b.base); assert.equal(b.a.place.state, state, area); assert.equal(b.a.map.rows, x.map.rows); return b.a; };
    again(w.a, "armed");
    walkIn(w.a);
    run(w.a, (a) => a.place.state === "enter" && a.place.t > 0.8);
    if (w.a.place.slim) { const b = again(w.a, "enter"); run(b, (x) => x.over); assert.ok(b.won, area); continue; } // (a hidden place without a boss: on the way on, and the area ends, won)
    run(again(w.a, "enter"), (a) => a.place.state === "arena" && a.foes.some((f) => f.id === a.guardian));
    run(w.a, (a) => a.place.state === "arena");
    for (let k = 0; k < 60; k++) { for (const f of w.a.inst.mine) f.hp = f.max; AB.step(w.a, 1 / 30); }
    const c = again(w.a, "arena"), g = c.foes.find((f) => f.id === c.guardian), ev = [];
    assert.ok(g && c.ground.canStand(c.map, c.inst.mine[c.inst.me].x, c.inst.mine[c.inst.me].y, { type: "grove", species: null }), area);
    for (let k = 0; k < 6 && !g.leave; k++) AB.hurtFoe(c, g, g.max * 50, ev, { self: k > 0 });
    run(c, (a) => a.place.state === "won");
    let d = again(c, "won");
    if (d.place.stair) { // (prototype ice_stairs: nothing to leave by at first, then a staircase rises. Left before it, while it rises and once it stands, it is always there in the end, and is walked up)
      stairs++;
      assert.equal(d.place.stair.st, "waits", area); run(d, (x) => x.place.stair && x.place.stair.st === "rises");
      d = again(d, "won"); assert.equal(d.place.stair.st, "up", area);
      d = again(d, "won"); assert.equal(d.place.stair.st, "up", area);
    }
    const out = d.things.find((t) => t.kind === "way_out"); assert.ok(out, `${area}: a way out`);
    if (d.place.stair) { const s = d.place.stair, q = d.inst.mine[d.inst.me]; Object.assign(q, { x: s.x, y: s.y + 20 }); AB.step(d, 1 / 30); AB.input(d, { goTo: { x: s.x, y: s.top - 40 } }); }
    else { Object.assign(d.inst.mine[d.inst.me], { x: out.x, y: out.y + 14 }); AB.input(d, { goTo: null }); AB.step(d, 1 / 30); AB.usePlaceThing(d, out.id); }
    run(d, (a) => a.place.state === "road");
    again(d, "road");
  }
  assert.ok(places >= 9, `${places} guardians have a place`);
  assert.ok(stairs >= 1, "one is left by a staircase");
});

test("saved in the moment a creature faints: it stays fainted, and the next one steps in", () => {
  const start = newStart("willow", 31), w = make(start, ON), first = w.a.inst.mine[0];
  first.hp = 1;
  for (let k = 0; k < 4000 && !first.fainted; k++) { // (a foe beside it until it has had enough)
    const f = w.a.foes[0]; if (f && k % 30 === 0) { first.x = f.x + 12; first.y = f.y; }
    AB.step(w.a, 1 / 30);
  }
  assert.ok(first.fainted && w.a.inst.me === 0 && !w.a.over, "fainted, the next not in yet");
  const b = leaveAndBack(w, start, ON).a;
  assert.ok(b.inst.mine[0].fainted && b.inst.mine[0].hp === 0);
  for (let k = 0; k < 60; k++) AB.step(b, 1 / 30);
  assert.equal(b.inst.me, 1, "the next one is in");
  assert.ok(b.inst.mine[1].hp > 0 && !b.over);
});

test("left in the middle of a jump: back on the ground it left", () => {
  let jumps = 0;
  for (let seed = 1; seed < 30 && jumps < 5; seed++) {
    const start = newStart("willow", seed * 31), w = make(start, ON), play = player(seed, { tough: true });
    let mid = null;
    for (let k = 0; k < 400 && !mid && !w.a.over; k++) { AB.input(w.a, { move: { x: 1, y: 0 }, jump: k % 40 === 20 }); play(w.a, 1 / 30); if (w.a.jump && w.a.jump.home) mid = w.a.jump; }
    if (!mid) continue;
    jumps++;
    const home = { ...mid.home }, b = leaveAndBack(w, start, ON).a, m = b.inst.mine[b.inst.me];
    assert.equal(b.jump, null);
    assert.ok(Math.hypot(m.x - home.x, m.y - home.y) < 40, "where it jumped from");
  }
  assert.ok(jumps >= 3, `${jumps} jumps`);
});

test("broken, foreign and mismatched saves are refused, never half put back", () => {
  const start = newStart("willow", 55), w = make(start, ON);
  player(3, { tough: true, rich: true })(w.a, 30);
  const run = json(RS.midRun(w.a, w.base, { start, how: ON, team: [1] })), r = rng(9);
  const tryIt = (mid) => { const b = make(RS.startOf(run), ON), before = dump(b.a); try { RS.restore(b.a, b.base, mid); return "ok"; } catch { return b.a ? differ(before, dump(b.a)).length : 0; } };
  assert.equal(tryIt(run.mid), "ok");
  for (const s of ["", "x", "null", "5", "[]", "{}", "[[],null]", "[[],[]]", `[[],{"":{"inst":5}}]`, `[[],{"nowhere/at/all":{"x":1}}]`, `[[],{"":{"foes":[2,"gone"]}}]`, run.mid.s.slice(0, -40)]) assert.notEqual(tryIt({ ...run.mid, s }), "ok", s.slice(0, 40));
  assert.equal(tryIt({ ...run.mid, print: "0.0" }), 0, "another map: nothing touched");
  assert.equal(tryIt({ ...run.mid, f: 2 }), 0, "a later format: nothing touched");
  // letters changed at random: refused or put back, but never anything but an error of ours
  for (let k = 0; k < 20; k++) { const s = run.mid.s, i = Math.floor(r() * s.length); tryIt({ ...run.mid, s: s.slice(0, i) + "7]x,\""[Math.floor(r() * 5)] + s.slice(i + 1) }); }
  assert.equal({}.polluted, undefined);
  tryIt({ ...run.mid, s: `[[["__proto__"]],{"":{"zz":[1,0,[1,0,true]],"__proto__":[1,0,true]}}]` });
  assert.equal(Object.keys(Object.prototype).length, 0, "nothing gets into every object");
});

test("something new in the area is kept without being listed anywhere, and what can't be kept is left out", () => {
  const start = newStart("willow", 8), w = make(start, ON);
  const thing = w.a.things[0];
  Object.assign(w.a, { newKind: { rods: [{ id: 1, up: true }, { id: 2, up: false }], foe: null, far: Infinity, marks: new Map([["a", 1]]), when: new Set([3]) }, helper: { tick() {} } });
  w.a.newKind.on = thing; w.a.newKind.me = w.a.newKind;
  thing.brandNew = [1, 2, { deep: "yes" }];
  const b = leaveAndBack(w, start, ON).a;
  assert.deepEqual(b.newKind.rods, w.a.newKind.rods);
  assert.equal(b.newKind.far, Infinity);
  assert.equal(b.newKind.marks.get("a"), 1);
  assert.ok(b.newKind.when.has(3));
  assert.equal(b.newKind.on, b.things[0], "still the same thing, not a copy");
  assert.equal(b.newKind.me, b.newKind);
  assert.deepEqual(b.things[0].brandNew, [1, 2, { deep: "yes" }]);
  assert.equal(b.helper, undefined);
});

// ---------- where it is saved (advkeep.js) ----------
/** A device: its game, and a run played on it. */
function device(game, { seeds = [1, 2, 3], version = "1.0.0" } = {}) {
  const d = { game, saves: 0, said: [] };
  d.open = (run) => {
    const seed = A.areaSeed(run);
    d.run = run;
    d.keep = KEEP.keeper({ run, team: seeds, game: () => d.game, saveGame: () => { d.saves++; }, version: () => version, gone: () => d.said.push("gone"), again: () => d.said.push("again") });
    d.a = d.keep.make({ area: run.area, team: TEAM, cards: 300, seed, level: run.level, run: json(run), sealed: null, roads: null, ...ON });
    return d;
  };
  d.goOn = () => d.open(KEEP.runToGoOn(d.game));
  return d;
}
/** No fight on: a mini boss met by chance goes (a save during a fight is the run as that fight began, bossreturn.test.mjs). */
const quiet = (a) => { for (let on; (on = AB.fightOn(a));) a.foes = a.foes.filter((f) => f.id !== on.foe); };
const fresh = (seed = 77, area = "willow") => newStart(area, seed);

test("saved as the area begins and as it is left; put back from there; the app killed: from the last automatic save", () => {
  store.clear();
  const d = device({ advRun: A.endedRun() }).open(fresh());
  assert.ok(A.cleanRun(d.game.advRun).mid, "a run is in the game save at once");
  player(4, { tough: true, rich: true })(d.a, 12); quiet(d.a);
  const had = owned(d.a);
  assert.ok(d.keep.stop());
  const e = device(json(d.game)).goOn();
  assert.deepEqual(owned(e.a), had);
  assert.deepEqual(e.said, []);
  // killed later: the device's own copy is later than the game save, and is the one carried on
  player(6, { tough: true, rich: true })(e.a, 12); quiet(e.a);
  const inGame = json(e.game);
  e.keep.save({ here: true });
  const then = owned(e.a);
  assert.equal(JSON.stringify(e.game.advRun), JSON.stringify(inGame.advRun), "an automatic save leaves the synced save alone");
  player(7, { tough: true, rich: true })(e.a, 5);
  const f = device(inGame).goOn();
  assert.deepEqual(owned(f.a), then);
});

test("a run that is over stays over: no copy on the device brings it back", () => {
  store.clear();
  const d = device({ advRun: A.endedRun() }).open(fresh());
  d.keep.save({ here: true });
  const before = json(d.game); // (the game save not yet stored when the app was closed)
  KEEP.endHere(d.run, d.game);
  assert.equal(KEEP.runToGoOn(before), null, "closed in the second before the game was stored");
  d.game.advRun = A.endedRun(KEEP.after(d.game) * 1000);
  assert.equal(KEEP.runToGoOn(d.game), null);
  assert.equal(joinRuns(before.advRun, d.game.advRun), null, "nor another device's older copy");
  // another run: the old mark doesn't touch it
  assert.ok(KEEP.runToGoOn({ advRun: fresh(1234) }));
});

test("two devices: the later one wins, and a screen left open on the other writes nothing over it", () => {
  store.clear();
  const phone = device({ advRun: A.endedRun() }).open(fresh());
  player(8, { tough: true, rich: true })(phone.a, 10);
  phone.keep.save();
  const pc = device(json(phone.game)).goOn();
  player(9, { tough: true, rich: true })(pc.a, 15);
  pc.keep.save();
  const joined = (json(phone.game), json(pc.game));
  assert.equal(joined.advRun.at, pc.game.advRun.at);
  assert.equal(joined.advRun.mid.s, pc.game.advRun.mid.s, "the area travels whole");
  phone.keep.save({ here: true }); // (the phone, still open, kept its own copy since: that one is later, and must not hide it)
  phone.game.advRun = joined.advRun;
  const saves = phone.saves;
  assert.equal(phone.keep.save(), false);
  assert.deepEqual(phone.said, ["gone"]);
  assert.equal(phone.saves, saves);
  assert.equal(phone.keep.stop(), false);
  assert.equal(phone.game.advRun.at, joined.advRun.at);
});

test("a clock that runs behind can't undo what came later", () => {
  store.clear();
  const ahead = Date.now() / 1000 + 7200, game = { advRun: { ...fresh(), at: ahead } };
  const d = device(game).goOn();
  assert.ok(d.game.advRun.at > ahead, "later than the save it came from");
  assert.ok(KEEP.after(d.game) > d.game.advRun.at, "and its end later still");
});

test("another map, another team: the area's start with everything owned, said once", () => {
  store.clear();
  const d = device({ advRun: A.endedRun() }).open(fresh());
  player(4, { tough: true, rich: true })(d.a, 25);
  d.keep.stop();
  store.clear();
  const had = d.game.advRun;
  const other = json(d.game);
  other.advRun.mid.print = "1.1";
  const e = device(other).goOn();
  assert.deepEqual(e.said, ["again"]);
  assert.equal(e.a.run.letters, had.letters);
  assert.deepEqual(e.a.run.items, had.items);
  assert.equal(e.a.run.cards, had.cards);
  assert.equal(e.a.things.filter((t) => t.open).length, make(fresh(), ON).a.things.filter((t) => t.open).length);
  share(e.a).forEach((s, i) => assert.ok(s <= had.hp[i] + 0.02 || s <= 0.26, "not healed by it"));
  const f = device(json(d.game), { seeds: [1, 2, 9] }).goOn();
  assert.deepEqual(f.said, ["again"]);
  assert.equal(KEEP.teamLeft({ roster: [{ seed: 3, growth: 1e6 }, { seed: 1, growth: 1e6 }] }, { team: [1, 3] }).join(), "1,0");
  assert.equal(KEEP.teamLeft({ roster: [{ seed: 3, growth: 1e6 }] }, { team: [1, 3] }), null);
});

test("a run saved by a later app: kept as it is until the player chooses, and an older app's clean-up keeps it", () => {
  store.clear();
  const d = device({ advRun: A.endedRun() }, { version: "2.0.0" }).open(fresh());
  d.keep.stop();
  store.clear();
  const later = json(d.game);
  later.advRun.mid.f = RS.FORMAT + 1; later.advRun.mid.s = "something else";
  assert.deepEqual(A.cleanRun(later.advRun).mid, later.advRun.mid);
  const text = JSON.stringify(later);
  const e = device(later).goOn();
  assert.deepEqual(e.keep.asking, { format: true });
  e.keep.tick(); e.keep.save(); e.keep.stop();
  assert.equal(JSON.stringify(e.game), text, "nothing written");
  const map = json(d.game);
  map.advRun.mid.print = "1.1";
  const f = device(map).goOn();
  assert.deepEqual(f.keep.asking, { format: false }, "readable, but another map: asked, too");
  f.keep.settle(true);
  assert.deepEqual(f.said, ["again"]);
  assert.ok(f.game.advRun.at > d.game.advRun.at);
  assert.ok(RS.laterApp("0.99.10", "0.99.9") && !RS.laterApp("0.99.9", "0.99.10") && !RS.laterApp("", "1.0.0"));
});

test("an old save, without an area, carries on from the area's start as before", () => {
  store.clear();
  const old = { ...fresh(), letters: 40, hp: [0.5, 1, 1] };
  assert.equal(A.cleanRun(old).mid, undefined);
  const d = device({ advRun: old }).goOn();
  assert.deepEqual(d.said, []);
  assert.equal(d.a.run.letters, 40);
  // finished: the area is behind the run
  const run = A.areaDone({ ...A.cleanRun(d.game.advRun) }, { ...AB.result(d.a), won: true });
  assert.equal(run.mid, undefined);
  assert.equal(A.cleanRun({ ...d.game.advRun, stage: "doors" }).mid, undefined);
});

test("saving is quick enough not to be felt", () => {
  const start = newStart("fort", 21), w = make(start, ON), play = player(2, { tough: true, rich: true }), ms = [];
  for (let k = 0; k < 40 && !w.a.over; k++) { play(w.a, 1); const t = performance.now(); JSON.stringify(RS.midRun(w.a, w.base, { start, how: ON, team: [1, 2, 3] })); ms.push(performance.now() - t); }
  ms.sort((x, y) => x - y);
  assert.ok(ms[ms.length >> 1] < 25, `${ms[ms.length >> 1]} ms`); // (1 to 4 ms on the owner's PC; room for a busy one)
});

test("the switch is a prototype, and everything asks for it", () => {
  assert.match(src("prototype.js"), /adv_resume: \{[^\n]*released: true \}/);
  const ui = src("game/adventure-ui.js");
  assert.match(ui, /const keep = feature\("adv_resume"\) && run \? RU\.keeper/);
  assert.match(ui, /leaving: keep \? \{/);
  assert.match(src("game/battle-ui.js"), /if \(saved && feature\("adv_resume"\)\)/);
  assert.match(src("game/livebattle-ui.js"), /if \(ADV && NET\.leaving\) \{/);
  assert.equal(typeof settle, "function");
});
