// The sea opens a path to the Tide leviathan's island (prototype tide_walk; bossplace-tide.js, bossplaces.js walksOut).
import { test } from "node:test";
import assert from "node:assert/strict";
import { AB, ON, OFF, make, newStart, leaveAndBack } from "./helpers-advresume.mjs";
import { walkIn } from "./helpers-places.mjs";
import * as PL from "../../web/js/game/bossplaces.js";
import * as SEA from "../../web/js/game/bossplace-tide.js";
import { reachable } from "../../web/js/game/advsealed.js";
import { wetAt } from "../../web/js/game/advboss-tide.js";

const DT = 1 / 30, T = 16, W = { type: "grove", species: null }, ROADS = () => [{ area: "mistmere", label: { title: "moon" } }];
let clock = 1e6;
const me = (a) => a.inst.mine[a.inst.me], way = (a) => a.things.find((t) => t.kind === "waystone"), G = (a) => a.map.advTiles || a.map.tiles;
const open = (seed, how = ON) => { const start = newStart("shore", seed), w = make(start, how, { roads: ROADS }); return { ...w, start }; };
function ring(a) {
  const w = way(a); a.foes = []; a.points = -1e9; Object.assign(me(a), { x: w.x, y: w.y + 18, vx: 0, vy: 0 }); assert.ok(AB.openSeal(a, w.id).ok);
  for (let k = 0; k < 40 && a.seal; k++) { AB.sealAnswer(a, { remembered: true }, (clock += 9000)); if (a.seal && a.seal.got >= a.seal.need) AB.closeSeal(a); }
}
const run = (a, s, ev = []) => { for (let t = 0; t < s; t += DT) { a.foes = a.foes.filter((f) => f.id === a.guardian); ev.push(...AB.step(a, DT)); } return ev; };
const opened = (a, ev = []) => { ring(a); for (let k = 0; k < 400 && !(a.place.state === "open" && a.place.ready); k++) ev.push(...AB.step(a, DT)); assert.ok(a.place.ready); return ev; };
const land = (a) => ({ x: a.place.arena.land.x, y: a.place.arena.land.y + a.place.ya * T });

test("on every shore the bell stands before a sea that goes on to the island, and nothing tall hides the one who rings it", () => {
  for (let i = 1; i <= 40; i++) {
    const { a } = open(7919 * i), p = a.place, w = way(a); assert.ok(p && p.walks && p.joined, `${i}`);
    assert.ok(!a.map.props.some((q) => /palm/.test(q.id) && Math.abs(q.x * T - w.x) < 48 && q.y * T > w.y - 8 && q.y * T < w.y + 100), `${i}: no palm before the bell`);
  }
});

test("three tolls, then the path is ground from the bell to the island, bright in its middle; no button, no sign; one stays as long as one likes", () => {
  for (const seed of [7919, 15838, 118785]) {
    const { a } = open(seed), hour = a.inst.time, ev = opened(a), kinds = ev.map((e) => e.kind), p = a.place;
    assert.equal(kinds.filter((k) => k === "place-toll").length, 3); assert.equal(kinds.filter((k) => k === "place-ready").length, 1);
    assert.ok(p.sea.ends > 3.4 && p.sea.ends < 5.2, `${p.sea.ends}`); assert.ok(a.inst.time - hour >= 0);
    const r = reachable(a.map.cols, a.map.rows, T, (x, y) => a.ground.canStand(a.map, x, y, W), me(a)), l = land(a);
    assert.equal(r[Math.floor(l.y / T) * a.map.cols + Math.floor(l.x / T)], 1, "walked to");
    for (const i of p.path) if (SEA.onLine(p.line, p.sea, { x: (i % a.map.cols) * T + 8, y: Math.floor(i / a.map.cols) * T + 8 }).off < 24) assert.equal(G(a)[i], "sand");
    for (const s of [0.1, 0.4, 0.7]) { Object.assign(me(a), SEA.pointAt(p.line, p.sea, p.sea.shore * s)); { const near = AB.view(a).adv.near; assert.ok(!near || (s < 0.2 && near.kind === "enter"), "its button only at the bell"); } run(a, 1); assert.equal(p.state, "open"); assert.equal(p.shuts, null); }
  }
});

test("walked by oneself: the sea closes behind, faster than one walks back, and he rises where one stands", () => {
  for (const [seed, back] of [[7919, false], [15838, true], [118785, true]]) {
    const { a } = open(seed); opened(a); const p = a.place, ev = [], isle = { ...a.place.arena.isle, y: a.place.arena.isle.y + p.ya * T };
    Object.assign(me(a), SEA.pointAt(p.line, p.sea, p.sea.shore - 130)); AB.input(a, { goTo: land(a) });
    let last = null, jump = 0, turned = false;
    for (let k = 0; k < 600 && p.state === "open"; k++) {
      const m = me(a); if (last) jump = Math.max(jump, Math.hypot(m.x - last.x, m.y - last.y)); last = { x: m.x, y: m.y };
      if (back && p.shuts != null && !turned) { turned = true; AB.input(a, { goTo: { ...p.line[0] } }); }
      ev.push(...AB.step(a, DT));
    }
    assert.equal(p.state, "enter", `${seed}`); assert.ok(ev.some((e) => e.kind === "place-shuts")); assert.ok(jump < 16, `${seed}: carried, not thrown (${jump})`);
    assert.ok(SEA.outOf(isle, me(a)) <= 1); for (const i of p.path) assert.ok(!/sand/.test(G(a)[i]), "the sea is back");
    const at = { x: me(a).x, y: me(a).y }; ev.push(...run(a, 1.3)); assert.equal(p.state, "arena"); assert.ok(a.foes.some((f) => f.id === a.guardian));
    assert.ok(Math.hypot(me(a).x - at.x, me(a).y - at.y) < 30, "no jump to another place"); assert.ok(ev.some((e) => e.kind === "place-fight"));
    const s = a.foes.find((f) => f.id === a.guardian).adv; if (s && s.isle) assert.ok(!wetAt(a, s, me(a).x, me(a).y));
  }
});

test("a press skips the scene, also the first time; with less movement the path is simply there", () => {
  const { a } = open(15838); ring(a); run(a, 0.5); assert.ok(!a.place.ready); assert.ok(PL.skip(a)); run(a, 0.1); assert.ok(a.place.ready && a.place.ebbed);
  const b = open(15838).a; b.stillPicture = true; ring(b); run(b, 1.1); assert.ok(b.place.ready && b.place.ebbed);
});

test("left in the middle of the scene, on the path, and as the sea closes: back there, the way open, and on to the fight", () => {
  for (const when of ["scene", "path", "closing"]) {
    const w = open(15838); ring(w.a);
    if (when === "scene") run(w.a, 1.2); else { opened2(w.a); Object.assign(me(w.a), SEA.pointAt(w.a.place.line, w.a.place.sea, w.a.place.sea.shore * 0.5)); run(w.a, 0.3); }
    if (when === "closing") { Object.assign(me(w.a), SEA.pointAt(w.a.place.line, w.a.place.sea, w.a.place.sea.shore - 40)); run(w.a, 0.15); assert.ok(w.a.place.shuts != null); }
    const at = { ...me(w.a) }, b = leaveAndBack(w, w.start, ON, { roads: ROADS }).a, p = b.place;
    assert.equal(p.state, "open", when); assert.ok(p.ready && p.ebbed && p.walks, when); assert.ok(Math.hypot(me(b).x - at.x, me(b).y - at.y) < 40, when);
    run(b, 0.2); Object.assign(me(b), land(b)); for (let k = 0; k < 300 && p.state !== "arena"; k++) AB.step(b, DT); assert.equal(p.state, "arena", when);
  }
});
const opened2 = (a) => { for (let k = 0; k < 400 && !a.place.ready; k++) AB.step(a, DT); };

test("a run put back afresh stands before the bell with the sea open, or in the fight; and off, all is as it was", () => {
  const a = open(15838).a; assert.ok(AB.toBoss(a, { door: true })); assert.ok(a.place.state === "open" && a.place.ready);
  const b = open(15838).a; assert.ok(AB.toBoss(b, {})); assert.equal(b.place.state, "arena");
  const off = open(15838, { ...ON, tideWalk: false }).a; assert.ok(!off.place.walks); ring(off); walkIn(off); assert.equal(off.place.state, "enter"); assert.ok(off.place.t < 1);
  assert.ok(!open(15838, { ...ON, isle: false }).a.place.walks); assert.ok(!open(15838, OFF).a.place);
});

test("a run saved on a shore with its sea to the north keeps that shore and yesterday's way in, with everything where it was", async () => {
  const { keeper } = await import("../../web/js/game/advkeep.js"), A = await import("../../web/js/game/adventure.js"), RS = await import("../../web/js/game/advresume.js"), { TEAM, player, dump, differ } = await import("./helpers-advresume.mjs");
  const north = (a) => { const g = G(a), c = a.map.cols; let up = 0, low = 0; for (let i = 0; i < c * 70; i++) if (g[i] === "deep_water") { if (i < c * 35) up++; else low++; } return up > low; };
  const before = { ...ON, tideWalk: false };
  for (const [seed, armed] of [[7919, false], [31676, true], [55433, false]]) {
    const start = newStart("shore", seed), w = make(start, before, { roads: ROADS }), a = w.a; assert.ok(north(a), `${seed}: a north shore`);
    if (armed) { ring(a); run(a, 2.5); assert.equal(a.place.state, "open"); } else player(seed, { tough: true, rich: true })(a, 25);
    const chest = a.things.find((t) => t.kind === "satchel"); if (chest) chest.open = true;
    const how = Object.keys(before).filter((k) => before[k] === true), saved = A.cleanRun(JSON.parse(JSON.stringify(RS.midRun(a, w.base, { start, how, team: ["1", "2", "3"] })))), up = me(a).air && me(a).air.jump && me(a).air.from, at = up ? { x: up.x, y: up.y } : { x: me(a).x, y: me(a).y }; // (saved in the middle of a jump: put back where it took off)
    const runs = JSON.parse(JSON.stringify(saved)), K = keeper({ run: runs, team: ["1", "2", "3"], game: () => ({ advRun: runs }), saveGame: () => {} });
    const b = K.make({ area: "shore", team: TEAM, cards: 300, seed: A.areaSeed(saved), level: saved.level, roads: ROADS, ...ON }); // (today's app: every switch on)
    assert.ok(K.resumed !== false); assert.ok(!b.tideWalk && !b.place.walks && north(b), `${seed}: the same shore`);
    assert.deepEqual(G(b), G(a)); assert.ok(Math.hypot(me(b).x - at.x, me(b).y - at.y) < 40, `${seed}: where one stood`);
    if (chest) { const c = b.things.find((t) => t.id === chest.id); assert.ok(c && c.open && Math.hypot(c.x - chest.x, c.y - chest.y) < 1); }
    if (b.world) assert.deepEqual(JSON.stringify(b.world.seen), JSON.stringify(a.world.seen));
    if (armed) { b.foes = []; PL.stepIn(b, []); for (let k = 0; k < 300 && b.place.state !== "arena"; k++) AB.step(b, DT); assert.equal(b.place.state, "arena"); }
  }
});

test("raids and every other battle make the shore they always made: the same on an older app", async () => {
  const { generateMap } = await import("../../web/js/game/battlemap.js"), RL = await import("../../web/js/game/raidlive.js"); let flipped = 0;
  for (let s = 1; s <= 8; s++) { const p = generateMap(s, { theme: "shore" }), q = generateMap(s, { theme: "shore", sea: "south" }); if (JSON.stringify(p.tiles) !== JSON.stringify(q.tiles)) flipped++; }
  assert.ok(flipped > 0, "only the one who asks gets the sea in the south"); assert.equal(RL.raidMap.length, 1); assert.deepEqual(RL.raidMap(5).tiles, generateMap(5).tiles);
});
