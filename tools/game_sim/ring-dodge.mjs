// Can a ring be dodged by a player who is late? (Chris, 2026-12-29; web/js/game/advring.js.) The real engine, one ring at a
// time, a slow creature standing 30 to 150 px away. Two players, each 0.35 s late give or take 0.1 s:
//   jump: sees the wave close by (as Jump lights up, or as it sets out) and presses Jump, standing still;
//   mash: taps Jump all the time without looking;
//   walk: sees the warning and takes the shortest straight way out, never jumping (in a game with no jump: `walk0`).
//   node tools/game_sim/ring-dodge.mjs [--root <another copy of the app>] [--n 60] [--fps 30] [--late 0.35] [--scatter 0.1]
import { pathToFileURL } from "node:url";
import path from "node:path";
const args = process.argv.slice(2), val = (k, d) => (args.includes(k) ? args[args.indexOf(k) + 1] : d);
const ROOT = val("--root", path.resolve(import.meta.dirname, "../..")), use = (p) => import(pathToFileURL(path.join(ROOT, p)).href);
const N = +val("--n", 60), DT = 1 / +val("--fps", 30), LATE = +val("--late", 0.35), SCATTER = +val("--scatter", 0.1);
// (the Kui makes only the rings asked for)
let want = null; const mine = ({ f, api }) => { f.nextAt = 1e9; if (want) { f.act = null; f.nextAt = 0; api.attack(want); want = null; } f.nextAt = 1e9; return true; };
const AB = await use("web/js/game/advbattle.js"), CB = await use("web/js/game/crowdbattle.js"), LB = await use("web/js/game/livebattle.js"), M2 = await use("web/js/game/advmini2.js");
const { fighters, wildTeam } = await use("web/js/game/battle.js"), { rng } = await use("web/js/game/genome.js"), { startRules } = await use("tools/game_sim/real-rules.mjs"), { wayOut } = await use("tools/game_sim/walkout.mjs");
const waveOf = CB.waveOf || (() => CB.WAVE_S);
export const RINGS = ["kui_ring", "mumbler_ring", "thunder_ring", "chain_sweep", "whirlpool", "mumble_wave", "crystal_ring", "white_noise", "flare", "thicket_ring", "bottled_storm", "split_fog", "babble_wave", "bottle_undertow"];
const ask = () => ({ uid: "u", prompt: "p", sentence: "", options: ["a", "b", "c", "d"], answer: 0, reverse: false });
(await use("web/js/game/advfoemoves.js")).TICK.kui = mine;
const areas = {};
function place(jump) {
  if (areas[jump]) return areas[jump];
  for (let s = 5; s < 40; s++) {
    const rand = rng(s), a = AB.newArea({ area: "storm", team: fighters(null, wildTeam(rand, 3)), cards: 400, ask, rand, seed: s, auto: false, ...startRules(true, { minibosses: true, jump, fairWarn: true }) }), f = a.foes.find((x) => x.kind === "kui");
    if (f) { a.foes = [f]; a.points = -1e9; a.hazard = null; return (areas[jump] = { a, f }); }
  }
}
const TIMES = await use("web/js/game/advring.js").catch(() => null);
function tryRing(move, how, k, first) {
  const { a, f } = place(how !== "walk0"), r = rng(k * 31 + 7), gauss = () => Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(2 * Math.PI * r()), late = Math.max(0.15, LATE + SCATTER * gauss());
  a.jumpOn = how !== "walk0";
  const m = a.inst.mine[a.inst.me], who = { type: m.type, species: m.species }, stand = (x, y) => a.ground.canStand(a.map, x, y, who);
  for (let i = 0; i < 0.9 / DT; i++) { a.zones = []; AB.input(a, { move: null }); AB.step(a, DT); }
  let ok = false;
  for (let q = 0; q < 80 && !ok; q++) { const an = (k * 7 + q) * 2.399, d = 30 + ((k * 13 + q) % 121), x = f.x + Math.cos(an) * d, y = f.y + Math.sin(an) * d; if (stand(x, y) && [0, 1, 2, 3, 4, 5, 6, 7].every((i) => stand(x + Math.cos(i * 0.785) * 30, y + Math.sin(i * 0.785) * 30))) { Object.assign(m, { x, y, vx: 0, vy: 0 }); ok = true; } }
  if (!ok) return null;
  m.spd = 8; f.rung = first ? 0 : 1; const phase = r() * 0.82; a.zones = []; want = move; AB.step(a, DT);
  const z = a.zones.find((q) => q.move === move); if (!z) return null;
  if (move === "kui_ring" && how !== "walk0") Object.assign(z, M2.KUI.firstWarn ? { warn: M2.KUI.warn, roll: M2.KUI.waveS } : { gap: 0 });
  if (move === "kui_ring" && how === "walk0") z.warn = M2.KUI.walkWarn;
  const d = () => Math.hypot(m.x - z.x, m.y - CB.HIT_UP - z.y), out = z.r1 > z.r0, go = z.warn + (waveOf(z) * Math.max(0, out ? d() - 9 - z.r0 : z.r0 - d() - 9)) / Math.abs(z.r1 - z.r0);
  const cue = Math.max(0, go - 0.55); let lit = null, pressed = false, way = null, from = null, went = false;
  for (let t = 0; t < z.warn + waveOf(z) + 0.4; t += DT) {
    for (const c of a.inst.mine) { c.hp = c.max; c.slow = 0; c.stun = 0; }
    if (z.near && lit == null) lit = t;
    if (how === "jump" && !pressed && t >= (TIMES ? lit ?? Infinity : cue) + late) { pressed = true; AB.input(a, { jump: true }); }
    if (how === "mash" && t >= phase) AB.input(a, { jump: true });
    if (how.startsWith("walk") && !went && t >= late) { went = true; way = wayOut({ m, zones: [z], stand, speedAt: () => LB.speedOf(m.spd) }); if (way && way.r) { from = { x: m.x, y: m.y }; AB.input(a, { move: { x: way.u, y: way.v } }); } }
    if (from && Math.hypot(m.x - from.x, m.y - from.y) >= way.r) { from = null; AB.input(a, { move: null }); }
    AB.step(a, DT); if (z.hit) break;
  }
  AB.input(a, { move: null });
  return { hit: !!z.hit, need: way ? way.r : 0, warn: z.warn };
}
export function measure(move, how, n = N, first = false) { let c = 0, hit = 0, need = 0, warn = 0; for (let k = 0; k < n; k++) { const o = tryRing(move, how, k, first); if (!o) continue; c++; hit += o.hit ? 1 : 0; need = Math.max(need, o.need); warn = o.warn; } return { n: c, past: c ? 1 - hit / c : 0, need, warn }; }
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) for (const id of args[0] && !args[0].startsWith("--") ? args[0].split(",") : RINGS) {
  const of = Object.fromEntries(["jump", "mash", "walk", "walk0"].map((h) => [h, measure(id, h)])), f1 = measure(id, "jump", N, true), pc = (o) => `${String(Math.round(o.past * 100)).padStart(3)}%`;
  console.log(id.padEnd(16), `warns ${of.walk.warn.toFixed(2)}`, `| gets past: jump ${pc(of.jump)} (the first of a fight ${pc(f1)})  taps all the time ${pc(of.mash)}  walk ${pc(of.walk)}  in a game without a jump ${pc(of.walk0)}`, `| furthest walk ${of.walk0.need} px`, `n ${of.jump.n}`);
}
