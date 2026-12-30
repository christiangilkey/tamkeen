// Bosses in places of their own (bossplaces.js, prototype adv_boss_places): the Geode warden is reached through a great geode,
// met in his own cave, and left by a road with the next roads on it. The whole route, losing, leaving, skipping, nothing
// earned lost, two hundred different maps walked, and the game as it was with the switch off.
import { ON } from "./fixtures/before-new-year.mjs";
import { test } from "node:test";
import assert from "node:assert/strict";
import * as AB from "../../web/js/game/advbattle.js";
import * as A from "../../web/js/game/adventure.js";
import * as AR from "../../web/js/game/advareas.js";
import * as PL from "../../web/js/game/bossplaces.js";
import * as SD from "../../web/js/game/advsealed.js";
import { walkIn } from "./helpers-places.mjs";
import * as battlemap from "../../web/js/game/battlemap.js";
import { GUARDIANS } from "../../web/js/game/advfoes.js";
import { PROTOTYPES } from "../../web/js/prototype.js";
import { fighters, wildTeam } from "../../web/js/game/battle.js";
import { rng } from "../../web/js/game/genome.js";
import { tried } from "../../tools/game_sim/walkout.mjs";

const T = battlemap.TILE, DT = 1 / 30, W = { type: "grove", species: null };
const ask = () => ({ uid: "u", prompt: "p", sentence: "", options: ["a", "b", "c", "d"], answer: 0, reverse: false });
const ROADS = [{ area: "mistmere", label: { title: "moon" } }, { area: "dungeon", fogged: true, label: { title: "key" } }];
const make = (seed, o = {}) => { const rand = rng(seed); return AB.newArea({ area: "grotto", team: fighters(null, wildTeam(rand, 3)), cards: 400, ask, rand, seed, auto: true, places: true, jump: true, keep: true, roads: () => ROADS.map((d) => ({ ...d })), ...o }); };
const FULL = { floors: true, levelArt: true, bossIdeas: true };
const me = (a) => a.inst.mine[a.inst.me], way = (a) => a.things.find((t) => t.kind === "waystone"), stand = (a) => (x, y) => a.ground.canStand(a.map, x, y, W);
let clock = Date.now() + 10000;
const run = (a, s, out = []) => { for (let t = 0; t < s - 1e-9; t += DT) out.push(...AB.step(a, DT)); return out; };
const goTo = (a, p) => Object.assign(me(a), { x: p.x, y: p.y, vx: 0, vy: 0 });
function cards(a, { remembered = true, close = true } = {}) {
  const w = way(a), ev = [];
  goTo(a, { x: w.x, y: w.y + 18 });
  assert.ok(AB.openSeal(a, w.id).ok, "the cards open at the way in");
  for (let k = 0; k < A.WAYSTONE_CARDS; k++) { assert.equal(a.place.state, "way", "not before the last card"); ev.push(...AB.sealAnswer(a, { remembered }, (clock += 9000))); }
  if (close) { ev.push(...AB.closeSeal(a)); if (a.place) walkIn(a, ev); }
  return ev;
}
const toFight = (a) => { const ev = cards(a); for (let k = 0; k < 400 && a.place.state !== "arena"; k++) ev.push(...AB.step(a, DT)); return run(a, 0.1, ev); };
const boss = (a) => a.foes.find((f) => f.guardian && !f.leave);
const fell = (a) => { const g = boss(a), ev = []; AB.hurtFoe(a, g, g.max * 50, ev); return ev; };
const thing = (a, kind) => a.things.find((t) => t.kind === kind);
function toRoad(a) { toFight(a); fell(a); goTo(a, thing(a, "way_out")); const ev = AB.usePlaceThing(a, thing(a, "way_out").id); run(a, PL.CLIMB.end + 0.1, ev); return ev; }
const flood = (a, from) => { const r = SD.reachable(a.map.cols, a.map.rows, T, stand(a), from); return (p) => r[Math.floor(p.y / T) * a.map.cols + Math.floor(p.x / T)] === 1; };
const inBand = (a, y0, rows, p) => p.y >= y0 * T && p.y < (y0 + rows) * T;

test("the switch is hidden, and only bosses with a row have a place", () => {
  assert.equal(ON.adv_boss_places, true);
  for (const [boss2, row] of Object.entries(PL.PLACES)) {
    assert.ok(Object.values(GUARDIANS).some((g) => g.boss === (row.boss || boss2)), boss2);
    assert.ok(AR.AREAS[row.area] && PL.ROOMS[row.arena.room] && PL.ROOMS[row.road.room]);
    for (const k of ["wake", "shield", "count", "line", "open", "tell", "tellChests", "woke"]) assert.ok(row.way[k], `${boss2}: ${k}`);
  }
  assert.equal(PL.placeFor("geode_warden", "willow"), null);
  assert.equal(PL.placeFor("toString", "grotto"), null);
});

const strip = (a) => JSON.stringify({ map: { ...a.map, id: 0 }, things: a.things, drops: a.drops, foes: a.foes.map((f) => [f.kind, f.x, f.y, f.hp]), h: a.height, lights: a.hazard && a.hazard.lights });
test("off, the area is the game as before; a boss without a place is met at the Waystone with it on", () => {
  for (const o of [{}, FULL]) for (const seed of [2, 9, 31]) {
    const off = make(seed, { places: false, ...o });
    assert.equal(off.place, undefined);
    assert.equal(AB.view(off).adv.place, undefined);
    cards2(off);
    assert.ok(boss(off), "he comes at once, as ever");
    assert.equal(off.phase, "guardian");
  }
  for (const area of AR.AREA_IDS.filter((id) => !PL.rowIn(id))) {
    const same = (places) => { const rand = rng(5); return AB.newArea({ area, team: fighters(null, wildTeam(rand, 3)), cards: 400, ask, rand, seed: 5, auto: true, places }); };
    const p = same(true);
    assert.equal(p.place, undefined, area);
    assert.equal(strip(p), strip(same(false)), area);
  }
});
function cards2(a) { const w = way(a); goTo(a, w); AB.openSeal(a, w.id); for (let k = 0; k < A.WAYSTONE_CARDS; k++) AB.sealAnswer(a, { remembered: true }, (clock += 9000)); AB.closeSeal(a); }

test("on, the area above is the same one, tile for tile: only the way in is new and the landmark's place is free", () => {
  for (const o of [{}, FULL]) for (const seed of [2, 9, 31]) {
    const off = make(seed, { places: false, ...o }), on = make(seed, o), n = off.map.tiles.length;
    assert.deepEqual(on.map.tiles.slice(0, n), off.map.tiles);
    assert.deepEqual(on.foes.map((f) => f.kind).sort(), off.foes.map((f) => f.kind).sort()); // (the first ones stand round the start, and that lies far from the way in: bossplace-far.js)
    const plain = (a) => a.things.filter((t) => t.kind !== "waystone").map((t) => ({ ...t, x: t.kind === "satchel" ? 0 : t.x, y: t.kind === "satchel" ? 0 : t.y })); // (a satchel in the way in's place is moved beside it)
    assert.deepEqual(plain(on), plain(off));
    assert.ok(!on.map.props.some((q) => q.adv === "geode_chamber"));
    for (const k of ["tiles", "propTiles"]) assert.equal(on.map[k].length, on.map.cols * on.map.rows, k);
    assert.equal(on.inst.height, on.map.rows * T);
  }
});

test("the whole route: the same cards, the fall, his cave, the way out, the road, the next area", () => {
  for (const o of [{}, FULL]) {
    const a = make(4, { ...o, sealed: { area: "market", cards: 3 } }), w = way(a);
    assert.equal(w.need, A.WAYSTONE_CARDS, "as many cards as the Waystone");
    a.foes.length = 0;
    goTo(a, { x: w.x, y: w.y + 60 });
    const told = [...run(a, 0.2), ...run(a, 2)].filter((e) => e.kind === "place-tell");
    assert.equal(told.length, 1, "told once that there is no way back");
    const ev = cards(a, { remembered: false, close: false }); // (never by being right: every one of them "again")
    assert.equal(a.place.state, "armed");
    assert.ok(ev.some((e) => e.kind === "waystone") && ev.some((e) => e.kind === "place-armed"));
    assert.equal(a.run.cards, A.WAYSTONE_CARDS);
    run(a, 1);
    assert.equal(a.place.state, "armed", "it waits for the cards to be off the screen");
    AB.closeSeal(a);
    const all = walkIn(a), mins = a.run.minutes, t0 = a.inst.time; for (let k = 0; k < 400 && a.place.state !== "arena"; k++) all.push(...AB.step(a, DT));
    assert.equal(a.place.state, "arena");
    assert.ok(a.inst.time - t0 < 0.15 && a.run.minutes - mins < 0.01, "the world and the fog's clock stood still");
    for (const k of ["place-enter", "guardian", "place-land", "place-fight"]) assert.equal(all.filter((e) => e.kind === k).length, 1, k);
    const g = boss(a), row = GUARDIANS[g.guardian];
    assert.equal(g.boss, "geode_warden");
    assert.equal(g.def, row.def);
    assert.ok(g.nextAt - a.inst.time > 2.2, "his first move waits as long as ever");
    for (const p of [g, me(a)]) assert.ok(inBand(a, a.place.ya, a.place.row.arena.rows, p) && stand(a)(p.x, p.y));
    const d = Math.hypot(g.x - me(a).x, g.y - me(a).y);
    assert.ok(d > 70 && d < 130, `he is in view and not on top of you (${d})`);
    assert.equal(AB.view(a).adv.floors, undefined);
    const fall = fell(a);
    assert.equal(a.over, false);
    assert.ok(fall.some((e) => e.kind === "place-won") && !a.things.some((t) => t.kind === "road"));
    const out = thing(a, "way_out");
    assert.ok(flood(a, me(a))(out), "the way out can be walked to");
    run(a, 1); goTo(a, out);
    assert.equal(AB.view(a).adv.near.kind, "climb");
    assert.equal(AB.openSeal(a, out.id).ok, false);
    const lying = a.drops.filter((q) => q.kind === "letters").reduce((s, q) => s + q.n, 0), had = a.run.letters;
    AB.usePlaceThing(a, out.id);
    run(a, PL.CLIMB.end + 0.05);
    assert.equal(a.place.state, "road");
    assert.equal(a.run.letters, had + lying, "his letters come along");
    const roads = a.things.filter((t) => t.kind === "road"), sealed = thing(a, "sealed_door");
    assert.deepEqual(roads.map((t) => t.door.area), ["mistmere", "dungeon"]);
    assert.ok(sealed && sealed.need === 3);
    const m2 = a.run.minutes; run(a, 5); assert.equal(a.run.minutes, m2, "no fog clock on the road");
    // the fire: what a run gets between two areas anyway, seen here, and not twice
    for (const f of a.inst.mine) f.hp = f.max * 0.4;
    const before = AB.result(a).hp;
    goTo(a, thing(a, "rest_fire")); run(a, DT);
    assert.equal(AB.view(a).adv.near.kind, "rest");
    AB.usePlaceThing(a, thing(a, "rest_fire").id);
    assert.ok(me(a).hp > me(a).max * 0.6);
    AB.result(a).hp.forEach((h, i) => assert.ok(Math.abs(h - before[i]) < 0.02));
    // a road taken
    goTo(a, roads[1]); run(a, DT);
    AB.takeRoad(a, roads[1].id);
    run(a, AB.ROAD_ENTER_S + 0.1);
    const r = AB.result(a);
    assert.ok(a.over && r.won && r.areas === 1);
    assert.deepEqual(r.road, { area: "dungeon", portal: false, fogged: true });
    const real = A.newRun({ first: "grotto", level: 1 }); A.areaDone(real, r);
    assert.equal(real.stage, "doors");
  }
});

test("the sealed door on the road: its three cards open it, by today's rule", () => {
  const a = make(12, { sealed: { area: "market", cards: 3 } });
  toRoad(a);
  const d = thing(a, "sealed_door");
  goTo(a, d); run(a, DT);
  assert.ok(AB.openSeal(a, d.id).ok);
  for (let k = 0; k < 3; k++) AB.sealAnswer(a, { remembered: false }, (clock += 9000));
  AB.closeSeal(a); run(a, 2);
  assert.equal(AB.result(a).sealed, "market");
});

test("only the sealed door, no roads at all, or more roads than the fork holds: never stuck", () => {
  const one = make(7, { roads: null, sealed: { area: "market", cards: 3 } });
  toRoad(one);
  goTo(one, one.place.road.land && { x: one.place.road.land.x, y: one.place.road.land.y + one.place.yr * T }); run(one, DT);
  assert.equal(AB.view(one).adv.near.kind, "walkon");
  AB.walkOn(one); assert.ok(one.over && one.won);
  const none = make(7, { roads: () => [] }); toFight(none); fell(none); run(none, 0.2);
  assert.ok(none.over && none.won);
  const many = make(7, { roads: () => [1, 2, 3, 4, 5].map(() => ({ ...ROADS[0] })) }); toFight(many); fell(many); run(many, 0.2);
  assert.ok(many.over && many.won); assert.equal(AB.result(many).roadsLeft.doors.length, 5);
});

test("losing in his cave ends the run as ever; leaving mid-way loses the area, leaving after the win keeps it", () => {
  const lose = make(8); toFight(lose);
  for (const f of lose.inst.mine) { f.hp = 0; f.fainted = true; }
  lose.inst.over = true; lose.inst.won = false; run(lose, 0.2);
  assert.ok(lose.over && !AB.result(lose).won);
  for (const at of ["way", "enter", "arena"]) {
    const a = make(8);
    if (at !== "way") cards(a);
    if (at !== "way") run(a, at === "enter" ? 1.8 : 4);
    assert.equal(a.place.state, at);
    AB.quit(a);
    assert.equal(AB.result(a).won, false, at);
  }
  for (const at of ["won", "climb", "road"]) {
    const a = make(8); toFight(a); fell(a);
    if (at !== "won") { goTo(a, thing(a, "way_out")); AB.usePlaceThing(a, thing(a, "way_out").id); run(a, at === "climb" ? 0.2 : 2); }
    assert.equal(a.place.state, at);
    AB.quit(a);
    const r = AB.result(a);
    assert.ok(r.won, at); assert.equal(r.roadsLeft.doors.length, 2, at);
  }
});

test("skipping: only once it has been seen, and it lands in the same fight", () => {
  const a = make(15); cards(a); run(a, 0.3);
  assert.equal(PL.skip(a), false); run(a, 0.3); assert.equal(a.place.state, "enter");
  a.place.seen = true;
  assert.equal(PL.skip(a), true); run(a, DT * 2);
  assert.equal(a.place.state, "arena");
  const b = make(15); toFight(b);
  assert.deepEqual([boss(a).x, boss(a).y, boss(a).hp, me(a).x, me(a).y], [boss(b).x, boss(b).y, boss(b).hp, me(b).x, me(b).y]);
  assert.equal(PL.skip(a), false);
});

test("nothing presses through while everyone falls, and a key let go meanwhile is let go", () => {
  const a = make(16, { auto: false }); cards(a); AB.input(a, { move: { x: 1, y: 0 } }); run(a, 0.5);
  const at = { x: me(a).x, y: me(a).y };
  AB.input(a, { goTo: { x: at.x + 90, y: at.y }, attack: me(a).moves[0], jump: true });
  assert.equal(AB.canJump(a), false); assert.equal(AB.nearThing(a), null);
  run(a, 0.3); assert.deepEqual({ x: me(a).x, y: me(a).y }, at);
  AB.input(a, { move: null }); run(a, 1.6);
  const p = { x: me(a).x, y: me(a).y }; run(a, 0.3);
  assert.ok(Math.hypot(me(a).x - p.x, me(a).y - p.y) < 3);
});

test("nothing earned is lost: dropped letters and items, a chest part paid or not chosen from; what was never earned stays", () => {
  const a = make(21, FULL), w = way(a), had = a.run.letters;
  a.foes.length = 0;
  const loose = a.drops.length;
  a.drops.push({ id: 9001, kind: "letters", n: 12, x: 40, y: 40, t: 1, shape: 0 }, { id: 9002, kind: "item", item: "root_boots", x: 60, y: 40, t: 1 });
  const sat = a.things.filter((t) => t.kind === "satchel" && !t.secret && !t.hidden);
  sat[0].kept = 1;
  const cart = { id: 9003, kind: "cart", x: 100, y: 100, open: true, choices: ["root_boots", "ink_drop", "moon_halo"] };
  a.things.push(cart);
  const ev = toFight(a);
  assert.ok(loose >= 0 && a.run.letters === had + 12, `12 letters (${a.run.letters - had})`);
  assert.equal(a.run.items.root_boots, 1);
  assert.ok(ev.findIndex((e) => e.kind === "item") > ev.findIndex((e) => e.kind === "place-land"), "shown once the fight begins, not over the fall");
  fell(a); goTo(a, thing(a, "way_out")); AB.usePlaceThing(a, thing(a, "way_out").id); run(a, 2);
  const ok = flood(a, me(a));
  for (const t of [sat[0], cart]) { assert.ok(inBand(a, a.place.yr, a.place.row.road.rows, t) && ok(t), t.kind); }
  assert.ok(!sat[1] || sat[1].y < a.place.h0, "a chest never touched stays above");
  goTo(a, sat[0]); run(a, DT);
  assert.equal(AB.view(a).adv.near.kept, sat[0].kept > 0 && AB.view(a).adv.near.of > 1 ? 1 : undefined);
  assert.ok(w.awake);
});

test("240 maps: his cave and the road can be walked all over, nothing on them is shut in, the way in cuts nothing off", () => {
  for (let seed = 1; seed <= 240; seed++) {
    const o = seed % 4 ? {} : FULL, a = make(seed * 7919, o), p = a.place, ground = (y0, rows) => { const out = []; for (let y = y0; y < y0 + rows; y++) for (let x = 0; x < a.map.cols; x++) if (stand(a)(x * T + 8, y * T + 8)) out.push({ x: x * T + 8, y: y * T + 8 }); return out; };
    const at = (q, y0) => ({ x: q.x, y: q.y + y0 * T });
    const cave = ground(p.ya, p.row.arena.rows), inCave = flood(a, at(p.arena.land, p.ya));
    assert.ok(cave.length > 500 && cave.every(inCave), `${seed}: the cave is one piece`);
    for (const q of [p.arena.boss, p.arena.out]) assert.ok(inCave(at(q, p.ya)), `${seed}: boss and way out`);
    for (let dx = -40; dx <= 40; dx += 8) for (let dy = -32; dy <= 32; dy += 8) assert.ok(stand(a)(p.arena.boss.x + dx, p.arena.boss.y + p.ya * T + dy), `${seed}: open ground about him`);
    const road = ground(p.yr, p.row.road.rows), inRoad = flood(a, at(p.road.land, p.yr));
    assert.ok(road.length > 400 && road.every(inRoad), `${seed}: the road is one piece`);
    for (const q of [p.road.fire, p.road.shop, ...p.road.chests, ...p.road.forks.flat()]) assert.ok(inRoad(at(q, p.yr)), `${seed}: what stands on the road`);
    for (const f of p.road.forks) for (let i = 0; i < f.length; i++) for (let j = 0; j < i; j++) assert.ok(Math.hypot(f[i].x - f[j].x, f[i].y - f[j].y) >= SD.DOOR_GAP, "signs apart");
    assert.ok(!inCave(a.inst.starts.me) && !inRoad(a.inst.starts.me) && !inRoad(at(p.arena.land, p.ya)), `${seed}: the three are apart`);
    const above = flood(a, a.inst.starts.me), w = way(a);
    assert.ok([[0, 18], [0, 26], [44, 10], [-44, 10]].some(([dx, dy]) => above({ x: w.x + dx, y: w.y + dy })), `${seed}: the way in can be reached`);
  }
});

test("his attacks in there: cover stops the crystals, and nobody is stuck or walled in while the fight runs", () => {
  for (const o of [{}, FULL]) for (const seed of [3, 14, 27]) {
    const a = make(seed, o); toFight(a);
    const g = boss(a), p = a.place, seen = new Set();
    for (let t = 0; t < 45; t += DT) {
      for (const f of a.inst.mine) f.hp = f.max;
      if (o.bossIdeas) g.hp = Math.max(1, g.max * (1 - t / 48)); // (worn down as in a fight: his lights come off with it)
      AB.input(a, { goTo: { x: g.x + Math.cos(t * 0.7) * 70, y: g.y + Math.sin(t * 0.7) * 60 } });
      AB.step(a, DT);
      for (const z of a.zones) if (z.foe === g.id) seen.add(z.move);
      for (const q of [g, me(a)]) assert.ok(inBand(a, p.ya, p.row.arena.rows, q), "both stay in the cave");
    }
    assert.ok(seen.size >= 3, `${[...seen]}`);
  }
  const a = make(3), ya = a.place.ya, g = a.place.arena.p.props.filter((q) => q.id === "geode" && q.solid);
  assert.equal(g.length, 8);
  for (const q of g) assert.ok(a.ground.blocksShot(a.map, q.x * T + 16, (q.y + ya) * T + 8) && !battlemap.breakableAt(a.map, q.x * T + 16, (q.y + ya) * T + 8));
});

test("every attack of his can be walked out of in his cave, beside the geodes and along the wall too, in both his fights", () => {
  for (const o of [{ fairWarn: true }, FULL]) { // (with adv_fair_warnings: without it his Shard Spray is too quick for a slow creature far off, by the Waystone as well)
    const out = {};
    for (const seed of [1, 2, 3]) { const a = make(seed, { ...o, auto: false, jump: false }); toFight(a); tried(a, boss(a), 50, out, { start: seed, reach: 130, cues: !!o.bossIdeas }); }
    assert.ok(Object.keys(out).length >= 3, Object.keys(out).join());
    for (const [move, r] of Object.entries(out)) assert.ok(r.n >= 3 && !r.shut && !r.hit, `${move}: ${JSON.stringify(r)}`);
  }
});
