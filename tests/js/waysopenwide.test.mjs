// Every way out takes one in across its whole drawn width and a little beside it, by stick, keys and tap (Chris, 2026-12-30).
import { test } from "node:test";
import assert from "node:assert/strict";
import * as AB from "../../web/js/game/advbattle.js";
import * as A from "../../web/js/game/adventure.js";
import * as ST from "../../web/js/game/bossplace-stair.js";
import { EXITS } from "../../web/js/game/bossplace-exits.js";
import { fighters, wildTeam } from "../../web/js/game/battle.js";
import { rng } from "../../web/js/game/genome.js";
import { walkIn } from "./helpers-places.mjs";

const T = 16, DT = 1 / 30, ask = () => ({ uid: "u", prompt: "p", sentence: "", options: ["a", "b", "c", "d"], answer: 0, reverse: false });
const ROOMS = { geode: "grotto", lamp: "storm", court: "wells", yard: "fort", names: "dungeon", marsh: "mistmere", wood: "willow" };
const make = (area, seed, o) => AB.newArea({ area, team: fighters(null, wildTeam(rng(seed), 3)), cards: 400, ask, rand: rng(seed), seed, auto: false, roads: () => [{ area: "market" }, { area: "shore" }],
  run: { v: 1, seed, level: 1, area, seen: [area], cleared: 0, minutes: 0, letters: 50, items: {}, kills: 0, opened: 0 }, places: true, bossesNew: true, bossIdeas: true, jump: true, high: true, crew: true, levelArt: true, ...o });
let clock = 1e6;
/** The room with its way out open. `species`: who one plays. */
function opened(id, species) {
  const a = make(ROOMS[id], 4, { [EXITS[id].on]: true }), m = a.inst.mine[a.inst.me], w = a.things.find((t) => t.kind === "waystone"); if (species) m.species = species; a.foes = []; Object.assign(m, { x: w.x, y: w.y + 26 });
  a.seal = { thing: w.id, kind: "waystone", letters: 0, ...A.newSeal(1, 0) }; AB.sealAnswer(a, {}, (clock += 9000)); a.seal = null; walkIn(a); for (let k = 0; k < 600 && a.place.state !== "arena"; k++) AB.step(a, DT);
  const ev = [], fin = a.finish, boss = () => a.foes.find((f) => f.id === a.guardian && !f.leave); a.finish = false; for (let k = 0; k < 5 && boss(); k++) AB.hurtFoe(a, boss(), boss().max * 90, ev, { self: k > 0 }); a.finish = fin; for (const f of a.inst.mine) { f.hp = f.max; f.fainted = false; }
  for (let t = 0; t < ST.RISES.quiet + ST.timesOf(id).ends + 0.3; t += DT) AB.step(a, DT); assert.equal(a.place.stair.st, "up"); return { a, m, s: a.place.stair };
}
const out = (a, secs = 9) => { for (let t = 0; t < secs && a.place.state === "won"; t += DT) AB.step(a, DT); return a.place.state !== "won"; };
/** Eight places to come from: [px beside its middle, as a share of the width that takes one in, px before its foot, the stick]. */
const FROM = [[-0.97, 20, 0, -1], [-0.6, 40, 0, -1], [0, 40, 0, -1], [0.6, 40, 0, -1], [0.97, 20, 0, -1], [-1.4, 40, 0.7071, -0.7071], [1.4, 40, -0.7071, -0.7071], [0.8, 12, 0.5, -0.8660]];
for (const id of Object.keys(ROOMS)) for (const species of [null, "treasure_golem"]) test(`${id}, ${species || "a small one"}: in from eight places by stick or keys, and by tap`, () => {
  for (const [k, [u, dy, x, y]] of FROM.entries()) for (const how of ["stick", "tap"]) {
    const { a, m, s } = opened(id, species), W = ST.mouthHalf(s); a.foes = []; Object.assign(m, { x: s.x + u * W, y: s.y + dy }); assert.ok(a.ground.canStand(a.map, m.x, m.y, m), `${id} ${k}: open floor before it`);
    AB.input(a, how === "tap" ? { goTo: { x: s.x + (k % 3 - 1) * (W - 2), y: s.top - 10 } } : { move: { x, y } }); let last = m.x, most = 0;
    const done = (() => { for (let t = 0; t < 9 && a.place.state === "won"; t += DT) { AB.step(a, DT); most = Math.max(most, Math.abs(m.x - last)); last = m.x; } return a.place.state !== "won"; })();
    assert.ok(done, `${id} ${k} ${how}: got stuck at ${Math.round(m.x - s.x)}, ${Math.round(s.y - m.y)}`); assert.ok(most < 12, `${id} ${k} ${how}: led, never thrown (${most})`);
  }
});
for (const id of Object.keys(ROOMS)) test(`${id}: walking along before it, or standing, one is left alone; nothing solid stands before it`, () => {
  const { a, m, s } = opened(id), neck = EXITS[s.look].room && EXITS[s.look].room.neck, W = ST.mouthHalf(s) - (neck ? 12 : 0); a.foes = []; // (in a passage: between its two walls)
  for (const dir of [1, -1]) { Object.assign(m, { x: s.x - dir * (W + 4), y: s.y + 12 }); AB.input(a, { move: { x: dir, y: 0 } }); const y = m.y; let secs = 0; for (; secs < 4 && dir * (m.x - s.x) < W - 6; secs += DT) AB.step(a, DT); assert.equal(a.place.state, "won"); assert.ok(m.y - y > -1 && m.y - y < 3, `never drawn in: ${dir} ${m.x - s.x} ${m.y - y}`); assert.ok(secs < 4, `past it on the other side (${Math.round(m.x - s.x)})`); }
  AB.input(a, { move: { x: 0, y: 0 } }); for (let t = 0; t < 0.6; t += DT) AB.step(a, DT); Object.assign(m, { x: s.x + W - 6, y: s.y + 10 }); const x = m.x; for (let t = 0; t < 0.5; t += DT) AB.step(a, DT); assert.ok(Math.abs(m.x - x) < 0.01, `moved ${m.x - x}`);
  for (let dx = -W; dx <= W; dx += 8) for (let dy = 6; dy <= 40; dy += 8) assert.ok(a.ground.canStand(a.map, s.x + dx, s.y + dy, m), `${id}: something at ${dx}, ${dy}`);
});
test("a stick that hardly points up, or one beyond the edge, isn't led", () => {
  const s = { look: "names", x: 500, y: 300, top: 120, n: 12 }, W = ST.mouthHalf(s), m = { x: 500 + W - 2, y: 310 };
  assert.ok(ST.takenIn(s, m, { x: 0, y: -1 }, DT) < 0); assert.equal(ST.takenIn(s, m, { x: 0.95, y: -0.3 }, DT), 0); assert.equal(ST.takenIn(s, { ...m, x: 500 + W + 2 }, { x: 0, y: -1 }, DT), 0); assert.equal(ST.takenIn(s, { ...m, y: 340 }, { x: 0, y: -1 }, DT), 0); assert.equal(ST.takenIn(s, m, null, DT), 0);
});
