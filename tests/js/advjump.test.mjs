// Adventure's jump, prototype adv_jump (the owner, 2026-12-23: "adding verticality to some of the levels ... jumping
// items that give more jumps ... Something to just add more fun movement to the game"): hidden for everyone; off,
// Adventure is exactly as before; on, a hop over a fence and a brook, a turn back from a gap too wide, a second jump
// with the Skipping stone. Since the owner's answer the same day ("a jump should dodge an attack if the attack is on the
// same level; if the attack is higher and on the same level as the creature then it doesn't dodge"): every foe attack
// is LOW or HIGH, a timed jump is over a low one, a high one still lands. Nothing is paid, no battle strength.
import { ON } from "./fixtures/before-new-year.mjs";
import { test } from "node:test";
import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
import * as JP from "../../web/js/game/advjump.js";
import * as IT from "../../web/js/game/advitems.js";
import * as AB from "../../web/js/game/advbattle.js";
import * as B from "../../web/js/game/advbook.js";
import * as FO from "../../web/js/game/advfoes.js";
import * as FM from "../../web/js/game/advfoemoves.js";
import * as RD from "../../web/js/game/raid.js";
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
  assert.ok(p && ON.adv_jump && p.since === "2026-12-23");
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
  // on, it is found beside a satchel's own item now and then (advitems.js SIDE), never as the item itself
  withProto(true, () => {
    assert.ok(!Array.from({ length: 400 }, () => IT.rollItem(r2, "uncommon")).includes("skipping_stone"));
    assert.ok(Array.from({ length: 600 }, () => IT.rollChest("satchel", r2, {})).some((ids) => ids.slice(1).includes("skipping_stone")));
  });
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

/** A foe's attack laid over the creature, to land `warn` s from now (`high`: as the game marks it; left out: as before the rule). */
const strike = (a, warn, high, more = {}) => {
  const m = me(a), z = { id: ++a.seq, kind: "circle", x: m.x, y: m.y - HIT_UP, r: 30, move: "ink_nip", element: "dusk", foe: a.foes[0].id, t: 0, warn, landed: false, hit: false, look: null, after: null, ...more };
  if (high != null) z.high = high;
  a.zones.push(z);
  return z;
};
/** An area with its foes out of the way and idle, the creature past its first safe moment. */
function quiet(seed, opts = {}) {
  const a = area(seed, { jump: true, foes: ["inkling"], ...opts });
  steps(a, 90);
  const m = me(a);
  for (const f of a.foes) { f.x = m.x + 400; f.y = m.y; f.nextAt = 1e9; }
  return a;
}

test("every attack is LOW or HIGH by its look: most close-up blows low, a clear minority high, the guardians' too", () => {
  const mv = (id) => FO.foeMove(id) || RD.bossMove(id);
  const low = [], high = [];
  for (const k of FO.FOE_IDS) for (const id of new Set(FO.FOES[k].moves)) { const m = mv(id); assert.ok(m, id); if (m.power) (FM.attackHigh(m) ? high : low).push(id); }
  // the quick blow in front of a walker is on the ground; a flier's peck comes from above
  for (const id of ["ink_nip", "jar_bump", "nib_jab", "claw_pinch", "bramble_jab", "headbutt", "mandible", "maw_chomp", "helm_bash", "stone_claw", "shelf_slam", "tortoise_bite"]) assert.equal(FM.attackHigh(mv(id)), false, id);
  for (const id of ["gull_peck", "gull_dive", "rook_peck", "bat_bite", "wing_clip"]) assert.equal(FM.attackHigh(mv(id)), true, id);
  // along the ground: rolls, lines, rows, rings; from above: what falls, is lobbed or thrown, a ball that follows, sound and wind
  for (const id of ["thorn_roll", "geode_roll", "inkline", "bolt", "jar_light", "maw_spit", "thunder_ring", "chain_sweep", "tide_pulse", "crystal_spike", "rat_lunge", "tongue_flick", "shield_bash", "double_slash"]) assert.equal(FM.attackHigh(mv(id)), false, id);
  for (const id of ["barnacle_lob", "lava_lob", "drip_splat", "stamp", "ore_drop", "roof_fall", "bell_strike", "cinder_spit", "spark_ball", "crystal_shard", "shriek", "wing_buffet", "hush_dust", "lily_leap", "gargoyle_slam"]) assert.equal(FM.attackHigh(mv(id)), true, id);
  // of the foes' attacks that hurt, between a third and a half are high: a jump is a real dodge, not an answer to everything
  const share = high.length / (high.length + low.length);
  assert.ok(share > 0.33 && share < 0.5, `high ${high.length}, low ${low.length}`);
  // the close-up attackers (prototype adv_foe_roles) are mostly low; every guardian and the Word Collector has both kinds
  let cl = 0, ch = 0;
  for (const k of FO.COMMON_FOES) if (FO.ROLE_TUNE[k].band === "close") for (const id of new Set(FO.FOES[k].moves)) { const m = mv(id); if (m.power) FM.attackHigh(m) ? ch++ : cl++; }
  assert.ok(cl >= ch * 3, `close-up: low ${cl}, high ${ch}`);
  for (const [g, row] of Object.entries(FO.GUARDIANS)) {
    const marks = row.moves.map((id) => mv(id)).filter((m) => m && m.power).map((m) => FM.attackHigh(m));
    assert.ok(marks.includes(true) && marks.includes(false), g);
  }
  // a close-up foe's shorter shape keeps its move's mark; a shape the rule doesn't know is not dodged
  assert.equal(FM.attackHigh(mv("thorn_roll"), { kind: "line", w: 22, len: 60 }), false);
  assert.equal(FM.attackHigh({ id: "x", zone: { kind: "new-shape" } }), true);
  assert.equal(FM.attackHigh(null), true);
});

test("on: a jump is over a LOW attack that lands in the middle of its arc, and a HIGH one still lands", () => {
  const a = quiet(11);
  const hp = me(a).hp;
  AB.input(a, { jump: { x: 0, y: 0 } });
  strike(a, 0.15, false);
  const ev = steps(a, 9);
  assert.ok(a.jump, "still in the air as it lands");
  assert.equal(me(a).hp, hp, "a low attack passed under it");
  assert.equal(ev.filter((e) => e.kind === "jump-dodge").length, 1, "said once");
  assert.ok(!ev.some((e) => e.kind === "hit" && e.target === "me"));
  steps(a, 40);
  // the same moment, a high attack: hit all the same
  const hp1 = me(a).hp;
  AB.input(a, { jump: { x: 0, y: 0 } });
  strike(a, 0.15, true);
  const ev1 = steps(a, 9);
  assert.ok(a.jump);
  assert.ok(me(a).hp < hp1 && ev1.some((e) => e.kind === "hit" && e.target === "me"), "a high attack lands on a creature in the air");
  assert.ok(!ev1.some((e) => e.kind === "jump-dodge"));
  steps(a, 40);
  // a ball that floats after it is high: touched in the air, it strikes
  const hp2 = me(a).hp, m = me(a);
  AB.input(a, { jump: { x: 0, y: 0 } });
  a.zones.push({ id: ++a.seq, kind: "orb", x: m.x, y: m.y - HIT_UP, r: 12, speed: 70, life: 2, move: "cinder_spit", element: "ember", foe: a.foes[0].id, t: 0, warn: 0.1, landed: false, hit: false, look: null, after: null, high: true });
  steps(a, 9);
  assert.ok(me(a).hp < hp2, "the ball strikes");
});

test("on: the jump has to be timed. Taking off and landing it can be hit, and so can it between jumps", () => {
  assert.deepEqual(JP.JUMP.clear, [0.15, 0.85]);
  // by the rule itself: the first moment and the last are not clear, the middle is; a second jump is clear from its start
  const j = (t, more = {}) => ({ t, total: JP.JUMP.s, n: 1, back: false, ...more });
  assert.equal(JP.clear(j(0.02)), false);
  assert.equal(JP.clear(j(0.2)), true);
  assert.equal(JP.clear(j(0.4)), false);
  assert.equal(JP.clear(j(0.02, { n: 2 })), true);
  assert.equal(JP.clear(j(0.4, { n: 2 })), false);
  assert.equal(JP.clear(null), false);
  // in the game: a low attack landing as it takes off, and one landing as it comes down, both hit
  for (const warn of [0.03, 0.39]) {
    const a = quiet(11);
    const hp = me(a).hp;
    AB.input(a, { jump: { x: 0, y: 0 } });
    strike(a, warn, false);
    const ev = steps(a, 14);
    assert.ok(me(a).hp < hp && ev.some((e) => e.kind === "hit" && e.target === "me"), `landing at ${warn} s it is hit`);
  }
  // jumping without looking, as fast as the game allows, for a minute: clear of the ground well under half the time,
  // with no Skipping stone and with three
  for (const [stones, most] of [[0, 0.4], [3, 0.5]]) {
    const a = quiet(13, { items: stones ? { skipping_stone: stones } : {} });
    let clear = 0, n = 0;
    for (let i = 0; i < 1800; i++) {
      AB.input(a, { jump: { x: 0, y: 0 } });
      AB.step(a, DT);
      n++;
      if (a.jump && JP.clear(a.jump)) clear++;
    }
    assert.ok(clear / n > 0.2 && clear / n < most, `${stones} stones: clear ${(clear / n).toFixed(2)} of the time`);
  }
});

test("on: the game marks each attack it lays (low or high); off, no mark at all and nothing is dodged", () => {
  const on = area(11, { jump: true, foes: ["thornhog"] }), off = area(11, { jump: false, foes: ["thornhog"] });
  for (const a of [on, off]) {
    steps(a, 90);
    const m = me(a), f = a.foes[0];
    f.x = m.x + 30; f.y = m.y; f.nextAt = 0; f.asleep = false;
  }
  const seen = { on: new Set(), off: new Set() };
  for (const [k, a] of [["on", on], ["off", off]]) for (let i = 0; i < 600; i++) { AB.step(a, DT); for (const z of a.zones) seen[k].add(`${z.move}:${z.high}`); }
  assert.ok(seen.on.size > 0 && [...seen.on].every((s) => s.endsWith(":false") || s.endsWith(":true")), [...seen.on].join(" "));
  assert.ok([...seen.on].some((s) => s.endsWith(":false")), "a Thornhog's blows are low");
  assert.ok(seen.off.size > 0 && [...seen.off].every((s) => s.endsWith(":undefined")), [...seen.off].join(" "));
  assert.ok(AB.view(on).zones.every((z) => z.high === true || z.high === false));
  // off, an attack with no mark lands on a creature whatever it is doing (nothing reads the mark)
  const b = quiet(11);
  const hp = me(b).hp;
  AB.input(b, { jump: { x: 0, y: 0 } });
  strike(b, 0.15, null);
  steps(b, 9);
  assert.ok(me(b).hp < hp, "an attack with no mark is not dodged");
});

test("on: a creature up on a move of its own is out of reach as before, and a jump pays nothing", () => {
  const a = quiet(11);
  const m2 = me(a), hp2 = m2.hp;
  m2.air = { hop: true, thrown: true, t: 0, total: 1, rise: 0.5, from: { x: m2.x, y: m2.y }, to: { x: m2.x, y: m2.y }, r: 0, shot: { element: "plain" }, move: null };
  strike(a, 0.15, true);
  steps(a, 9);
  assert.equal(me(a).hp, hp2);
  // fifty jumps, and fifty attacks jumped over: no letters, no item, no card counted, nothing but the hops
  const b = quiet(12);
  const before = JSON.stringify([b.run.letters, b.run.items, b.run.cards, b.run.beaten]);
  const kinds = new Set();
  let dodged = 0;
  for (let k = 0; k < 50; k++) {
    AB.input(b, { jump: { x: 0, y: 0 } });
    strike(b, 0.15, false);
    for (const e of steps(b, 40)) { kinds.add(e.kind); if (e.kind === "jump-dodge") dodged++; }
  }
  assert.ok(dodged >= 45, `dodged ${dodged}`);
  assert.equal(JSON.stringify([b.run.letters, b.run.items, b.run.cards, b.run.beaten]), before);
  for (const k of kinds) assert.ok(!["letters", "item", "card", "satchel", "capsule", "xp", "coins"].includes(k), k);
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

test("the use button never runs under the jump button: it ends before it, and its words shrink to fit, never cut off", () => {
  const UI = readFileSync(new URL("../../web/js/game/adventure-ui.js", import.meta.url), "utf8");
  // 48 px of button and 6 px to the edge on its right, 8 px between the two, 8 px to the left edge: centred in what is left
  assert.match(UI, /\.adv-jump \{ position: absolute; right: 6px; top: 0; z-index: 3; width: 48px;/);
  assert.match(UI, /\.adv-act\.by-jump \{ left: calc\(50% - 27px\); max-width: calc\(100% - 70px\); white-space: nowrap; \}/);
  assert.match(UI, /\.adv-act\.by-jump\.two \{ white-space: normal; \}/);
  assert.doesNotMatch(UI, /\.adv-act[^{]*\{[^}]*(text-overflow|overflow: hidden)/, "nothing cuts the words off");
  // only with the jump on, and only while its button shows; fitted again when the words or the room change
  assert.match(UI, /function place\(\) \{\n\s+if \(SLOT\) fitSlot\(\); else if \(JUMPS\) fitUse\(\);/);
  assert.match(UI, /function fitUse\(\) \{\n\s+const by = !jumpBtn\.hidden && !BAR;[^\n]*\n\s+btn\.classList\.toggle\("by-jump", by\);/);
  assert.match(UI, /const key = by && !btn\.hidden \? `\$\{btn\.textContent\}\|\$\{arena\.clientWidth\}` : "";/);
  assert.match(UI, /shrinkLine\(btn, 10\);\n\s+if \(btn\.scrollWidth > btn\.clientWidth \+ 1\) \{ btn\.classList\.add\("two"\);/);
  assert.equal((UI.match(/by-jump/g) || []).length, 3, "the class is the jump's alone: with adv_jump off the button is as before");
});
