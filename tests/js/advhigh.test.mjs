// Adventure's cliffs and hills, prototype adv_high_ground (the owner, 2026-12-23: "I want real verticality, cliffs and
// hills in some, In other maps entirely new floors"): hidden; off, every area is as before. On, in the areas that have
// hills (advheight.js HIGH_AREAS): hills ringed by cliff, their south face two or three tiles tall, with ways up, a jump
// down but never up (without the Ivy mitts), a foe's ground-bound attack that stays on its level, far attackers that
// hold a ledge, walkers that drop off an edge. The hills' shapes and pictures: advhills.test.mjs.
import { ON } from "./fixtures/before-new-year.mjs";
import { test } from "node:test";
import assert from "node:assert/strict";
import * as HG from "../../web/js/game/advheight.js";
import * as JP from "../../web/js/game/advjump.js";
import * as IT from "../../web/js/game/advitems.js";
import * as AB from "../../web/js/game/advbattle.js";
import * as FO from "../../web/js/game/advfoes.js";
import * as FM from "../../web/js/game/advfoemoves.js";
import * as battlemap from "../../web/js/game/battlemap.js";
import { HIT_UP } from "../../web/js/game/crowdbattle.js";
import { PROTOTYPES } from "../../web/js/prototype.js";
import { fighters, wildTeam } from "../../web/js/game/battle.js";
import { rng } from "../../web/js/game/genome.js";

const DT = 1 / 30, T = battlemap.TILE, W = { type: "grove", species: null };
const ask = () => ({ uid: "u", prompt: "p", sentence: "", options: ["a", "b", "c", "d"], answer: 0, reverse: false });
const area = (seed, { high = true, jump = true, items = {}, foes = ["inkling"], id = "willow", roles = false } = {}) => AB.newArea({ area: id, team: fighters(null, wildTeam(rng(seed), 3)), cards: 400, ask,
  rand: rng(seed + 1), seed: seed * 977, auto: false, jump, high, foes, roles,
  run: { v: 1, seed, level: 1, area: id, seen: [id], cleared: 0, minutes: 0, letters: 0, items, relic: null, cards: 0, beaten: {}, hp: [], loop: 0 } });
const me = (a) => a.inst.mine[a.inst.me];
const steps = (a, n, each = null) => { const out = []; for (let i = 0; i < n; i++) { if (each) each(i); out.push(...AB.step(a, DT)); } return out; };
const put = (a, x, y) => { const m = me(a); Object.assign(m, { x, y, vx: 0, vy: 0 }); AB.input(a, { move: null, goTo: null }); };
const lv = (a, p) => HG.levelAt(a.high, p.x, p.y);
const stands = (a, x, y) => [[-6, -4], [5.99, -4], [-6, 3.99], [5.99, 3.99]].every(([dx, dy]) => a.ground.canStand(a.map, x + dx, y + dy, W));
/** An area with its foes far off and idle and the creature past its first safe moment; and on one of its hills a
 * place where the south face has a top tile north of it and open low ground south of it: {a, hill, top, below, cliff}
 * (world px: the top tile's middle, just behind the face's top edge; the middle of the tile two south of the face's
 * foot; the foot tile's middle; `near`: the tile at its foot). */
function onHill(seed, opts = {}) {
  const a = area(seed, opts);
  steps(a, 90);
  for (const f of a.foes) { f.x = 40; f.y = 40; f.nextAt = 1e9; f.state = "wander"; }
  const g = a.high;
  for (const h of g.hills.filter((x) => x.lv === 1)) {
    const ty = h.y0 + h.h - 1, tall = h.face;
    for (let tx = h.x0 + 2; tx < h.x0 + h.w - 2; tx++) {
      const i = ty * g.cols + tx;
      const top = { x: tx * T + 8, y: (ty - tall) * T + 8 }, below = { x: tx * T + 8, y: (ty + 2) * T + 8 }, near = { x: tx * T + 8, y: (ty + 1) * T + 8 };
      if (g.kind[i] === 2 && g.kind[i - tall * g.cols] === 1 && g.kind[i - 1] === 2 && g.kind[i + 1] === 2 && stands(a, top.x, top.y) && stands(a, below.x, below.y) && stands(a, near.x, near.y)
        && stands(a, below.x, below.y + T) && lv(a, below) === 0) return { a, hill: h, top, below, near, cliff: { x: tx * T + 8, y: ty * T + 8 } };
    }
  }
  assert.fail("a hill with a clear south face");
  return null;
}
/** The last foe of `kind` that came in (the first ones may be a secret's guards, with their own ways). */
const last = (a, kind) => { const f = [...a.foes].reverse().find((x) => x.kind === kind); assert.ok(f, `a ${kind}`); return f; };
function leap(a, dir) {
  const ev = [];
  AB.input(a, { jump: dir });
  for (let i = 0; i < 120; i++) { ev.push(...AB.step(a, DT)); if (i > 2 && !a.jump) break; }
  return ev;
}
function withProto(on, fn) { IT.forceProto("adv_high_ground", on); IT.forceProto("adv_jump", on); try { return fn(); } finally { IT.forceProto("adv_high_ground", null); IT.forceProto("adv_jump", null); } }

test("it is hidden: a row in PROTOTYPES, not released, quoting the owner and the day", () => {
  const row = PROTOTYPES.adv_high_ground;
  assert.ok(row && ON.adv_high_ground);
  assert.match(row.name, /the owner, 2026-12-23/);
  assert.match(row.name, /I want real verticality, cliffs and hills in some/);
});

test("off (everyone today), without the jump, and in an area with no hills: the map and every moment as before", () => {
  const plain = area(5, { high: false }), on = area(5, { high: true });
  assert.equal(plain.high, null);
  assert.ok(on.high && on.high.hills.length >= 3);
  assert.equal(AB.view(plain).adv.high, undefined);
  assert.equal(plain.map.high, undefined);
  assert.equal(area(5, { high: true, jump: false }).high, null, "it needs the jump");
  assert.deepEqual(Object.keys(HG.HIGH_AREAS).sort(), ["ember", "fort", "mistmere", "pass", "shore", "storm", "willow"]);
  // an area with no hills in its plan plays the very same with the switch on
  const play = (high) => {
    const a = area(6, { high, id: "grotto", foes: null });
    const out = [];
    for (let i = 0; i < 300; i++) {
      if (i === 20) AB.input(a, { goTo: { x: me(a).x + 80, y: me(a).y + 30 } });
      if (i % 50 === 10) AB.input(a, { jump: true });
      const ev = AB.step(a, DT), m = me(a);
      out.push([Math.round(m.x * 100), Math.round(m.y * 100), Math.round(m.hp * 100), a.foes.map((f) => Math.round(f.x) + ":" + Math.round(f.y)).join(","), a.zones.map((z) => `${z.move}:${z.lv}`).join(","), ev.map((e) => e.kind).join(",")].join("|"));
    }
    return a.map.tiles.join(",") + out.join("\n");
  };
  assert.equal(play(true), play(false));
  // and where there are hills, nothing but the hills' own tiles differs from the map without them
  let changed = 0;
  for (let i = 0; i < on.map.tiles.length; i++) if (on.map.tiles[i] !== plain.map.tiles[i]) { changed++; assert.ok(on.high.level[i] > 0, "a changed tile is a hill's"); }
  assert.ok(changed > 60);
});

test("the hills: about three or more an area, each ringed by cliff with a ramp, clear of the start, every top and every thing still walked to", () => {
  for (const id of Object.keys(HG.HIGH_AREAS)) { let all = 0; for (const seed of [1, 2, 3, 4, 5, 6]) {
    const a = area(seed, { id, foes: null }), g = a.high, m = me(a);
    assert.ok(g && g.hills.length >= 1, `${id} ${seed}: a hill`);
    all += g.hills.filter((h) => h.lv === 1).length;
    assert.equal(lv(a, m), 0, "the team steps in on low ground");
    const reach = (p) => { const path = battlemap.findPath(a.map, { x: m.x, y: m.y }, p, W); return !!path && path.length > 0 && Math.hypot(path[path.length - 1].x - p.x, path[path.length - 1].y - p.y) < 20; };
    for (const h of g.hills) {
      assert.ok(h.ramps.length >= 1 && h.ramps.length <= 2, "a ramp, two at most");
      let top = null, tops = 0;
      for (let ty = h.y0; ty < h.y0 + h.h; ty++) for (let tx = h.x0; tx < h.x0 + h.w; tx++) {
        const i = ty * g.cols + tx;
        if (g.level[i] !== h.lv) continue;
        const edge = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1]].some(([dx, dy]) => g.level[i + dx + dy * g.cols] < h.lv);
        if (edge) assert.ok(a.map.tiles[i] === HG.CLIFF || g.ramp[i], "its edge is cliff or ramp");
        if (a.map.tiles[i] === HG.CLIFF && !g.ramp[i]) assert.ok(!a.ground.canStand(a.map, tx * T + 8, ty * T + 8, W), "nobody stands on a cliff");
        if (g.kind[i] === 1) { tops++; if (!top && stands(a, tx * T + 8, ty * T + 8)) top = { x: tx * T + 8, y: ty * T + 8 }; }
      }
      assert.ok(tops >= 9, "room to stand on it");
      assert.ok(top && reach(top), `${id} ${seed}: hill ${h.id} is walked to`);
      if (h.lv === 2) assert.ok(g.hills.some((b) => b.id === h.on && b.lv === 1), "a top stands on a hill");
    }
    for (const t of a.things) assert.ok(reach({ x: t.x, y: t.y }), `${id} ${seed}: the ${t.kind} is walked to`);
    for (const f of a.foes) if (!f.fly && a.ground.canStand(a.map, f.x, f.y, W)) assert.ok(reach({ x: f.x, y: f.y }), `${id} ${seed}: a ${f.kind} is walked to`); // (not the ones that swim: water, lava)
    // loose letters wait on the hills marked for them
    for (const h of g.hills.filter((x) => x.prize === "letters")) assert.ok(a.drops.some((d) => d.kind === "letters" && Math.hypot(d.x - h.x, d.y - h.y) < 2) || !stands(a, h.x, h.y));
  } assert.ok(all >= 17, `${id}: ${all} hills over six seeds`); }
});

test("a jump never goes up a cliff and always goes down one; the Ivy mitts climb one level", () => {
  const s = onHill(11);
  // from below, at the foot of the cliff, jumping at it: stopped as by a wall, still below
  put(s.a, s.near.x, s.near.y);
  leap(s.a, { x: 0, y: -1 });
  assert.equal(lv(s.a, me(s.a)), 0);
  assert.ok(me(s.a).y > s.cliff.y + 4, "it never got onto the cliff");
  // from the top, jumping south: over the edge and down
  steps(s.a, 20);
  put(s.a, s.top.x, s.top.y);
  assert.equal(lv(s.a, me(s.a)), 1);
  const ev = leap(s.a, { x: 0, y: 1 });
  assert.ok(!ev.some((e) => e.kind === "jump-back"));
  assert.equal(lv(s.a, me(s.a)), 0, "down on the low ground");
  assert.ok(me(s.a).y > s.cliff.y + 8 && stands(s.a, me(s.a).x, me(s.a).y));
  // with the Ivy mitts: up from below
  const t = onHill(11, { items: { ivy_mitts: 1 } });
  put(t.a, t.near.x, t.near.y);
  leap(t.a, { x: 0, y: -1 });
  assert.equal(lv(t.a, me(t.a)), 1, "scrambled up");
  assert.ok(stands(t.a, me(t.a).x, me(t.a).y) && t.a.map.tiles[Math.floor(me(t.a).y / T) * t.a.map.cols + Math.floor(me(t.a).x / T)] !== HG.CLIFF);
  assert.equal(IT.climbLevels({}), 0);
  assert.equal(IT.climbLevels({ ivy_mitts: 3 }), 1, "one level, however many");
});

test("pushed against a hill's edge with the stick for a moment, it hops down by itself; so does a tapped walk where that is quicker than the ramp", () => {
  const s = onHill(12);
  put(s.a, s.top.x, s.top.y);
  AB.input(s.a, { move: { x: 0, y: 1 } });
  const ev = steps(s.a, Math.round(1.6 / DT));
  AB.input(s.a, { move: null });
  assert.ok(ev.some((e) => e.kind === "hop-down"), "it hopped");
  assert.equal(lv(s.a, me(s.a)), 0);
  // walking away from the edge, or standing by it, nothing happens
  const t = onHill(12);
  put(t.a, t.top.x, t.top.y);
  assert.ok(!steps(t.a, 40).some((e) => e.kind === "hop-down" || e.kind === "jump"));
  assert.equal(lv(t.a, me(t.a)), 1);
  // a tapped walk to the ground below hops off the edge once, no farther round (the owner, 2026-12-25; advroute.js), and
  // on its feet, as it was, it goes round by the ramp
  AB.input(t.a, { goTo: { x: t.below.x, y: t.below.y } });
  let hopped = false, arrived = false;
  for (let i = 0; i < 1500 && !arrived; i++) { for (const e of AB.step(t.a, DT)) if (e.kind === "hop-down" || e.kind === "jump") hopped = true; arrived = Math.hypot(me(t.a).x - t.below.x, me(t.a).y - t.below.y) < 10; }
  assert.ok(arrived && hopped, "hopped down");
  put(t.a, t.top.x, t.top.y);
  t.a.inst.route = null;
  AB.input(t.a, { goTo: { x: t.below.x, y: t.below.y } });
  hopped = arrived = false;
  for (let i = 0; i < 1500 && !arrived; i++) { for (const e of AB.step(t.a, DT)) if (e.kind === "hop-down" || e.kind === "jump") hopped = true; arrived = Math.hypot(me(t.a).x - t.below.x, me(t.a).y - t.below.y) < 10; }
  assert.ok(arrived && !hopped, "walked down the ramp");
  assert.equal(HG.edgeAhead(null, t.a.map, 10, 10, { x: 1, y: 0 }), -1);
});

test("which attacks cross a level: what flies or comes from above does, what runs along the ground does not", () => {
  const mv = (id) => FO.foeMove(id);
  for (const id of ["ink_nip", "thorn_roll", "inkline", "thunder_ring", "chain_sweep", "headbutt", "geode_roll", "shield_bash", "rat_lunge"]) assert.equal(FM.attackCrosses(mv(id)), false, id);
  for (const id of ["paper_cuts", "bolt", "jar_light", "maw_spit", "spore_puff", "lava_lob", "gull_dive", "cinder_spit", "stamp", "shriek"]) assert.equal(FM.attackCrosses(mv(id)), true, id);
  for (const k of FO.FOE_IDS) for (const id of FO.FOES[k].moves) if (FM.attackHigh(mv(id))) assert.equal(FM.attackCrosses(mv(id)), true, `${id}: a high attack reaches every level`);
  assert.equal(HG.reaches(0, false, 0, false), true);
  assert.equal(HG.reaches(0, false, 1, false), false);
  assert.equal(HG.reaches(0, false, 1, true), true, "one of them on the ramp between");
  assert.equal(HG.reaches(0, false, 2, true), false);
});

test("a ground-bound attack made below misses a creature on the hill; one that flies, and one from above, land", () => {
  const strike = (a, more) => { const m = me(a), f = a.foes[0]; a.zones.push({ id: ++a.seq, kind: "circle", x: m.x, y: m.y - HIT_UP, r: 30, move: "ink_nip", element: "dusk", foe: f.id, t: 0, warn: 0.15, landed: false, hit: false, look: null, after: null, high: false, ...more }); };
  const hit = (more, where = "top") => { const s = onHill(13); put(s.a, s[where].x, s[where].y); steps(s.a, 3); const hp = me(s.a).hp; strike(s.a, more); steps(s.a, 9); return me(s.a).hp < hp; };
  assert.equal(hit({ lv: 0, onRamp: false, cross: false }), false, "made on the low ground, bound to it");
  assert.equal(hit({ lv: 0, onRamp: false, cross: true }), true, "it flies");
  assert.equal(hit({ lv: 1, onRamp: false, cross: false }), true, "made on the hill");
  assert.equal(hit({ lv: 1, onRamp: false, cross: false }, "below"), false, "and the other way: made on the hill, the creature below");
  assert.equal(hit({ lv: 0, onRamp: false, cross: false }, "below"), true);
  // the game's own attacks carry their level; a roll aimed up at the hill ends at the cliff
  const s = onHill(13, { foes: ["thornhog"] });
  put(s.a, s.top.x, s.top.y - T);
  const f = last(s.a, "thornhog");
  Object.assign(f, { x: s.below.x, y: s.below.y + T, nextAt: 0, state: "chase", dizzy: 0 });
  const hp = me(s.a).hp;
  const seen = [];
  for (let i = 0; i < 400; i++) { AB.step(s.a, DT); for (const z of s.a.zones) if (!seen.includes(z)) seen.push(z); put(s.a, s.top.x, s.top.y - T); if (lv(s.a, f) > 0) break; }
  assert.ok(seen.length === 0 || seen.every((z) => z.lv === 0 && typeof z.cross === "boolean"), "each carries its level");
  for (const z of seen.filter((x) => x.kind === "line")) assert.ok(z.y + HIT_UP - z.len * Math.abs(z.dy) >= s.cliff.y - T, `a roll stops at the cliff (${Math.round(z.len)} px)`);
  assert.equal(me(s.a).hp, hp, "a Thornhog below never hurt the creature on the hill");
});

test("a walking foe on the hill drops off the edge to reach the creature below, and climbs only by the ramp", () => {
  const s = onHill(14, { foes: ["thornhog"] });
  put(s.a, s.below.x, s.below.y);
  const f = last(s.a, "thornhog");
  Object.assign(f, { x: s.top.x, y: s.top.y, nextAt: 1e9, state: "chase", home: { x: s.top.x, y: s.top.y } });
  assert.equal(lv(s.a, f), 1);
  let dropped = -1;
  for (let i = 0; i < 200 && dropped < 0; i++) { AB.step(s.a, DT); me(s.a).hp = me(s.a).max; if (lv(s.a, f) === 0) dropped = i; }
  assert.ok(dropped >= 0 && dropped * DT < 3, `it dropped down after ${(dropped * DT).toFixed(1)} s`);
  // the other way: the foe below, the creature on the hill: it never passes through the cliff, it goes round
  const t = onHill(14, { foes: ["thornhog"] });
  put(t.a, t.top.x, t.top.y - T);
  const g = last(t.a, "thornhog");
  Object.assign(g, { x: t.below.x, y: t.below.y, nextAt: 1e9, state: "chase" });
  let through = false, up = false;
  for (let i = 0; i < 1500 && !up; i++) {
    const was = { x: g.x, y: g.y };
    AB.step(t.a, DT);
    put(t.a, t.top.x, t.top.y - T); me(t.a).hp = me(t.a).max; g.nextAt = 1e9;
    const i0 = Math.floor(g.y / T) * t.a.map.cols + Math.floor(g.x / T);
    if (t.a.map.tiles[i0] === HG.CLIFF) through = true;
    if (lv(t.a, was) === 0 && lv(t.a, g) === 1 && !HG.rampAt(t.a.high, g.x, g.y) && !HG.rampAt(t.a.high, was.x, was.y)) through = true;
    up = lv(t.a, g) === 1; // (on the ramp it is in reach of the creature on the top, and stops to attack)
  }
  assert.ok(!through, "never through or over the cliff");
  assert.ok(up && HG.rampAt(t.a.high, g.x, g.y), "up by the ramp in the end");
});

test("a far attacker on its ledge holds it while the creature is below, and shoots down with what flies", () => {
  const s = onHill(15, { foes: ["jar_keeper"] });
  put(s.a, s.below.x, s.below.y + T);
  const f = last(s.a, "jar_keeper");
  Object.assign(f, { x: s.top.x, y: s.top.y, home: { x: s.top.x, y: s.top.y }, perch: s.hill.id, nextAt: 0, state: "chase" });
  const moves = new Set();
  let moved = 0;
  for (let i = 0; i < 360; i++) { AB.step(s.a, DT); put(s.a, s.below.x, s.below.y + T); me(s.a).hp = me(s.a).max; moved = Math.max(moved, Math.hypot(f.x - s.top.x, f.y - s.top.y)); for (const z of s.a.zones) if (z.foe === f.id) moves.add(z.move); }
  assert.ok(moved < 4, `it kept its ledge (moved ${moved.toFixed(1)} px)`);
  assert.ok(moves.size > 0 && [...moves].every((id) => FM.attackCrosses(FO.foeMove(id))), `it shot down: ${[...moves].join(", ")}`);
  // far attackers come in on ledges where there are hills; close-up attackers never perch
  let far = 0, perched = 0;
  for (const seed of [1, 2, 3, 4, 5, 6, 7, 8]) {
    const a = area(seed, { id: "storm", foes: ["jar_keeper", "page_wisp", "storm_ram", "inkling"] });
    steps(a, 30);
    for (const x of a.foes) { if (FO.ROLE_TUNE[x.kind].band === "far") { far++; if (x.perch) { perched++; assert.ok(lv(a, x) >= 1, "on a hill"); } } else assert.ok(!x.perch); }
  }
  assert.ok(far >= 6 && perched >= 2 && perched < far, `${perched} of ${far} far attackers on ledges`);
});

test("the Ivy mitts and the Wayfarers' rope: hidden with the hills, beside a chest's own item, no battle strength", () => {
  withProto(false, () => {
    for (const tier of IT.TIER_IDS) for (const i of IT.itemsOfTier(tier)) assert.ok(!["ivy_mitts", "wayfarers_rope"].includes(i.id));
  });
  withProto(true, () => {
    const side = IT.sideItems().map((i) => i.id);
    assert.ok(side.includes("ivy_mitts") && side.includes("wayfarers_rope"));
    const r = rng(3);
    for (let k = 0; k < 300; k++) for (const tier of ["common", "uncommon"]) assert.ok(!["ivy_mitts", "wayfarers_rope"].includes(IT.rollItem(r, tier)));
  });
  const base = { atk: 20, def: 18, max: 100, spd: 20 };
  assert.deepEqual(IT.applyItems(base, { ivy_mitts: 2, wayfarers_rope: 2 }, { cards: 3, beaten: {} }), IT.applyItems(base, {}, { cards: 3, beaten: {} }));
  for (const id of ["ivy_mitts", "wayfarers_rope"]) { const i = IT.itemById(id); assert.ok(i.proto === "adv_high_ground" && i.side && i.icon && IT.itemById(i.icon) && i.lore && i.text); }
  assert.equal(IT.ropeReach({}), 0);
  assert.equal(IT.ropeReach({ wayfarers_rope: 1 }), 32);
  assert.equal(IT.ropeReach({ wayfarers_rope: 9 }), 64);
  // the rope: at the pond one jump falls short and turns back; with the rope it lands on the islet's near shore
  const go = (items) => {
    const a = area(11, { items });
    steps(a, 90);
    for (const f of a.foes) { f.x = 40; f.y = 40; f.nextAt = 1e9; }
    const islet = a.jumpSpots.find((x) => x.id === "islet");
    put(a, islet.x - 5.5 * T - 2, islet.y);
    const ev = leap(a, { x: 1, y: 0 });
    return { back: ev.some((e) => e.kind === "jump-back"), dx: me(a).x - islet.x, ok: stands(a, me(a).x, me(a).y) };
  };
  const none = go({}), rope = go({ wayfarers_rope: 1 });
  assert.ok(none.back && none.dx < -5 * T);
  assert.ok(!rope.back && rope.ok && Math.abs(rope.dx) <= 1.6 * T, `with the rope: ${Math.round(rope.dx)} px from the islet's middle`);
});

test("the screen is handed the hills (their tiles' kinds for the pictures and the mini-map) and the creature's level", () => {
  const s = onHill(16);
  const v = AB.view(s.a);
  assert.equal(v.adv.high.grid, s.a.high);
  assert.equal(s.a.map.high, s.a.high);
  assert.equal(v.adv.high.lv, 0);
  put(s.a, s.top.x, s.top.y);
  assert.equal(AB.view(s.a).adv.high.lv, 1);
  const g = s.a.high;
  let face = 0, rim = 0, top = 0, ramp = 0;
  for (let i = 0; i < g.kind.length; i++) { const k = g.kind[i]; if (k === 2) { face++; assert.ok(g.side[i] & 4); } else if (k === 3) rim++; else if (k === 1) top++; else if (k === 4) ramp++; else assert.equal(g.level[i] > 0, false); }
  assert.ok(face > 10 && rim > 20 && top > 40 && ramp >= 6 && ramp % 2 === 0, `${face} face, ${rim} rim, ${top} top, ${ramp} ramp`);
});
