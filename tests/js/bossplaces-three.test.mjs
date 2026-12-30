// The Marid's lamp, the Nasnas's marsh, the Tide leviathan's seabed, the Ifrit's crater, the Mumbler's hall and Static's yard (bossplaces.js, prototype adv_boss_places): each
// boss's way in, place and road, in his new fight and in today's. (The Geode warden's cave, and the route's own rules:
// bossplaces.test.mjs.)
import { test } from "node:test";
import assert from "node:assert/strict";
import * as AB from "../../web/js/game/advbattle.js";
import * as A from "../../web/js/game/adventure.js";
import { walkIn } from "./helpers-places.mjs";
import * as PL from "../../web/js/game/bossplaces.js";
import * as SD from "../../web/js/game/advsealed.js";
import * as battlemap from "../../web/js/game/battlemap.js";
import { fighters, wildTeam } from "../../web/js/game/battle.js";
import { rng } from "../../web/js/game/genome.js";
import { tried } from "../../tools/game_sim/walkout.mjs";

const T = battlemap.TILE, DT = 1 / 30, W = { type: "grove", species: null };
const SOUTH = 3 * 7919, NORTH = 7919; // (which side of the shore its sea lies on)
const THREE = { marid: "storm", nasnas: "mistmere", tide_leviathan: "shore", ifrit: "ember", mumbler: "dungeon", static: "fort", silat: "willow", blank_page: "mines", word_collector: "archive", stone_witness: "wells", pass_leviathan: "pass" };
/** The wide rings: up to 160 px out, made to be jumped or got under. Walked, as here with no jump, some always catch a slow
 * creature (in the area above one in eight to one in four; in these rooms fewer). */
const RINGS = new Set(["flare", "mumble_wave", "mumbler_ring", "white_noise"]);
const HARMLESS = new Set(["set_jars"]); // (0 damage: he only sets his jars out)
const ask = () => ({ uid: "u", prompt: "p", sentence: "", options: ["a", "b", "c", "d"], answer: 0, reverse: false });
const ROADS = [{ area: "mistmere", label: { title: "moon" } }, { area: "dungeon", fogged: true, label: { title: "key" } }];
const make = (area, seed, o = {}) => { const rand = rng(seed); return AB.newArea({ area, team: fighters(null, wildTeam(rand, 3)), cards: 400, ask, rand, seed, auto: true, places: true, jump: true, keep: true, ...(area === "wells" ? { bossesNew: true } : {}), roads: () => ROADS.map((d) => ({ ...d })), ...o }); };
const SEAS = [[SOUTH, true], [NORTH, false]];
const FULL = { floors: true, levelArt: true, bossIdeas: true, fairWarn: true }, TODAY = { fairWarn: true };
const me = (a) => a.inst.mine[a.inst.me], thing = (a, kind) => a.things.find((t) => t.kind === kind), stand = (a) => (x, y) => a.ground.canStand(a.map, x, y, W);
const boss = (a) => a.foes.find((f) => f.guardian && !f.leave), at = (q, y0) => ({ x: q.x, y: q.y + y0 * T });
let clock = Date.now() + 10000;
const run = (a, s, out = []) => { for (let t = 0; t < s - 1e-9; t += DT) out.push(...AB.step(a, DT)); return out; };
const goTo = (a, p) => Object.assign(me(a), { x: p.x, y: p.y, vx: 0, vy: 0 });
function cards(a) {
  const w = thing(a, "waystone"); a.foes.length = 0; goTo(a, { x: w.x, y: w.y + 18 });
  assert.ok(AB.openSeal(a, w.id).ok);
  for (let k = 0; k < A.WAYSTONE_CARDS; k++) AB.sealAnswer(a, { remembered: k % 2 > 0 }, (clock += 9000));
  AB.closeSeal(a); return walkIn(a);
}
const toFight = (a) => { const ev = cards(a); for (let k = 0; k < 400 && a.place.state !== "arena"; k++) ev.push(...AB.step(a, DT)); return run(a, 0.1, ev); };
const fell = (a) => { const g = boss(a), ev = []; for (let k = 0; k < 3 && boss(a); k++) AB.hurtFoe(a, g, g.max * 50, ev, { self: k > 0 }); return ev; };
const flood = (a, from) => { const r = SD.reachable(a.map.cols, a.map.rows, T, stand(a), from); return (p) => r[Math.floor(p.y / T) * a.map.cols + Math.floor(p.x / T)] === 1; };
const tiles = (a, y0, rows) => { const out = []; for (let y = y0; y < y0 + rows; y++) for (let x = 0; x < a.map.cols; x++) if (stand(a)(x * T + 8, y * T + 8)) out.push({ x: x * T + 8, y: y * T + 8 }); return out; };

for (const [id, area] of Object.entries(THREE)) {
  test(`${id}: the way in, the fight in the place, the way out, the road, the next area`, () => {
    for (const o of [TODAY, FULL]) {
      const a = make(area, o === TODAY ? SOUTH : NORTH, { ...o, sealed: { area: "market", cards: 3 } }), w = thing(a, "waystone"), row = PL.PLACES[id];
      assert.equal(a.place.row, row); assert.equal(w.need, A.WAYSTONE_CARDS); assert.equal(w.way, row.way.look);
      const ev = toFight(a), p = a.place, g = boss(a);
      for (const k of ["place-enter", "guardian", "place-land", "place-fight"]) assert.equal(ev.filter((e) => e.kind === k).length, 1, k);
      assert.equal(p.state, "arena"); assert.equal(g.boss, row.boss || id);
      for (const q of [g, me(a)]) assert.ok(q.y >= p.ya * T && q.y < (p.ya + p.arena.p.rows) * T);
      run(a, 6); for (const f of a.inst.mine) { f.hp = f.max; f.fainted = false; }
      const won = fell(a); assert.ok(won.some((e) => e.kind === "place-won"), "beaten in there"); assert.equal(a.over, false);
      const out = thing(a, "way_out"); assert.ok(flood(a, at(p.arena.land, p.ya))(out), "the way out can be walked to");
      run(a, 1); goTo(a, out); assert.equal(AB.view(a).adv.near.kind, "climb");
      AB.usePlaceThing(a, out.id); run(a, PL.CLIMB.end + 0.1); assert.equal(p.state, "road");
      const roads = a.things.filter((t) => t.kind === "road"), ok = flood(a, me(a));
      assert.equal(roads.length, 2); for (const t of [...roads, thing(a, "sealed_door"), thing(a, "rest_fire")]) assert.ok(ok(t), t.kind);
      goTo(a, roads[0]); run(a, DT); AB.takeRoad(a, roads[0].id); run(a, AB.ROAD_ENTER_S + 0.1);
      const r = AB.result(a); assert.ok(a.over && r.won); assert.equal(r.road.area, "mistmere");
    }
  });
  test(`${id}: 200 maps, the place and the road walkable all over, apart from each other, open round the boss`, () => {
    let none = 0;
    for (let seed = 1; seed <= 200; seed++) {
      const a = make(area, seed * 7919, seed % 4 ? TODAY : FULL), p = a.place;
      if (!p) { none++; continue; }
      const w = thing(a, "waystone"), above = flood(a, a.inst.starts.me);
      if (!above(a.inst.starts.me)) { none++; continue; } // (a start half in a prop, with the switch off too: the flood finds nothing)
      assert.ok(Array.from({ length: 48 }, (_, k) => [Math.cos(k * 0.785) * (10 + k * 0.8), Math.sin(k * 0.785) * (10 + k * 0.8)]).some(([dx, dy]) => above({ x: w.x + dx, y: w.y + dy })), `${seed}: the way in can be reached`);
      assert.ok(!above(at(p.arena.land, p.ya)), `${seed}: not before the cards`);
      PL.ebb(a); a.place.path = null; PL.openGate(a);
      const G = a.map.advTiles || a.map.tiles, sea = (q) => /deep_water|black_water/.test(G[Math.floor(q.y / T) * a.map.cols + Math.floor(q.x / T)]);
      const room = tiles(a, p.ya, p.arena.p.rows).filter((q) => !sea(q)), inRoom = flood(a, at(p.arena.land, p.ya));
      assert.ok(room.length > 480, `${seed}: ${room.length}`); assert.ok(room.every(inRoom), `${seed}: one piece`);
      for (const q of [p.arena.boss, p.arena.out]) assert.ok(inRoom(at(q, p.ya)));
      for (let dx = -72; dx <= 72; dx += 8) for (let dy = -56; dy <= 56; dy += 8) assert.ok(stand(a)(p.arena.mid.x + dx, p.arena.mid.y + p.ya * T + dy), `${seed}: open ground in the middle`);
      const road = tiles(a, p.yr, 24).filter((q) => !sea(q)), inRoad = flood(a, at(p.road.land, p.yr));
      assert.ok(road.length > 400 && road.every(inRoad), `${seed}: the road is one piece`);
      for (const q of [p.road.fire, p.road.shop, ...p.road.chests, ...p.road.forks.flat()]) assert.ok(inRoad(at(q, p.yr)));
      assert.ok(!inRoad(at(p.arena.land, p.ya)) && !inRoad(a.inst.starts.me));
    }
    assert.ok(none <= 14, `${none} of 200 maps left out: no spot for its way in, or a start the flood can't stand on`);
  });
  test(`${id}: every attack can be walked out of in there, and nobody leaves the place`, () => {
    for (const o of [TODAY, FULL]) {
      const out = {};
      const look = (from, to) => { for (let seed = from; seed <= to; seed++) { const a = make(area, seed, { ...o, auto: false, jump: false }); toFight(a); tried(a, boss(a), 60, out, { start: seed, reach: 130, cues: !!o.bossIdeas, parts: id === "nasnas" && !!o.bossIdeas }); } };
      // (One in twenty may hit. In some 35 tries of a move two hits are chance: Static's bursts hit 1 in 40, measured over 400 rooms,
      // and which rooms those are changes with anything that draws a random number. So whoever is over is looked at in 40 more rooms.)
      const over = ([move, r]) => !HARMLESS.has(move) && (r.shut > 1 || r.hit > Math.max(1, r.n * (RINGS.has(move) ? 0.2 : 0.05))), more = (look(1, 8), Object.entries(out).some(over)); if (more) look(9, 48);
      assert.ok(Object.keys(out).length >= 2, Object.keys(out).join());
      for (const [move, r] of Object.entries(out)) if (!HARMLESS.has(move)) assert.ok(r.shut <= (more ? 3 : 1) && r.hit <= Math.max(1, r.n * (RINGS.has(move) ? 0.2 : 0.05)), `${move}: ${JSON.stringify(r)}`); // (r.shut: one place in hundreds, as in the area above)
      const a = make(area, 9, o); toFight(a); const p = a.place, g = boss(a);
      for (let t = 0; t < 50; t += DT) {
        for (const f of a.inst.mine) f.hp = f.max;
        if (!boss(a)) break;
        g.hp = Math.max(1, g.max * (1 - t / 54));
        AB.input(a, { goTo: { x: g.x + Math.cos(t * 0.7) * 70, y: g.y + Math.sin(t * 0.7) * 60 } }); AB.step(a, DT);
        for (const q of [g, me(a)]) assert.ok(q.y >= p.ya * T && q.y < (p.ya + p.arena.p.rows) * T, `${id} ${t}`);
      }
    }
  });
}

test("the tide: the map's own sea draws back for the player and shuts behind, and takes the floor's edge as it weakens", () => {
  for (const [seed, joined] of SEAS) {
  const a = make("shore", seed, joined ? TODAY : FULL), p = a.place, n = a.map.tiles.slice(), cols = a.map.cols, w = thing(a, "waystone");
  assert.equal(p.joined, joined); if (joined) { assert.equal(a.map.floors[0].rows, 50 + 26 + 10, "the area's own map goes on past its old edge");
  for (let i = p.ya * cols; i < (p.ya + 26) * cols; i++) assert.equal(n[i], "deep_water", "nothing of it is seen before"); }
  if (!joined) { const G = a.map.advTiles || a.map.tiles, inRoom = p.path.filter((i) => i >= p.ya * cols); assert.ok(inRoom.length > 0 && inRoom.every((i) => G[i] === "wet_sand"), "bare in its own room already"); assert.ok(p.path.some((i) => i < p.ya * cols) && p.path.every((i, k) => i >= p.ya * cols || G[i] === p.was[k]), "the beach as it was"); }
  cards(a); run(a, 1.05);
  assert.equal(p.state, "enter"); assert.ok(Math.abs(me(a).y - w.y) > 40, "running down"); assert.equal((a.map.advTiles || a.map.tiles)[p.path[40]], "wet_sand");
  run(a, 2.2);
  p.path.forEach((i, k) => { assert.equal((a.map.advTiles || a.map.tiles)[i], p.was[k]); assert.ok(p.was[k] !== "wet_sand"); });
  assert.ok(!flood(a, me(a))(w), "no way back");
  const g = boss(a), dry = () => tiles(a, p.ya, p.arena.p.rows).filter((q) => /sand|shingle/.test((a.map.advTiles || a.map.tiles)[Math.floor(q.y / T) * cols + Math.floor(q.x / T)])).length;
  run(a, 4); const d0 = dry(); g.hp = g.max * 0.7; const ev = run(a, 0.2); assert.ok(ev.some((e) => e.kind === "place-sea")); const d1 = dry(); g.hp = g.max * 0.2; run(a, 0.2); assert.ok(dry() < d1 && d1 < d0 && dry() > d0 * 0.6);
  }
});
test("the Nasnas's marsh is the same ground twice, the one half the other's mirror", () => {
  for (const seed of [3, 8, 21]) {
    const a = make("mistmere", seed, FULL), p = a.place, m = p.arena.p, cx = Math.floor(m.cols / 2);
    let same = 0, all = 0;
    for (let y = 0; y < m.rows; y++) for (let d = 1; d <= 20; d++) { all++; if (m.at(cx - d, y) === m.at(cx + d, y)) same++; }
    assert.ok(same > all * 0.99);
  }
});
test("a Muffle whose cards are half answered comes along to the road and can be finished there; one still buried is spoken of", () => {
  for (const [k, area] of Object.values(THREE).entries()) {
    const a = make(area, 11 + k, { ...FULL, crew: true });
    const mk = (who, o) => { const t = { id: 9500 + a.things.length, kind: "crew_cage", who, x: a.inst.starts.me.x + 30, y: a.inst.starts.me.y, secret: false, need: 5, got: 0, ready: false, done: false, dig: 0, ...o }; a.things.push(t); return t; };
    a.things = a.things.filter((t) => !/^crew_/.test(t.kind));
    const half = mk("till", { ready: true, got: 2, kept: 2 }), alone = mk("biel", { kind: "crew_buried", told: true }); // (a cage nobody watches opens by itself, advcrew.js; one still buried stays)
    const w = thing(a, "waystone"); a.foes.length = 0; goTo(a, { x: w.x, y: w.y + 60 }); assert.equal(run(a, 0.2).find((e) => e.kind === "place-tell").who, "biel");
    const ev = toFight(a); assert.ok(ev.some((e) => e.kind === "place-brought" && e.who === "till"));
    fell(a); goTo(a, thing(a, "way_out")); AB.usePlaceThing(a, thing(a, "way_out").id); run(a, 2);
    goTo(a, half); run(a, DT); const near = AB.view(a).adv.near;
    assert.equal(near.kind, "crew"); assert.equal(near.cards, 3); assert.ok(alone.y < a.place.h0);
    assert.ok(AB.openSeal(a, half.id).ok); for (let q = 0; q < 3; q++) AB.sealAnswer(a, { remembered: true }, (clock += 9000)); AB.closeSeal(a);
    assert.ok(half.done && a.run.crew.includes("till"));
  }
});
test("losing, leaving and skipping, in each of them; and the area above is the one it was, but for the way in", () => {
  for (const [area, seeds] of [["storm", [5]], ["mistmere", [5]], ["shore", [SOUTH, NORTH]], ["ember", [5, 9]], ["dungeon", [5]], ["fort", [5]], ["willow", [5]], ["mines", [5]], ["archive", [5]], ["wells", [5]], ["pass", [5]]]) for (const seed of seeds) {
    const mk = () => make(area, seed, FULL), rest = (a) => { for (const f of a.inst.mine) { f.hp = f.max; f.fainted = false; } };
    const lose = mk(); toFight(lose); for (const f of lose.inst.mine) { f.hp = 0; f.fainted = true; } lose.inst.over = true; lose.inst.won = false; run(lose, 0.2);
    assert.ok(lose.over && !AB.result(lose).won, area);
    for (const [s, st] of [[0.9, "enter"], [2.2, "enter"], [4, "arena"]]) { const a = mk(); cards(a); run(a, s); assert.equal(a.place.state, st); AB.quit(a); assert.equal(AB.result(a).won, false); }
    for (const st of ["won", "climb", "road"]) {
      const a = mk(); toFight(a); rest(a); fell(a);
      if (st !== "won") { goTo(a, thing(a, "way_out")); AB.usePlaceThing(a, thing(a, "way_out").id); run(a, st === "climb" ? 0.2 : 2); }
      assert.equal(a.place.state, st); AB.quit(a); const r = AB.result(a); assert.ok(r.won); assert.equal(r.roadsLeft.doors.length, 2);
    }
    const a = mk(), b = mk(); cards(a); run(a, 0.3); assert.equal(PL.skip(a), false); a.place.seen = true; assert.equal(PL.skip(a), true); run(a, DT * 2); toFight(b);
    assert.equal(a.place.state, "arena"); assert.deepEqual([me(a).x, me(a).y, boss(a).hp], [me(b).x, me(b).y, boss(b).hp]);
    assert.deepEqual(a.map.advTiles || a.map.tiles, b.map.advTiles || b.map.tiles, "the ground is the same, skipped or not");
    const on = mk(), off = make(area, seed, { ...FULL, places: false }), n = off.map.tiles.length;
    assert.equal(off.place, undefined); const above = on.map.tiles.slice(0, n), other = above.map((g, i) => (g !== off.map.tiles[i] ? i : -1)).filter((i) => i >= 0);
    if (area === "ember") assert.ok(on.place.lake.rows.length === 4 && other.length < 150 && other.every((i) => Math.hypot((i % on.map.cols) * T - on.place.lake.x, Math.floor(i / on.map.cols) * T - on.place.lake.foot) < 170), "only the lake is new"); else assert.deepEqual(other, []);
    const bare = (q) => JSON.stringify(q.things.filter((t) => t.kind !== "waystone" && !(area === "wells" && (t.slab || /^(sleeping_boss|stone_guide)$/.test(t.kind))))); assert.equal(bare(on), bare(off));
  }
});

test("the Ifrit's lava cools into a bridge, a row for every few cards, and nobody crosses before the last", () => {
  let lakes = 0;
  for (let seed = 1; seed <= 60; seed++) {
    const a = make("ember", seed * 7919, seed % 2 ? TODAY : FULL), p = a.place, w = thing(a, "waystone"), G = () => a.map.advTiles || a.map.tiles; if (!p.lake.rows.length) continue; lakes++;
    const row = (k) => p.lake.rows[k].every((i) => G()[i] === "cooled_crust"); assert.ok(p.lake.rows.flat().every((i) => G()[i] === "lava"));
    if (seed > 4) continue;
    a.foes.length = 0; goTo(a, { x: w.x, y: w.y + 18 }); assert.ok(AB.openSeal(a, w.id).ok); const got = [];
    for (let k = 0; k < A.WAYSTONE_CARDS; k++) { AB.sealAnswer(a, { remembered: k % 2 > 0 }, (clock += 9000)); run(a, 0.1); got.push([0, 1, 2, 3].filter(row).length); }
    assert.deepEqual(got, [0, 1, 2, 3, 4]); AB.closeSeal(a); walkIn(a); run(a, 1.0);
    assert.ok(me(a).y < w.y - 28, `over the bridge: ${me(a).y - w.y} ${p.state} ${p.t}`); run(a, 2.2); assert.equal(p.state, "arena");
  }
  assert.ok(lakes >= 48, `${lakes} of 60 maps have room for the lake`);
});
test("his name is called as he is seen, inside the three seconds, and the beaten boss's place lets go", () => {
  for (const [id, area] of Object.entries(THREE)) {
    const a = make(area, 9, FULL); cards(a); const seen = []; for (let t = 0; t < 3.2; t += DT) for (const e of run(a, DT)) seen.push([e.kind, a.place.t]);
    const at = seen.filter(([k]) => k === "guardian"), hail = PL.PLACES[id].hail; assert.equal(at.length, 1, id); if (hail) assert.ok(at[0][1] >= hail && at[0][1] < hail + 0.1);
    assert.equal(seen.filter(([k]) => k === "place-murmur").length, id === "mumbler" ? 3 : 0);
    const p = a.place, G = a.map.advTiles || a.map.tiles; run(a, 5); for (const f of a.inst.mine) { f.hp = f.max; f.fainted = false; } fell(a);
    for (const [x, y, to] of p.arena.dry || []) assert.equal(G[(y + p.ya) * a.map.cols + x], to);
  }
  const s = make("fort", 9, FULL); cards(s); run(s, 1.55); const f = boss(s); assert.equal(f.show.on.length, 0); assert.equal(f.show.lying.length, 4, "his pieces lie in the heaps"); run(s, 0.35); run(s, 0.6); assert.equal(f.show.on.length, 4);
});
test("the Si'lat's clearing is the start's own ground the wrong way round; brambles hold the path till she is beaten; you stand there before she does", () => {
  for (const seed of [3, 9, 21]) {
    const a = make("willow", seed, FULL), p = a.place, m = p.arena.p, G = a.map.advTiles || a.map.tiles, s = { x: Math.floor(a.inst.starts.me.x / T), y: Math.floor(a.inst.starts.me.y / T) }, cx = Math.floor(m.cols / 2) - 2, cy = Math.floor(m.rows / 2);
    let same = 0, all = 0; for (let dy = -7; dy <= 7; dy++) for (let dx = -10; dx <= 8; dx++) { const g = G[(s.y + dy) * m.cols + s.x + dx], q = m.at(cx - 3 - dx, cy + 2 + dy); if (!/^(grass|moss_grass|flowers|dirt)$/.test(g)) continue; all++; if (q === g) same++; }
    assert.ok(all < 40 || same > all * 0.8, `${same}/${all}`);
    cards(a); run(a, 1.75); const f = boss(a); assert.equal(f.show.silat, "you"); run(a, 1.2); assert.equal(a.place.state, "arena");
    const shut = flood(a, me(a)), out = { x: p.arena.out.x, y: p.arena.out.y + p.ya * T }; assert.ok(!shut(out)); for (const c of a.inst.mine) { c.hp = c.max; c.fainted = false; } fell(a); assert.ok(flood(a, me(a))(out));
  }
});
test("the Blank Page's room loses its drawing at its shares of health, never its wall or its ground, and gets it back", () => {
  const a = make("mines", 9, FULL), p = a.place, ground = () => (a.map.advTiles || a.map.tiles).slice(p.ya * a.map.cols, (p.ya + p.arena.p.rows) * a.map.cols), inside = () => a.map.props.filter((q) => q.y >= p.ya && q.y < p.ya + p.arena.p.rows).length;
  const g0 = ground(), n0 = inside(); toFight(a); const f = boss(a); assert.equal(p.rubbed, 1); const ns = [inside()];
  for (const k of [0.68, 0.3]) { for (const c of a.inst.mine) { c.hp = c.max; c.fainted = false; } f.hp = f.max * k; const ev = run(a, 0.1); assert.equal(ev.filter((e) => e.kind === "place-rub").length, 1); ns.push(inside()); }
  assert.ok(n0 >= ns[0] && ns[0] > ns[1] && ns[1] > ns[2], [n0, ...ns].join()); assert.deepEqual(ground(), g0, "what one walks on is the same");
  assert.ok(AB.view(a).adv.place.paper.lost.length > 0); for (const c of a.inst.mine) { c.hp = c.max; c.fainted = false; } fell(a); assert.ok(inside() >= n0 - 2); assert.equal(p.lost.length, 0);
});
test("a wide way in stands on clear ground, and its foot is shut but for its front", () => {
  let shut = 0, n = 0, all = 0;
  for (const area of ["dungeon", "fort", "willow", "mines", "archive", "wells", "pass"]) for (let seed = 1; seed <= 30; seed++) {
    const a = make(area, seed * 7919, FULL), w = thing(a, "waystone"); if (!a.place) continue; n++; if (a.place.shut) shut++;
    if (flood(a, a.inst.starts.me)({ x: w.x, y: w.y + 20 })) all++;
  }
  assert.ok(shut >= n * 0.95, `${shut}/${n}`); assert.ok(all >= n - 4, `${all}/${n}`);
});
test("the whispering stair: its rim is shut in every one of 200 dungeon maps, and its front can be walked to", () => {
  for (let seed = 1; seed <= 200; seed++) { const a = make("dungeon", seed * 7919, seed % 2 ? FULL : TODAY), w = thing(a, "waystone"); assert.ok(a.place.shut, `${seed}`); for (const q of a.things.filter((t) => t.kind === "satchel" && !t.hidden)) assert.ok(!a.map.propTiles[Math.floor(q.y / T) * a.map.cols + Math.floor(q.x / T)], `${seed}: nothing lies under it`); assert.equal(w.way, "stair"); }
});
test("what lies about in the Si'lat's clearing keeps to its outer part and blocks nothing", () => {
  for (const seed of [3, 9, 21]) { const p = make("willow", seed, FULL).place, r = p.arena; assert.ok(r.litter.length > 20); for (const q of r.litter) { assert.ok(Math.hypot((q.x - r.mid.x) / r.half.x, (q.y - r.mid.y) / r.half.y) > 0.55); assert.ok(r.p.free(Math.floor(q.x / T), Math.floor(q.y / T))); } }
});
test("in their drawn pictures (adv_boss_art) the Marid, the Mumbler and the Nasnas wait as lamp, heap and halves till the fight starts, and are named then", () => {
  for (const [area, room] of [["storm", "lamp_heart"], ["dungeon", "flooded_hall"], ["mistmere", "marsh_twice"]]) for (const art of [true, false]) {
    const a = make(area, 5, FULL); a.place.art = art; cards(a);
    let named = null, came = null;
    for (let k = 0; k < 400 && a.place.state !== "arena"; k++) { const ev = AB.step(a, 1 / 30); if (named === null && ev.some((e) => e.kind === "guardian")) named = a.place.t; const g = a.foes.find((f) => f.id === a.guardian); if (g && g.show && g.show.came !== undefined) came = a.place.t; }
    assert.equal(a.place.row.arena.room, room); assert.equal(came, null, "still as it lay");
    assert.ok(art ? named >= PL.ENTER.end : named !== null && named < PL.ENTER.end - 0.1, `${area} ${art} ${named}`);
    AB.step(a, 1 / 30); AB.step(a, 1 / 30); assert.ok(a.foes.find((f) => f.id === a.guardian).show.came >= 0, "and up it gets");
  }
});
