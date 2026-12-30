// The guardians with one idea each (prototype adv_boss_ideas) against today's, by players who fight in different ways, in the
// real engine: is using the idea clearly better, does one repeated attack do clearly worse, and is nobody stuck without it?
//   node tools/game_sim/ideas-sim.mjs shore|pass|mines|ember|storm|grotto|mistmere|dungeon|fort|archive [fights 16] --real [--right 0.8] [--beaten silat,ifrit,marid|none] [--levels]     (--real: the rules everyone plays; --levels: the levels as they will be: hills, second floors, the new ground)
// (The Si'lat has her own, silat-sim.mjs.) Every one of them leaves a warning 0.3 s after it shows with luck `dodge`.
//   uses it   knows the fight's idea: see PLAN; every attack it has, the longest unused first
//   guesses   walks up and hits, wherever that leaves it
//             (in the grotto that is someone who hasn't seen what the lights are for: they stay out of them)
//   one       as `guesses`, always with one and the same attack;  "one, uses it": the same attack, with the idea
import * as AB from "../../web/js/game/advbattle.js";
import * as LB from "../../web/js/game/livebattle.js";
import { fighters, wildTeam } from "../../web/js/game/battle.js";
import { moveById } from "../../web/js/game/data.js";
import { rng } from "../../web/js/game/genome.js";
import { gapAt, onClean } from "../../web/js/game/advboss-page.js";
import { TRICKS } from "../../web/js/game/advboss-collector.js";
import { oldRulesNote, startRules } from "./real-rules.mjs";
import { DT, guardian, wayOut } from "./walkout.mjs";
import { PLAN, READY } from "./plans.mjs";
import { CLUMSY, DODGE, DONE, TEAM, KNOWS, SEES, STAGGER, WRONG, line, watch, wrongTap } from "./stagger.mjs";

const args = process.argv.slice(2), AREA = args[0], N = args[1] && !args[1].startsWith("--") ? +args[1] : 16, REAL = args.includes("--real"), LEVELS = args.includes("--levels"), RIGHT = args.includes("--right") ? +args[args.indexOf("--right") + 1] : 0.8;
const rules = (o) => startRules(REAL, { jump: LEVELS, high: LEVELS, floors: LEVELS, levelArt: LEVELS, ...o });
if (!REAL) console.log(oldRulesNote(REAL));
const ask = () => ({ uid: "u", prompt: "p", sentence: "", options: ["a", "b", "c", "d"], answer: 0, reverse: false });
const BEATEN = args.includes("--beaten") ? args[args.indexOf("--beaten") + 1].split(",") : null, NINE = Object.keys(TRICKS).filter((k) => !k.startsWith("own_"));
/** What the run has beaten before the Archive: as asked, else three of the nine, others with each seed. */
const beatenBy = (seed) => Object.fromEntries((BEATEN || [0, 1, 2].map((k) => NINE[(seed * 4 + k * (1 + (seed % 2))) % NINE.length])).map((k) => [k, 1]));
function fight(seed, { ideas, one, uses, dodge = 0.7 }) {
  const on = { bossIdeas: ideas, ...(ideas && args.includes("--showings") ? { showings: true } : {}), ...(ideas && args.includes("--drawn") ? { drawn: true } : {}) }, rand = rng(seed * 31 + 7), a = AB.newArea({ area: AREA, team: fighters(null, wildTeam(rng(seed), TEAM)), cards: 400, ask, rand, seed, auto: false, ...rules(on), run: { cleared: DONE, ...(AREA === "archive" ? { beaten: beatenBy(seed) } : {}) } });
  if (args.includes("--roomart")) a.roomArt = true; // (the Collector's ink in its drawn size: collectorart.js)
  const f = guardian(a), me = () => a.inst.mine[a.inst.me], full = a.inst.mine.reduce((s, c) => s + c.max, 0), hp0 = new Map(a.inst.mine.map((c) => [c, c.hp])), seen = new Set(), modes = {};
  if (args.includes("--slow")) for (const c of a.inst.mine) Object.defineProperty(c, "spd", { get: () => 0, set() {}, configurable: true }); // (the slowest walker one can own, and slower)
  const W = watch(); let off = null, lastHp = null; const dealt = {};
  let shut = 0; let t = 0, at = 0, hits = 0, cards = 0, move = null, lost = 0, was = null, opens = 0, onIdea = 0;
  for (; t < 240 && !a.over && f.hp > 0 && !f.leave; t += DT) {
    const m = me(), q = a.inst.quiz, mode = (f.adv || {}).mode;
    a.foes = a.foes.filter((o) => o === f || o.of === f.id || o.jarOf === f.id);
    for (const c of a.inst.mine) { const h = hp0.get(c); if (c.hp < h) lost += h - c.hp; hp0.set(c, c.hp); }
    { const hp = f.hp; if (lastHp != null && hp < lastHp) (dealt[mode] = (dealt[mode] || 0) + (lastHp - hp) / f.max); lastHp = hp; }
    { const at = f.adv && f.adv.atMark != null && !f.worn; if (!at && shut) WAITS.push(shut); shut = at ? shut + DT : 0; } // (how long it took from the first blow that bounced at the mark to the stun)
    modes[mode] = (modes[mode] || 0) + DT; if (mode !== was) { was = mode; if (OPEN.has(mode)) opens++; }
    W.step(f, DT, !!(q && q.card));
    if (q && q.card) { cards++; AB.cardAnswer(a, { remembered: rand() < RIGHT, ms: 4000, word: "word" + cards }); AB.step(a, DT); continue; }
    if (q) { if ((at += DT) > 2.5) { at = 0; cards++; AB.answer(a, rand() < RIGHT ? q.q.answer : (q.q.answer + 1) % 4); } AB.step(a, DT); continue; }
    if (a.inst.aiming) AB.fire(a);
    if (m.fainted) { const k = a.inst.mine.findIndex((c) => !c.fainted); if (k < 0) break; AB.input(a, { swap: k }); AB.step(a, DT); continue; }
    const zs = a.zones.filter((z) => z.foe === f.id && !z.landed), fresh = zs.filter((z) => !seen.has(z.id) && z.t >= SEES);
    if (fresh.length) { for (const z of fresh) seen.add(z.id); move = rand() < dodge && !(ideas && !uses && zs.some((z) => z.kind === "safe")) ? wayOut({ m, zones: zs, stand: (x, y) => a.ground.canStand(a.map, x, y, { type: m.type, species: m.species }), speedAt: () => LB.speedOf(m.spd) }) : null; if (move) move.until = t + Math.max(...zs.map((z) => z.warn - z.t)) + 0.1; }
    if (WRONG && !off && !zs.length && !f.worn && rand() < WRONG * DT) off = wrongTap(m, t, rand);
    if (off && t >= off.until) off = null;
    if (off) AB.input(a, { goTo: { x: off.x, y: off.y } });
    else if (move && move.r && t < move.until) AB.input(a, { goTo: { x: move.x, y: move.y } });
    else {
      move = null;
      const d = Math.hypot(f.x - m.x, f.y - m.y), up = STAGGER && f.worn, spot = uses && t >= KNOWS && !up && PLAN[AREA] ? PLAN[AREA](a, f, m) : null;
      const can = m.moves.filter((id) => moveById(id).kind === "attack" && !LB.whyNot(a.inst, "me", id));
      const list = one ? can.filter((id) => id === m.moves.find((x) => moveById(x).kind === "attack")) : can.filter((id) => !(uses && f.adv && f.adv.trick && f.adv.trick.id === "silat" && id === f.adv.wrote && can.length > 1)).sort((x, y) => (m.usedAt?.[x] || 0) - (m.usedAt?.[y] || 0));
      if (spot) { if (Math.hypot(spot.x - m.x, spot.y - m.y) > 5) AB.input(a, { goTo: { x: spot.x, y: spot.y } }); }
      else if (!f.hidden && d > 46) AB.input(a, { goTo: { x: f.x + ((m.x - f.x) / d) * 34, y: f.y + ((m.y - f.y) / d) * 34 } });
      const there = up ? true : uses && t >= KNOWS && READY[AREA] ? READY[AREA](a, f, m) : !spot || AREA !== "mines" || Math.hypot(spot.x - m.x, spot.y - m.y) < 12; // (who knows about the gaps writes in one)
      if (!f.hidden && there && d < (spot ? 110 : 80) && list.length) { (m.usedAt ||= {})[list[0]] = t; AB.input(a, { attack: list[0] }); hits++; if (OPEN.has(mode) || (READY[AREA] && READY[AREA](a, f, m)) || (AREA === "mines" && (mode === "lies" ? onClean(f, f.adv, m.x, m.y) : gapAt(f.adv || { gaps: [] }, m.x, m.y)))) onIdea++; }
    }
    AB.step(a, DT);
  }
  return { st: W.done(), won: f.hp <= 0 || !!f.leave, t, hits, cards, lost: lost / full, opens, dealt, onIdea: onIdea / Math.max(1, hits), modes, words: (f.adv && f.adv.won) || 0, log: (f.adv && f.adv.log) || [] };
}
const WAITS = [];
const OPEN = new Set(["dry", "out", "curls", "whole"]); // (their openings)
if (STAGGER) { const r = []; for (let s = 1; s <= N; s++) r.push(fight(s, { ideas: true, uses: KNOWS < 1e9, dodge: DODGE })); console.log(AREA.padEnd(10), line(r)); if (WAITS.length) { WAITS.sort((x, y) => x - y); console.log(`   at the mark: ${WAITS.length} waits, half of them under ${WAITS[WAITS.length >> 1].toFixed(1)} s, nine in ten under ${WAITS[Math.floor(WAITS.length * 0.9)].toFixed(1)} s`); } if (args.includes("--modes")) { const d = {}, m = {}; for (const x of r) { for (const k in x.dealt) d[k] = (d[k] || 0) + x.dealt[k] / N; for (const k in x.modes) m[k] = (m[k] || 0) + x.modes[k] / N; } console.log("   openings", (r.reduce((q, x) => q + x.opens, 0) / N).toFixed(1), " damage by mode", Object.entries(d).map(([k, n]) => `${k} ${Math.round(100 * n)}%`).join(", "), " seconds", Object.entries(m).map(([k, n]) => `${k} ${n.toFixed(0)}`).join(", ")); } process.exit(0); }
const mean = (r, k) => r.reduce((s, x) => s + x[k], 0) / r.length;
for (const [name, o] of [["today, varied", { ideas: false }], ["today, one attack", { ideas: false, one: true }], ["new, varied, uses it", { ideas: true, uses: true }], ["new, varied, guesses", { ideas: true }], ["new, one attack, uses it", { ideas: true, one: true, uses: true }], ["new, one attack, guesses", { ideas: true, one: true }], ["new, varied, never dodges", { ideas: true, dodge: 0 }]]) {
  const r = []; for (let s = 1; s <= N; s++) r.push(fight(s, o));
  console.log(name.padEnd(28), `won ${Math.round((100 * r.filter((x) => x.won).length) / N)}%  time ${mean(r, "t").toFixed(0)} s  attacks ${mean(r, "hits").toFixed(1)}  cards ${mean(r, "cards").toFixed(1)}  health lost ${(100 * mean(r, "lost")).toFixed(0)}%  openings ${mean(r, "opens").toFixed(1)}  hits in them ${(100 * mean(r, "onIdea")).toFixed(0)}%`, AREA === "archive" ? `words home ${mean(r, "words").toFixed(1)}` : "", args.includes("--modes") ? JSON.stringify(r[0].modes) : "");
  if (args.includes("--log")) { const c = {}; for (const x of r) for (const k of x.log) c[k] = (c[k] || 0) + 1; console.log("   ", JSON.stringify(c)); }
}
