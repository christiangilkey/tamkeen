// The Si'lat who turns into you (prototype adv_boss_ideas, advboss-silat.js) against today's Si'lat, by four players in the
// real engine: does one repeated attack win (the skill boss-design's question 6), and is seeing through her worth it?
//   node tools/game_sim/silat-sim.mjs [fights 20] --real [--right 0.8] [--think 2.5]    (--real: the rules everyone plays)
// Each fights with one creature of three, walks up to the nearer of the two, and leaves a warning 0.3 s after it shows
// with `dodge`'s luck. `one`: always its first attack that is ready of a fixed one; `mix`: whatever it used longest ago;
// `sees`: goes for her and never the bush; `blind`: picks one of the two by luck.
import * as AB from "../../web/js/game/advbattle.js";
import * as LB from "../../web/js/game/livebattle.js";
import { fighters, wildTeam } from "../../web/js/game/battle.js";
import { moveById } from "../../web/js/game/data.js";
import { rng } from "../../web/js/game/genome.js";
import { oldRulesNote, startRules } from "./real-rules.mjs";
import { DT, guardian, wayOut } from "./walkout.mjs";
import { CLUMSY, DODGE, DONE, TEAM, KNOWS, SEES, STAGGER, WRONG, line, watch, wrongTap } from "./stagger.mjs";

const args = process.argv.slice(2), flag = (n, d) => { const i = args.indexOf(n); return i >= 0 ? +args[i + 1] : d; };
const N = args[0] && !args[0].startsWith("--") ? +args[0] : 20, RIGHT = flag("--right", 0.8), THINK = flag("--think", 2.5), REAL = args.includes("--real");
const rules = (o) => startRules(REAL, { jump: false, ...o });
if (!REAL) console.log(oldRulesNote(REAL));
const ask = () => ({ uid: "u", prompt: "p", sentence: "", options: ["a", "b", "c", "d"], answer: 0, reverse: false });
function fight(seed, { ideas, one, sees, dodge }) {
  const on = { bossIdeas: ideas, ...(ideas && args.includes("--drawn") ? { drawn: true } : {}) }, rand = rng(seed * 31 + 7), a = AB.newArea({ area: "willow", team: fighters(null, wildTeam(rng(seed), TEAM)), cards: 400, ask, rand, seed, auto: false, run: { cleared: DONE }, ...rules(on) });
  const f = guardian(a), me = () => a.inst.mine[a.inst.me], full = a.inst.mine.reduce((s, c) => s + c.max, 0);
  const W = watch(); let off = null;
  let t = 0, at = 0, hits = 0, cards = 0, know = 0, guess = null, was = null, move = null, seen = new Set(), lost = 0; const hp0 = new Map(a.inst.mine.map((c) => [c, c.hp])), modes = {}, n = {};
  for (; t < 240 && !a.over && f.hp > 0 && !f.leave; t += DT) {
    const m = me(), q = a.inst.quiz, s = f.adv || {};
    for (const c of a.inst.mine) { const h = hp0.get(c); if (c.hp < h) lost += h - c.hp; hp0.set(c, c.hp); }
    modes[s.mode] = (modes[s.mode] || 0) + DT; if (s.fav) know += DT;
    if (s.mode !== was) { was = s.mode; n[was] = (n[was] || 0) + 1; guess = rand() < 0.5; }
    W.step(f, DT, !!(q && q.card));
    if (q && q.card) { cards++; AB.cardAnswer(a, { remembered: rand() < RIGHT, ms: 4000 }); AB.step(a, DT); continue; } // (the world stands still while a card is open)
    if (q) { if ((at += DT) > THINK) { at = 0; cards++; AB.answer(a, rand() < RIGHT ? q.q.answer : (q.q.answer + 1) % 4); } AB.step(a, DT); continue; }
    if (a.inst.aiming) AB.fire(a);
    if (m.fainted) { const k = a.inst.mine.findIndex((c) => !c.fainted); if (k < 0) break; AB.input(a, { swap: k }); AB.step(a, DT); continue; }
    const zs = a.zones.filter((z) => z.foe === f.id && !z.landed), fresh = zs.filter((z) => !seen.has(z.id) && z.t >= SEES);
    if (fresh.length) { for (const z of fresh) seen.add(z.id); move = rand() < dodge ? wayOut({ m, zones: zs, stand: (x, y) => a.ground.canStand(a.map, x, y, { type: m.type, species: m.species }), speedAt: () => LB.speedOf(m.spd) }) : null; if (move) move.until = t + Math.max(...zs.map((z) => z.warn - z.t)) + 0.1; }
    if (WRONG && !off && !zs.length && !f.worn && rand() < WRONG * DT) off = wrongTap(m, t, rand);
    if (off && t >= off.until) off = null;
    if (off) AB.input(a, { goTo: { x: off.x, y: off.y } });
    else if (move && move.r && t < move.until) AB.input(a, { goTo: { x: move.x, y: move.y } });
    else {
      move = null;
      const bush = a.foes.find((o) => o.kind === "silat_bush"), foe = bush && !(sees || guess) ? bush : f, d = Math.hypot(foe.x - m.x, foe.y - m.y);
      const can = m.moves.filter((id) => moveById(id).kind === "attack" && !LB.whyNot(a.inst, "me", id));
      const list = one ? can.filter((id) => id === m.moves.find((x) => moveById(x).kind === "attack")) : can.sort((x, y) => (m.usedAt?.[x] || 0) - (m.usedAt?.[y] || 0));
      if (!f.hidden && d > 46) AB.input(a, { goTo: { x: foe.x + (m.x - foe.x) / d * 34, y: foe.y + (m.y - foe.y) / d * 34 } });
      if (bush) { a.picked = foe.id; a.engaged = foe.id; } // (tapped)
      if (!f.hidden && d < 80 && list.length) { (m.usedAt ||= {})[list[0]] = t; AB.input(a, { attack: list[0] }); hits++; }
    }
    AB.step(a, DT);
  }

  return { st: W.done(), won: f.hp <= 0 || !!f.leave, t, hits, cards, lost: lost / full, know: know / t, tricks: n.two || 0, opens: n.slip || 0, modes };
}

if (STAGGER) { const r = []; for (let s = 1; s <= N; s++) r.push(fight(s, { ideas: true, sees: KNOWS < 1e9, dodge: DODGE })); console.log("willow".padEnd(10), line(r)); process.exit(0); }
const mean = (r, k) => r.reduce((s, x) => s + x[k], 0) / r.length;
for (const [name, o] of [["today, mixed", { ideas: false, dodge: 0.7 }], ["today, one attack", { ideas: false, one: true, dodge: 0.7 }], ["new, mixed, sees her", { ideas: true, sees: true, dodge: 0.7 }], ["new, mixed, guesses", { ideas: true, dodge: 0.7 }], ["new, one attack, sees her", { ideas: true, one: true, sees: true, dodge: 0.7 }], ["new, one attack, guesses", { ideas: true, one: true, dodge: 0.7 }], ["new, never dodges, guesses", { ideas: true, dodge: 0 }]]) {
  const r = []; for (let s = 1; s <= N; s++) r.push(fight(s, o));
  console.log(name.padEnd(28), `won ${Math.round(100 * r.filter((x) => x.won).length / N)}%  time ${mean(r, "t").toFixed(0)} s  attacks ${mean(r, "hits").toFixed(1)}  cards ${mean(r, "cards").toFixed(1)}  health lost ${(100 * mean(r, "lost")).toFixed(0)}%  known ${(100 * mean(r, "know")).toFixed(0)}% of the time  bush tricks ${mean(r, "tricks").toFixed(1)}  openings ${mean(r, "opens").toFixed(1)}`);
}
