// Adventure's floors above floors, prototype adv_floors (the owner, 2026-12-23: "I want real verticality, cliffs and
// hills in some, In other maps entirely new floors"): hidden; off, every area is as before. On, in Echo mines: a second
// floor on the same sheet under a band of wall, stairs both ways, drops down, only the creature's floor shown.
//
// PART ONE proves the one-sheet idea itself, before anything is built on it: with nothing but the wall band between
// them, a foe on the other floor can't see the creature, can't find a way to it, can't hit it, and no attack shape is
// long enough to reach through.
import { ON } from "./fixtures/before-new-year.mjs";
import { test } from "node:test";
import assert from "node:assert/strict";
import * as FL from "../../web/js/game/advfloors.js";
import * as AB from "../../web/js/game/advbattle.js";
import * as FO from "../../web/js/game/advfoes.js";
import * as IT from "../../web/js/game/advitems.js";
import * as SD from "../../web/js/game/advsealed.js";
import * as AR from "../../web/js/game/advareas.js";
import { existsSync } from "node:fs";
import * as HZ from "../../web/js/game/advhazards.js";
import * as battlemap from "../../web/js/game/battlemap.js";
import { HIT_UP } from "../../web/js/game/crowdbattle.js";
import { PROTOTYPES } from "../../web/js/prototype.js";
import { fighters, wildTeam } from "../../web/js/game/battle.js";
import { rng } from "../../web/js/game/genome.js";

const DT = 1 / 30, T = battlemap.TILE;
const ask = () => ({ uid: "u", prompt: "p", sentence: "", options: ["a", "b", "c", "d"], answer: 0, reverse: false });
const area = (seed, { floors = true, jump = true, items = {}, foes = null, id = "mines", roles = false, relic = null } = {}) => AB.newArea({ area: id, team: fighters(null, wildTeam(rng(seed), 3)), cards: 400, ask,
  rand: rng(seed + 1), seed: seed * 977, auto: false, jump, floors, foes, roles,
  run: { v: 1, seed, level: 1, area: id, seen: [id], cleared: 0, minutes: 0, letters: 0, items, relic, cards: 0, beaten: {}, hp: [], loop: 0 } });
const me = (a) => a.inst.mine[a.inst.me];
const steps = (a, n, each = null) => { const out = []; for (let i = 0; i < n; i++) { if (each) each(i); out.push(...AB.step(a, DT)); } return out; };
const put = (a, x, y) => { const m = me(a); Object.assign(m, { x, y, vx: 0, vy: 0 }); AB.input(a, { move: null, goTo: null }); };
const floorOf = (a, p) => FL.floorAt(a.map, p.y);
const WALKERS = ["grove", "tide", "ember", "stone", "floater"].map((type) => ({ type, species: null }));
const stands = (a, x, y, w = WALKERS[0]) => a.ground.canStand(a.map, x, y, w);
/** Standable spots along a floor's edge that faces the band: floor 1's lowest rows, floor 2's highest. */
function edgeSpots(a, floor, n = 6) {
  const F = a.map.floors[floor], out = [];
  for (let k = 1; k <= 6 && out.length < n; k++) {
    const ty = floor === 0 ? F.y0 + F.rows - k : F.y0 + k - 1;
    for (let tx = 3; tx < a.map.cols - 3 && out.length < n; tx += 5) { const x = tx * T + 8, y = ty * T + 8; if ([[-6, -4], [6, -4], [-6, 4], [6, 4]].every(([dx, dy]) => stands(a, x + dx, y + dy))) out.push({ x, y }); }
  }
  assert.ok(out.length >= 3, `spots along floor ${floor + 1}'s edge`);
  return out;
}

// ---------------------------------------------------------------- part one: the one sheet keeps the floors apart

test("the sheet: floor 1 as it was, a band of wall wider than any chase, floor 2 under it", () => {
  for (const seed of [1, 2, 3]) {
    const flat = area(seed, { floors: false }), a = area(seed);
    const m = a.map, [f1, f2] = m.floors;
    assert.equal(m.cols, flat.map.cols);
    assert.deepEqual([f1.y0, f1.rows], [0, flat.map.rows], "floor 1 is the area's own map");
    assert.equal(f2.y0, flat.map.rows + FL.BAND);
    assert.equal(m.rows, f2.y0 + f2.rows);
    assert.equal(a.height, m.rows * T);
    assert.equal(a.inst.height, a.height);
    for (const key of ["tiles", "propTiles", "under", "advTiles"]) assert.equal(m[key].length, m.cols * m.rows, key);
    const plain = (t) => (AR.GROUND[t] && AR.GROUND[t].soon ? AR.GROUND[t].stand : t); // (the new pictures come with the floors: as the ground each stands in for)
    assert.deepEqual(m.tiles.slice(0, flat.map.tiles.length).filter((t, i) => plain(t) !== flat.map.tiles[i] && t !== FL.HOLE).length, 0, "floor 1's ground is the flat area's (but a drop's hole)");
    for (let ty = flat.map.rows; ty < f2.y0; ty++) for (let tx = 0; tx < m.cols; tx++) {
      assert.equal(m.tiles[ty * m.cols + tx], FL.WALL);
      assert.equal(m.propTiles[ty * m.cols + tx], null);
      for (const w of WALKERS) assert.equal(a.ground.canStand(m, tx * T + 8, ty * T + 8, w), false, `nobody stands in the band (${w.type})`);
      assert.equal(a.ground.blocksShot(m, tx * T + 8, ty * T + 8), true, "no shot passes it");
    }
    for (const p of m.props) assert.ok(p.y < flat.map.rows || p.y >= f2.y0, "nothing stands in the band");
    assert.equal(FL.floorAt(m, 10), 0);
    assert.equal(FL.floorAt(m, f2.y0 * T + 10), 1);
    assert.equal(FL.floorAt(m, flat.map.rows * T + 10), -1);
    assert.equal(FL.floorAt(flat.map, 5000), 0, "a map without floors is one floor");
    const p = { x: 300, y: (f2.off + 4) * T }, q = FL.below(m, p);
    assert.deepEqual(q, { x: 300, y: (f2.y0 + 4) * T });
    assert.deepEqual(FL.above(m, q), p);
    assert.equal(FL.below(m, { x: 300, y: 8 }), null, "floor 2 does not reach under floor 1's top rows");
  }
  // wider than everything in the game that works by distance
  const px = FL.BAND * T;
  assert.ok(px > AB.LEASH && px > AB.AGGRO && px > AB.ENGAGE);
  for (const k of FO.FOE_IDS) {
    const rows = [FO.FOES[k], FO.roleRow ? FO.roleRow(k) : null].filter(Boolean);
    for (const r of rows) assert.ok((r.reach || 60) < px && (r.keep || 0) < px, `${k}: its reach is shorter than the band`);
  }
});

test("no way between the floors: no path, and a spot someone can walk to is always on their own floor", () => {
  for (const seed of [1, 2, 3, 4]) {
    const a = area(seed), m = a.map, [f1, f2] = m.floors;
    const up = edgeSpots(a, 0), down = edgeSpots(a, 1);
    for (const w of WALKERS) for (const p of up) for (const q of down) {
      const path = battlemap.findPath(m, p, q, w);
      const end = path && path.length ? path[path.length - 1] : p;
      assert.equal(FL.floorAt(m, end.y), 0, `${w.type}: a path from floor 1 never leaves it`);
      const back = battlemap.findPath(m, q, p, w), endB = back && back.length ? back[back.length - 1] : q;
      assert.equal(FL.floorAt(m, endB.y), 1, `${w.type}: nor one from floor 2`);
    }
    // every spot asked for anywhere on the other floor comes back on the asker's own
    for (const w of [WALKERS[0], WALKERS[4]]) for (let ty = f2.y0 + 1; ty < f2.y0 + f2.rows; ty += 4) for (let tx = 2; tx < m.cols; tx += 9) {
      const s = battlemap.safeSpotNear(m, tx * T + 8, ty * T + 8, w, { from: up[0] });
      assert.ok(!s || FL.floorAt(m, s.y) === 0);
    }
    for (let ty = 1; ty < f1.rows; ty += 6) for (let tx = 2; tx < m.cols; tx += 9) {
      const s = battlemap.safeSpotNear(m, tx * T + 8, ty * T + 8, WALKERS[0], { from: down[0] });
      assert.ok(!s || FL.floorAt(m, s.y) === 1);
    }
    // so everything the area places by "a spot the team can walk to" is on floor 1 or was carried down on purpose
    for (const f of a.foes) assert.notEqual(floorOf(a, f), -1);
    for (const t of a.things) assert.notEqual(floorOf(a, t), -1);
    assert.equal(floorOf(a, a.things.find((t) => t.kind === "waystone")), 0, "the Waystone is on floor 1");
    assert.equal(floorOf(a, me(a)), 0, "the team steps in on floor 1");
  }
});

test("a foe on the other floor never notices the creature, never comes, never hurts it: every kind, as close as the band lets them", () => {
  const kinds = FO.FOE_IDS.filter((k) => FO.FOES[k]);
  assert.ok(kinds.length >= 30);
  for (let n = 0; n < kinds.length; n += 6) {
    const pool = kinds.slice(n, n + 6);
    for (const playerFloor of [0, 1]) {
      const a = area(20 + n, { foes: pool, roles: n % 12 === 0 });
      steps(a, 60);
      a.hazard = null; // (the mines' own carts and falling rock hurt too: this is about the foes)
      const mine = edgeSpots(a, playerFloor), theirs = edgeSpots(a, 1 - playerFloor, 8);
      put(a, mine[0].x, mine[0].y);
      // one of each kind right at the band on the other floor, the rest of the map's foes sent there too
      a.foes.forEach((f, i) => { const s = theirs[i % theirs.length]; Object.assign(f, { x: s.x, y: s.y, home: { x: s.x, y: s.y }, state: "wander", path: null, nextAt: 0 }); });
      const hp = me(a).hp, was = a.foes.map((f) => ({ f, y: f.y })), placed = new Set(a.foes);
      const only = () => { for (let i = a.foes.length - 1; i >= 0; i--) if (!placed.has(a.foes[i])) a.foes.splice(i, 1); }; // (no new wave on the creature's own floor: this is about the foes beyond the band)
      let zones = 0;
      for (let i = 0; i < 300; i++) {
        AB.step(a, DT); put(a, mine[0].x, mine[0].y); only();
        zones += a.zones.length;
        for (const f of a.foes) if (floorOf(a, f) !== playerFloor) assert.notEqual(f.state, "chase", `${f.kind} noticed the creature through the band`);
      }
      assert.equal(zones, 0, "no attack was made");
      assert.equal(me(a).hp, hp);
      // and told to chase anyway, each gives the chase up at once: none walks or flies into the band
      for (const { f } of was) if (a.foes.includes(f)) Object.assign(f, { state: "chase", nextAt: 0, path: null });
      for (let i = 0; i < 240; i++) { AB.step(a, DT); put(a, mine[0].x, mine[0].y); only(); zones += a.zones.length; }
      assert.equal(zones, 0);
      assert.equal(me(a).hp, hp);
      for (const { f, y } of was) if (a.foes.includes(f)) { // (one asleep or dug in keeps the word "chase" it was given and does nothing with it)
        assert.equal(floorOf(a, f), 1 - playerFloor, `${f.kind} stayed on its floor`);
        assert.ok(Math.abs(f.y - y) < 100, `${f.kind} did not set off across the band (${Math.round(f.y - y)} px)`);
      }
    }
  }
});

test("no attack shape is long enough to reach through the band: every foe's every attack, made at the band's very edge", () => {
  // the foe and the creature both on floor 2, the creature against the band and the foe below it, so every shape is
  // aimed straight at the band; then the same on floor 1, aimed down. How far each shape reaches past the floor's edge
  // is measured: none comes within a tile of the other floor.
  const kinds = FO.FOE_IDS.filter((k) => FO.FOES[k] && !FO.FOES[k].fresh); // (`fresh`: the hidden new foes attack only in moods of their own; their shapes are measured in the next test)
  const reachOf = (z, dir) => { // the farthest the shape lies toward the band (world y)
    const far = z.kind === "line" ? Math.max(0, dir * z.dy) * z.len + z.w : z.kind === "ring" ? z.r1 : z.kind === "orb" ? z.r + (z.speed || 0) * (z.life || 0) : z.kind === "cone" ? z.r : z.r;
    return z.y + HIT_UP + dir * far;
  };
  const seen = new Set(), odd = new Set();
  let most = 0;
  for (let n = 0; n < kinds.length; n++) {
    const pool = [kinds[n]]; // (one kind an area, so each is surely there)
    for (const [floor, items] of [[1, {}], [0, {}], [1, { hush_stone: 1 }]]) { // (the Hush stone: a foe keeps to its plain attack, so those are seen too)
      const a = area(40 + n, { foes: pool, items });
      a.hazard = null;
      steps(a, 60);
      const F = a.map.floors[floor], dir = floor === 1 ? -1 : 1, edge = floor === 1 ? F.y0 * T : (F.y0 + F.rows) * T; // (the band begins here)
      const spot = edgeSpots(a, floor)[1];
      put(a, spot.x, spot.y);
      for (let i = 0; i < 360; i++) {
        a.foes.forEach((f, k) => { // each stands a little farther from the band than the creature, in reach, and may attack now
          if (f.act || f.guardian) return;
          const far = i < 180 ? Math.min(40 + k * 6, (FO.FOES[f.kind].reach || 60) * 0.7) : (FO.FOES[f.kind].reach || 60) * 0.8; // (close up, then at the end of its reach: it picks its attack by the distance)
          Object.assign(f, { x: spot.x + (k % 2 ? 10 : -10) * (k + 1) * 0.3, y: spot.y - dir * far, state: "chase", dizzy: 0 });
          if (i % 45 === k * 5) f.nextAt = 0;
        });
        AB.step(a, DT); put(a, spot.x, spot.y); me(a).hp = me(a).max;
        for (const z of a.zones) {
          if (z.seenByTest) continue;
          z.seenByTest = true; seen.add(z.move);
          if (!["circle", "line", "cone", "ring", "orb"].includes(z.kind)) { odd.add(`${z.move}:${z.kind}`); continue; }
          const past = dir * (reachOf(z, dir) - edge); // px into the band
          most = Math.max(most, past);
          assert.ok(past < FL.BAND * T - T, `${z.move} (${z.kind}) reaches ${Math.round(past)} px into a band of ${FL.BAND * T}`);
        }
      }
    }
  }
  const all = new Set(); for (const k of kinds) for (const id of FO.FOES[k].moves) if ((FO.foeMove(id) || {}).power) all.add(id);
  if (process.env.SHOW) console.log("unseen", [...all].filter((id) => !seen.has(id)).join(" "), "most", most);
  assert.ok(seen.size >= all.size - 4, `${seen.size} of ${all.size} different attacks were made`);
  assert.deepEqual([...odd], [], "no common foe has a shape without an end (a row, a hall filling up): those are the guardians', and a guardian fights on floor 1 with the links shut");
  assert.ok(most > 60 && most < FL.BAND * T / 2, `the longest reaches ${Math.round(most)} px into the band: under half of it`);
});

// ---------------------------------------------------------------- part two: the slice built on it

const stairs = (a) => a.floors.links.filter((l) => l.kind === "stairs"), drops = (a) => a.floors.links.filter((l) => l.kind === "drop");
const quiet = (a) => { steps(a, 60); a.hazard = null; a.calm = true; a.foes.length = 0; a.zones.length = 0; return a; }; // (past the first safe moment; no foes, no carts)
const walksTo = (a, from, to, w = WALKERS[0]) => { if (Math.hypot(from.x - to.x, from.y - to.y) < 20) return true; const path = battlemap.findPath(a.map, from, to, w); return !!path && path.length > 0 && Math.hypot(path[path.length - 1].x - to.x, path[path.length - 1].y - to.y) < 20; };
/** Stand on a spot until something happens or `secs` pass: the events. */
const stand = (a, p, secs = 1) => { put(a, p.x, p.y); const ev = []; for (let i = 0; i < Math.round(secs / DT); i++) { ev.push(...AB.step(a, DT)); if (ev.some((e) => e.kind === "floor")) break; } return ev; };
function leap(a, dir) {
  const ev = [];
  AB.input(a, { jump: dir });
  for (let i = 0; i < 120; i++) { ev.push(...AB.step(a, DT)); if (i > 2 && !a.jump) break; }
  return ev;
}

test("it is hidden: a row in PROTOTYPES, not released, quoting the owner and the day; and the area is chosen in one place", () => {
  const row = PROTOTYPES.adv_floors;
  assert.ok(row && ON.adv_floors);
  assert.match(row.name, /the owner, 2026-12-23/);
  assert.match(row.name, /In other maps entirely new floors/);
  assert.deepEqual(Object.keys(FL.FLOOR_AREAS), ["mines", "grotto", "dungeon", "archive"]);
});

test("off (everyone today): Echo mines is one floor; and on, every other area plays the very same", () => {
  const flat = area(5, { floors: false });
  assert.equal(flat.floors, null);
  assert.equal(flat.map.floors, undefined);
  assert.equal(AB.view(flat).adv.floors, undefined);
  assert.equal(AB.floorOf(flat, { x: 10, y: 5000 }), 0);
  assert.equal(AB.stairsFrom(flat, me(flat)), null);
  const play = (floors, id) => {
    const a = area(6, { floors, id });
    const out = [];
    for (let i = 0; i < 300; i++) {
      if (i === 20) AB.input(a, { goTo: { x: me(a).x + 80, y: me(a).y + 30 } });
      if (i % 50 === 10) AB.input(a, { jump: true });
      const ev = AB.step(a, DT), m = me(a);
      out.push([Math.round(m.x * 100), Math.round(m.y * 100), Math.round(m.hp * 100), a.foes.map((f) => Math.round(f.x) + ":" + Math.round(f.y)).join(","), a.zones.length, ev.map((e) => e.kind).join(",")].join("|"));
    }
    return a.map.tiles.join(",") + a.things.map((t) => `${t.kind}:${t.x}:${t.y}`).join(",") + out.join("\n");
  };
  for (const id of ["willow", "ember", "fort"]) assert.equal(play(true, id), play(false, id), id);
});

test("the links: two stairways and two drops every time, each end where the team can walk, the hole with a way round it", () => {
  for (const seed of [1, 2, 3, 4, 5, 6, 7, 8]) {
    const a = area(seed), m = a.map, start = a.inst.starts.me, plan = FL.FLOOR_AREAS.mines;
    assert.equal(stairs(a).length, plan.stairs, `seed ${seed}: stairways`);
    assert.equal(drops(a).length, plan.drops, `seed ${seed}: drops`);
    const low = stairs(a)[0].down;
    for (const l of a.floors.links) {
      assert.equal(FL.floorAt(m, l.up.y), 0);
      assert.equal(FL.floorAt(m, l.down.y), 1);
      assert.ok(stands(a, l.down.x, l.down.y) && walksTo(a, low, l.down), "its lower end is walked to from the other stairs");
      if (l.kind === "stairs") {
        assert.ok(stands(a, l.up.x, l.up.y) && walksTo(a, start, l.up), "its upper end is walked to from the start");
        assert.ok(Math.hypot(l.down.x - l.up.x, l.down.y - FL.below(m, l.up).y) <= 96, "the lower end lies under the upper, or close");
      } else {
        assert.deepEqual(l.down, FL.below(m, l.up), "a drop lands directly below");
        const tx = Math.floor(l.up.x / T), ty = Math.floor(l.up.y / T);
        for (const [hx, hy] of FL.holeTiles(tx, ty)) { assert.equal(m.tiles[hy * m.cols + hx], FL.HOLE); assert.ok(!stands(a, hx * T + 8, hy * T + 8), "nobody stands in the hole"); }
        for (let d = -2; d <= 2; d++) for (const [x, y] of [[tx + d, ty - 2], [tx + d, ty + 2], [tx - 2, ty + d], [tx + 2, ty + d]]) assert.ok(stands(a, x * T + 8, y * T + 8), "open floor all round the hole");
        assert.ok(walksTo(a, start, { x: (tx - 2) * T + 8, y: ty * T + 8 }), "the team can walk to its rim");
      }
    }
    for (const [i, l] of a.floors.links.entries()) for (const o of a.floors.links.slice(i + 1)) assert.ok(Math.hypot(l.up.x - o.up.x, l.up.y - o.up.y) > 100, "links keep apart");
    // what was carried down, and that everything can still be walked to on its own floor
    const down = a.things.filter((t) => floorOf(a, t) === 1);
    assert.equal(down.filter((t) => t.kind === "satchel").length, plan.move.satchels);
    for (const t of down) assert.ok(t.kind === "satchel" || plan.move.chests.includes(t.kind), `a ${t.kind} below`);
    for (const kind of plan.move.chests) for (const t of a.things.filter((x) => x.kind === kind).slice(0, 1)) assert.equal(floorOf(a, t), 1, `the ${kind} is below`);
    for (const t of a.things) if (!t.hidden) {
      assert.ok(walksTo(a, floorOf(a, t) === 0 ? start : low, { x: t.x, y: t.y }) || t.walk === false, `seed ${seed}: the ${t.kind} is walked to on floor ${floorOf(a, t) + 1}`);
      for (const l of a.floors.links) assert.ok(Math.hypot(t.x - (floorOf(a, t) === 0 ? l.up : l.down).x, t.y - (floorOf(a, t) === 0 ? l.up : l.down).y) > 40, "no find lies on a link");
    }
    assert.equal(a.foes.filter((f) => floorOf(a, f) === 1).length, plan.foes, "floor 2's own first foes");
    assert.ok(a.foes.filter((f) => floorOf(a, f) === 0).length >= 6, "floor 1's as ever");
    for (const f of a.foes) if (floorOf(a, f) === 1 && !f.fly) assert.ok(walksTo(a, low, { x: f.x, y: f.y }));
  }
  assert.equal(drops(area(3, { jump: false })).length, 0, "without the jump there are stairs only");
  assert.equal(stairs(area(3, { jump: false })).length, 2);
});

test("stairs: stand on them a moment and the creature is on the other floor; they work both ways, and never bounce it back", () => {
  const a = quiet(area(11)), st = stairs(a)[0];
  assert.equal(floorOf(a, a.park), 0);
  // walking across without stopping does nothing
  put(a, st.up.x, st.up.y); steps(a, 6); put(a, st.up.x + 40, st.up.y);
  assert.equal(floorOf(a, me(a)), 0);
  steps(a, 30);
  const letters = a.run.letters, cards = a.run.cards;
  const ev = stand(a, st.up, 1);
  const go = ev.find((e) => e.kind === "floor");
  assert.ok(go && go.by === "stairs" && go.floor === 1);
  assert.deepEqual({ x: me(a).x, y: me(a).y }, st.down);
  assert.equal(floorOf(a, me(a)), 1);
  assert.equal(floorOf(a, a.park), 1, "the stand-in rival rests on this floor now (the edge arrow never points through the rock)");
  let v = AB.view(a);
  assert.equal(v.adv.floors.at, 1);
  assert.equal(v.adv.floors.n, 2);
  assert.ok(v.adv.floors.fade > 0.8, "the picture starts dark");
  assert.equal(v.adv.floors.links.length, 4);
  // standing where it arrived: nothing; the fade runs out
  assert.ok(!stand(a, st.down, 1.5).some((e) => e.kind === "floor"), "it is not sent straight back");
  assert.equal(AB.view(a).adv.floors.fade, 0);
  assert.deepEqual(AB.stairsFrom(a, me(a)), st.down);
  // a tap on the stairway it stands on is asking for it: back up without the step away (and down again the same way)
  AB.input(a, { goTo: { x: st.down.x + 3, y: st.down.y - 2 } });
  const tapUp = []; for (let i = 0; i < 60 && !tapUp.some((e) => e.kind === "floor"); i++) tapUp.push(...AB.step(a, DT));
  assert.ok(tapUp.some((e) => e.kind === "floor" && e.floor === 0), "a tap on the stairs under it takes it back");
  AB.input(a, { goTo: { x: st.up.x + 80, y: st.up.y } }); // (a tap elsewhere is not)
  put(a, st.up.x, st.up.y);
  AB.input(a, { goTo: null });
  assert.ok(!stand(a, st.up, 1).some((e) => e.kind === "floor"));
  AB.input(a, { goTo: { x: st.up.x, y: st.up.y } });
  const tapDown = []; for (let i = 0; i < 60 && !tapDown.some((e) => e.kind === "floor"); i++) tapDown.push(...AB.step(a, DT));
  assert.ok(tapDown.some((e) => e.kind === "floor" && e.floor === 1));
  // step off, come back: up again
  put(a, st.down.x + 40, st.down.y); steps(a, 4);
  const up = stand(a, st.down, 1).find((e) => e.kind === "floor");
  assert.ok(up && up.floor === 0);
  assert.deepEqual({ x: me(a).x, y: me(a).y }, st.up);
  assert.equal(AB.view(a).adv.floors.at, 0);
  assert.equal(a.run.letters, letters, "changing floors earns nothing");
  assert.equal(a.run.cards, cards);
  // in the air over the stairs: nothing until it has landed and stood
  put(a, st.up.x + 60, st.up.y); steps(a, 20);
  put(a, st.up.x - 30, st.up.y); steps(a, 20);
  AB.input(a, { jump: { x: 1, y: 0 } });
  let mid = false;
  for (let i = 0; i < 8; i++) { const e = AB.step(a, DT); if (a.jump) mid = true; assert.ok(!e.some((x) => x.kind === "floor")); }
  assert.ok(mid);
});

test("a drop: jump into the hole and land right below; the Wisp bottle does not hold the creature up over it; no way back up it", () => {
  for (const items of [{}, { wisp_bottle: 1 }, { thistledown_cloak: 1, skipping_stone: 1 }]) {
    const a = quiet(area(12, { items })), d = drops(a)[0];
    const edge = { x: d.up.x - (FL.HOLE_TILES * T) / 2 - 9, y: d.up.y };
    // walked at, it is a hole: the creature stays on the rim
    put(a, edge.x, edge.y); AB.input(a, { move: { x: 1, y: 0 } }); steps(a, 30); AB.input(a, { move: null });
    assert.equal(floorOf(a, me(a)), 0);
    assert.ok(me(a).x < d.up.x - (FL.HOLE_TILES * T) / 2 + 1, "it does not walk into the hole");
    put(a, edge.x, edge.y); steps(a, 20);
    const ev = leap(a, { x: 1, y: 0 });
    const go = ev.find((e) => e.kind === "floor");
    assert.ok(go && go.by === "drop" && go.floor === 1, `it fell (${Object.keys(items).join("+") || "no items"})`);
    assert.ok(!ev.some((e) => e.kind === "jump-back" || e.kind === "jump-float"));
    assert.deepEqual({ x: me(a).x, y: me(a).y }, d.down);
    assert.equal(a.jump, null);
    assert.ok(!me(a).air);
    // below, at the landing: a jump is a jump, and standing there takes it nowhere
    steps(a, 20);
    assert.ok(!stand(a, d.down, 1).some((e) => e.kind === "floor"));
    assert.ok(!leap(a, { x: 1, y: 0 }).some((e) => e.kind === "floor"));
    assert.equal(floorOf(a, me(a)), 1);
  }
});

test("foes that were after the creature close by follow it down the stairs a moment later; one far off does not, nor a guardian", () => {
  const a = area(13, { foes: ["thornhog"] });
  steps(a, 60); a.hazard = null;
  const st = stairs(a)[0];
  const [near, far] = a.foes;
  a.foes.length = 2;
  put(a, st.up.x + 40, st.up.y);
  Object.assign(near, { x: st.up.x + 90, y: st.up.y + 20, state: "chase", nextAt: 1e9 });
  Object.assign(far, { x: st.up.x + 320, y: st.up.y, state: "chase", nextAt: 1e9 });
  a.calm = true; // (no new waves: the two are the whole test)
  const ev = stand(a, st.up, 1);
  assert.ok(ev.some((e) => e.kind === "floor"));
  assert.ok(near.follow && !far.follow);
  const after = steps(a, Math.round(1.6 / DT), () => { near.nextAt = 1e9; me(a).hp = me(a).max; });
  assert.ok(after.some((e) => e.kind === "floor-foe" && e.foe === near.id), "it came down");
  assert.equal(floorOf(a, near), 1);
  assert.ok(Math.hypot(near.x - st.down.x, near.y - st.down.y) < 70 && near.state === "chase");
  assert.equal(floorOf(a, near.home), 1, "its home is here now: it will not set off for the other floor");
  assert.equal(floorOf(a, far), 0);
  steps(a, 30);
  assert.notEqual(far.state, "chase", "the one left behind gave up");
  // gone back up before it arrives: it stays
  const b = area(13, { foes: ["thornhog"] });
  steps(b, 60); b.hazard = null; b.calm = true; b.foes.length = 1;
  const s2 = stairs(b)[0], f = b.foes[0];
  put(b, s2.up.x + 40, s2.up.y);
  Object.assign(f, { x: s2.up.x + 90, y: s2.up.y + 20, state: "chase", nextAt: 1e9 });
  stand(b, s2.up, 1);
  put(b, s2.down.x + 40, s2.down.y); steps(b, 3); stand(b, s2.down, 0.6);
  assert.equal(floorOf(b, me(b)), 0);
  steps(b, 60, () => { f.nextAt = 1e9; });
  assert.equal(floorOf(b, f), 0);
});

test("attacks on their way are left behind at a change of floor", () => {
  const a = quiet(area(14)), st = stairs(a)[0];
  put(a, st.up.x, st.up.y);
  const z = (more) => ({ id: ++a.seq, kind: "circle", x: st.down.x, y: st.down.y - HIT_UP, r: 40, move: "ink_nip", element: "dusk", foe: 0, t: 0, warn: 3, landed: false, hit: false, look: null, after: null, ...more });
  a.zones.push(z({}), z({ kind: "orb", r: 8, speed: 60, life: 4 }), z({ landed: true }));
  const hp = me(a).hp;
  assert.ok(stand(a, st.up, 1).some((e) => e.kind === "floor"));
  assert.ok(a.zones.every((x) => x.landed), "only what had already landed is still there");
  steps(a, 120);
  assert.equal(me(a).hp, hp);
});

test("while the guardian is up the fog holds the links shut: no stairs, no drop", () => {
  const a = quiet(area(15)), st = stairs(a)[0], d = drops(a)[0];
  a.phase = "guardian";
  const ev = stand(a, st.up, 1.2);
  assert.ok(!ev.some((e) => e.kind === "floor") && ev.some((e) => e.kind === "floor-shut"));
  assert.equal(floorOf(a, me(a)), 0);
  assert.equal(AB.view(a).adv.floors.shut, true);
  put(a, d.up.x - (FL.HOLE_TILES * T) / 2 - 9, d.up.y); steps(a, 20);
  const jumped = leap(a, { x: 1, y: 0 });
  assert.ok(!jumped.some((e) => e.kind === "floor") && jumped.some((e) => e.kind === "jump-back"), "the jump turns back as from any gap");
  assert.equal(floorOf(a, me(a)), 0);
  a.phase = "cleared";
  assert.ok(stand(a, st.up, 1).some((e) => e.kind === "floor"), "open again once it has fallen");
});

test("the Waystone and its guardian are upstairs; waves only come in on the creature's own floor, and only its foes are counted", () => {
  for (const floor of [0, 1]) {
    const a = area(16 + floor);
    steps(a, 60); a.hazard = null;
    assert.equal(floorOf(a, a.things.find((t) => t.kind === "waystone")), 0);
    const st = stairs(a)[0], here = floor === 0 ? st.up : st.down;
    const first = new Set(a.foes);
    // the other floor crowded, this one emptied: waves still come, here
    for (let i = a.foes.length - 1; i >= 0; i--) if (floorOf(a, a.foes[i]) === floor) a.foes.splice(i, 1);
    const other = a.foes[0];
    while (a.foes.length < AB.MAX_FOES + 2) { const c = { ...other, id: ++a.seq, home: { ...other.home } }; a.foes.push(c); first.add(c); }
    put(a, here.x + 50, here.y);
    let came = 0;
    for (let i = 0; i < 60 / DT; i++) {
      AB.step(a, DT); put(a, here.x + 50, here.y); me(a).hp = me(a).max;
      for (const f of a.foes) if (!first.has(f)) { first.add(f); came++; assert.equal(floorOf(a, f), floor, `a ${f.kind} came in on floor ${floorOf(a, f) + 1}, the creature on ${floor + 1}`); }
    }
    assert.ok(came >= 2, `${came} came in on floor ${floor + 1} in a minute`);
  }
});

test("a find on floor 2 is opened as any other", () => {
  const a = quiet(area(17)), st = stairs(a)[0];
  const t = a.things.find((x) => x.kind === "satchel" && floorOf(a, x) === 1);
  assert.ok(t);
  assert.ok(stand(a, st.up, 1).some((e) => e.kind === "floor"));
  a.run.letters = 999;
  put(a, t.x + 14, t.y + 6); steps(a, 10);
  const near = AB.nearThing(a);
  assert.ok(near && near.thing === t.id && near.can, "the creature stands at it and may open it");
  assert.ok(AB.openSeal(a, t.id).ok);
});

test("the new foes' shapes (prototypes adv_foes_new, adv_minibosses) end short of the band too", () => {
  for (const k of FO.FOE_IDS.filter((id) => FO.FOES[id].fresh)) for (const id of FO.FOES[k].moves) {
    const z = FO.foeMove(id).zone, past = z.kind === "line" ? z.len + z.w : z.kind === "ring" ? z.r1 : z.r; // (from the foe itself; one on the creature's own spot reaches its radius)
    assert.ok(["circle", "circles", "line", "cone", "ring"].includes(z.kind), `${id}: ${z.kind}`);
    assert.ok(past < FL.BAND * T - T, `${id} reaches ${past} px, the band is ${FL.BAND * T}`);
  }
});

// ---------------------------------------------------------------- part three: Crystal grotto, Sunken dungeon, The Archive (2026-12-24)

const NEW = ["grotto", "dungeon", "archive"], SEEDS = Array.from({ length: 40 }, (_, i) => i + 1);
const plan = (id) => FL.FLOOR_AREAS[id];
/** Every tile the team can walk to from `p` (four ways, each tile's middle standable), as a set of tile numbers. */
function walkedFrom(a, p) {
  const m = a.map, ok = (i) => a.ground.canStand(m, (i % m.cols) * T + 8, Math.floor(i / m.cols) * T + 8, WALKERS[0]);
  const s = Math.floor(p.y / T) * m.cols + Math.floor(p.x / T), seen = new Set([s]), q = [s];
  for (let k = 0; k < q.length; k++) { const x = q[k] % m.cols; for (const [d, in1] of [[1, x < m.cols - 1], [-1, x > 0], [m.cols, true], [-m.cols, true]]) { const j = q[k] + d; if (in1 && j >= 0 && j < m.tiles.length && !seen.has(j) && ok(j)) { seen.add(j); q.push(j); } } }
  return seen;
}
const tileNo = (a, p) => Math.floor(p.y / T) * a.map.cols + Math.floor(p.x / T);
const whole = (a, p) => [[-7, -5], [7, -5], [-7, 5], [7, 5]].every(([dx, dy]) => stands(a, p.x + dx, p.y + dy)); // (a creature's whole feet)

for (const id of NEW) test(`${id}: on ${SEEDS.length} maps everything can be reached, both ways, and nothing is in a wall`, () => {
  const count = { stairs2: 0, holes: 0, withHole: 0 };
  for (const seed of SEEDS) {
    const a = area(seed, { id }), m = a.map, start = a.inst.starts.me, P = plan(id), say = `${id}, seed ${seed}: `, F = m.floors;
    assert.ok(a.floors.anchor, say + "it has its second floor");
    const st = stairs(a), holes = drops(a), low = a.floors.anchor;
    assert.ok(st.length >= 1 && st.length <= P.stairs, say + "stairs");
    if (st.length === 2) count.stairs2++;
    count.holes += holes.length; if (holes.length) count.withHole++;
    const up = walkedFrom(a, start), down = walkedFrom(a, low), onFloor = (f) => (f === 0 ? up : down);
    // nothing leads across the band, and floor 2 is one place: every spot on it that can be stood on is walked to
    for (const i of up) assert.equal(FL.floorAt(m, Math.floor(i / m.cols) * T), 0);
    for (const i of down) assert.equal(FL.floorAt(m, Math.floor(i / m.cols) * T), 1);
    if (seed <= 12) { // (and the holes cut nobody off upstairs: what could be walked to without them still is, but the hole itself, the jump's fenced plot, and what the new art stands or lies on)
      const flat = area(seed, { id, floors: false }), was = walkedFrom(flat, flat.inst.starts.me);
      const spot = (i) => a.jumpSpots.some((s) => Math.abs(s.x - (i % m.cols) * T - 8) < 60 && Math.abs(s.y - Math.floor(i / m.cols) * T - 8) < 60);
      for (const i of was) assert.ok(up.has(i) || !stands(a, (i % m.cols) * T + 8, Math.floor(i / m.cols) * T + 8) || spot(i), `${say}tile ${i % m.cols}, ${Math.floor(i / m.cols)} was cut off`);
    }
    let all = 0;
    for (let i = F[1].y0 * m.cols; i < m.tiles.length; i++) if (stands(a, (i % m.cols) * T + 8, Math.floor(i / m.cols) * T + 8)) all++;
    assert.ok(down.size >= all * 0.99, `${say}${down.size} of ${all} tiles of floor 2 are walked to`);
    // the stairs: both ends on whole feet, reached, the one under (or over) the other
    for (const l of st) {
      assert.ok(whole(a, l.up) && whole(a, l.down) && up.has(tileNo(a, l.up)) && down.has(tileNo(a, l.down)), say + "a stairway's ends");
      assert.ok(Math.hypot(l.down.x - l.up.x, l.down.y - FL.below(m, l.up).y) <= 96);
    }
    // the holes: on the floor above, a way round them, and a landing right below on open ground one can walk on from
    const hi = P.up ? 1 : 0;
    for (const l of holes) {
      const hole = hi ? l.down : l.up, land = hi ? l.up : l.down, tx = Math.floor(hole.x / T), ty = Math.floor(hole.y / T);
      assert.equal(l.from || 0, hi, say + "a hole is in the upper floor");
      assert.equal(floorOf(a, hole), hi);
      assert.deepEqual(land, hi ? FL.above(m, hole) : FL.below(m, hole), say + "it lands right below");
      assert.ok(whole(a, land) && onFloor(1 - hi).has(tileNo(a, land)), say + "on open ground");
      for (const [x, y] of FL.holeTiles(tx, ty)) assert.equal(m.tiles[y * m.cols + x], FL.HOLE);
      const way = a.things.find((t) => t.kind === "waystone");
      assert.ok(floorOf(a, hole) !== 0 || Math.abs(way.x - hole.x) >= 100 || Math.abs(way.y - hole.y) >= 52, say + "not in the Waystone's slab");
      const ring = FL.ringTiles(tx, ty).map(([x, y]) => stands(a, x * T + 8, y * T + 8));
      assert.ok(ring.filter(Boolean).length >= 8, say + "a rim to jump from");
      assert.equal(ring.filter((on, i) => on && !ring[(i + 1) % ring.length]).length <= 1, true, say + "the floor round it is one stretch: nobody is cut off");
      assert.ok(FL.ringTiles(tx, ty).some(([x, y]) => onFloor(hi).has(y * m.cols + x)), say + "its rim is walked to");
    }
    // the finds: reached, on whole feet, clear of the links; the Waystone on floor 1; only what the plan names went over
    for (const t of a.things) {
      const f = floorOf(a, t);
      assert.notEqual(f, -1);
      if (f === 1) assert.ok((t.kind === "satchel" && !t.in) || P.move.chests.includes(t.kind), `${say}a ${t.kind} on floor 2`);
      if (f === 1 || (!t.hidden && ["satchel", "waystone", "big", "vault", "cart", "shrine", "cloaked"].includes(t.kind))) assert.ok(stands(a, t.x, t.y) && onFloor(f).has(tileNo(a, t)), `${say}the ${t.kind} on floor ${f + 1}`);
      if (f === 1) for (const l of a.floors.links) assert.ok(Math.hypot(t.x - l.down.x, t.y - l.down.y) > 40, say + "no find on a link");
    }
    assert.equal(floorOf(a, a.things.find((t) => t.kind === "waystone")), 0);
    assert.ok(a.things.filter((t) => floorOf(a, t) === 1).length >= 2, say + "two finds at least to go there for");
    const letters = a.drops.filter((d) => d.kind === "letters" && FL.floorAt(m, d.y) === 1);
    assert.ok(letters.length === 1 && letters[0].n === P.letters && down.has(tileNo(a, letters[0])), say + "its loose letters");
    // the foes: on their feet, on a floor
    assert.equal(a.foes.filter((f) => floorOf(a, f) === 1).length, P.foes);
    for (const f of a.foes) { assert.notEqual(FL.floorAt(m, f.y), -1); assert.ok(f.fly || stands(a, f.x, f.y, { type: f.type, species: null }), `${say}a ${f.kind} in a wall`); }
  }
  assert.ok(count.stairs2 >= SEEDS.length * 0.9, `${id}: two stairways on ${count.stairs2} of ${SEEDS.length}`);
  assert.ok(count.withHole >= SEEDS.length * 0.8, `${id}: a hole on ${count.withHole} of ${SEEDS.length}`);
});

for (const id of NEW) test(`${id}: up and down for real: the stairs both ways, every hole jumped into, and what is said`, () => {
  const P = plan(id), hi = P.up ? 1 : 0;
  let fell = 0;
  for (const seed of [2, 3, 5, 8]) {
    const a = quiet(area(seed, { id }));
    for (const st of stairs(a)) {
      put(a, st.up.x + 60, st.up.y); a.floors.cool = null;
      const go = stand(a, st.up, 1).find((e) => e.kind === "floor");
      assert.ok(go && go.floor === 1 && go.say === P.there);
      assert.deepEqual({ x: me(a).x, y: me(a).y }, st.down);
      if (st === stairs(a)[0]) assert.equal(go.way, P.up ? "below" : "above", "it says which floor the Waystone is on");
      const v = AB.view(a).adv.floors;
      assert.equal(v.at, 1); assert.equal(v.name, P.name); assert.equal(!!v.up, !!P.up); assert.equal(v.art, P.art);
      assert.equal(FL.linkLook(st, 0, v.up), P.up ? "stairs_up" : "stairs_down");
      assert.equal(FL.linkLook(st, 1, v.up), P.up ? "stairs_down" : "stairs_up");
      a.floors.cool = null;
      const back = stand(a, st.down, 1).find((e) => e.kind === "floor");
      assert.ok(back && back.floor === 0 && back.say === P.back && !back.way);
      assert.deepEqual({ x: me(a).x, y: me(a).y }, st.up);
    }
    for (const d of drops(a)) {
      const hole = hi ? d.down : d.up, land = hi ? d.up : d.down;
      for (const dir of [{ x: 1, y: 0 }, { x: -1, y: 0 }, { x: 0, y: 1 }, { x: 0, y: -1 }]) { // (from each side one can stand on)
        const edge = { x: hole.x - dir.x * 33, y: hole.y - dir.y * 33 };
        if (!whole(a, edge)) continue;
        put(a, edge.x, edge.y); a.floors.at = hi; a.floors.cool = null; steps(a, 20);
        const go = leap(a, dir).find((e) => e.kind === "floor");
        assert.ok(go && go.by === "drop" && go.floor === 1 - hi, `${id}, seed ${seed}: it fell`);
        assert.deepEqual({ x: me(a).x, y: me(a).y }, land);
        fell++;
      }
    }
  }
  assert.ok(fell >= 6, `${fell} falls`);
});

test("each second floor is a place of its own: a lake that glows, a hall under water, a gallery the ink can't reach", () => {
  const share = (a, f, ids) => { const F = a.map.floors[f]; let n = 0; for (let i = F.y0 * a.map.cols; i < (F.y0 + F.rows) * a.map.cols; i++) if (ids.includes(a.map.advTiles[i])) n++; return n / (F.rows * a.map.cols); };
  for (const seed of [1, 2, 3, 4, 5, 6]) {
    const g = area(seed, { id: "grotto" });
    assert.ok(share(g, 1, ["glow_moss"]) > 0.08 && share(g, 1, ["glow_moss"]) > 1.5 * share(g, 0, ["glow_moss"]), "more light below than above");
    assert.ok(share(g, 1, ["deep_water"]) > 0.1);
    const d = area(seed, { id: "dungeon" });
    assert.ok(share(d, 1, ["flooded_floor"]) > 0.3 && share(d, 1, ["dungeon_wall"]) < share(d, 0, ["dungeon_wall"]), "wide and wet, not cells and corridors");
    for (const id of ["dungeon", "archive"]) { // (their hazard is on floor 1 only: every gate and shelf there, and the ink's sweep no longer than that floor)
      const a = area(seed, { id }), H = a.hazard, foot = a.map.floors[0].rows * T;
      for (const x of [...((H.parts.gates || {}).list || []), ...((H.parts.shelves || {}).faces || [])]) assert.ok(x.y < foot);
      if (H.parts.ink) assert.equal(H.parts.ink.H, foot);
      const st = stairs(a)[0];
      put(a, st.down.x + 40, st.down.y); steps(a, 1);
      assert.equal(AB.view(a).adv.hazard, null, "and nothing of it is drawn upstairs");
      put(a, st.up.x, st.up.y); steps(a, 1);
      assert.ok(AB.view(a).adv.hazard);
    }
  }
  // the lake is lit all round and on its island, whatever else is dark
  const g = area(5, { id: "grotto" }), h0 = g.floors.plan.lay.heart, isle = { x: h0.x, y: h0.y + g.map.floors[1].y0 * T };
  assert.ok(HZ.lightAt(g.hazard, isle.x, isle.y) > 0.9);
  assert.ok(g.hazard.lights.filter((l) => FL.floorAt(g.map, l.y) === 1 && l.r >= 60).length >= 15);
  // an ink wave right across the hall: whoever is in the gallery is neither slowed nor told
  const a = quiet(area(4, { id: "archive" })), st = stairs(a)[0];
  a.calm = true;
  const b = area(4, { id: "archive" });
  a.hazard = b.hazard; a.hazard.parts.ink.next = 0;
  let told = 0;
  for (let i = 0; i < 30 * 30; i++) { put(a, st.down.x + 40, st.down.y); told += AB.step(a, DT).filter((e) => e.kind === "hazard").length; assert.ok(!(me(a).slow > 0)); }
  assert.equal(told, 0);
});

test("the ways' pictures by level: names, places and sizes; and the stairs are shown without the jump too", () => {
  assert.equal(FL.linkArt("stairs_down"), "adventure/things/stairs_down.png");
  assert.equal(FL.linkArt("hole_shut", plan("dungeon").art), "adventure/things/dungeon_hole_shut.png");
  assert.equal(FL.linkArt("hole_light", plan("archive").art), "adventure/things/archive_hole_light.png");
  assert.equal(plan("mines").art, undefined);
  assert.equal(plan("grotto").art, undefined, "the caves share one set");
  assert.deepEqual(Object.keys(FL.LINK_ART), ["stairs_down", "stairs_up", "stairs_shut", "hole", "hole_shut", "hole_light"]);
  for (const id of ["mines", ...NEW]) {
    const a = area(3, { id, jump: false });
    assert.equal(drops(a).length, 0, "without the jump there are stairs only");
    assert.ok(stairs(a).length >= 1);
    assert.equal(AB.view(a).adv.floors.links.length, a.floors.links.length, "they can be seen");
  }
});

test("a fight in each new second floor: a minute of it, foes all round, and nobody leaves their floor, stands in a wall or strikes through one", () => {
  for (const id of NEW) for (const seed of [6, 9]) {
    const a = area(seed, { id, roles: true }), st = stairs(a)[0];
    put(a, st.down.x, st.down.y); a.floors.cool = { x: st.down.x, y: st.down.y };
    let hits = 0;
    for (let i = 0; i < 60 / DT; i++) {
      const m = me(a); m.hp = m.max;
      if (i % 90 === 0) { const f = a.foes.find((x) => floorOf(a, x) === 1 && !x.leave); if (f) AB.input(a, { goTo: { x: f.x, y: f.y } }); a.floors.cool = { x: st.down.x, y: st.down.y }; }
      if (i % 20 === 0) AB.input(a, { attack: m.moves[0] });
      hits += AB.step(a, DT).filter((e) => e.kind === "hit" && e.target === "me").length;
      if (floorOf(a, m) !== 1) { put(a, st.down.x + 30, st.down.y); continue; } // (walked onto a stairway in the fight: back)
      for (const f of a.foes) { assert.notEqual(FL.floorAt(a.map, f.y), -1, `${id}: a ${f.kind} in the band`); if (floorOf(a, f) === 0) assert.ok(!f.act || !a.zones.some((z) => z.foe === f.id && floorOf(a, z) === 1), "no attack from the other floor"); }
    }
    assert.ok(hits > 0, `${id}: there was a fight`);
  }
});

// ---------------------------------------------------------------- part four: the deep halls' own grounds, and ink that blocks the way (2026-12-24)
const adv = (a, i) => a.map.advTiles[i];
const at = (a, i) => ({ x: (i % a.map.cols) * T + 8, y: Math.floor(i / a.map.cols) * T + 8 });
const PLACED = ["satchel", "waystone", "big", "vault", "cart", "shrine", "cloaked", "desk", "portal", "grate", "altar", "crack_jar"];

test("the Archive's ink blocks the way, and on both floors every find, way, door, start and boss spot can still be reached", () => {
  let pools = 0, boards = 0, maps = 0, noRoom = 0;
  for (let seed = 1; seed <= 120; seed++) for (const jump of seed % 3 ? [true] : [true, false]) {
    const a = area(seed, { id: "archive", jump }), m = a.map, say = `seed ${seed}${jump ? "" : ", no jump"}: `;
    const up = walkedFrom(a, a.inst.starts.me), down = walkedFrom(a, a.floors.anchor), all = [up, down];
    maps++;
    let here = 0;
    for (let i = 0; i < m.tiles.length; i++) {
      if (adv(a, i) !== "ink_pool") continue;
      here++;
      assert.equal(m.tiles[i], "ink_pool", say + "drawn as itself");
      const p = at(a, i);
      assert.ok(!stands(a, p.x, p.y, { type: "dusk", species: null }), say + "nobody walks in it, an Inkling neither");
      if (!m.propTiles[i]) assert.ok(stands(a, p.x, p.y, { type: "tide", species: null }), say + "but whoever crosses deep water");
    }
    pools += here ? 1 : 0;
    for (let i = 0; i < m.floors[0].rows * m.cols; i++) { // floor 1: ink shuts nothing off. Any floor not walked to is shut off by walls, props or the jump's plot, not by ink
      const p = at(a, i);
      if (up.has(i) || !stands(a, p.x, p.y) || m.propTiles[i]) continue;
      for (const d of [1, -1, m.cols, -m.cols]) if (m.tiles[i + d] === "ink_pool") {
        const plot = a.jumpSpots.some((s) => Math.abs(s.x - p.x) < 60 && Math.abs(s.y - p.y) < 60);
        assert.ok(plot, `${say}tile ${i % m.cols}, ${Math.floor(i / m.cols)} lies behind ink`);
      }
    }
    for (const t of a.things) {
      if (t.hidden || !PLACED.includes(t.kind)) continue;
      const near = [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1], [2, 0], [-2, 0], [0, 2], [0, -2]].some(([dx, dy]) => all[floorOf(a, t)].has(tileNo(a, { x: t.x + dx * T, y: t.y + dy * T })));
      assert.ok(near, `${say}the ${t.kind} at ${Math.round(t.x)}, ${Math.round(t.y)}`);
    }
    for (const l of a.floors.links) { assert.ok(l.kind === "drop" ? up.has(tileNo(a, l.up)) : up.has(tileNo(a, l.up)) && down.has(tileNo(a, l.down)), say + "the ways between the floors"); }
    for (const f of a.foes) assert.ok(f.fly || stands(a, f.x, f.y, { type: f.type, species: null }), say + "a foe in the ink");
    for (const d of a.drops) assert.ok(all[floorOf(a, d)].has(tileNo(a, d)) || a.jumpSpots.some((s) => Math.hypot(s.x - d.x, s.y - d.y) < 60), say + "a find in the ink");
    // the boss comes beside the Waystone on open floor (advbattle.js wakeGuardian), and the doors to go on by rise near it, all of them walked to
    const way = a.things.find((t) => t.kind === "waystone"), boss = a.ground.safeSpotNear(m, way.x + 60, way.y - 30, { type: "dusk", species: null }, { from: { x: way.x, y: way.y } });
    assert.ok(boss && up.has(tileNo(a, boss)), say + "the boss's spot");
    const doors = SD.doorSpots({ count: 3, cols: m.cols, rows: m.rows, tile: T, stand: (x, y) => stands(a, x, y), starts: [way, boss, way], near: boss, things: a.things, avoid: way });
    if (!doors) noRoom++; else assert.ok(doors.length === 3 && doors.every((d) => up.has(tileNo(a, d))), say + "the doors");
    const flat = area(seed, { id: "archive", jump, floors: false }).map; // (where ink was laid once, and boards run through it now)
    for (let i = 0; i < m.floors[0].rows * m.cols; i++) if (flat.advTiles[i] === "ink_pool" && adv(a, i) === "ink_boards") boards++;
  }
  assert.ok(pools > maps * 0.6, `ink on ${pools} of ${maps} maps`);
  assert.ok(noRoom <= maps * 0.03, `no room for three doors near the boss on ${noRoom} of ${maps}: the door screen shows instead, as on 2 in 120 maps without floors`);
  assert.ok(boards > 0, "some of it had to be bridged");
});

test("the switch off: the Archive's ink is waded through as today, and none of the new art shows, whatever was made before", () => {
  area(1, { id: "archive" }); area(1, { id: "dungeon" }); // (with the switch on: the new grounds are known from here on)
  for (const id of ["archive", "dungeon"]) for (const seed of [1, 2, 3, 4]) {
    const m = area(seed, { id, floors: false }).map;
    for (let i = 0; i < m.tiles.length; i++) {
      const g = AR.GROUND[m.tiles[i]];
      assert.ok(!g || !g.soon, `${id}, seed ${seed}: ${m.tiles[i]}`);
      if (m.advTiles[i] === "ink_pool" && m.tiles[i] !== "fence") assert.ok(m.tiles[i] === "mud" && battlemap.TERRAIN.mud.walk);
    }
    assert.ok(m.props.every((p) => !AR.AREA_PROPS[p.id]) && m.decals.every((d) => !AR.AREA_DECALS[d.id]));
    assert.equal(m.lowBase, undefined);
  }
});

test("each floor lies on its own ground: no square of the other shows at a pool's corner", () => {
  for (const [id, first, second] of [["dungeon", "stone_floor", "dungeon_lower_floor"], ["archive", null, "ink_boards"]]) for (const seed of [1, 2, 3]) {
    const m = area(seed, { id }).map, F = m.floors;
    for (let f = 0; f < 2; f++) for (let cy = F[f].y0; cy <= F[f].y0 + F[f].rows; cy++) for (let cx = 0; cx <= m.cols; cx++) {
      const ids = battlemap.drawCorners(m, cx, cy).map((l) => l.terrain);
      assert.ok(!(first && ids.includes(f ? first : second)) && !(id === "archive" && ids.includes("stone_floor")), `${id}, seed ${seed}: ${ids} on floor ${f + 1}`);
      assert.ok(!ids.includes("shallows"), "one kind of water");
    }
    assert.ok(m.advTiles.includes(second) && m.tiles.includes(second));
  }
  for (const g of Object.values(AR.GROUND)) if (g.soon) for (const f of ["", "_fill", ...(g.anim ? ["_anim", "_fill_anim"] : [])]) assert.ok(existsSync(new URL(`../../web/game-art/battle/terrain/${g.id}${f}.png`, import.meta.url)), g.id + f);
  for (const p of Object.values(AR.AREA_PROPS)) if (p.soon) assert.ok(existsSync(new URL(`../../web/game-art/battle/terrain/prop_${p.id}.png`, import.meta.url)), p.id);
  for (const d of Object.values(AR.AREA_DECALS)) if (d.soon) assert.ok(existsSync(new URL(`../../web/game-art/battle/terrain/decal_${d.id}.png`, import.meta.url)), d.id);
  for (const [name, art] of [["stairs_down", ""], ["hole", ""], ["hole_light", "dungeon_"], ["stairs_shut", "archive_"], ["hole_shut", "archive_"]]) assert.ok(existsSync(new URL("../../web/game-art/" + FL.linkArt(name, art), import.meta.url)));
});
