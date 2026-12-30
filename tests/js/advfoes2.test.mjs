// The second set of foes and the new bosses (prototypes adv_foes_new, adv_bosses_new): off, nothing of them comes;
// on, the canyon's golem and its boss do what they are for. And the parts-and-joints system under them.
import { ON } from "./fixtures/boss-alone.mjs";
import test from "node:test";
import assert from "node:assert/strict";
import * as AB from "../../web/js/game/advbattle.js";
import { COMMON_FOES, FOES, FOE_IDS, GUARDIANS, ROLE_HIT } from "../../web/js/game/advfoes.js";
import { AFTER, FOE_MOVES, TICK, attackHigh } from "../../web/js/game/advfoemoves.js";
import { FOES2, FOES2_MOVES, GOLEM, NAMES2, NATIVES, wallSpot } from "../../web/js/game/advfoes2.js";
import { BOSS_FOE_MOVES, BOSS_OF, SLABS, LIMB_SAYS, WITNESS_TUNE, canStamp } from "../../web/js/game/advboss-moves.js";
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
const area = (opts = {}, seed = 5) => { const rand = rng(seed); return AB.newArea({ area: "wells", team: fighters(null, wildTeam(rand, 3)), cards: 400, ask, rand, seed, auto: opts.auto !== false, ...realRules(opts) }); };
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
  for (const id of ["adv_foes_new", "adv_bosses_new"]) assert.equal(ON[id], true, id);
  for (const k of Object.keys(FOES2)) assert.ok(FOES[k].fresh && !COMMON_FOES.includes(k), k);
  for (let s = 1; s <= 6; s++) {
    const a = area({ foesNew: false, bossesNew: false, minibosses: false }, s);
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

const writing = (a, g) => a.things.find((t) => t.of === g.id && t.kind === "stone" && !t.secret && !t.lit);
let clock = Date.now() + 1e9;
/** Goes to the writing and reads it out: one real card. */
function readOut(a, g, word, remembered = true) {
  const t = writing(a, g);
  Object.assign(me(a), { x: t.x, y: t.y + 6 });
  const near = AB.nearThing(a);
  assert.deepEqual([near.thing, near.look, near.cards, near.letters], [t.id, "limb", 1, 0]);
  assert.ok(AB.openSeal(a, t.id).ok);
  AB.sealAnswer(a, { remembered, ms: 2500, uid: word, word: { uid: word, text: word } }, (clock += 1e7)); // (the word as the real cards hand it over)
  AB.closeSeal(a);
  return t;
}
/** Runs on with the creature kept `dx`, `dy` from it, not hitting, until `f` is true. */
function until(a, g, f, dx = 60, dy = 34, secs = 30) { for (let i = 0; i < secs / DT && !f(); i++) run(a, DT, () => { a.engaged = null; g.hurt = 0; Object.assign(me(a), { x: g.x + dx, y: g.y + dy, nextAt: 1e9 }); }); return !!f(); }

test("the witness: four blank stones round it from the start, nobody's to press before it wakes, all four in sight at once", () => {
  for (let seed = 1; seed <= 8; seed++) {
    const a = area({ bossesNew: true }, seed), s = a.things.find((t) => t.kind === "sleeping_boss"), l = a.things.filter((t) => t.slab);
    assert.equal(l.length, SLABS.length);
    for (const t of l) { assert.ok(t.secret); Object.assign(me(a), { x: t.x, y: t.y }); assert.ok((AB.nearThing(a) || {}).thing !== t.id); for (const q of l) assert.ok(Math.abs(t.x - q.x) <= 190 && Math.abs(t.y - q.y) <= 120); assert.ok(Math.hypot(t.x - s.x, t.y - s.y) > 60); }
  }
});

test("the witness: read its old words to it and it folds up limb by limb; the last ones, and it has been listened to", () => {
  const a = area({ bossesNew: true, auto: false }), g = wake(a), said = [];
  const more = (ev) => said.push(...ev.filter((e) => e.kind === "say").map((e) => e.text));
  more(run(a, WITNESS_TUNE.wakeS + 1));
  for (let n = 0; n < 2; n++) { // on the stones of the court, one at a time, the furthest from you first
    assert.ok(until(a, g, () => writing(a, g)), "a stone lights up");
    assert.ok(writing(a, g).slab && a.things.filter((t) => t.slab && !t.secret).length === 1);
    const hp = g.hp, cards = a.run.cards, t = readOut(a, g, "word" + n, n === 0);  // (remembered or not: it counts the same)
    assert.equal(a.run.cards, cards + 1);
    more(run(a, WITNESS_TUNE.strikeS + 0.1));
    assert.ok(Math.abs(hp - g.hp - g.max * WITNESS_TUNE.read) < g.max * 0.06, `${hp - g.hp}`);
    assert.deepEqual([t.word, g.show.still.length, g.show.pose, !!g.dizzy], ["word" + n, n + 1, "listen", false]);
    assert.ok(!a.zones.some((z) => z.foe === g.id && !z.landed), "it stops to hear it");
  }
  const at = { x: g.x, y: g.y };
  for (let n = 2; n < 4; n++) { // on its own hand, where it has stamped
    assert.ok(until(a, g, () => g.show.stuck), "its hand stays in the ground");
    const t = writing(a, g), limb = g.show.stuck.limb;
    assert.ok(t.hand && !t.slab && !g.show.still.includes(limb));
    readOut(a, g, "word" + n);
    more(run(a, WITNESS_TUNE.strikeS + 0.1));
    assert.ok(g.show.still.includes(limb) && !g.show.stuck);
  }
  assert.ok(Math.hypot(g.x - at.x, g.y - at.y) < 3, "it can't walk any more");
  run(a, 1);
  assert.equal(g.show.pose, "bow");
  const ev = run(a, 6, () => { a.engaged = null; Object.assign(me(a), { x: g.x + 120, y: g.y }); });
  assert.ok(!ev.some((e) => e.kind === "foe-move") && !g.leave, "with no limb left it strikes no more, and waits");
  assert.ok(writing(a, g).chest);
  readOut(a, g, "last");
  more(run(a, 1.5));
  assert.ok(!g.leave && g.show.peace, "a quiet moment first");
  assert.equal(a.engaged, null, "and nobody aims at it while it goes to rest");
  more(run(a, WITNESS_TUNE.restS));
  assert.ok(g.leave > 0);
  const rest = a.things.find((t) => t.kind === "sleeping_boss"), l = a.things.filter((t) => t.slab);
  assert.deepEqual([rest.word, l.map((t) => t.word).sort(), l.every((t) => t.peace)], ["last", ["word0", "word1", "word2", "word3"], true]);
  assert.equal(said.filter((x) => /light up/.test(x)).length, 1, "one line of help, once");
  assert.deepEqual(said.filter((x) => LIMB_SAYS.read.includes(x)), LIMB_SAYS.read, "each limb says what the word did, and how many are left");
});

test("the witness: a word takes its flight first: then the limb, the health and the word cut in it, all at one moment", () => {
  const a = area({ bossesNew: true, auto: false }), g = wake(a);
  run(a, WITNESS_TUNE.wakeS + 1);
  assert.ok(until(a, g, () => writing(a, g)));
  const hp = g.hp, side = writing(a, g).x < g.x ? "bl" : "br"; // (the leg on the side it is read from)
  readOut(a, g, "word");
  run(a, WITNESS_TUNE.strikeS / 2);
  assert.deepEqual([g.show.still.length, g.show.heard.limb, g.hp], [0, side, hp], "on its way");
  const ev = run(a, WITNESS_TUNE.strikeS / 2 + 0.1);
  assert.deepEqual([g.show.still, g.show.struck.limb, g.show.cut[side]], [[side], side, "word"]);
  assert.ok(g.hp < hp);
  assert.equal(ev.find((e) => e.kind === "limb").dmg, Math.round(hp - g.hp), "its number comes with it");
  for (const k of ["foe-hit", "limb"]) assert.equal(ev.filter((e) => e.kind === k).length, 1, k);
});

test("the witness: someone who only hits it folds its limbs too, and beats it", () => {
  const a = area({ bossesNew: true }), g = wake(a);
  run(a, WITNESS_TUNE.wakeS + 0.2);
  WITNESS_TUNE.folds.forEach((b, i) => { g.hp = g.max * (b - 0.01); run(a, 1, () => { g.hp = Math.max(g.hp, g.max * (b - 0.01)); }); assert.equal(g.show.still.length, i + 1); });
  AB.hurtFoe(a, g, 1e9, []);
  assert.ok(!g.leave && g.show.peace && g.hp > 0, "the same quiet end, without its last words");
  assert.ok(!a.things.some((t) => t.chest && !t.secret), "nothing left to read");
  run(a, WITNESS_TUNE.restS + 0.1);
  assert.ok(g.leave > 0);
});

test("the witness: however hard the blow, it bows its head before it falls, so the end is never missed by accident", () => {
  const a = area({ bossesNew: true, auto: false }), g = wake(a);
  run(a, WITNESS_TUNE.wakeS + 0.2);
  AB.hurtFoe(a, g, 1e9, []);
  assert.ok(!g.leave && g.hp > 0);
  run(a, 2.2, () => { a.engaged = null; });
  assert.deepEqual([g.show.still.length, g.show.pose], [4, "bow"]);
});

test("the witness: a hand nobody reads comes out of the ground again, and its writing with it", () => {
  const a = area({ bossesNew: true, auto: false }), g = wake(a);
  run(a, WITNESS_TUNE.wakeS + 0.2);
  g.hp = g.max * (WITNESS_TUNE.folds[1] - 0.01);
  assert.ok(until(a, g, () => g.show.stuck));
  assert.ok(until(a, g, () => !g.show.stuck, 60, 34, WITNESS_TUNE.stuckS + 0.3) && !writing(a, g));
});

test("the tumbling steps: two flights, a big block first, with a lane between them; standing still is hit", () => {
  const a = area({ bossesNew: true, auto: false }), g = wake(a);
  run(a, WITNESS_TUNE.wakeS + 0.2);
  let z = [];
  assert.ok(until(a, g, () => { z = a.zones.filter((q) => q.move === "witness_rocks" && !q.landed); return z.length; }, 150, 10, 60));
  const m = me(a);
  assert.equal(z.length, 6);
  assert.deepEqual([...new Set(z.map((q) => q.r))], [21, 18, 14]);
  assert.ok(z.some((q) => Math.hypot(q.x - m.x, q.y + 4 - m.y) < q.r));
  assert.ok(z.every((q) => q.warn >= 1.35));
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
