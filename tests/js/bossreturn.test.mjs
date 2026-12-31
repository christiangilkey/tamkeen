// Leaving during a boss (prototype adv_resume; the owner, 2026-12-29: "If I leave during a boss and I come back, it should open
// up at the boss. Like at the beginning of the boss"), and going into a boss's place only by stepping in (adv_boss_places; the
// same day: "you fall into it even if you're not standing over it, which shouldn't be the case").
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { AB, RS, A, AREAS, ON, TEAM, make, newStart } from "./helpers-advresume.mjs";
import { walkIn } from "./helpers-places.mjs";
import * as PL from "../../web/js/game/bossplaces.js";
import { HALL_LOOK } from "../../web/js/game/bossplace-stair.js";
import * as SD from "../../web/js/game/advsealed.js";
import { FOES, GUARDIANS } from "../../web/js/game/advfoes.js";
import { MINIBOSSES } from "../../web/js/game/advminiboss.js";

const store = new Map();
globalThis.localStorage = { getItem: (k) => (store.has(k) ? store.get(k) : null), setItem: (k, v) => store.set(k, String(v)), removeItem: (k) => store.delete(k) };
const KEEP = await import("../../web/js/game/advkeep.js");
const waits = (a) => !!a.place && a.place.state === "open" && !!a.place.ready && (a.place.walks || PL.openNow(a)); // (open, and waiting for the player)
const json = (v) => JSON.parse(JSON.stringify(v)), DT = 1 / 30, W = { type: "grove", species: null };
const BOSSES = AREAS.filter((id) => !["market", "steps"].includes(id)), STEP_IN = ["grotto", "shore", "ember", "dungeon", "fort", "willow", "mines", "archive", "wells", "pass"], CAUGHT = ["storm", "mistmere"];
const me = (a) => a.inst.mine[a.inst.me], way = (a) => a.things.find((t) => t.kind === "waystone"), boss = (a) => a.foes.find((f) => f.id === a.guardian && !f.leave);
/** The stone figure of Cíbola walks off: whoever follows it stands where it went. */
const follow = (a) => { const p = a.place; if (p && p.guide) Object.assign(me(a), p.breach ? { x: p.breach.edge - p.breach.side * 24, y: p.mouth.y, vx: 0, vy: 0 } : { x: p.mouth.x, y: p.mouth.y + 40, vx: 0, vy: 0 }); };
const run = (a, s, out = []) => { for (let t = 0; t < s - 1e-9; t += DT) out.push(...AB.step(a, DT)); return out; };
let clock = Date.now() + 1e5;
/** A device: its game, and a run on it, played through advkeep.js as adventure-ui.js does. */
function device(game, { seeds = [1, 2, 3], version = "1.0.0", how = ON, from = null } = {}) {
  const d = { game, said: [] };
  d.open = (r) => {
    d.run = r;
    d.keep = KEEP.keeper({ run: r, team: seeds, game: () => d.game, saveGame: () => {}, version: () => version, gone: () => d.said.push("gone"), again: (at) => d.said.push(at || "start") });
    d.a = d.keep.make({ area: r.area, team: json(TEAM), cards: 300, seed: from ?? A.areaSeed(r), level: r.level, run: json(r), sealed: null, roads: () => [{ area: "willow", label: null }], ...how });
    return d;
  };
  d.goOn = () => d.open(KEEP.runToGoOn(d.game));
  return d;
}
const begin = (area, seed = 77, o = {}) => { store.clear(); return device({ advRun: A.endedRun() }, o).open(newStart(area, seed, { letters: 60 })); };
/** The cards at the boss's way in, answered from right before it. */
function wake(a, { x = 0, y = 18 } = {}) {
  const w = way(a); a.foes = a.foes.filter((f) => FOES[f.kind].mini); a.points = -1e9;
  Object.assign(me(a), { x: w.x + x, y: w.y + y, vx: 0, vy: 0 });
  assert.ok(AB.openSeal(a, w.id).ok, a.area);
  for (let k = 0; k < 40 && a.seal; k++) { AB.sealAnswer(a, { remembered: true }, (clock += 9000)); if (a.seal && a.seal.got >= a.seal.need) AB.closeSeal(a); }
}
const tick = (d, s) => { for (let t = 0; t < s; t += DT) { d.keep.heard(AB.step(d.a, DT)); d.keep.tick(); } };
function toFight(d) { wake(d.a); if (d.a.place) { walkIn(d.a); for (let k = 0; k < 400 && d.a.place.state !== "arena"; k++) tick(d, DT); } tick(d, 0.1); assert.ok(boss(d.a), d.a.area); }
const share = (a) => a.inst.mine.map((f) => (f.fainted ? 0 : f.hp / f.max));
/** Half a fight: he is hurt, so is the team, letters come and an item is spent. */
function halfWay(d) { const a = d.a, g = boss(a); g.hp = g.max * 0.4; a.inst.mine.forEach((f, i) => { f.hp = f.max * (0.3 + 0.1 * i); }); a.inst.mine[1].fainted = true; a.inst.mine[1].hp = 0; a.run.letters += 33; a.run.items.skipping_stone = 2; a.wellKnown = 4; a.inst.answers.right += 3; tick(d, 0.5); }
function atTheStart(b, was, area) {
  const g = boss(b);
  assert.equal(b.phase, "guardian", area); assert.equal(g.kind, was.kind, area); assert.equal(g.hp, g.max, `${area}: whole`);
  if (b.place) assert.equal(b.place.state, "arena", area);
  share(b).forEach((s, i) => assert.ok(Math.abs(s - was.hp[i]) < 0.02, `${area}: health ${s}, was ${was.hp[i]}`));
  assert.equal(b.run.letters, was.letters, area); assert.deepEqual(b.run.items, was.items, area);
  const hp = me(b).hp; run(b, RS.QUIET_S + 0.6); assert.equal(me(b).hp, hp, `${area}: a quiet moment`);
}

test("every boss: left in the middle of the fight, back at its beginning, however often; the cards answered still count", () => {
  for (const area of BOSSES) {
    const d = begin(area); d.a.inst.mine[0].hp = d.a.inst.mine[0].max * 0.62;
    toFight(d); const a = d.a, was = { kind: boss(a).kind, hp: share(a), letters: a.run.letters, items: { ...a.run.items } };
    halfWay(d); d.keep.stop();
    const mid = d.game.advRun.mid; assert.ok(mid.fight && GUARDIANS[mid.fight.boss], area); assert.equal(d.game.advRun.letters, was.letters);
    let e = d;
    for (let k = 0; k < 3; k++) { e = device(json(e.game)).goOn(); assert.deepEqual(e.said, [], area); assert.equal(e.a.wellKnown, 4); assert.equal(e.a.inst.answers.right, 3); if (k < 2) { halfWay(e); e.a.wellKnown = 4; e.a.inst.answers.right = 3; e.keep.stop(); } }
    atTheStart(e.a, was, area);
  }
});
test("the page thrown away: the device's own last copy is the fight's beginning too", () => {
  for (const area of ["shore", "archive"]) {
    const d = begin(area); toFight(d); const was = { kind: boss(d.a).kind, hp: share(d.a), letters: d.a.run.letters, items: { ...d.a.run.items } };
    const synced = json(d.game); halfWay(d); d.keep.save({ here: true });
    atTheStart(device(synced).goOn().a, was, area);
  }
});
test("an app update, a made-up start, another team: made afresh, and still at the boss", () => {
  for (const area of BOSSES) for (const how of ["map", "seed", "team"]) {
    const d = begin(area, 91, how === "seed" ? { from: 6 } : {}); toFight(d);
    const was = { kind: boss(d.a).kind, hp: share(d.a), letters: d.a.run.letters, items: { ...d.a.run.items } };
    halfWay(d); d.keep.stop(); store.clear();
    const g = json(d.game); if (how === "map") g.advRun.mid.print = "1.1";
    const e = device(g, how === "team" ? { seeds: [1, 2, 9] } : {}).goOn();
    assert.deepEqual(e.said, ["boss"], `${area}, ${how}`);
    atTheStart(e.a, was, `${area}, ${how}`);
    assert.ok(e.game.advRun.mid.fight, "and kept so from now on");
  }
});
test("called but not met: back beside the open way in, on the same map and on one made afresh", () => {
  for (const area of STEP_IN) for (const afresh of [false, true]) {
    const d = begin(area, 91); wake(d.a, { x: 0, y: 22 }); for (let k = 0; k < 300 && !waits(d.a); k++) { Object.assign(me(d.a), { x: way(d.a).x - 0, y: way(d.a).y + 66 }); tick(d, DT); }
    follow(d.a); tick(d, 0.5); d.keep.stop(); store.clear();
    const g = json(d.game); assert.equal(g.advRun.mid.door, d.a.place.boss, area); assert.ok(!g.advRun.mid.fight);
    if (afresh) g.advRun.mid.print = "1.1";
    const e = device(g).goOn(), p = e.a.place;
    assert.deepEqual(e.said, afresh ? ["boss"] : [], area); assert.equal(p.state, "open", area); assert.ok(waits(e.a), area);
    if (p.lake) assert.ok(p.lake.rows.flat().every((i) => (e.a.map.advTiles || e.a.map.tiles)[i] === "cooled_crust"), "the bridge lies over the lava");
    const by = (p.lake && p.lake.big) || p.steps ? way(e.a) : p.mouth; assert.ok(Math.hypot(me(e.a).x - by.x, me(e.a).y - by.y) < 140, `${area}: beside it`); // (the volcano, the sunken gate: at the foot, the opening is high above)
    run(e.a, 4); assert.equal(p.state, "open", `${area}: it waits`);
  }
});
test("a boss beaten, then an update: on to the roads, not to the start of the area", () => {
  const d = begin("grotto", 77, { how: { ...ON, finish: false } }); toFight(d); const ev = []; for (let k = 0; k < 6 && d.a.phase !== "cleared"; k++) AB.hurtFoe(d.a, boss(d.a) || d.a.foes[0], 1e7, ev, { self: k > 0 });
  assert.equal(d.a.phase, "cleared"); d.keep.stop(); store.clear(); const g = json(d.game); g.advRun.mid.print = "1.1";
  const e = device(g, { how: { ...ON, finish: false } }).goOn(); assert.deepEqual(e.said, ["won"]); run(e.a, 1.5); assert.ok(e.a.over && AB.result(e.a).won);
});
test("every mini boss: back at the beginning of its fight, and what is won meanwhile is never lost", () => {
  let n = 0;
  for (const m of Object.values(MINIBOSSES)) {
    if (!AREAS.includes(m.area)) continue;
    const d = begin(m.area, 5), f = d.a.foes.find((o) => o.kind === m.id); if (!f) continue; n++;
    const p = d.a.ground.safeSpotNear(d.a.map, f.x + 40, f.y + 20, W); Object.assign(me(d.a), { x: p.x, y: p.y }); tick(d, 0.3);
    const on = AB.fightOn(d.a); assert.equal(on && on.mini, m.id, m.id); const hp = share(d.a);
    f.hp = f.max * 0.5; me(d.a).hp *= 0.5; tick(d, 0.2); d.keep.save(); assert.equal(d.game.advRun.mid.fight.mini, m.id);
    let e = device(json(d.game)).goOn(), q = e.a.foes.find((o) => o.kind === m.id);
    assert.equal(q.hp, q.max, m.id); share(e.a).forEach((s, i) => assert.ok(Math.abs(s - hp[i]) < 0.02, m.id));
    d.a.run.letters += 7; d.keep.heard([{ kind: "satchel" }]); d.keep.save(); assert.equal(d.game.advRun.letters, d.a.run.letters, "a chest opened meanwhile is kept");
    const g = json(d.game); g.advRun.mid.print = "1.1"; store.clear(); e = device(g).goOn(); q = e.a.foes.find((o) => o.kind === m.id);
    assert.deepEqual(e.said, ["boss"], m.id); assert.ok(Math.hypot(q.x - me(e.a).x, q.y - me(e.a).y) < 200, `${m.id}: right before it`);
  }
  assert.ok(n >= 6, `${n}`);
});
test("what the Battle screen says of it", () => {
  const src = readFileSync(new URL("../../web/js/game/advresume-ui.js", import.meta.url), "utf8");
  assert.match(src, /At the boss: \{0\}/); assert.match(src, /door \? t\(door\.open\)/);
});

// ---------- stepping in ----------
const hallLook = (a) => (a.place.arena.hall ? HALL_LOOK : 0); // (with the wall that is the way out in his room, the entrance shows it, shut, before the fight)
const dist0 = (a) => Math.round(Math.hypot(me(a).x - way(a).x, me(a).y - way(a).y));
const OLD = { ...ON, walkIn: false, tideWalk: false }; // (with the button at the opening, and the shore's old way down: walked into without it, walkinways.test.mjs and tidewalk.test.mjs)
const open = (area, seed, from, how = OLD) => { const a = make(newStart(area, seed), how).a; if (!a.place) return null; wake(a, from); for (let k = 0; k < 200 && !a.place.ready; k++) AB.step(a, DT); follow(a); return a; };
test("nobody is taken in without stepping in: the way in opens and waits, for as long as it takes", () => {
  for (const area of STEP_IN) for (const seed of [3, 8]) {
    const a = open(area, seed, { x: 0, y: 40 }); assert.equal(a.place.state, "open", area);
    if (area === "grotto") { assert.ok(!a.place.broke, "someone stands where it breaks: it only cracks"); Object.assign(me(a), { x: a.place.mouth.x + 52, y: a.place.mouth.y }); }
    const at = { x: me(a).x, y: me(a).y }; run(a, 12);
    assert.equal(a.place.state, "open", area); assert.ok(PL.openNow(a)); assert.ok(Math.hypot(me(a).x - at.x, me(a).y - at.y) < 3, `${area}: left where it stands ${seed} ${JSON.stringify([at, me(a).x, me(a).y])}`);
    a.things = a.things.filter((t) => t.kind === "waystone"); // (somebody else may stand nearer)
    assert.equal(AB.view(a).adv.near && AB.view(a).adv.near.kind, "enter", `${area}: its button, ${JSON.stringify(AB.view(a).adv.near)} ${dist0(a)}`);
  }
  for (const area of CAUGHT) { const a = make(newStart(area, 3), { ...ON, grand: false }).a; wake(a); run(a, 0.4); assert.equal(a.place.state, "enter", `${area}: he comes for you`); }
});
test("the hole takes who stands over it: whoever stays on the cracks falls, whoever steps off doesn't", () => {
  const a = open("grotto", 4, { x: 0, y: 32 }); assert.ok(a.place.ready && !a.place.broke);
  run(a, PL.GRACE - 0.3); assert.equal(a.place.state, "open"); run(a, 0.5); assert.equal(a.place.state, "enter");
  const b = open("grotto", 4, { x: 0, y: 18 }), z = b.place.mouth;
  Object.assign(me(b), { x: z.x + 40, y: z.y }); run(b, 5); assert.equal(b.place.state, "open");
  Object.assign(me(b), { x: z.x + z.r + 3, y: z.y }); run(b, 1); assert.equal(b.place.state, "open", "at its edge is not in it");
  Object.assign(me(b), { x: z.x + z.r - 4, y: z.y }); run(b, 2 * DT); assert.equal(b.place.state, "enter");
  run(b, 3 + hallLook(b)); assert.equal(b.place.state, "arena");
});
test("in by the stick, by a tap on the opening and by the button; a tap elsewhere goes round it", () => {
  for (const area of STEP_IN) for (const seed of [2, 5, 9]) {
    for (const by of ["stick", "tap", "button", "stick, no button", "tap, no button"]) {
      if (area === "shore" && by.endsWith("no button")) continue; // (there one walks over the bare sea bed: tidewalk.test.mjs)
      const a = open(area, seed, { x: 0, y: 22 }, by.endsWith("no button") ? ON : OLD), z = a.place.mouth; assert.ok(z, area); a.things = a.things.filter((t) => t.kind === "waystone");
      const s = a.ground.safeSpotNear(a.map, z.x, (z.y2 || z.y) + (area === "shore" && a.place.line[1].y > a.place.line[0].y ? -40 : 44), W, { from: { x: way(a).x, y: way(a).y + 22 } }); Object.assign(me(a), area === "shore" ? { x: z.x, y: z.to.y > 0 ? z.y1 - 6 : z.y2 + 6 } : a.place.lake && a.place.lake.big ? { x: way(a).x, y: way(a).y + 20 } : { x: s.x, y: s.y }, { vx: 0, vy: 0 }); // (the volcano: from before its bridge)
      run(a, 0.2); if (a.place.state === "open" && !a.place.broke && area === "grotto") run(a, 0.2);
      for (let k = 0; k < 400 && a.place.state === "open"; k++) {
        const d = Math.hypot(z.x - me(a).x, z.y - me(a).y) || 1;
        if (by.startsWith("stick")) AB.input(a, { move: { x: (z.x - me(a).x) / d, y: (z.y - me(a).y) / d } }); else if (by.startsWith("tap")) { if (k === 0) AB.input(a, { goTo: { x: z.x, y: z.y } }); } else if (PL.openNow(a)) { const near = AB.nearThing(a); assert.ok(near && near.kind === "enter", `${area} ${seed}: a button beside it, ${JSON.stringify([near, me(a).x - z.x, me(a).y - z.y, a.place.broke, a.place.ready, dist0(a)])}`); AB.usePlaceThing(a, near.thing); }
        AB.step(a, DT);
      }
      assert.equal(a.place.state, "enter", `${area} ${seed}: in by ${by}`); AB.input(a, { move: null }); run(a, 3.2 + hallLook(a)); assert.equal(a.place.state, "arena", `${area} ${by}`);
    }
  }
  let round = 0;
  for (let seed = 1; seed <= 12; seed++) {
    const a = open("grotto", seed, { x: 0, y: 18 }), z = a.place.mouth, stand = (q) => a.ground.canStand(a.map, q.x, q.y, W), from = { x: z.x - 46, y: z.y + 4 }, to = { x: z.x + 50, y: z.y + 6 };
    if (!stand(from) || !stand(to)) continue; round++;
    Object.assign(me(a), from); run(a, 0.1); AB.input(a, { goTo: to });
    for (let k = 0; k < 300; k++) { AB.step(a, DT); assert.equal(a.place.state, "open", `map ${seed}: it walks round`); }
    assert.ok(Math.hypot(me(a).x - to.x, me(a).y - to.y) < 14, `map ${seed}: and gets there`);
  }
  assert.ok(round >= 4, `${round}`);
});
test("nothing attacks beside the open way in, the hole cuts nothing off, and it shows on the small map", async () => {
  const { placeDots } = await import("../../web/js/game/bossplace-draw.js");
  for (let seed = 1; seed <= 40; seed++) {
    const a = make(newStart("grotto", seed * 31), ON).a, w = way(a), T = 16, z = { x: w.x + PL.HOLE.x, y: w.y + PL.HOLE.y }, flood = (hole) => SD.reachable(a.map.cols, Math.floor(a.place.h0 / T), T, (x, y) => a.ground.canStand(a.map, x, y, W) && !(hole && Math.hypot(x - z.x, y - z.y) < PL.HOLE.r + 4), a.inst.starts.me).reduce((s, v) => s + v, 0);
    assert.ok(flood(false) - flood(true) < 24, `map ${seed}: ${flood(false) - flood(true)} tiles lost`);
  }
  const a = open("grotto", 7, { x: 0, y: 18 }), z = a.place.mouth; Object.assign(me(a), { x: z.x + 50, y: z.y }); run(a, 0.2);
  const kind = Object.keys(FOES).find((k) => !FOES[k].mini && !FOES[k].rig); const hp = me(a).hp;
  for (let i = 0; i < 3; i++) a.foes.push({ ...json({ id: ++a.seq, kind, x: z.x + 90 + i * 20, y: z.y, home: { x: z.x, y: z.y }, max: 100, hp: 100, atk: 30, def: 10, type: "stone", state: "chase", replan: 0, nextAt: 0, face: 1, hurt: 0, dizzy: 0, leave: 0, level: 1, fly: false }), path: null, act: null, burn: null });
  run(a, 6); assert.equal(me(a).hp, hp); assert.equal(a.foes.filter((f) => !f.leave && f.kind === kind).length, 0, "they slink off");
  assert.equal(placeDots(AB.view(a).adv).length, 1);
});
