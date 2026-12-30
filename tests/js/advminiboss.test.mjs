// Mini bosses and the keys they carry (prototype adv_minibosses; adventure-contracts.md, "Foes and bosses" 1): off, none
// comes and no key exists; on, one to an area, once a run, its key kept whoever faints. And the Alicanto's one trick.
import { ON } from "./fixtures/before-new-year.mjs";
import test from "node:test";
import assert from "node:assert/strict";
import * as AB from "../../web/js/game/advbattle.js";
import { cleanRun, newRun } from "../../web/js/game/adventure.js";
import { AREAS } from "../../web/js/game/advareas.js";
import { COMMON_FOES, FOES } from "../../web/js/game/advfoes.js";
import { FOE_MOVES, attackHigh } from "../../web/js/game/advfoemoves.js";
import { ALICANTO, KEYS, MINIBOSSES, MINI_FOES, MINI_MOVES, hasKey, keysOf, miniOf } from "../../web/js/game/advminiboss.js";
import { ALICANTO_RIG, alicantoPicture } from "../../web/js/game/advmini-alicanto.js";
import { newRig, solveRig, stepRig } from "../../web/js/game/bossrig.js";
import { PROTOTYPES } from "../../web/js/prototype.js";
import { fighters, wildTeam } from "../../web/js/game/battle.js";
import { rng } from "../../web/js/game/genome.js";
import { answerCard, realRules } from "../../tools/game_sim/real-rules.mjs";

const DT = 1 / 30;
const ask = () => ({ uid: "u", prompt: "p", sentence: "", options: ["a", "b", "c", "d"], answer: 0, reverse: false });
const area = (opts = {}, seed = 5, id = "wells", run = null) => { const rand = rng(seed); return AB.newArea({ area: id, team: fighters(null, wildTeam(rand, 3)), cards: 400, ask, rand, seed, auto: true, run, ...realRules(opts) }); };
const me = (a) => a.inst.mine[a.inst.me];
const run = (a, secs, each = () => {}) => { const out = []; for (let i = 0; i < secs / DT && !a.over; i++) { for (const c of a.inst.mine) c.hp = c.max; each(i); answerCard(AB, a, { rand: () => 0.5 }); if (a.inst.aiming) AB.fire(a); out.push(...AB.step(a, DT)); } return out; };
/** An area with its Alicanto alone in it. */
function bird(seed = 5) { const a = area({ minibosses: true }, seed), f = a.foes.find((x) => x.kind === "alicanto"); assert.ok(f, "it is there"); a.foes = [f]; a.points = -1e9; return { a, f, lumps: () => a.things.filter((t) => t.kind === "gold_lump" && t.of === f.id) }; }
const stay = (a, f, dx, dy = 0) => () => { f.hp = f.max; Object.assign(me(a), { x: f.x + dx, y: f.y + dy }); };

test("off for players; off, no mini boss, gold or key anywhere", () => {
  assert.equal(ON.adv_minibosses, true);
  for (const k of Object.keys(MINI_FOES)) assert.ok(FOES[k].fresh && !COMMON_FOES.includes(k));
  for (let s = 1; s <= 5; s++) { const a = area({}, s); assert.ok(!a.foes.some((f) => MINI_FOES[f.kind]) && !a.things.some((t) => /^gold_/.test(t.kind))); }
});

test("rows: a real area, a key the player can read about, moves with a warning", () => {
  for (const [id, m] of Object.entries(MINIBOSSES)) {
    assert.equal(m.id, id); assert.ok(AREAS[m.area]); assert.ok(MINI_FOES[id]);
    assert.ok(KEYS[m.drops] && KEYS[m.drops].got && KEYS[m.drops].from === id);
    assert.match(id, /^[a-z_]{2,24}$/); // (what a saved run keeps in `beaten`)
  }
  assert.equal(new Set(FOE_MOVES.map((m) => m.id)).size, FOE_MOVES.length);
  for (const m of MINI_MOVES) assert.ok(m.text && (m.warn >= 0.5 || (m.warn >= 0.3 && MINI_MOVES.find((q) => q.id === m.led).warn >= 0.5)), m.id); // (`led`: it only ever follows another, whose own warning comes first)
  assert.ok(!attackHigh(MINI_MOVES[0]) && !attackHigh(MINI_MOVES[1]) && attackHigh(MINI_MOVES[2]));
  assert.equal(miniOf("shore"), null);
});

test("one to an area, off the way, with its gold about it and flecks leading to it", () => {
  let there = 0;
  for (let s = 1; s <= 20; s++) {
    const a = area({ minibosses: true, bossesNew: true }, s), all = a.foes.filter((f) => f.kind === "alicanto");
    assert.ok(all.length <= 1);
    if (!all.length) continue;
    there++;
    const f = all[0], w = a.things.find((t) => t.kind === "waystone"), m = me(a);
    assert.ok(Math.hypot(f.x - w.x, f.y - w.y) >= 195 && Math.hypot(f.x - m.x, f.y - m.y) >= 250);
    assert.ok(a.things.filter((t) => t.kind === "gold_lump").length >= 2);
    assert.ok(a.things.filter((t) => t.kind === "gold_fleck").length >= 2);
    for (const t of a.things) if (/^gold_/.test(t.kind)) { Object.assign(m, { x: t.x, y: t.y }); const n = AB.nearThing(a); assert.ok(!n || n.thing !== t.id, "nothing to press on it"); }
  }
  assert.ok(there >= 17, `${there} of 20 areas have one`);
});

test("it minds its own business until someone comes close", () => {
  const { a, f } = bird();
  const ev = run(a, 6, stay(a, f, 250)); // (further than any attack reaches: a hit wakes it too)
  assert.equal(f.adv.mode, "rest");
  assert.ok(!ev.some((e) => e.kind === "foe-move"));
  run(a, 0.3, stay(a, f, 60));
  assert.equal(f.adv.mode, "hungry");
  assert.equal(f.show.glow, 0);
});

test("the trick: hungry it is hard to hurt, fed it is wide open, slow, and coughs the ore up", () => {
  const { a, f } = bird();
  run(a, 0.4, stay(a, f, 60));
  const hit = () => { const h = f.hp = f.max; AB.hurtFoe(a, f, 10, []); return h - f.hp; };
  const hungry = hit();
  let full = 0, spat = false, glow = 0;
  for (let i = 0; i < 60 && !spat; i++) { const ev = run(a, 0.5, () => { f.hp = f.max; const m = me(a); if (Math.hypot(m.x - f.x, m.y - f.y) > 200) Object.assign(m, { x: f.x + 90, y: f.y }); }); if (f.adv.mode === "full") { full = hit(); glow = Math.max(glow, f.show.glow); } if (ev.some((e) => e.kind === "foe-move" && e.move === "alicanto_spit")) spat = true; }
  assert.ok(Math.abs(hungry - 10 * ALICANTO.hungry) < 1e-6);
  assert.ok(Math.abs(full - 10 * ALICANTO.full) < 1e-6 && glow === 3 && spat);
});

test("hit at its meal it starts up and stays hungry", () => {
  const { a, f } = bird();
  run(a, 0.4, stay(a, f, 60));
  const l = a.things.find((t) => t.kind === "gold_lump");
  Object.assign(f.adv, { mode: "eating", lump: l.id, at: a.inst.time, first: false }); // (its first lump it finishes whatever you do)
  f.hp = f.max; AB.hurtFoe(a, f, 10, []);
  assert.equal(f.adv.mode, "hungry");
  assert.ok(Math.abs(f.max - f.hp - 10 * ALICANTO.hungry) < 1e-6 && !l.eaten);
});

test("its first lump lies in plain sight, it goes to it at once, and nothing puts it off that one", () => {
  const { a, f, lumps } = bird();
  run(a, 0.4, stay(a, f, 60)); const spot = { x: me(a).x, y: me(a).y }, l = lumps().find((t) => t.first); assert.ok(l);
  assert.ok(Math.hypot(l.x - spot.x, l.y - spot.y) < 70, "near you");
  const seen = []; let t = 0; for (; t < 5 && f.adv.mode !== "full"; t += DT) { run(a, DT, () => { Object.assign(me(a), spot); f.hp = f.max; if (seen.length % 9 === 5) AB.hurtFoe(a, f, 10, []); }); seen.push(f.adv.mode); }
  assert.ok(f.adv.mode === "full" && seen.includes("going") && seen.includes("eating") && l.eaten, `${t.toFixed(1)} s`);
  assert.ok(ALICANTO.taste < ALICANTO.fullS / 2, "a small one: it is soon hungry again");
});

test("standing by its gold keeps it off that lump", () => {
  const { a, f, lumps } = bird();
  run(a, 0.4, stay(a, f, 60)); f.adv.first = false;
  const keep = lumps()[0];
  for (const t of lumps()) if (t !== keep) t.eaten = true; // (only this one left)
  run(a, 14, () => { f.hp = f.max; Object.assign(me(a), { x: keep.x, y: keep.y + 6 }); });
  assert.equal(keep.eaten, false);
  assert.notEqual(f.adv.mode, "full");
});

test("below half its light goes out: it can't be hit, and it is back within two seconds", () => {
  const { a, f } = bird();
  run(a, 0.4, stay(a, f, 60));
  f.adv.darkAt = -99;
  let dark = 0, back = false;
  run(a, 12, () => { f.hp = f.max * 0.4; f.adv.at = a.inst.time; Object.assign(me(a), { x: f.x + (f.hidden ? 0 : 60), y: f.y }); if (f.hidden) { dark++; assert.ok(f.show.eyes); } else if (dark) back = true; });
  assert.ok(dark > 0 && dark * DT < 4 && back);
});

test("its key: at the first win, kept in the saved run whoever faints, and it does not come twice in a run", () => {
  const { a, f } = bird(), ev = [];
  assert.deepEqual(keysOf(a.run), []);
  AB.hurtFoe(a, f, 1e6, ev);
  ev.push(...run(a, 0.2));
  const key = ev.find((e) => e.kind === "key");
  assert.deepEqual([key.key, key.from], ["gold_feather", "alicanto"]);
  assert.ok(!a.things.some((t) => t.of === f.id));
  assert.ok(hasKey(a.run, "gold_feather"));
  const saved = cleanRun(JSON.parse(JSON.stringify({ ...newRun({ first: "wells", level: 1 }), beaten: a.run.beaten, hp: [0, 0, 0] })));
  assert.ok(hasKey(saved, "gold_feather"), "it is in the save, with the whole team down");
  const again = area({ minibosses: true }, 5, "wells", saved);
  assert.ok(!again.foes.some((x) => x.kind === "alicanto"));
  assert.ok(!hasKey(null, "gold_feather") && !hasKey({}, "gold_feather"));
});

test("a run is won without ever meeting it: nothing waits for a key", () => {
  const { a } = bird();
  assert.equal(a.phase, "explore");
  assert.ok(!a.things.some((t) => t.needsKey));
});

test("every part has a stand-in at every pose", () => {
  for (const pose of Object.keys(ALICANTO_RIG.poses)) {
    const rig = newRig(ALICANTO_RIG, { x: 0, y: 0, seed: 2 });
    for (let i = 0; i < 40; i++) { stepRig(rig, { x: i * 0.5, y: 0, pose, t: i / 40, at: 0.6, dir: -1 }, DT); for (const it of solveRig(rig)) { const p = alicantoPicture(it, { turn: i % 3 - 1, glow: i % 4 }); assert.ok(p.w > 0 && p.data.length === p.w * p.h * 4, `${pose} ${it.part}`); } }
  }
});

test("the battle screen draws it: a rig of its own, its eyes when dark, its gold and its sign", async () => {
  const D = await import("../../web/js/game/advboss-draw.js"), { readFileSync } = await import("node:fs");
  const calls = [], ctx = new Proxy({}, { get: (o, k) => (k in o ? o[k] : (...a) => calls.push([k, a])), set: (o, k, v) => { o[k] = v; return true; } });
  const RIG = D.rigDrawer({ ctx, want: () => null });
  for (const m of new Set([...readFileSync(new URL("../../web/js/game/adventure-draw.js", import.meta.url), "utf8").matchAll(/\bRIG\.(\w+)/g)].map((x) => x[1]))) assert.equal(typeof RIG[m], "function", `adventure-draw.js calls RIG.${m}`);
  const { f } = bird();
  assert.ok(RIG.has({ show: { rig: "alicanto" } }), "a body, not the plain stand-in ball");
  for (const kind of ["gold_lump", "gold_fleck"]) assert.ok(RIG.thing({ kind }), kind);
  assert.equal(RIG.eyesOnly({ id: 1 }), false); // (every other hidden foe: its mound, as ever)
  assert.equal(RIG.eyesOnly({ id: f.id, show: { rig: "alicanto", eyes: { x: 5, y: 5 } } }), true);
  assert.ok(calls.some(([k]) => k === "fillRect"));
});

test("each of its attacks draws a landing of its own, and never the old dusk burst", async () => {
  const D = await import("../../web/js/game/advboss-draw.js"), { drawsOwn } = await import("../../web/js/game/advfoefx.js");
  for (const m of MINI_MOVES) {
    assert.ok(drawsOwn(m.id));
    let n = 0; const ctx = new Proxy({}, { get: (o, k) => (k in o ? o[k] : (...a) => { if (k === "fillRect") { n++; assert.ok(a.every(Number.isFinite), m.id); } }), set: (o, k, v) => { o[k] = v; return true; } });
    const z = { id: 1, move: m.id, kind: m.zone.kind, x: 50, y: 50, dx: 1, dy: 0, len: 130, r: 40, r0: 14, r1: 140, gap: 0, gapAt: 0, half: 1, warn: 1, t: 1.2, landed: true };
    D.rigDrawer({ ctx, want: () => null }).fx({ zones: [z] }, 1000);
    assert.ok(n > 5, m.id);
  }
  assert.ok(!drawsOwn("ink_nip") && !drawsOwn(null));
});

test("each stands well in from the map's edges: the picture stops there, and a fight at one is half off a phone's screen", () => {
  for (const m of Object.values(MINIBOSSES)) for (const id of [m.area, ...(m.also || [])]) for (let s = 1; s <= 4; s++) {
    const a = area({ minibosses: true }, s * 7, id), f = a.foes.find((x) => x.kind === m.id); if (!f) continue;
    assert.ok(Math.min(f.x, a.width - f.x, f.y, a.height - f.y) >= 130, `${m.id} in ${id}, seed ${s * 7}: ${Math.round(f.x)}, ${Math.round(f.y)}`);
  }
});
