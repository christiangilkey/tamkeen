// The second set of foes and the new bosses (prototypes adv_foes_new, adv_bosses_new): off, nothing of them comes;
// on, the canyon's golem and its boss do what they are for. And the parts-and-joints system under them.
import test from "node:test";
import assert from "node:assert/strict";
import * as AB from "../../web/js/game/advbattle.js";
import { COMMON_FOES, FOES, FOE_IDS, GUARDIANS, ROLE_HIT } from "../../web/js/game/advfoes.js";
import { AFTER, FOE_MOVES, TICK, attackHigh } from "../../web/js/game/advfoemoves.js";
import { FOES2, FOES2_MOVES, GOLEM, NAMES2, NATIVES, wallSpot } from "../../web/js/game/advfoes2.js";
import { BOSS_FOE_MOVES, BOSS_OF, WITNESS_TUNE, canStamp } from "../../web/js/game/advboss-moves.js";
import { ANGLE_STEP, newRig, setPart, solveLimb, solveRig, stepRig } from "../../web/js/game/bossrig.js";
import { LIMB_ORDER, STRIPS, WITNESS, limbFor } from "../../web/js/game/advboss-witness.js";
import { partPicture } from "../../web/js/game/advboss-parts.js";
import { CHIP_RIG, GOLEM_RIG, golemPicture } from "../../web/js/game/advfoes2-golem.js";
import { PROTOTYPES } from "../../web/js/prototype.js";
import { fighters, wildTeam } from "../../web/js/game/battle.js";
import { rng } from "../../web/js/game/genome.js";
import { answerCard, realRules } from "../../tools/game_sim/real-rules.mjs";

const DT = 1 / 30;
const ask = () => ({ uid: "u", prompt: "p", sentence: "", options: ["a", "b", "c", "d"], answer: 0, reverse: false });
const area = (opts = {}, seed = 5) => { const rand = rng(seed); return AB.newArea({ area: "wells", team: fighters(null, wildTeam(rand, 3)), cards: 400, ask, rand, seed, auto: true, ...realRules(opts) }); };
const me = (a) => a.inst.mine[a.inst.me];
const run = (a, secs, each = () => {}) => { const out = []; for (let i = 0; i < secs / DT && !a.over; i++) { for (const c of a.inst.mine) c.hp = c.max; each(i); answerCard(AB, a, { rand: () => 0.5 }); if (a.inst.aiming) AB.fire(a); out.push(...AB.step(a, DT)); } return out; };
/** The Waystone's cards answered: its guardian comes. */
function wake(a) {
  const w = a.things.find((t) => t.kind === "waystone");
  a.foes.length = 0; a.points = -1e9;
  Object.assign(me(a), { x: w.x, y: w.y + 16 });
  AB.openSeal(a, w.id);
  for (let i = 0; i < 40 && a.phase === "explore"; i++) AB.sealAnswer(a, { remembered: i % 2 === 0, ms: 2000, uid: "c" + i }, Date.now() + i * 3000);
  AB.closeSeal(a);
  return a.foes.find((f) => f.guardian);
}
/** An area's first canyon golem, alone. */
function golem() {
  for (let s = 1; s < 60; s++) { const a = area({ foesNew: true }, s), g = a.foes.find((f) => f.kind === "cliff_golem"); if (g) { a.foes = [g]; a.points = -1e9; return { a, g }; } }
  throw new Error("no golem in 60 areas");
}

test("both switches are off for players, and off no new foe, statue or boss comes", () => {
  for (const id of ["adv_foes_new", "adv_bosses_new"]) assert.equal(PROTOTYPES[id].released, false, id);
  for (const k of Object.keys(FOES2)) assert.ok(FOES[k].fresh && !COMMON_FOES.includes(k), k);
  for (let s = 1; s <= 6; s++) {
    const a = area({}, s);
    assert.ok(a.foes.every((f) => !FOES[f.kind].fresh) && !a.things.some((t) => t.kind === "sleeping_boss"));
  }
  assert.notEqual(AB.guardianKey("wells"), "witness");
  assert.equal(AB.guardianKey("wells", true), "witness");
  assert.equal(AB.guardianKey("shore", true), AB.guardianKey("shore")); // (an area without a new boss keeps its own)
});

test("the rows hold together: known moves, a warning first, each name from the one list", () => {
  assert.equal(ROLE_HIT, 460); // (advfoes2.js HIT is this number)
  const ids = new Set(FOE_MOVES.map((m) => m.id));
  assert.equal(ids.size, FOE_MOVES.length);
  for (const m of [...FOES2_MOVES, ...BOSS_FOE_MOVES]) { assert.ok(m.warn >= 0.5 && m.text && ids.has(m.id), m.id); if (m.after && m.after !== "hop") assert.ok(AFTER[m.after], m.after); }
  for (const [k, f] of Object.entries(FOES2)) { assert.equal(f.name, NAMES2[k]); for (const m of f.moves) assert.ok(ids.has(m), m); if (f.tick) assert.ok(TICK[f.tick]); }
  assert.equal(GUARDIANS.witness.name, NAMES2.witness);
  for (const n of Object.values(NATIVES)) for (const k of n.kinds) assert.ok(FOE_IDS.includes(k));
  for (const b of Object.values(BOSS_OF)) for (const p of GUARDIANS[b].phases) for (const m of p.moves) assert.ok(ids.has(m), m);
  const low = (id) => !attackHigh(FOE_MOVES.find((m) => m.id === id));
  for (const id of ["witness_sweep", "witness_disc", "witness_disc_back", "witness_crack", "golem_fist", "golem_drop"]) assert.ok(low(id), id + " can be jumped");
  for (const id of ["witness_stamp", "witness_rocks", "golem_throw"]) assert.ok(!low(id), id + " can't");
});

test("limbs: feet stay planted between steps, a gone limb is a stump", () => {
  for (const def of [WITNESS, GOLEM_RIG, CHIP_RIG]) {
    const rig = newRig(def, { x: 100, y: 100 }), n = Object.keys(def.limbs).length;
    let moved = 0;
    for (let i = 0; i < 240; i++) {
      const was = Object.fromEntries(Object.entries(rig.limbs).map(([k, f]) => [k, [f.x, f.y]]));
      stepRig(rig, { x: 100 + i * 0.6, y: 100, pose: "stand" }, DT);
      for (const [k, f] of Object.entries(rig.limbs)) if (was[k][0] !== f.x || was[k][1] !== f.y) moved++;
    }
    assert.ok(moved > 0 && moved < 240 * n * 0.9, `${def.id}: ${moved} of ${240 * n}`);
    const id = Object.keys(def.limbs)[0];
    setPart(rig, id, "gone");
    assert.ok(solveRig(rig).some((it) => it.limb === id && it.part === def.limbs[id].stump));
  }
});

test("every angle the witness can take is one the art brief asks for, and every part has a stand-in", () => {
  for (const [def, pic] of [[WITNESS, partPicture], [GOLEM_RIG, golemPicture], [CHIP_RIG, golemPicture]]) for (const pose of Object.keys(def.poses)) for (let d = 0; d < 8; d++) {
    const target = { x: Math.cos((d * Math.PI) / 4) * 90, y: Math.sin((d * Math.PI) / 4) * 90 }, side = target.x < 0 ? "l" : "r";
    const rig = newRig(def, { x: 0, y: 0, pose: def === WITNESS && pose === "wake" ? "statue" : null });
    for (let i = 0; i < 30; i++) {
      stepRig(rig, { x: 0, y: 0, pose, t: i / 30, at: 0.6, target, limb: def === WITNESS ? limbFor(target, rig, pose === "stamp" ? [] : ["bl", "br"]) : side, dir: 1 }, DT);
      for (const it of solveRig(rig)) {
        const p = pic(it, { turn: 0, lit: true, disc: true }), S = def === WITNESS && STRIPS[it.part];
        assert.ok(p && p.w > 0 && p.data.length === p.w * p.h * 4, `${def.id} ${pose} ${it.part}`);
        if (!S || !S.n) continue;
        const a = it.flip ? 180 - it.ang : it.ang, k = (((a - S.from) % 360) + 360) % 360 / ANGLE_STEP;
        assert.ok(Number.isInteger(k) && k < S.n, `${pose} ${it.part} at ${a}`);
      }
    }
  }
});

test("a stamp is only chosen where its foot really comes down", () => {
  for (let x = -100; x <= 100; x += 20) for (let y = -100; y <= 100; y += 20) {
    if (!canStamp(x, y) || (x === 0 && y === 0)) continue;
    for (const gone of [[], LIMB_ORDER.slice(0, 1), LIMB_ORDER.slice(0, 2)]) {
      const target = { x, y }, limb = limbFor(target, { x: 0, y: 0 }, gone), rig = newRig(WITNESS, { x: 0, y: 0 });
      for (const g of gone) setPart(rig, g, "gone");
      for (let i = 0; i < 34; i++) stepRig(rig, { x: 0, y: 0, pose: "stamp", t: i / 40, at: 0.72, target, limb }, DT);
      const s = solveLimb(rig, limb), miss = Math.hypot(s.ax - x, s.ay + 8 - y);
      assert.ok(miss <= 27, `${x},${y} with ${gone.length} gone: ${Math.round(miss)} px off`);
    }
  }
});

test("the witness: a statue from the start, up where it stood, nothing fired while it rises", () => {
  const a = area({ bossesNew: true }), s = a.things.find((t) => t.kind === "sleeping_boss");
  assert.ok(s && s.secret);
  const g = wake(a);
  assert.equal(g.kind, "stone_witness");
  assert.ok(Math.hypot(g.x - s.x, g.y - s.y) < 1);
  assert.equal(s.kind, "boss_plinth");
  const ev = run(a, WITNESS_TUNE.wakeS - 0.2);
  assert.ok(ev.some((e) => e.kind === "boss-wake") && !ev.some((e) => e.kind === "foe-move"));
});

test("the witness: its chest is open while the disc is away, and the disc comes back", () => {
  const a = area({ bossesNew: true }), g = wake(a);
  let open = 0, back = false, closed = false;
  run(a, 60, () => {
    Object.assign(me(a), { x: g.x + 130, y: g.y });
    if (g.show && g.show.open) { open++; assert.equal(g.show.disc, false); }
    if (a.zones.some((z) => z.move === "witness_disc_back")) back = true;
    if (back && g.show.disc) closed = true;
  });
  assert.ok(open > 0 && back && closed);
});

test("the witness: a limb goes at each break, and a limb read out makes it listen with its chest open", () => {
  const a = area({ bossesNew: true }), g = wake(a);
  run(a, WITNESS_TUNE.wakeS + 0.2);
  WITNESS_TUNE.breaks.forEach((b, i) => {
    g.hp = g.max * (b - 0.02);
    const ev = run(a, WITNESS_TUNE.downS + 0.5, () => { g.hp = Math.max(g.hp, g.max * (b - 0.02)); }); // (the creature here fights by itself: it isn't to beat it before its last limb goes)
    assert.ok(ev.some((e) => e.kind === "boss-break" && e.limb === LIMB_ORDER[i]), "limb " + i);
    assert.equal(g.show.gone.length, i + 1);
  });
  const limbs = a.things.filter((t) => t.of === g.id), limb = limbs[0], cards = a.run.cards;
  assert.equal(limbs.length, 3);
  for (const p of limbs) for (const q of limbs) if (p !== q) assert.ok(Math.hypot(p.x - q.x, p.y - q.y) > 30, "never one on another");
  Object.assign(me(a), { x: limb.x, y: limb.y + 10 });
  const near = AB.nearThing(a);
  assert.deepEqual([near.thing, near.look, near.cards, near.letters], [limb.id, "limb", 1, 0]); // (the areas' word stone: one real card)
  AB.openSeal(a, limb.id);
  AB.sealAnswer(a, { remembered: false, ms: 2500, uid: "limb" }, Date.now() + 9e6); // (not remembered: it counts just the same)
  AB.closeSeal(a);
  assert.equal(a.run.cards, cards + 1);
  assert.ok(run(a, 0.2).some((e) => e.kind === "boss-listen"));
  assert.ok(g.show.open && g.show.pose === "listen");
});

test("a limb whose boss gets its breath back is cracked, not gone (adventure-contracts.md: f.worn)", () => {
  const a = area({ bossesNew: true }), g = wake(a);
  run(a, WITNESS_TUNE.wakeS + 0.2);
  g.hp = g.max * 0.74; g.worn = { at: a.inst.time, until: a.inst.time + 10 };
  run(a, WITNESS_TUNE.downS + 1);
  assert.equal(g.show.pose, "down"); // (down for as long as it is worn)
  g.worn = null; g.hp = g.max * 0.85;
  run(a, 0.3);
  assert.deepEqual([g.show.gone, g.show.cracked], [[], [LIMB_ORDER[0]]]);
});

test("the canyon's golem sleeps until someone comes close, then gets up before it strikes", () => {
  const { a, g } = golem();
  run(a, 1, () => Object.assign(me(a), { x: g.x + 260, y: g.y + 8 }));
  assert.equal(g.show.pose, "boulder");
  const ev = run(a, 0.85, () => Object.assign(me(a), { x: g.x + 50, y: g.y + 8 })); // (0.9 s to stand up; then its attack still warns first)
  assert.ok(ev.some((e) => e.kind === "foe-wake") && !ev.some((e) => e.kind === "foe-move"));
});

test("the canyon's golem throws an arm from afar, and can't fetch it past someone standing on it", () => {
  const { a, g } = golem();
  run(a, 1.2, () => Object.assign(me(a), { x: g.x + 50, y: g.y + 8 }));
  for (let i = 0; i < 40 && !g.show.bits.length; i++) run(a, 0.5, () => { g.hp = g.max; Object.assign(me(a), { x: g.x + 120, y: g.y }); });
  assert.ok(g.show.bits.length, "it threw an arm");
  assert.equal(g.show.gone.length, g.show.bits.length);
  const bit = { ...g.show.bits[0] };
  run(a, 8, () => { g.hp = g.max; Object.assign(me(a), { x: bit.x, y: bit.y }); g.nextAt = 1e9; });
  assert.ok(g.show.bits.length, "guarded, the arm stays down");
  run(a, 25, () => { g.hp = g.max; Object.assign(me(a), { x: g.x, y: g.y + 75 }); g.nextAt = 1e9; });
  assert.equal(g.show.bits.length, 0, "left alone, it puts it back on");
  assert.ok(GOLEM.armour > 0);
});

test("wallSpot finds the foot of a wall", () => {
  const stand = (x, y) => y > 64; // (rock above 64)
  const p = wallSpot({ x: 200, y: 150 }, stand);
  assert.ok(p && stand(p.x, p.y) && !stand(p.x, p.y - 16));
  assert.equal(wallSpot({ x: 200, y: 900 }, stand), null);
  assert.equal(wallSpot({ x: 200, y: 20 }, (x, y) => y > 0), null); // (the map's own top edge is no cliff: it would be cut off there)
});
