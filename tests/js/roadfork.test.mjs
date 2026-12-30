// The fork in the road (prototype road_fork): after a guardian one wagon waits, and the next road is chosen on it.
import test from "node:test";
import assert from "node:assert/strict";
import * as AB from "../../web/js/game/advbattle.js";
import * as A from "../../web/js/game/adventure.js";
import * as AR from "../../web/js/game/advareas.js";
import * as RF from "../../web/js/game/roadfork-run.js";
import { FORK, SIDES } from "../../web/js/game/roadfork.js";
import { chestsFor } from "../../web/js/game/advchests.js";
import { generateMap } from "../../web/js/game/battlemap.js";
import { fighters, wildTeam } from "../../web/js/game/battle.js";
import { rng } from "../../web/js/game/genome.js";
import { ON, make, newStart } from "./helpers-advresume.mjs";

const DT = 1 / 30, PLACES = Object.keys(AR.AREAS);
const plain = () => { const g = generateMap(11, { theme: "meadow", cols: 50, rows: 40 }), n = g.tiles.length; return { ...g, tiles: Array(n).fill("grass"), under: Array(n).fill(null), advTiles: Array(n).fill("grass"), propTiles: Array(n).fill(null), props: [], advProps: [], decals: [], ornaments: [], hazards: [] }; };
const at = (roads, still = false) => AB.newArea({ area: "willow", team: fighters(null, wildTeam(rng(6), 3)), cards: 20, seed: 5, level: 1, run: A.newRun({ first: "willow" }), map: plain(), cardMode: true, fork: { roads, labels: [], still } });
const run = (a, s, also = () => {}) => { const ev = []; for (let k = 0; k < s / DT && !a.over; k++) { ev.push(...AB.step(a, DT)); also(ev); } return ev; };

test("every place has a road of its own, wide and clear all the way up", () => {
  for (const id of PLACES) assert.ok(SIDES[id], `${id} has its look`);
  for (const id of [...PLACES, "fog", "sealed"]) for (let n = 1; n <= 4; n++) {
    const roads = Array.from({ length: n }, (_, i) => (i ? { area: PLACES[(i * 5) % PLACES.length] } : id === "fog" ? { area: "ember", fogged: true } : id === "sealed" ? { area: "market", sealed: true, cards: 1 } : { area: id }));
    const a = at(roads), f = a.fork; assert.equal(f.ways.length, n);
    for (const w of f.ways) for (let k = 0; k <= 0.9; k += 0.05) { const p = RF.along(w, k), i = Math.floor(p.y / 16) * a.map.cols + Math.floor(p.x / 16); if (p.y < 8 * 16) continue; assert.ok(!a.map.propTiles[i], `${id} ${n}: nothing stands on the road`); assert.ok(!/water|lava|pool/.test(a.map.advTiles[i]), `${id} ${n}: ${a.map.advTiles[i]}`); }
    for (const g of a.map.tiles) assert.ok(g && a.ground.TERRAIN[g], `ground ${g}`);
  }
});
test("the wagon rolls up, waits for as long as one likes, and a picked road ends the choice with that road", () => {
  const a = at([{ area: "ember" }, { area: "storm" }]); assert.equal(a.fork.st, "rolls"); assert.equal(RF.pickRoad(a, 7), false);
  run(a, 2.5); assert.equal(a.fork.st, "asks"); run(a, 60); assert.equal(a.fork.st, "asks"); assert.equal(a.run.minutes, 0); assert.equal(a.foes.length, 0);
  assert.ok(RF.pickRoad(a, 1)); assert.equal(RF.pickRoad(a, 0), false); run(a, 3); assert.ok(a.over); assert.equal(a.forkTaken.area, "storm"); assert.equal(RF.covered(a.fork), 1);
});
test("a tap skips the ride; a tap on a road takes it; a tap below the parting takes none", () => {
  const a = at([{ area: "ember" }, { area: "storm" }]); AB.input(a, { goTo: { x: a.fork.stop.x, y: a.fork.stop.y } }); AB.step(a, DT); assert.equal(a.fork.st, "asks"); assert.equal(a.fork.pick, null);
  AB.input(a, { goTo: RF.along(a.fork.ways[0], 0.6) }); assert.equal(a.fork.pick, 0); assert.equal(a.fork.st, "takes");
});
test("a sealed road: its cards open at the door; shut before that, the wagon rolls back; answered, it goes through", () => {
  const a = at([{ area: "ember" }, { area: "market", sealed: true, cards: 2 }, { area: "storm" }]); run(a, 2.5); RF.pickRoad(a, 1);
  const ev = run(a, 1.4), id = ev.find((e) => e.kind === "fork-seal").thing; assert.ok(AB.openSeal(a, id).ok); assert.equal(a.seal.need, 2); run(a, 1); assert.equal(a.fork.st, "seal");
  AB.closeSeal(a); run(a, 2); assert.equal(a.fork.st, "asks"); assert.ok(RF.pickRoad(a, 1)); run(a, 1.4); a.awayUntil = 0; assert.ok(AB.openSeal(a, id).ok);
  let now = 1e6; for (let k = 0; k < 5 && !a.things[0].open; k++) AB.sealAnswer(a, { remembered: true }, (now += 9000));
  if (a.seal) AB.closeSeal(a); run(a, 4); assert.ok(a.over); assert.equal(a.forkTaken.area, "market"); assert.ok(a.forkTaken.sealed);
});
test("with less movement it stands there at once", () => { const a = at([{ area: "ember" }], true); AB.step(a, DT); assert.equal(a.fork.st, "asks"); assert.equal(a.fork.moves, false); });
test("the fogged road keeps its word: a harder guardian and one more big chest, that area only", () => {
  const r = A.newRun({ first: "willow" }); r.stage = "doors"; r.choice = { doors: [{ area: "ember", fogged: true }], sealed: null };
  A.enterArea(r, "ember", { fogged: true }); assert.equal(r.choice, undefined); assert.equal(A.cleanRun(r).fogged, true);
  const more = (f) => chestsFor({ area: "ember", rand: () => 0.99, run: { fogged: f } }).filter((c) => c.kind === "big").length; assert.equal(more(true) - more(false), 1);
  A.areaDone(r, { won: true, hp: [1], items: {}, beaten: {} }); assert.equal(r.fogged, undefined);
  const hp = (fogged) => { const s = newStart("ember", 7919); if (fogged) s.fogged = true; const a = make(s, { ...ON, places: false }).a, w = a.things.find((t) => t.kind === "waystone"); if (a.world) a.world.seen = true; a.foes = []; a.seal = { thing: w.id, kind: "waystone", letters: 0, ...A.newSeal(1, 0) }; AB.sealAnswer(a, {}); a.seal = null; const g = a.foes.find((f) => f.id === a.guardian); assert.ok(g); return g.max; };
  const x = hp(false), y = hp(true); assert.ok(Math.abs(y / x - 1.25) < 0.02, `${y} / ${x}`);
});
test("the roads of a fork are kept in the save, and nonsense in it is not", () => {
  const r = A.newRun({ first: "willow" }); r.stage = "doors"; r.choice = { doors: [{ area: "ember", fogged: true, x: 1 }, { area: "storm" }], sealed: { area: "market", cards: 1 } };
  const c = A.cleanRun(JSON.parse(JSON.stringify(r))); assert.deepEqual(c.choice, { doors: [{ area: "ember", fogged: true }, { area: "storm" }], sealed: { area: "market", cards: 1 } });
  assert.equal(AR.doorOf(c.choice.doors[0]).chests, AR.DOORS.chests + 1);
  for (const bad of [5, {}, { doors: [{ area: "nowhere" }] }, { doors: [{ area: "constructor" }] }]) assert.equal(A.cleanRun({ ...r, choice: bad }).choice, undefined);
  assert.equal(A.cleanRun({ ...r, stage: "area" }).choice, undefined);
});
test("the ways fit the window from side to side", () => { for (const n of [1, 2, 3, 4]) for (const w of FORK.ways[n]) for (const [x] of w) assert.ok(x >= 2.8 && x <= 22.2); });
