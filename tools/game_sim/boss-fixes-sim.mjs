// El Testigo and the eight mini bosses (prototypes adv_bosses_new, adv_minibosses), fought by scripts in different ways, in
// the real engine with the real rules: is using the idea quicker and safer than guessing, does standing still cost clearly
// more, and does the idea show at all?   (as ideas-sim.mjs for the guardians; no person)
//   node tools/game_sim/boss-fixes-sim.mjs [witness,alicanto,... | all] [fights 16] --real [--levels] [--in fort] [--each]
//   --miniart: as they stand and lie in their drawn pictures (adv_mini_art)
//   --real: the rules everyone plays;  --levels: with the levels as they will be (hills, second floors, the new ground: the
//   switches these bosses come with);  --in: another area it lives in. Cíbola is always its own map (area id "wells"; until
//   2026-12-25 this file said "canyon", which is no area's id, so El Testigo and the Alicanto were measured in a wood)
//   uses it   knows what the fight is about (PLAN);  guesses: walks up and hits, steps out of 7 warnings in 10
//   saw it    in how many fights the idea came up at all;  reads: the pieces read out to El Testigo
const AB = await import("../../web/js/game/advbattle.js"), LB = await import("../../web/js/game/livebattle.js");
const { fighters, wildTeam } = await import("../../web/js/game/battle.js"), { moveById } = await import("../../web/js/game/data.js"), { rng } = await import("../../web/js/game/genome.js");
import { oldRulesNote, startRules } from "./real-rules.mjs";
import { AREAS as REAL_AREAS } from "../../web/js/game/advareas.js";
import { joined } from "../../web/js/game/advreach.js";
import { CLUMSY, DODGE, DONE, TEAM, KNOWS, SEES, STAGGER, WRONG, line, watch, wrongTap } from "./stagger.mjs";
const REAL = process.argv.includes("--real"), LEVELS = process.argv.includes("--levels"), IN = process.argv.includes("--in") ? process.argv[process.argv.indexOf("--in") + 1] : null, { DT, guardian, wayOut } = await import("./walkout.mjs");
const AREAS = { witness: "wells", alicanto: "wells", dokkaebi: "willow", dahu: "pass", karkadann: "ember", kui: "storm", bluecap: "grotto", berberoka: "mistmere", amphisbaena: "fort" };
for (const id of [...Object.values(AREAS), ...(IN ? [IN] : [])]) if (!REAL_AREAS[id]) throw new Error(`no such area: ${id}`); // (an unknown id would quietly be Willow falls)
const ask = () => ({ uid: "u", prompt: "p", sentence: "", options: ["a", "b", "c", "d"], answer: 0, reverse: false }), far = (p, q) => Math.hypot(p.x - q.x, p.y - q.y);
const IDEA = { witness: (f) => f.show && f.show.stuck, alicanto: (f, s) => s.mode === "full", dokkaebi: (f, s) => s.hats > 0, kui: (f, s) => s.kept > 0, dahu: (f, s) => s.mode === "down", karkadann: (f, s) => s.stones > 1, bluecap: (f, s) => s.mode === "caught", berberoka: (f, s) => s.took > 0, amphisbaena: (f, s) => s.mode === "swap" };
const PLAN = { // {spot, hold}
  witness: (a, f, m) => { const t = a.things.find((q) => q.of === f.id && q.kind === "stone" && !q.secret && !q.lit); return t ? { spot: { x: t.x, y: t.y + (t.chest ? 14 : 6) }, read: t.id } : {}; }, // (to the writing, hitting what is in reach on the way)
  alicanto: (a, f, m, s) => s.mode === "full" || (s.mode === "hungry" && !s.first && a.inst.time - s.at < 1.4) ? {} : { hold: true, spot: (() => { const l = a.things.filter((t) => t.kind === "gold_lump" && t.of === f.id && !t.eaten); return l.some((q) => far(q, m) < 44) ? { x: f.x + (f.x - l[0].x) * 0.6, y: f.y + 60 } : { x: m.x, y: m.y }; })() },
  dokkaebi: (a, f, m, s) => { const h = a.things.find((t) => t.kind === "magic_hat" && t.of === f.id); const p = s.mode === "hat" && f.show && (f.show.prints || []).find((q) => q.last && q.row === 0); return h ? { spot: { x: h.x, y: h.y } } : p ? { spot: { x: p.x, y: p.y } } : f.hidden ? { hold: true, spot: { x: m.x, y: m.y } } : { spot: { x: m.x, y: m.y } }; }, // (onto its newest print)
  kui: (a, f, m, s) => { const z = a.zones.find((q) => q.foe === f.id && q.move === "kui_ring" && s.counted !== q.id), n = far(m, f) || 1; if (z && z.gapAt != null) return { spot: { x: z.x + Math.cos(z.gapAt) * 56, y: z.y + Math.sin(z.gapAt) * 56 } }; return n < 44 || n > 70 ? { spot: { x: f.x + ((m.x - f.x) / n) * 56, y: f.y + ((m.y - f.y) / n) * 56 } } : { spot: { x: m.x, y: m.y } }; },
  dahu: (a, f, m, s) => { if (s.mode === "down") return {}; if (!s.c || s.mode !== "lap") return { hold: true, spot: { x: m.x, y: m.y } }; let b = null; for (let q = 0; q < 16; q++) { const x = s.c.x + Math.cos(q * 0.393) * 120, y = s.c.y + Math.sin(q * 0.393) * 100; if (!a.ground.canStand(a.map, x, y, { type: m.type, species: m.species })) continue; const d = far(m, { x, y }) - 0.4 * far(f, { x, y }); if (!b || d < b.d) b = { x, y, d }; } return { hold: true, spot: b }; },
  karkadann: (a, f, m, s) => { const t = a.things.filter((q) => q.kind === "horn_stone" && q.of === f.id && q.hits < 2).sort((p, q) => far(p, m) - far(q, m))[0]; if (!t) return {}; const n = far(t, f) || 1; return { spot: { x: t.x + ((f.x - t.x) / n) * 26, y: t.y + ((f.y - t.y) / n) * 26 } }; },
  bluecap: () => ({}),
  berberoka: (a, f, m, s) => { const l = a.things.filter((t) => t.kind === "bait_fish" && t.of === f.id && !t.fed).sort((p, q) => far(p, m) - far(q, m)); if (l.length) return { spot: { x: l[0].x, y: l[0].y } }; const z = a.zones.find((q) => q.foe === f.id && q.move === "berberoka_flood" && !q.landed), n = far(m, f) || 1; return z && n < z.r + 14 ? { spot: { x: f.x + ((m.x - f.x) / n) * (z.r + 22), y: f.y + ((m.y - f.y) / n) * (z.r + 22) } } : {}; },
  amphisbaena: (a, f, m, s) => { if (!s.c) return {}; const w = s.flat ?? s.ang, across = (m.x - s.c.x) * Math.cos(w) + (m.y - s.c.y) * Math.sin(w) > (a.miniArt ? -14 : 0); const u = { x: Math.cos(w), y: Math.sin(w) }; if (across) { const near = (m.x - s.c.x) * -u.y + (m.y - s.c.y) * u.x >= 0 ? 1 : -1, open = (p) => a.ground.canStand(a.map, p.x, p.y, { type: m.type, species: m.species }) && !!(a.ground.findPath(a.map, { x: m.x, y: m.y }, p, { type: m.type, species: m.species }) || []).length, by = (side) => ({ x: s.c.x - u.y * side * 58 - u.x * 20, y: s.c.y + u.x * side * 58 - u.y * 20 }); if (s.wayAt == null || a.inst.time > s.wayAt + 3) { s.wayAt = a.inst.time; s.way = [near, -near].find((q) => open(by(q))) || 0; } const wide = { x: s.c.x - u.y * s.way * 46 + u.x * 6, y: s.c.y + u.x * s.way * 46 + u.y * 6 }, past = (m.x - s.c.x) * u.x + (m.y - s.c.y) * u.y < 12; if (s.way && !past && open(wide)) return { hold: true, spot: wide }; /* (round the coils, not into them) */ return { hold: true, spot: s.way ? by(s.way) : { x: s.c.x - u.x * 70, y: s.c.y - u.y * 62 } }; } return { hold: s.on === 1, spot: { x: s.c.x - u.x * 84, y: s.c.y - u.y * 74 } }; },
};
const rules = (id) => startRules(REAL, { jump: LEVELS, high: LEVELS, floors: LEVELS, levelArt: LEVELS, bossesNew: id === "witness", minibosses: id !== "witness" });
export function fight(id, seed, { one, uses, dodge = 0.7 }) {
  const rand = rng(seed * 31 + 7), a = AB.newArea({ area: IN || AREAS[id], team: fighters(null, wildTeam(rng(seed), TEAM)), cards: 400, ask, rand, seed, auto: false, run: { cleared: DONE }, ...rules(id) }); if (process.argv.includes("--miniart")) a.miniArt = true;
  const f = id === "witness" ? guardian(a) : a.foes.find((q) => q.kind === id); if (!f) return null;
  if (a.floors) a.floors.links = []; // (the script would back down a staircase and stand there for good; a person comes up again)
  const me = () => a.inst.mine[a.inst.me], full = a.inst.mine.reduce((s, c) => s + c.max, 0), hp0 = new Map(a.inst.mine.map((c) => [c, c.hp])), seen = new Set();
  if (id !== "witness") { let p = null; const at = { inst: a.inst, map: a.map, high: a.high }, by = { x: f.x, y: f.y }, can = (x, y) => a.ground.canStand(a.map, x, y, { type: me().type, species: me().species }); for (let r = 88; r < 150 && !p; r += 10) for (let q = 0; q < 16 && !p; q++) { const x = f.x + Math.cos(q * 0.393) * r, y = f.y + Math.sin(q * 0.393) * r; if (can(x, y) && joined(at, by, x, y, can)) p = { x, y }; } if (!p) return null; Object.assign(me(), p, { vx: 0, vy: 0 }); }
  const W = watch(); let off = null;
  let t = 0, at = 0, hits = 0, cards = 0, move = null, lost = 0, start = null, wait = 0, saw = 0, reads = 0, clock = Date.now() + 1e7;
  for (; t < 180 && !a.over && f.hp > 0 && !f.leave; t += DT) {
    if (IDEA[id](f, f.adv || {})) saw = 1;
    const m = me(), q = a.inst.quiz; a.foes = a.foes.filter((o) => o === f || o.of === f.id);
    if (start == null && (f.hp < f.max || (f.adv && f.adv.mode && f.adv.mode !== "rest"))) start = t;
    for (const c of a.inst.mine) { const h = hp0.get(c); if (c.hp < h) lost += h - c.hp; hp0.set(c, c.hp); }
    W.step(f, DT, !!(q && q.card));
    if (q && q.card) { cards++; AB.cardAnswer(a, { remembered: rand() < 0.8, ms: 4000, word: "word" + cards }); AB.step(a, DT); continue; }
    if (q) { if ((at += DT) > 2.5) { at = 0; cards++; AB.answer(a, rand() < 0.8 ? q.q.answer : (q.q.answer + 1) % 4); } AB.step(a, DT); continue; }
    if (a.inst.aiming) AB.fire(a);
    if (m.fainted) { const k = a.inst.mine.findIndex((c) => !c.fainted); if (k < 0) break; AB.input(a, { swap: k }); AB.step(a, DT); continue; }
    const zs = a.zones.filter((z) => z.foe === f.id && !z.landed), fresh = zs.filter((z) => !seen.has(z.id) && z.t >= SEES);
    if (fresh.length) { for (const z of fresh) seen.add(z.id); move = rand() < (uses && fresh.some((z) => z.move === "kui_ring") ? 1 : dodge) ? wayOut({ m, zones: zs, stand: (x, y) => a.ground.canStand(a.map, x, y, { type: m.type, species: m.species }), speedAt: () => LB.speedOf(m.spd) }) : null; if (move) move.until = t + Math.max(...zs.map((z) => z.warn - z.t)) + 0.1; }
    if (WRONG && !off && !zs.length && !f.worn && rand() < WRONG * DT) off = wrongTap(m, t, rand);
    if (off && t >= off.until) off = null;
    if (off) AB.input(a, { goTo: { x: off.x, y: off.y } });
    else if (move && move.r && t < move.until) AB.input(a, { goTo: { x: move.x, y: move.y } });
    else {
      move = null; const d = far(f, m), p = uses && !(STAGGER && f.worn) ? PLAN[id](a, f, m, f.adv || {}) : {};
      const can = m.moves.filter((x) => moveById(x).kind === "attack" && !LB.whyNot(a.inst, "me", x)), list = one ? can.filter((x) => x === m.moves.find((y) => moveById(y).kind === "attack")) : can.sort((x, y) => (m.usedAt?.[x] || 0) - (m.usedAt?.[y] || 0));
      if (p.spot) { if (far(p.spot, m) > 5) AB.input(a, { goTo: { x: p.spot.x, y: p.spot.y } }); } else if (!f.hidden && d > 46) AB.input(a, { goTo: { x: f.x + ((m.x - f.x) / d) * 34, y: f.y + ((m.y - f.y) / d) * 34 } });
      if (p.hold) wait += DT;
      if (p.read && (AB.nearThing(a) || {}).thing === p.read && AB.openSeal(a, p.read).ok) { AB.sealAnswer(a, { remembered: rand() < 0.8, word: "word" + cards, uid: "r" + cards }, (clock += 1e7)); AB.closeSeal(a); cards++; reads++; AB.step(a, DT); continue; }
      if (!f.hidden && !p.hold && d < (p.spot ? 100 : 80) && list.length) { (m.usedAt ||= {})[list[0]] = t; AB.input(a, { attack: list[0] }); hits++; }
    }
    AB.step(a, DT);
  }
  return { st: W.done(), won: f.hp <= 0 || !!f.leave, t: t - (start || 0), hits, cards, lost: lost / full, wait: wait / Math.max(1, t - (start || 0)), saw, reads };
}
if (!REAL) console.log(oldRulesNote(REAL));
const ids = process.argv[2] && process.argv[2] !== "all" ? process.argv[2].split(",") : Object.keys(AREAS), N = +process.argv[3] || 16, mean = (r, k) => r.reduce((s, x) => s + x[k], 0) / r.length;
if (STAGGER) { for (const id of ids) { const r = []; for (let s = 1; s <= N; s++) { const x = fight(id, s, { uses: KNOWS < 1e9, dodge: DODGE }); if (x) r.push(x); } console.log(id.padEnd(12), r.length ? line(r) : "no foe"); } process.exit(0); }
for (const id of ids) for (const [name, o] of [["varied, uses it", { uses: true }], ["varied, guesses", {}], ["one attack, uses it", { one: true, uses: true }], ["one attack, guesses", { one: true }], ["never dodges", { dodge: 0 }]]) {
  const r = []; for (let s = 1; s <= N; s++) { const x = fight(id, s, o); if (x) r.push({ ...x, seed: s }); }
  if (!r.length) { console.log(id, "no foe"); break; }
  if (process.argv.includes("--each")) console.log("   each (seed:s, * not won):", r.map((x) => `${x.seed}:${x.t.toFixed(0)}${x.won ? "" : "*"}`).join(" ")); // (a fight that never ends hides in a mean)
  console.log(id.padEnd(12), name.padEnd(20), `won ${Math.round(100 * r.filter((x) => x.won).length / r.length)}% of ${r.length}  time ${mean(r, "t").toFixed(0)} s  attacks ${(mean(r, "cards") - mean(r, "reads")).toFixed(1)}  cards ${mean(r, "cards").toFixed(1)}  lost ${(100 * mean(r, "lost")).toFixed(1)}%  waits ${(100 * mean(r, "wait")).toFixed(0)}%  saw it ${(100 * mean(r, "saw")).toFixed(0)}%${id === "witness" ? "  reads " + mean(r, "reads").toFixed(1) : ""}`);
}
