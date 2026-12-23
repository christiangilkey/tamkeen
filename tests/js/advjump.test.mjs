// Adventure's jump, prototype adv_jump (the owner, 2026-12-23: "adding verticality to some of the levels ... jumping
// items that give more jumps ... Something to just add more fun movement to the game"): hidden for everyone; off,
// Adventure is exactly as before; on, a hop over a fence and a brook, a turn back from a gap too wide, a second jump
// with the Skipping stone; getting about only (a foe's attack still lands, nothing is paid, no battle strength).
import { test } from "node:test";
import assert from "node:assert/strict";
import * as JP from "../../web/js/game/advjump.js";
import * as IT from "../../web/js/game/advitems.js";
import * as AB from "../../web/js/game/advbattle.js";
import * as B from "../../web/js/game/advbook.js";
import * as battlemap from "../../web/js/game/battlemap.js";
import { HIT_UP } from "../../web/js/game/crowdbattle.js";
import { PROTOTYPES } from "../../web/js/prototype.js";
import { fighters, wildTeam } from "../../web/js/game/battle.js";
import { rng } from "../../web/js/game/genome.js";

const DT = 1 / 30, T = battlemap.TILE;
const ask = () => ({ uid: "u", prompt: "p", sentence: "", options: ["a", "b", "c", "d"], answer: 0, reverse: false });
const area = (seed, { jump = false, items = {}, foes = ["collector_jar"], id = "willow", auto = false } = {}) => AB.newArea({ area: id, team: fighters(null, wildTeam(rng(seed), 3)), cards: 400, ask,
  rand: rng(seed + 1), seed, auto, jump, foes,
  run: { v: 1, seed, level: 1, area: id, seen: [id], cleared: 0, minutes: 0, letters: 0, items, relic: null, cards: 0, beaten: {}, hp: [], loop: 0 } });
const me = (a) => a.inst.mine[a.inst.me];
const steps = (a, n, each = null) => { const out = []; for (let i = 0; i < n; i++) { if (each) each(i); out.push(...AB.step(a, DT)); } return out; };
/** Stand the creature at a point and let it settle (no walking). */
const put = (a, x, y) => { const m = me(a); Object.assign(m, { x, y, vx: 0, vy: 0 }); AB.input(a, { move: null, goTo: null }); };
/** One whole jump the way `dir` points; the events until it has landed. */
function leap(a, dir, again = null) {
  const out = [];
  AB.input(a, { jump: dir });
  for (let i = 0; i < 90; i++) {
    if (again && a.jump && AB.canJump(a)) { AB.input(a, { jump: again }); again = null; }
    out.push(...AB.step(a, DT));
    if (i > 2 && !a.jump) break;
  }
  return out;
}
function withProto(on, fn) { IT.forceProto("adv_jump", on); try { return fn(); } finally { IT.forceProto("adv_jump", null); } }
const spot = (a, id) => a.jumpSpots.find((s) => s.id === id);

test("it is hidden: a row in PROTOTYPES, not released, quoting the owner and the day", () => {
  const p = PROTOTYPES.adv_jump;
  assert.ok(p && p.released === false && p.since === "2026-12-23");
  assert.match(p.name, /the owner, 2026-12-23/);
  assert.match(p.name, /fun movement/);
});

test("the jump's own rules: its whole length, short of a wall; the nearest footing; back when there is none", () => {
  const open = () => false;
  assert.deepEqual(JP.reach({ x: 0, y: 0 }, { x: 1, y: 0 }, JP.JUMP.len, open), { x: JP.JUMP.len, y: 0, len: JP.JUMP.len });
  const wall = (x) => x >= 20;
  assert.equal(JP.reach({ x: 0, y: 0 }, { x: 1, y: 0 }, JP.JUMP.len, wall).len, 18, "it stops short of what stops a shot");
  assert.deepEqual(JP.footing({ x: 10, y: 0 }, () => true), { x: 10, y: 0 });
  const f = JP.footing({ x: 10, y: 0 }, (x) => x >= 16);
  assert.ok(f && f.x >= 16 && Math.hypot(f.x - 10, f.y) <= JP.FOOT_R, "the nearest spot within a step");
  assert.equal(JP.footing({ x: 10, y: 0 }, (x) => x >= 40), null, "nothing near enough");
  // a jump over open ground: up, then down at its far end
  const j = JP.start({ x: 0, y: 0 }, { x: 3, y: 0 }, open);
  assert.equal(j.to.x, JP.JUMP.len);
  assert.equal(JP.tick(j, JP.JUMP.s / 2, () => true), "air");
  assert.ok(Math.abs(JP.liftAt(j) - JP.JUMP.lift) < 0.01, "highest half way");
  assert.ok(Math.abs(JP.at(j).x - JP.JUMP.len / 2) < 0.01);
  assert.equal(JP.tick(j, JP.JUMP.s, () => true), "landed");
  // no footing where it comes down: a second arc back to the ground it left
  const k = JP.start({ x: 0, y: 0 }, { x: 1, y: 0 }, open);
  assert.equal(JP.tick(k, 1, (x) => x <= 0), "back");
  assert.ok(k.back && k.to.x === 0 && k.from.x === JP.JUMP.len);
  assert.ok(!JP.mayAgain(k), "no new jump on the way back");
  assert.equal(JP.tick(k, 1, (x) => x <= 0), "landed");
  // standing still: a hop on the spot
  assert.equal(JP.start({ x: 5, y: 5 }, null, open).len, 0);
  // it is no faster than a walk (about 100 px a second)
  assert.ok(JP.JUMP.len / JP.JUMP.s <= 110);
});

test("off (everyone today): no jump, no button's state, no test spots, the map and every moment as before", () => {
  const a = area(11), b = area(11);
  assert.equal(a.jumpOn, false);
  assert.deepEqual(a.jumpSpots, []);
  assert.equal(AB.canJump(a), false);
  assert.deepEqual(AB.jump(a, { x: 1, y: 0 }), []);
  // the map is the area's own, untouched
  const plain = battlemap.generateMap(11, { theme: a.map.theme || "willow", cols: a.map.cols, rows: a.map.rows });
  if (plain.tiles.length === a.map.tiles.length) assert.deepEqual(a.map.tiles, plain.tiles);
  assert.ok(!a.map.tiles.includes("fence") || plain.tiles.includes("fence"));
  assert.ok(!a.drops.some((d) => d.kind === "item"));
  // pressing Jump all the while changes nothing: the same events, the same places, moment for moment
  const ea = steps(a, 400, (i) => { if (i % 7 === 0) AB.input(a, { jump: { x: 1, y: 0 } }); if (i === 30) AB.input(a, { goTo: { x: me(a).x + 80, y: me(a).y } }); });
  const eb = steps(b, 400, (i) => { if (i === 30) AB.input(b, { goTo: { x: me(b).x + 80, y: me(b).y } }); });
  assert.deepEqual(ea, eb);
  assert.deepEqual([me(a).x, me(a).y, me(a).hp], [me(b).x, me(b).y, me(b).hp]);
  assert.equal(me(a).air || null, null);
  assert.equal(AB.view(a).adv.jump, undefined);
  assert.deepEqual(JSON.parse(JSON.stringify(a.foes)), JSON.parse(JSON.stringify(b.foes)));
});

test("off: the Skipping stone is in no pool and not in the Item book, and rolls are as before; a save keeps it", () => withProto(false, () => {
  assert.ok(!IT.itemsOfTier("uncommon").some((i) => i.id === "skipping_stone"));
  assert.ok(IT.itemById("skipping_stone") && IT.ITEM_IDS.includes("skipping_stone"));
  assert.ok(!B.bookPages({}).pages.flatMap((p) => p.entries).some((e) => e.id === "skipping_stone"));
  const r1 = rng(5), r2 = rng(5);
  const a = Array.from({ length: 80 }, () => IT.rollItem(r1, "uncommon"));
  assert.ok(!a.includes("skipping_stone"));
  withProto(true, () => assert.ok(Array.from({ length: 400 }, () => IT.rollItem(r2, "uncommon")).includes("skipping_stone")));
}));

test("the Skipping stone: one more jump a copy, three at most, and no battle strength at all", () => {
  assert.equal(IT.extraJumps({}), 0);
  assert.equal(IT.extraJumps({ skipping_stone: 1 }), 1);
  assert.equal(IT.extraJumps({ skipping_stone: 9 }), IT.EXTRA_JUMPS_MAX);
  const base = { atk: 20, def: 18, max: 100, spd: 20 };
  assert.deepEqual(IT.applyItems(base, { skipping_stone: 3 }, { cards: 0, beaten: {} }), IT.applyItems(base, {}, { cards: 0, beaten: {} }));
  const st = IT.newItemState();
  assert.deepEqual(IT.onHit(st, { skipping_stone: 3 }, { dmg: 10, rand: () => 0.5 }), IT.onHit(IT.newItemState(), {}, { dmg: 10, rand: () => 0.5 }));
  const it = IT.itemById("skipping_stone");
  assert.equal(it.tier, "uncommon");
  assert.equal(it.proto, "adv_jump");
  assert.ok(it.lore && it.text && it.per);
});

test("on: the two test spots are laid on plain ground near the start, of fence and deep water, with what they hold", () => {
  for (const seed of [11, 12, 13]) {
    const a = area(seed, { jump: true });
    const plot = spot(a, "plot"), islet = spot(a, "islet"), st = a.inst.starts.me;
    assert.ok(plot && islet, `seed ${seed}: both fit`);
    const tile = (x, y) => a.map.tiles[Math.floor(y / T) * a.map.cols + Math.floor(x / T)];
    assert.equal(tile(plot.x + 2 * T, plot.y), "fence");
    assert.notEqual(tile(plot.x, plot.y), "fence");
    for (const d of [2, 3, 4, 5]) assert.equal(tile(islet.x - d * T, islet.y), "deep_water");
    assert.notEqual(tile(islet.x - 6 * T, islet.y), "deep_water");
    assert.notEqual(tile(islet.x, islet.y), "deep_water");
    for (const s of [plot, islet]) assert.ok(Math.hypot(s.x - st.x, s.y - st.y) >= 8 * T - 1 && Math.hypot(s.x - st.x, s.y - st.y) < 50 * T);
    assert.ok(a.drops.some((d) => d.kind === "item" && d.item === "skipping_stone" && d.x === plot.x));
    assert.ok(a.drops.some((d) => d.kind === "letters" && d.n === JP.ISLET_LETTERS && d.x === islet.x));
    // nobody walks in: both are cut off from the start for a walker
    const walker = { type: "grove", species: null };
    for (const s of [plot, islet]) assert.equal(battlemap.findPath(a.map, st, { x: s.x, y: s.y }, walker)?.some((p) => Math.hypot(p.x - s.x, p.y - s.y) < 12) || false, false, `${s.id} can't be walked to`);
    // the Waystone and the satchels are still where the creature can walk to
    for (const t of a.things.filter((x) => x.kind === "waystone" || x.kind === "satchel")) assert.ok(battlemap.findPath(a.map, st, { x: t.x, y: t.y }, walker), t.kind);
  }
  const held = area(11, { jump: true, items: { skipping_stone: 1 } });
  assert.ok(!held.drops.some((d) => d.kind === "item"), "a run that has one finds no second in the plot");
});

test("on: one jump clears the fence, the Skipping stone is picked up, and one jump out again", () => {
  const a = area(11, { jump: true });
  steps(a, 30);
  const plot = spot(a, "plot");
  put(a, plot.x - 2 * T - 14, plot.y); // (on the grass, just west of the fence)
  assert.equal(AB.canJump(a), true);
  assert.equal(AB.jumpsOf(a), 1);
  const ev = leap(a, { x: 1, y: 0 });
  assert.ok(ev.some((e) => e.kind === "jump" && e.n === 1) && ev.some((e) => e.kind === "jump-land" && !e.back));
  const m = me(a);
  assert.ok(Math.abs(m.x - plot.x) <= 1.5 * T && Math.abs(m.y - plot.y) <= 1.5 * T, "inside the plot");
  assert.equal(m.air || null, null);
  put(a, plot.x, plot.y);
  const got = [...ev, ...steps(a, 20)]; // (it may land right on it)
  assert.ok(got.some((e) => e.kind === "item" && e.item === "skipping_stone"));
  assert.equal(a.run.items.skipping_stone, 1);
  assert.equal(AB.jumpsOf(a), 2);
  put(a, plot.x + 14, plot.y);
  leap(a, { x: 1, y: 0 });
  assert.ok(me(a).x > plot.x + 2.5 * T - 1, "out over the fence again");
});

test("on: in the air it is drawn as a hop (its own height, its shadow on the ground), and no move can begin", () => {
  const a = area(12, { jump: true });
  steps(a, 30);
  const m = me(a), x0 = m.x;
  AB.input(a, { jump: { x: 0, y: 0 } }); // (standing still: a hop on the spot)
  steps(a, 5);
  const v = AB.view(a);
  assert.ok(v.me.air && v.me.air.hop && v.me.air.h === JP.JUMP.lift, "the battle screen lifts it by `h`, not a sky dive's height");
  assert.equal(v.adv.jump.up, true);
  assert.equal(v.adv.jump.can, false, "no Skipping stone: no second jump");
  assert.equal(m.x, x0);
  steps(a, 20);
  assert.equal(me(a).air || null, null);
  const again = AB.view(a).adv.jump;
  assert.equal(again.up, false);
});

test("on: a pond four tiles wide turns one jump back to the bank; with a Skipping stone two jumps reach the islet", () => {
  const a = area(11, { jump: true });
  steps(a, 30);
  const islet = spot(a, "islet");
  const bank = { x: islet.x - 5.5 * T - 8, y: islet.y }; // (8 px west of the water's edge)
  put(a, bank.x, bank.y);
  const ev = leap(a, { x: 1, y: 0 });
  assert.ok(ev.some((e) => e.kind === "jump-back"), "no footing over the water: it turns back");
  assert.ok(ev.some((e) => e.kind === "jump-land" && e.back));
  assert.ok(Math.hypot(me(a).x - bank.x, me(a).y - bank.y) < 3, "back on the bank it left");
  assert.equal(a.run.letters, 0);
  // from the water's very edge too (as far as a walker gets): one jump is never enough
  const edge = area(11, { jump: true });
  steps(edge, 30);
  put(edge, islet.x - 5.5 * T - 1, islet.y);
  assert.ok(leap(edge, { x: 1, y: 0 }).some((e) => e.kind === "jump-back"), "one jump from the very edge turns back as well");
  assert.equal(edge.run.letters, 0);
  // the same with the Skipping stone: a second jump in the air
  const b = area(11, { jump: true, items: { skipping_stone: 1 } });
  steps(b, 30);
  put(b, bank.x, bank.y);
  const ev2 = leap(b, { x: 1, y: 0 }, { x: 1, y: 0 });
  assert.deepEqual(ev2.filter((e) => e.kind === "jump").map((e) => e.n), [1, 2]);
  assert.ok(!ev2.some((e) => e.kind === "jump-back"));
  assert.ok(Math.abs(me(b).x - islet.x) <= 1.5 * T && Math.abs(me(b).y - islet.y) <= 1.5 * T, "on the islet");
  put(b, islet.x, islet.y);
  steps(b, 30);
  assert.equal(b.run.letters, JP.ISLET_LETTERS, "its loose letters, picked up");
  // pressed twice at once (a quick double tap): the second jump waits for the top of the first, and still gets there
  const c = area(11, { jump: true, items: { skipping_stone: 1 } });
  steps(c, 30);
  put(c, bank.x, bank.y);
  AB.input(c, { jump: { x: 1, y: 0 } });
  AB.input(c, { jump: { x: 1, y: 0 } });
  assert.equal(c.jump.n, 1, "not two jumps at once");
  assert.equal(AB.view(c).adv.jump.can, false, "the button rests: its press is kept");
  const ev3 = [];
  for (let i = 0; i < 90 && c.jump; i++) ev3.push(...AB.step(c, DT));
  assert.deepEqual(ev3.filter((e) => e.kind === "jump").map((e) => e.n), [1, 2]);
  assert.ok(ev3.some((e) => e.kind === "jump-land" && !e.back) && Math.abs(me(c).x - islet.x) <= 1.5 * T, "on the islet");
  // and no third jump: one stone, two jumps
  put(b, islet.x - T, islet.y);
  AB.input(b, { jump: { x: -1, y: 0 } });
  let made = 1;
  for (let i = 0; i < 60 && b.jump; i++) { if (AB.canJump(b)) { AB.input(b, { jump: { x: -1, y: 0 } }); made++; } AB.step(b, DT); }
  assert.equal(made, 2);
});

test("on: a wall, a tree or the map's edge stops it short, and it never comes down where it can't stand", () => {
  const a = area(13, { jump: true });
  steps(a, 30);
  const m = me(a);
  const who = { type: m.type, species: m.species };
  for (let k = 0; k < 40; k++) {
    const ang = (k / 40) * Math.PI * 2;
    leap(a, { x: Math.cos(ang), y: Math.sin(ang) });
    assert.ok(battlemap.canStand(a.map, me(a).x, me(a).y, who), `jump ${k}: on ground it can stand on`);
  }
  put(a, 12, m.y);
  leap(a, { x: -1, y: 0 });
  assert.ok(me(a).x >= 8, "never off the map");
});

test("on: getting about only. A foe's attack that lands while it is in the air still lands, and a jump pays nothing", () => {
  const a = area(11, { jump: true, foes: ["inkling"] });
  steps(a, 90); // (past the moment after stepping in when nothing can hurt it)
  const m = me(a);
  for (const f of a.foes) { f.x = m.x + 400; f.y = m.y; f.nextAt = 1e9; } // (out of the way: only the zone below is in play)
  const hp = m.hp, f = a.foes[0];
  AB.input(a, { jump: { x: 0, y: 0 } });
  a.zones.push({ id: ++a.seq, kind: "circle", x: m.x, y: m.y - HIT_UP, r: 30, move: "ink_nip", element: "dusk", foe: f.id, t: 0, warn: 0.15, landed: false, hit: false, look: null, after: null });
  const ev = steps(a, 9);
  assert.ok(a.jump, "still in the air as it lands");
  assert.ok(me(a).hp < hp && ev.some((e) => e.kind === "hit" && e.target === "me"), "it was hit all the same");
  // a creature up on a move of its own (a sky dive) is still out of reach, as before
  steps(a, 30);
  const m2 = me(a), hp2 = m2.hp;
  m2.air = { hop: true, thrown: true, t: 0, total: 1, rise: 0.5, from: { x: m2.x, y: m2.y }, to: { x: m2.x, y: m2.y }, r: 0, shot: { element: "plain" }, move: null };
  a.zones.push({ id: ++a.seq, kind: "circle", x: m2.x, y: m2.y - HIT_UP, r: 30, move: "ink_nip", element: "dusk", foe: f.id, t: 0, warn: 0.15, landed: false, hit: false, look: null, after: null });
  steps(a, 9);
  assert.equal(me(a).hp, hp2);
  // fifty jumps: no letters, no item, no card counted, nothing but the hops
  const b = area(12, { jump: true });
  steps(b, 30);
  const before = JSON.stringify([b.run.letters, b.run.items, b.run.cards, b.run.beaten]);
  const kinds = new Set();
  for (let k = 0; k < 50; k++) for (const e of leap(b, { x: 0, y: 0 })) kinds.add(e.kind);
  assert.equal(JSON.stringify([b.run.letters, b.run.items, b.run.cards, b.run.beaten]), before);
  for (const k of kinds) assert.ok(!["letters", "item", "card", "satchel", "capsule"].includes(k), k);
});

test("on: no jump while real cards are open (the shield is up), and none while fainted", () => {
  const a = area(11, { jump: true });
  steps(a, 30);
  a.seal = { thing: 0, kind: "satchel", got: 0, need: 1 };
  assert.equal(AB.canJump(a), false);
  a.seal = null;
  assert.equal(AB.canJump(a), true);
  me(a).fainted = true;
  assert.equal(AB.canJump(a), false);
});
