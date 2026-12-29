// A tapped walk that jumps (web/js/game/advroute.js, with prototype adv_jump; the owner, 2026-12-25: "you can't ever jump
// over anything because it'll always be walking in the path to go around a thing ... if there's a shorter path to a thing
// that would be possible via jumping, have the tap to go to location system jump over the thing that's in the way, if
// that's possible by the game's rules"). Off, every way is the one it always was; on, a jump where it saves time or is the
// only way, by the jump's own rules, and nothing that can leave the creature standing.
import { test } from "node:test";
import assert from "node:assert/strict";
import * as AB from "../../web/js/game/advbattle.js";
import * as RT from "../../web/js/game/advroute.js";
import * as JP from "../../web/js/game/advjump.js";
import * as HG from "../../web/js/game/advheight.js";
import * as LB from "../../web/js/game/livebattle.js";
import * as battlemap from "../../web/js/game/battlemap.js";
import { AREAS } from "../../web/js/game/advareas.js";
import { HIT_UP } from "../../web/js/game/crowdbattle.js";
import { fighters, wildTeam } from "../../web/js/game/battle.js";
import { rng } from "../../web/js/game/genome.js";

const DT = 1 / 30, T = battlemap.TILE;
const area = (seed, { id = "willow", jump = true, high = false, items = {}, auto = false } = {}) => AB.newArea({ area: id, team: fighters(null, wildTeam(rng(seed), 3)), cards: 400, ask: () => null,
  rand: rng(seed + 1), seed, jump, high, auto, target: true, foes: ["inkling"],
  run: { v: 1, seed, level: 1, area: id, seen: [id], cleared: 0, minutes: 0, letters: 0, items, relic: null, cards: 0, beaten: {}, hp: [], loop: 0 } });
const me = (a) => a.inst.mine[a.inst.me];
const at = (tx, ty) => ({ x: tx * T + 8, y: ty * T + 8 });
const far = (p, q) => Math.hypot(p.x - q.x, p.y - q.y);
const quiet = (a) => { for (const f of a.foes) { f.x = 24; f.y = 24; f.nextAt = 1e9; f.state = "wander"; } a.points = 0; };
const steps = (a, n, each = null) => { const out = []; for (let i = 0; i < n; i++) { if (each) each(i); out.push(...AB.step(a, DT)); } return out; };
/** An open meadow with nothing on it (the area's own map wiped), the foes far off and idle, the creature on tile (30, 25). */
function meadow({ fill = [], props = [], ...opts } = {}) {
  const a = area(11, opts), map = a.map;
  steps(a, 60);
  a.foes = a.foes.slice(0, 1); quiet(a);
  map.tiles.fill("grass"); map.propTiles = map.propTiles.map(() => null); map.props = [];
  a.things = []; a.drops = []; a.zones = []; a.brambles = []; a.fires = []; a.hazard = null; a.nests = []; a.logs = []; a.crossings = [];
  for (const [id, x0, y0, w, h] of fill) for (let y = y0; y < y0 + h; y++) for (let x = x0; x < x0 + w; x++) map.tiles[y * map.cols + x] = id;
  for (const [x, y] of props) map.propTiles[y * map.cols + x] = "boulder";
  put(a, at(30, 25));
  return a;
}
function put(a, p) { AB.input(a, { move: null, goTo: null }); Object.assign(me(a), { x: p.x, y: p.y, vx: 0, vy: 0, stun: 0 }); }
const jumpsAhead = (a) => (a.inst.ctl.me.path || []).filter((p) => p.jump);
/** Tap `to` and play until the creature stops: {ev, s, planned}. */
function tap(a, to, { most = 40, each = null, focus } = {}) {
  AB.input(a, { goTo: to, ...(focus != null ? { focus } : {}) });
  const planned = jumpsAhead(a).length, ev = [];
  let t = 0;
  while (t < most && (a.inst.ctl.me.dest || a.jump)) { if (each) each(t); for (const f of a.foes) f.nextAt = 1e9; a.points = 0; ev.push(...AB.step(a, DT)); t += DT; }
  return { ev, s: t, planned, jumps: ev.filter((e) => e.kind === "jump").length, back: ev.filter((e) => e.kind === "jump-back").length };
}
const FENCE = ["fence", 40, 10, 1, 31]; // (a long fence between the creature and the east)

test("off: every way is findPath's own, point for point, and no battle asks for another", () => {
  let n = 0;
  for (const id of Object.keys(AREAS)) {
    const a = area(5, { id, jump: false }), m = me(a), rand = rng(9), who = { type: m.type, species: m.species };
    assert.equal(a.inst.route, undefined);
    for (let k = 0; k < 40; k++) {
      const s = a.ground.safeSpotNear(a.map, rand() * a.width, rand() * a.height, who);
      if (!s) continue;
      put(a, s);
      AB.input(a, { goTo: { x: s.x + (rand() - 0.5) * 500, y: s.y + (rand() - 0.5) * 400 } });
      const c = a.inst.ctl.me, was = battlemap.findPath(a.map, s, c.dest, who);
      assert.deepEqual(c.path, was && was.length ? was : [c.dest]);
      n++;
    }
  }
  assert.ok(n > 400);
  assert.equal(area(5, { auto: true }).inst.route, undefined, "a creature the computer plays walks as before");
});

test("on: where no jump pays, the way is findPath's own too", () => {
  const a = area(5), m = me(a), rand = rng(9), who = { type: m.type, species: m.species };
  let same = 0, jumped = 0;
  for (let k = 0; k < 150; k++) {
    const s = a.ground.safeSpotNear(a.map, rand() * a.width, rand() * a.height, who);
    put(a, s);
    AB.input(a, { goTo: { x: s.x + (rand() - 0.5) * 500, y: s.y + (rand() - 0.5) * 400 } });
    if (jumpsAhead(a).length) { jumped++; continue; }
    const c = a.inst.ctl.me, was = battlemap.findPath(a.map, s, c.dest, who);
    assert.deepEqual(c.path, was && was.length ? was : [c.dest]);
    same++;
  }
  assert.ok(same > 100 && jumped > 0, `${same} walked, ${jumped} jumped`);
});

test("a long fence in the way: it walks up, jumps it by itself and walks on to the spot, quicker than round", () => {
  const a = meadow({ fill: [FENCE] }), to = at(50, 25);
  const r = tap(a, to);
  assert.deepEqual([r.planned, r.jumps, r.back], [1, 1, 0]);
  assert.ok(far(me(a), to) < 3, "there");
  const b = meadow({ fill: [FENCE] });
  b.inst.route = null;
  const w = tap(b, to);
  assert.ok(far(me(b), to) < 3 && w.jumps === 0);
  assert.ok(w.s > r.s + 1, `${r.s.toFixed(1)} s against ${w.s.toFixed(1)} s round it`);
});

test("a brook of deep water and a tongue of lava are jumped, and it never comes down in them", () => {
  for (const [id, wide] of [["deep_water", 1], ["deep_water", 2], ["lava", 1], ["lava", 2]]) {
    const a = meadow({ fill: [[id, 40, 5, wide, 41]] }), to = at(50, 24);
    if (battlemap.canEnter(id, { type: me(a).type, species: me(a).species })) continue; // (it swims, or walks on fire)
    const r = tap(a, to, { each: () => { const m = me(a); if (!a.jump) assert.notEqual(battlemap.terrainAt(a.map, m.x, m.y).id, id); } });
    assert.deepEqual([r.jumps, r.back], [1, 0], `${wide} of ${id}`);
    assert.ok(far(me(a), to) < 3);
  }
});

test("too wide a gap, a wall, trees or rocks along the fence: no jump is planned, it goes round", () => {
  const wide = tap(meadow({ fill: [["deep_water", 40, 15, 5, 21]] }), at(50, 25));
  assert.deepEqual([wide.planned, wide.jumps], [0, 0]);
  const wall = tap(meadow({ fill: [["wall", 40, 15, 1, 21]] }), at(50, 25));
  assert.deepEqual([wall.planned, wall.jumps], [0, 0]);
  const rocks = [];
  for (let y = 10; y < 41; y++) rocks.push([41, y]);
  const a = meadow({ fill: [FENCE], props: rocks });
  const r = tap(a, at(50, 25));
  assert.deepEqual([r.planned, r.jumps], [0, 0]);
  assert.ok(far(me(a), at(50, 25)) < 3);
  // a gap in the rocks: there it can
  const gap = meadow({ fill: [FENCE], props: rocks.filter(([, y]) => y < 27 || y > 30) });
  assert.equal(tap(gap, at(50, 25)).jumps, 1);
  assert.ok(far(me(gap), at(50, 25)) < 3);
});

test("the only way there (a fenced plot): in by a jump and out again; an islet too far for one jump: to the bank, as before", () => {
  const plot = [["fence", 45, 20, 9, 9], ["grass", 46, 21, 7, 7]];
  const a = meadow({ fill: plot });
  assert.equal(tap(a, at(49, 24)).jumps, 1);
  assert.ok(far(me(a), at(49, 24)) < 3, "inside");
  steps(a, 30);
  assert.equal(tap(a, at(60, 24)).jumps, 1);
  assert.ok(far(me(a), at(60, 24)) < 3, "and out");
  const b = meadow({ fill: [["deep_water", 42, 17, 15, 15], ["grass", 48, 23, 3, 3]] });
  if (!battlemap.canEnter("deep_water", { type: me(b).type, species: me(b).species })) {
    const r = tap(b, at(49, 24));
    assert.deepEqual([r.planned, r.jumps, r.back], [0, 0, 0]);
    assert.ok(me(b).x < 42 * T || me(b).x > 57 * T || me(b).y < 17 * T || me(b).y > 32 * T, "on the bank");
  }
});

test("not worth it: open ground, a short fence, a gate close by; and a jump saves at least SAVE_S", () => {
  assert.deepEqual([tap(meadow(), at(50, 25)).jumps, tap(meadow({ fill: [["fence", 40, 25, 1, 2]] }), at(50, 25)).jumps], [0, 0]);
  const gate = meadow({ fill: [["fence", 40, 10, 1, 31], ["grass", 40, 27, 1, 2]] });
  assert.equal(tap(gate, at(50, 25)).planned, 0, "two steps to the gate");
  for (let half = 1; half < 14; half++) {
    const a = meadow({ fill: [["fence", 40, 25 - half, 1, 2 * half + 1]] }), m = me(a), who = { type: m.type, species: m.species };
    const routes = RT.newRoutes([...a.routes.values()][0].env), p = RT.planRoute(routes, at(30, 25), at(50, 25), { speed: LB.speedOf(m.spd) });
    if (p.jumps.length) assert.ok(p.saved >= RT.SAVE_S, `${half}: saves ${p.saved.toFixed(2)} s`);
    else assert.deepEqual(p.path, battlemap.findPath(a.map, at(30, 25), at(50, 25), who));
  }
});

test("a way in with no way back out is never taken by itself", () => {
  // a pocket whose near side is a fence it can jump in over, and whose inside is so tight against rock that no jump leads out
  const a = meadow({ fill: [["fence", 40, 20, 1, 9], ["wall", 41, 20, 8, 9], ["grass", 41, 23, 7, 3]] });
  const env = [...a.routes.values()][0].env, oneWay = { ...env, leap: (p, d) => (p.x > 40.5 * T && d.x < 0 && p.y > 20 * T && p.y < 29 * T && p.x < 49 * T ? null : env.leap(p, d)) };
  assert.equal(RT.planRoute(RT.newRoutes(env), at(30, 24), at(45, 24)).jumps.length, 1, "with a way out: in it goes");
  assert.equal(RT.planRoute(RT.newRoutes(oneWay), at(30, 24), at(45, 24)).jumps.length, 0, "without: it stays outside");
});

/** A hill's south face with room above and below: {a, top, below}. */
function onHill(seed, items = {}) {
  const a = area(seed * 977, { high: true, items }), g = a.high;
  steps(a, 60); quiet(a);
  const who = { type: me(a).type, species: me(a).species };
  const stands = (p) => [[-6, -4], [5.9, -4], [-6, 3.9], [5.9, 3.9]].every(([dx, dy]) => a.ground.canStand(a.map, p.x + dx, p.y + dy, who));
  for (const h of g.hills.filter((x) => x.lv === 1)) for (let tx = h.x0 + 2; tx < h.x0 + h.w - 2; tx++) {
    const ty = h.y0 + h.h - 1, tall = h.face || 1, i = ty * g.cols + tx, top = at(tx, ty - tall), below = at(tx, ty + 2);
    if (g.kind[i] === 2 && g.kind[i - 1] === 2 && g.kind[i + 1] === 2 && g.kind[i - tall * g.cols] === 1 && stands(top) && stands(below) && stands(at(tx, ty + 1)) && HG.levelAt(g, below.x, below.y) === 0) return { a, top, below };
  }
  return null;
}
test("a hill: a tap below hops off the edge where that is quicker; a tap on the top goes up by the ramp, never by a jump", () => {
  let seen = 0;
  for (const seed of [11, 12, 13, 14]) {
    const s = onHill(seed);
    if (!s) continue;
    const { a, top, below } = s, lv = () => HG.levelAt(a.high, me(a).x, me(a).y);
    put(a, top);
    const walk = battlemap.findPath(a.map, top, below, { type: me(a).type, species: me(a).species });
    let len = 0, here = top;
    for (const p of walk) { len += far(p, here); here = p; }
    const down = tap(a, below);
    if (len > 250) assert.equal(down.jumps, 1, `${seed}: ${Math.round(len)} px round by the ramp`);
    assert.ok(down.back === 0 && lv() === 0 && far(me(a), below) < 3);
    steps(a, 30);
    let up = 0;
    const r = tap(a, top, { each: () => { const c = a.inst.ctl.me; for (const p of c.path || []) if (p.jump && HG.levelAt(a.high, p.jump.to.x, p.jump.to.y) > HG.levelAt(a.high, p.x, p.y)) up++; } });
    assert.ok(up === 0 && r.back === 0 && lv() === 1 && far(me(a), top) < 3, `${seed}: up by the ramp`);
    seen++;
  }
  assert.ok(seen >= 2);
});
test("wherever there are hills, a hop down can be walked back up from, and no link leads up", () => {
  for (const id of ["willow", "storm", "wells"]) for (const seed of [1, 2, 3]) {
    const a = area(seed * 977, { id, high: true });
    if (!a.high) continue;
    const [r] = a.routes.values(), who = r.env.who;
    let down = 0;
    for (const list of r.links.values()) for (const l of list) {
      const from = HG.levelAt(a.high, l.x, l.y), to = HG.levelAt(a.high, l.jump.to.x, l.jump.to.y);
      assert.ok(to <= from, "never up");
      if (to === from || down > 60) continue;
      down++;
      const back = battlemap.findPath(a.map, l.jump.to, { x: l.x, y: l.y }, who);
      // (or by the way's own jumps: every place it goes to by itself has one back)
      const ok = (back.length && far(back[back.length - 1], l) < 2) || RT.planRoute(r, l.jump.to, { x: l.x, y: l.y }).jumps.length > 0;
      if (!ok) assert.equal(RT.planRoute(r, { x: l.x, y: l.y }, l.jump.to).jumps.length, 0, `${id} ${seed}: no way back, so it never goes there`);
    }
    assert.ok(down > 10, `${id} ${seed}: ${down}`);
  }
});

test("a longer jump and the Ivy mitts count: the same rules, the player's own items", () => {
  const brook = [["deep_water", 40, 5, 4, 41]];
  const plain = meadow({ fill: brook });
  if (battlemap.canEnter("deep_water", { type: me(plain).type, species: me(plain).species })) return;
  assert.equal(tap(plain, at(50, 24)).jumps, 0, "64 px: too wide");
  const shoes = meadow({ fill: brook, items: { unmoored_shoes: 1 } });
  const r = tap(shoes, at(50, 24));
  assert.deepEqual([r.jumps, r.back], [1, 0]);
  assert.ok(far(me(shoes), at(50, 24)) < 3);
  // the mitts take a tapped walk up a cliff, one level
  let climbed = 0;
  for (const seed of [11, 12, 13, 14]) {
    const s = onHill(seed, { ivy_mitts: 1 });
    if (!s) continue;
    put(s.a, s.below);
    const up = tap(s.a, s.top);
    assert.ok(up.back === 0 && far(me(s.a), s.top) < 3);
    climbed += up.jumps;
  }
  assert.ok(climbed > 0);
});

test("stopped before the take-off, it waits and then jumps; a card or a held move holds it back; stuck there, it goes round", () => {
  // stunned right at the fence
  const a = meadow({ fill: [FENCE] });
  let stunned = false;
  const r = tap(a, at(50, 25), { each: () => { const p = a.inst.ctl.me.path && a.inst.ctl.me.path[0]; if (!stunned && p && p.jump && far(me(a), p) < 16) { stunned = true; me(a).stun = 1.5; } if (me(a).stun > 0) assert.ok(!a.jump); } });
  assert.ok(stunned && r.jumps === 1 && far(me(a), at(50, 25)) < 3);
  // a move held down, wound up, or its press waiting: no jump begins
  const b = meadow({ fill: [FENCE] });
  AB.input(b, { goTo: at(50, 25) });
  steps(b, 150, () => { me(b).hold = { move: "tackle", t: 0, ai: false }; assert.ok(!b.jump); });
  assert.ok(b.inst.ctl.me.dest && far(me(b), jumpsAhead(b)[0]) < 11, "it stands at the take-off");
  me(b).hold = null;
  steps(b, 6);
  assert.ok(b.jump, "and goes once its hands are free");
  // the landing on fire for good: it doesn't stand there for ever, it goes round
  const c = meadow({ fill: [["fence", 40, 15, 1, 21]] });
  AB.input(c, { goTo: at(50, 25) });
  assert.equal(jumpsAhead(c).length, 1);
  c.fires.push({ x: 43 * T, y: 25 * T - HIT_UP, r: 90, until: 1e9, dps: 0, foe: c.foes[0].id });
  let t = 0;
  while (t < 30 && c.inst.ctl.me.dest) { for (const f of c.foes) f.nextAt = 1e9; me(c).hp = me(c).max; AB.step(c, DT); t += DT; if (c.jump) assert.ok(Math.hypot(c.jump.to.x - 43 * T, c.jump.to.y - 25 * T) > 80, "never into the fire"); }
  assert.ok(far(me(c), at(50, 25)) < 3, `there after ${t.toFixed(1)} s`);
});

test("a foe's warning over the landing: it waits for it to pass", () => {
  const a = meadow({ fill: [FENCE] });
  AB.input(a, { goTo: at(50, 25) });
  const to = jumpsAhead(a)[0].jump.to;
  while (far(me(a), jumpsAhead(a)[0]) > 20) steps(a, 1);
  const z = { id: 9999, kind: "circle", x: to.x, y: to.y - HIT_UP, r: 30, move: "ink_nip", element: "dusk", foe: a.foes[0].id, t: 0, warn: 0.8, landed: false, hit: false, look: null, after: null, high: false };
  a.zones.push(z);
  let jumped = null;
  for (let i = 0; i < 90 && jumped === null; i++) { AB.step(a, DT); if (a.jump) jumped = z.landed; }
  assert.equal(jumped, true, "not before it has landed");
  // a warning that will be over by the time it gets there doesn't send it the long way round; ground that burns on does
  const b = meadow({ fill: [FENCE] }), warn = { ...z, t: 0, landed: false, foe: b.foes[0].id };
  b.zones.push(warn);
  AB.input(b, { goTo: at(50, 25) });
  assert.ok(Math.abs(jumpsAhead(b)[0].y - to.y) < 12, "straight over all the same");
  AB.input(b, { goTo: null });
  b.fires.push({ x: to.x, y: to.y - HIT_UP, r: 30, until: b.inst.time + 60, dps: 0, foe: b.foes[0].id });
  AB.input(b, { goTo: at(50, 25) });
  assert.ok(jumpsAhead(b).every((q) => Math.hypot(q.jump.to.x - to.x, q.jump.to.y - to.y) > 30), "never planned into the fire");
});

test("a new tap, the stick, the keys or the Jump button take over at once, before the jump and in the air", () => {
  // before: a tap the other way
  const a = meadow({ fill: [FENCE] });
  AB.input(a, { goTo: at(50, 25) });
  steps(a, 30);
  const back = tap(a, at(25, 25));
  assert.ok(back.jumps === 0 && far(me(a), at(25, 25)) < 3);
  // in the air: a tap back where it came from. It lands, turns round, and has to jump back over
  AB.input(a, { goTo: at(50, 25) });
  while (!a.jump) steps(a, 1);
  steps(a, 4);
  const again = tap(a, at(25, 25));
  assert.ok(again.back === 0 && far(me(a), at(25, 25)) < 3);
  // the stick in the air: the walk is off, it lands and goes where the stick points
  steps(a, 60);
  AB.input(a, { goTo: at(50, 25) });
  while (!a.jump) steps(a, 1);
  AB.input(a, { move: { x: 0, y: 1 } });
  const y0 = me(a).y;
  steps(a, 30);
  assert.ok(!a.inst.ctl.me.dest && me(a).y > y0 + 30 && Math.floor(me(a).x / T) > 40);
  // the Jump button on the way: it jumps at once, and still gets there
  const b = meadow({ fill: [FENCE] });
  AB.input(b, { goTo: at(50, 25) });
  steps(b, 10);
  AB.input(b, { jump: true });
  assert.ok(b.jump, "at once");
  const r = tap(b, at(50, 25));
  assert.ok(r.back === 0 && far(me(b), at(50, 25)) < 3);
});

test("a door opens or a fence comes: the ways follow the map", () => {
  const a = meadow({ fill: [["fence", 40, 0, 1, 50]] });
  AB.input(a, { goTo: at(50, 25) });
  assert.equal(jumpsAhead(a).length, 1);
  AB.input(a, { goTo: null });
  for (const y of [24, 25, 26]) a.map.tiles[y * a.map.cols + 40] = "grass";
  a.map.propTiles = a.map.propTiles.slice();
  AB.input(a, { goTo: at(50, 25) });
  assert.equal(jumpsAhead(a).length, 0, "open: it walks through");
  AB.input(a, { goTo: null });
  for (const y of [24, 25, 26]) a.map.tiles[y * a.map.cols + 40] = "wall";
  a.map.propTiles = a.map.propTiles.slice();
  const r = tap(a, at(50, 25));
  assert.equal(r.jumps, 1);
  assert.equal(r.back, 0, "over the fence beside the wall");
  // the links brought up to date are the ones a fresh look finds
  const [old] = a.routes.values(), fresh = RT.newRoutes(old.env);
  assert.equal(RT.linksOf(old), RT.linksOf(fresh));
});

test("the links found ahead a few ms at a time are the ones found all at once; a map that changes meanwhile starts anew", () => {
  const a = meadow({ fill: [FENCE] }); AB.input(a, { goTo: at(50, 25) }); const [old] = a.routes.values();
  const whole = RT.newRoutes(old.env), bits = RT.newRoutes(old.env), late = RT.newRoutes(old.env); RT.linksOf(whole);
  let turns = 0; while (!RT.linksAhead(bits, 0)) turns++;
  assert.ok(turns > 20, "in many turns"); assert.equal(bits.links.size, 0); RT.linksOf(bits);
  assert.deepEqual([...bits.links], [...whole.links]); assert.equal(RT.linksAhead(bits), true);
  RT.linksAhead(late, 0); a.map.tiles[25 * a.map.cols + 40] = "grass"; a.map.propTiles = a.map.propTiles.slice();
  const now = RT.newRoutes(old.env); RT.linksOf(late); RT.linksOf(now);
  assert.deepEqual([...late.links], [...now.links]);
});

test("a tapped foe behind a fence: one jump on the way to it, none once it is near, no hopping after it", () => {
  const a = meadow({ fill: [FENCE] }), f = a.foes[0];
  Object.assign(f, { x: at(58, 25).x, y: at(58, 25).y, hidden: false });
  const hold = (p) => { Object.assign(f, p); f.hp = f.max; f.nextAt = 1e9; me(a).hp = me(a).max; };
  let ev = [], x = at(58, 25);
  AB.input(a, { goTo: x, focus: f.id });
  assert.equal(a.picked, f.id);
  for (let i = 0; i < 300; i++) { hold(x); ev.push(...AB.step(a, DT)); }
  assert.equal(ev.filter((e) => e.kind === "jump").length, 1);
  assert.ok(far(me(a), f) < AB.ENGAGE);
  // it runs from one side of the fence to the other all the time: the creature doesn't hop after it at every turn
  ev = [];
  for (let i = 0; i < 900; i++) { hold(Math.floor(i / 45) % 2 ? at(33, 25) : at(58, 25)); ev.push(...AB.step(a, DT)); }
  const hops = ev.filter((e) => e.kind === "jump").length;
  assert.ok(hops <= 7, `${hops} jumps in 30 s`);
  // it comes up to the fence by itself as the creature is about to jump: no jump
  const c = meadow({ fill: [FENCE] }), g = c.foes[0];
  Object.assign(g, at(58, 25));
  AB.input(c, { goTo: at(58, 25), focus: g.id });
  for (let i = 0; i < 200; i++) { const p = jumpsAhead(c)[0]; Object.assign(g, p && far(me(c), p) < 24 ? at(43, 25) : g.x < 50 * T ? {} : at(58, 25)); g.nextAt = 1e9; g.hp = g.max; AB.step(c, DT); assert.ok(!c.jump); }
  // close by across the fence: no jump
  const b = meadow({ fill: [FENCE] });
  put(b, at(37, 25));
  Object.assign(b.foes[0], at(42, 25));
  AB.input(b, { goTo: at(42, 25), focus: b.foes[0].id });
  assert.equal(jumpsAhead(b).length, 0);
});

test("the screen is told where the way jumps; foes and other battles have no such ways", () => {
  const a = meadow({ fill: [FENCE] });
  AB.input(a, { goTo: at(50, 25) });
  const [w] = AB.view(a).adv.jump.way;
  assert.ok(w && w.x < 40 * T && w.to.x > 41 * T);
  assert.deepEqual(AB.view(area(11)).adv.jump.way, []);
  const b = LB.newLiveBattle({ mine: fighters(null, wildTeam(rng(3), 1)), theirs: fighters(null, wildTeam(rng(4), 1)), rand: rng(5) });
  assert.equal(b.route, undefined);
  assert.equal(JP.JUMP.len, 44); // (the jump itself is as it was)
});
