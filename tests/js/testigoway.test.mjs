// El Testigo goes through the canyon wall, and one follows him (prototype walk_in_ways, bossplace-breach.js).
import test from "node:test";
import assert from "node:assert/strict";
import * as AB from "../../web/js/game/advbattle.js";
import * as PL from "../../web/js/game/bossplaces.js";
import * as BR from "../../web/js/game/bossplace-breach.js";
import { WITNESS_DRAWN } from "../../web/js/game/advboss-witness.js";
import { ON, make, newStart } from "./helpers-advresume.mjs";

const DT = 1 / 30, T = 16, me = (a) => a.inst.mine[a.inst.me];
const wells = (seed = 5, how = {}) => make(newStart("wells", seed), { ...ON, ...how }).a;
function opened(a, { till = () => a.place.ready } = {}) {
  a.foes = []; a.points = -1e9; if (a.world) a.world.seen = true; const w = a.things.find((t) => t.kind === "waystone"), m = me(a); m.x = w.x; m.y = w.y + 30;
  const ev = []; AB.openSeal(a, w.id); for (let k = 0, now = 1e6; k < 40 && a.seal; k++) { AB.sealAnswer(a, { remembered: true }, (now += 9000)); if (a.seal && a.seal.got >= a.seal.need) AB.closeSeal(a); }
  for (let k = 0; k < 400 && !till(); k++) { a.foes = []; ev.push(...AB.step(a, DT)); } return ev;
}
const walk = (a, to, s) => { AB.input(a, { goTo: to }); for (let k = 0; k < s / DT && a.place.state === "open"; k++) { a.foes = []; AB.step(a, DT); } };

test("the cleft is bigger than he is, on both sides of the court and on every seed", () => {
  const def = WITNESS_DRAWN, feet = Object.values(def.limbs), high = def.lift + def.stack.reduce((s, b) => s + b.h, 0);
  assert.equal(BR.SIZE.up, high); assert.ok(BR.SIZE.w >= 2 * Math.max(...feet.map((l) => Math.abs(l.home[0]))) + 32); assert.ok((BR.CLEFT.to - BR.CLEFT.from + 1) * T >= BR.SIZE.h);
  assert.ok(BR.CLEFT.foot - BR.SIZE.up >= BR.CLEFT.from * T && BR.CLEFT.foot + BR.SIZE.down <= (BR.CLEFT.to + 1) * T, "he stands inside it from top to toe");
  const sides = new Set(); for (let seed = 1; seed <= 24; seed++) { const a = wells(seed); assert.ok(a.place && a.place.breach, `seed ${seed}`); sides.add(a.place.breach.side); } assert.equal(sides.size, 2);
});
test("he goes through at his full size, then there is ground; the arrow and the small map know it", () => {
  for (const seed of [5, 6]) {
    const a = wells(seed), b = a.place.breach, cols = a.map.cols, at = ([x, y]) => a.map.advTiles[y * cols + x], tiles = BR.cleftTiles(b); assert.ok(tiles.every((q) => /wall/.test(at(q))));
    const ev = opened(a), k = ev.findIndex((e) => e.kind === "place-breach"), g = ev.findIndex((e) => e.kind === "terrain-change"); assert.ok(g >= 0 && k > g && ev[k + 1].kind === "terrain-change", "the ground first, then the rock breaks"); assert.ok(tiles.every((q) => at(q) === "red_earth")); assert.equal(ev.filter((e) => e.kind === "place-breach").length, 1);
    const p = AB.view(a).adv.place; assert.deepEqual(p.arrow, { x: a.place.mouth.x, y: a.place.mouth.y }); assert.equal(Math.sign(p.mouth.x - b.edge), b.side);
    assert.ok(a.ground.findPath, "paths"); const m = me(a), way = a.ground.findPath(a.map, { x: m.x, y: m.y }, { x: p.mouth.x, y: p.mouth.y }, { type: m.type, species: m.species }); assert.ok(way && way.length, "one can walk there");
  }
});
test("walking past it, even close along the wall, takes nobody in; walking into its dark does", () => {
  const a = wells(5); opened(a); const b = a.place.breach, m = me(a); m.x = b.edge - b.side * 20; m.y = 31 * T;
  walk(a, { x: m.x, y: 19.6 * T }, 5); assert.equal(a.place.state, "open"); walk(a, { x: b.edge + b.side * 24, y: 24 * T }, 4); assert.equal(a.place.state, "open", "two steps in one still looks");
  walk(a, { x: a.place.mouth.x + b.side * 10, y: 25 * T }, 6); assert.notEqual(a.place.state, "open"); for (let k = 0; k < 300 && a.place.state !== "arena"; k++) AB.step(a, DT); assert.equal(a.place.state, "arena"); assert.ok(a.foes.some((f) => f.id === a.guardian));
});
test("a press skips it; with less movement it is simply there", () => {
  const a = wells(6); opened(a, { till: () => a.place.o > 0.5 }); assert.ok(!a.place.ready); assert.ok(PL.skip(a)); AB.step(a, DT); AB.step(a, DT); assert.ok(a.place.ready && a.place.broken);
  const c = wells(6); c.stillPicture = true; opened(c, { till: () => c.place.o > 0.7 }); assert.ok(c.place.ready && c.place.broken);
});
test("off: he walks round the temple as before", () => { const a = wells(5, { walkIn: false }); assert.ok(!a.place.breach); opened(a); assert.ok(a.place.ready); assert.equal(a.place.mouth.hw, 15); });
