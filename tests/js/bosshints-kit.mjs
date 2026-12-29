// What the boss hints' tests share: one boss alone in its own area, in the real engine, and its hints; a player who is put
// where a test wants them. `lost`: somebody who does it wrong for as long as it takes; `right`: somebody who does it right.
import assert from "node:assert/strict";
import * as AB from "../../web/js/game/advbattle.js";
import { DT, guardian } from "../../tools/game_sim/walkout.mjs";
import { realRules } from "../../tools/game_sim/real-rules.mjs";
import { fighters, wildTeam } from "../../web/js/game/battle.js";
import { rng } from "../../web/js/game/genome.js";
import { HINTS, STUCK, newHints } from "../../web/js/game/bosshints.js";
import { MINIBOSSES } from "../../web/js/game/advminiboss.js";

export const AREA = { tide_leviathan: "shore", geode_warden: "grotto", mumbler: "dungeon", blank_page: "mines", static: "fort", nasnas: "mistmere", word_collector: "archive", silat: "willow", ifrit: "ember", marid: "storm", stone_witness: "wells" };
const ask = () => ({ uid: "u", prompt: "p", sentence: "", options: ["a", "b", "c", "d"], answer: 0, reverse: false });
export function open(boss, seed, { jump = false, run = null, met = [], ...opts } = {}) {
  const mini = !!HINTS[boss].mini; let a = null, f = null;
  for (let s = seed; s < seed + (mini ? 14 : 1) && !f; s++) {
    const rand = rng(s);
    a = AB.newArea({ area: mini ? MINIBOSSES[boss].area : AREA[boss], team: fighters(null, wildTeam(rand, 3)), cards: 400, ask, rand, seed: s, auto: false, ...realRules({ jump, bossIdeas: !mini, bossesNew: boss === "stone_witness", minibosses: mini }), met, ...(run ? { run: { ...run } } : {}) });
    f = mini ? a.foes.find((x) => x.kind === boss) || null : guardian(a);
  }
  assert.ok(f, `${boss} is there`);
  a.foes = [f]; a.points = -1e9; if (mini) a.hazard = null;
  const said = [], own = [], kept = new Set(opts.kept || []);
  const H = newHints(a, boss, { say: (text, key) => said.push({ key, text, at: a.inst.time, calm: !a.zones.some((z) => !z.landed) }), keep: (k) => kept.add(k), has: (k) => kept.has(k), ...opts });
  return { a, f, H, said, kept, own, boss, seed, me: () => a.inst.mine[a.inst.me], keys: () => said.map((s) => s.key), steps: () => said.map((s) => s.key).filter((k) => k >= "1" && k <= "6") };
}
export function play(G, secs, each) {
  let t = 0;
  for (let i = 0; i < secs / DT; i++, t += DT) {
    for (const c of G.a.inst.mine) if (!G.mortal) { c.hp = c.max; c.slow = 0; c.stun = 0; }
    G.a.points = -1e9; const more = []; if (each(t, more) === true) return true;
    const ev = [...AB.step(G.a, DT), ...more]; G.H.hear(ev); G.H.tick(); for (const e of ev) if (e.kind === "say") G.own.push(e.text);
    if (G.seen) G.seen(ev);
  }
  return false;
}
export const place = (G, x, y) => { const m = G.me(); AB.input(G.a, { move: null }); Object.assign(m, { x, y, vx: 0, vy: 0 }); if (G.a.inst.ctl.me) Object.assign(G.a.inst.ctl.me, { dest: null, path: null }); };
export const stands = (G, x, y) => G.a.ground.canStand(G.a.map, x, y, { type: G.me().type, species: G.me().species });
export const far = (p, q) => Math.hypot(p.x - q.x, p.y - q.y);
/** A blow every `gap` seconds; it never falls below `floor` of its health. `move()`: which attack; `at()`: whom. */
export const blows = (G, gap, floor, n = 8, { move = () => "tackle", at: whom = () => G.f, when = () => true } = {}) => { let at = 0; return (t, ev) => { if (t < at || G.f.hidden || !G.f.show || !when(t)) return; at = t + gap; blow(G, ev, n, move(), whom()); G.f.hp = Math.max(G.f.hp, G.f.max * floor); }; };
/** One blow; gives what it took. */
export function blow(G, ev, n = 10, move = "tackle", at = G.f) { G.a.myLast = { id: move, n: ((G.a.myLast && G.a.myLast.n) || 0) + 1 }; const hp = G.f.hp; AB.hurtFoe(G.a, at, n, ev); return hp - G.f.hp; }
export const near = (G, ok, c, from = 10, to = 170) => { for (let r = from; r <= to; r += 6) for (let k = 0; k < 24; k++) { const x = c.x + Math.cos(k * 0.2618) * r, y = c.y + Math.sin(k * 0.2618) * r; if (stands(G, x, y) && ok(x, y)) return { x, y }; } return null; };
/** Goes to the nearest place `ok` allows, if not on one. */
export function go(G, ok, c = G.me(), from = 6, to = 170) { const m = G.me(); if (ok(m.x, m.y)) return true; const p = near(G, ok, c, from, to); if (p) place(G, p.x, p.y); return !!p; }
/** What a lost player must have been given: the start line and the three steps, in their own time, each at a calm moment. */
export function helped(G, { start = true, steps = ["1", "2", "3"] } = {}) {
  const name = `${G.boss} ${G.seed}: ${JSON.stringify(G.said.map((s) => [s.key, Math.round(s.at)]))} ${JSON.stringify([G.H.state.stuck, G.H.state.good, G.H.state.part, [...G.kept]])}`, got = G.said.filter((s) => steps.includes(s.key)), t0 = G.H.state.at;
  if (start) assert.equal(G.said[0] && G.said[0].key, "start", name);
  assert.deepEqual([...new Set(got.map((s) => s.key))], steps, name); assert.ok(!G.kept.has("found"), name); assert.ok(G.said.every((s) => s.calm), name);
  const first = got.find((s) => s.key === steps[0]).at - t0, plain = got.find((s) => s.key === steps[2]).at - t0;
  if (steps[0] === "1") assert.ok(first >= STUCK.first && first <= 60, `first step ${first.toFixed(0)} s; ${name}`);
  assert.ok(plain >= STUCK.plain && (steps[0] !== "1" || plain <= 170), `plain answer ${plain.toFixed(0)} s; ${name}`);
}
/** And who does it right: found out, and never told more than the start (and the turn). */
export function alone(G, most = 0) { assert.ok(G.kept.has("found"), `${G.boss} ${G.seed}: found out; ${G.keys()}`); assert.ok(G.steps().length <= most, `${G.boss} ${G.seed}: ${G.keys()}`); }
export { AB, DT, HINTS, STUCK, assert };
