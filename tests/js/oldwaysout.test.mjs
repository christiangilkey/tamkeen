// Where a boss's room has a drawn way out in its back wall, nothing of its old way out is left: no thing that stands there, no
// gate or door beside it, no movement or picture of the old one while one goes. (Seen in a film, 2026-12-30: the lamp's side spout.)
import { test } from "node:test";
import assert from "node:assert/strict";
import * as AB from "../../web/js/game/advbattle.js";
import * as A from "../../web/js/game/adventure.js";
import * as BM from "../../web/js/game/battlemap.js";
import * as SG from "../../web/js/game/softground.js";
import * as ST from "../../web/js/game/bossplace-stair.js";
import { EXITS } from "../../web/js/game/bossplace-exits.js";
import { fighters, wildTeam } from "../../web/js/game/battle.js";
import { rng } from "../../web/js/game/genome.js";
import { walkIn } from "./helpers-places.mjs";

const DT = 1 / 30, ask = () => ({ uid: "u", prompt: "p", sentence: "", options: ["a", "b", "c", "d"], answer: 0, reverse: false });
const ROOMS = { geode: "grotto", lamp: "storm", court: "wells", yard: "fort", names: "dungeon", marsh: "mistmere", wood: "willow" }, FLOOR = { lamp: "lamp_plate", geode: "geode_floor", court: "court_calm", yard: "yard_plate" };
const make = (area, seed, o) => AB.newArea({ area, team: fighters(null, wildTeam(rng(seed), 3)), cards: 400, ask, rand: rng(seed), seed, auto: false, roads: () => [{ area: "market" }, { area: "shore" }],
  run: { v: 1, seed, level: 1, area, seen: [area], cleared: 0, minutes: 0, letters: 50, items: {}, kills: 0, opened: 0 }, places: true, bossesNew: true, bossIdeas: true, jump: true, high: true, crew: true, levelArt: true, ...o });
let clock = 1e6;
const step = (a, s, see = () => {}) => { for (let t = 0; t < s && !a.over; t += DT) { AB.step(a, DT); see(); } };

test("every hall is looked at here", () => { for (const [id, x] of Object.entries(EXITS)) if (x.shape && x.shape.there) assert.ok(ROOMS[id], `${id}: add its area`); });
for (const [id, area] of Object.entries(ROOMS)) test(`${id}: nothing of the old way out is left, from the door in to the road`, () => {
  const a = make(area, 4, { [EXITS[id].on]: true }), room = a.place.arena, m = a.inst.mine[a.inst.me];
  assert.ok(room.hall, "the wall is there"); assert.ok(!(room.gate || []).length, "no old gate"); assert.ok(!room.courtDoor, "no old door");
  const w = a.things.find((t) => t.kind === "waystone"); a.foes = []; Object.assign(m, { x: w.x, y: w.y + 26 }); a.seal = { thing: w.id, kind: "waystone", letters: 0, ...A.newSeal(1, 0) }; AB.sealAnswer(a, {}, (clock += 9000)); a.seal = null;
  const clean = () => { const p = AB.view(a).adv.place; assert.ok(!(p.climb && p.climb.into), "it moves nobody"); assert.ok(!a.things.some((t) => t.kind === "way_out" && t.look !== EXITS[id].mark), "and stands nowhere"); };
  walkIn(a); for (let k = 0; k < 600 && a.place.state !== "arena"; k++) { AB.step(a, DT); clean(); } assert.equal(a.place.state, "arena");
  const ev = [], fin = a.finish, boss = () => a.foes.find((f) => f.id === a.guardian && !f.leave); a.finish = false; for (let k = 0; k < 5 && boss(); k++) AB.hurtFoe(a, boss(), boss().max * 90, ev, { self: k > 0 }); a.finish = fin; for (const f of a.inst.mine) { f.hp = f.max; f.fainted = false; }
  step(a, ST.RISES.quiet + ST.timesOf(id).ends + 0.3, clean); const s = a.place.stair; assert.equal(s.st, "up"); Object.assign(m, { x: s.x, y: s.y + 24 }); step(a, 0.2, clean);
  AB.input(a, { goTo: { x: s.x, y: s.top - 30 } }); step(a, 14, clean); assert.equal(a.place.state, "road");
});
test("the rooms' own floors are really laid, not today's tiles", () => {
  for (const [id, area] of Object.entries(ROOMS)) { if (!FLOOR[id]) { assert.ok(EXITS[id].art.hall.ground, `${id}: its floor is one picture`); continue; } const a = make(area, 4, { [EXITS[id].on]: true }), h = a.place.arena.hall, plan = SG.softPlan(a.map, BM, true), y = Math.floor(h.y / 16) + a.place.ya, row = [];
    for (let q = y + 4; q < y + 12; q++) for (let x = Math.floor(h.x / 16) - 6; x < h.x / 16 + 6; x++) row.push(plan.ids[plan.low[q * a.map.cols + x]] || "tiles");
    assert.ok(row.filter((g) => g === FLOOR[id]).length > row.length * 0.8, `${id}: ${[...new Set(row)]}`); }
});
