// Adventure gap sim: how long does a player who walks about have nobody to fight, and why? (Chris, 2026-12-29: "it seems
// like I don't really get many creatures"; no longer than about 20 s in the first zones, less in later ones.)
//
//   node tools/game_sim/adventure-gap-sim.mjs [maps = 40] [seconds = 120] [--only shore,willow] [--root <a checkout>] [--json]
//        [--walker] (goes on walking and fights only what comes within 70 px; else whatever comes within 130 px)
//        [--far] (the old way: all over the map, by the clock) [--peace] (never attacks, only walks)
//        [--hurt] (health held at about a third: one enemy fewer comes)
//
// By the rules everyone plays. The player walks from find to find, then across the area. A gap: the seconds ON FOOT with
// no enemy in the window that can be reached (standing still, a card, a pause don't count). `why` is what kept the next
// one away in the gaps over 12 s (advnear.js whyOf). `cards` a minute: the flashcards the fights cost.
import { pathToFileURL } from "node:url";
import { resolve } from "node:path";
import { answerCard, startRules } from "./real-rules.mjs";

const args = process.argv.slice(2);
const flag = (n, d) => { const i = args.indexOf(n); return i >= 0 ? args.splice(i, 2)[1] : d; };
const bool = (n) => { const i = args.indexOf(n); if (i >= 0) args.splice(i, 1); return i >= 0; };
const ROOT = flag("--root", null), ONLY = flag("--only", ""), JSONL = bool("--json"), WALKER = bool("--walker"), HURT = bool("--hurt"), FAR = bool("--far"), PEACE = bool("--peace");
const from = (p) => import(ROOT ? pathToFileURL(resolve(ROOT, p)).href : new URL(`../../${p}`, import.meta.url).href);
const AB = await from("web/js/game/advbattle.js"), NR = await from("web/js/game/advnear.js"), { walksFrom } = await from("web/js/game/advreach.js");
const { fighters, wildTeam } = await from("web/js/game/battle.js"), { rng } = await from("web/js/game/genome.js");
const RULES = ROOT ? (await from("tools/game_sim/real-rules.mjs")).startRules(true, {}) : startRules(true, {});
if (FAR) RULES.near = false;
const MAPS = Number(args[0]) || 40, SECS = Number(args[1]) || 120, DT = 1 / 30, W = 180, H = 200, FIGHT = WALKER ? 70 : 130;
const TIER = { shore: 0, willow: 0, wells: 0, pass: 0, ember: 1, storm: 1, grotto: 2, mistmere: 2, dungeon: 3, fort: 3, mines: 3, archive: 4 };
const ask = () => ({ uid: "u", prompt: "p", sentence: "", options: ["a", "b", "c", "d"], answer: 0, reverse: false });
const dist = (p, q) => Math.hypot(p.x - q.x, p.y - q.y), pct = (l, k) => (l.length ? [...l].sort((x, y) => x - y)[Math.min(l.length - 1, Math.floor(l.length * k))] : 0);

function walk(area, seed, o) {
  const rand = rng(seed), r = rng(seed * 7 + 1), n = TIER[area];
  const a = AB.newArea({ area, team: fighters(null, wildTeam(rng(seed), 3)), cards: 400, ask, rand, seed, auto: true, run: { cleared: n, minutes: 5 * n }, ...RULES });
  const me = () => a.inst.mine[a.inst.me], ai = a.inst.ai.me, seen = new Set(), met = new Set(), floor = (p) => (a.floors && AB.floorOf ? AB.floorOf(a, p) : 0);
  let goal = null, since = 0, gap = 0, why = {}, reach = null, last = null, worst = 0, fresh = 0, lone = 0;
  const shut = () => { if (gap > 0.5) o.gaps.push(gap); if (gap > 12) for (const k in why) o.why[k] = (o.why[k] || 0) + why[k]; worst = Math.max(worst, gap); gap = 0; why = {}; };
  for (let i = 0; i < SECS / DT && !a.over; i++) {
    const t = i * DT, m = me();
    if (!m) break;
    for (const c of a.inst.mine) c.hp = c.max * (HURT ? 0.35 : 1);
    const live = a.foes.filter((f) => !f.leave && !f.guardian && !f.hidden && floor(f) === floor(m));
    if (i % 8 === 0) {
      reach = walksFrom(a.map, m.x, m.y, (x, y) => a.ground.canStand(a.map, x, y, { type: m.type, species: m.species }), 26);
      const foe = PEACE ? null : live.filter((f) => dist(f, m) < FIGHT && reach.far(f.x, f.y) < 260).sort((x, y) => dist(x, m) - dist(y, m))[0];
      a.inst.ai.me = foe ? ai : null;
      if (goal && (dist(goal, m) < 40 || t - since > 20)) { seen.add(goal.id); goal = null; }
      if (!goal) {
        const th = a.things.filter((x) => !x.hidden && !seen.has(x.id) && floor(x) === floor(m)).sort((x, y) => dist(x, m) - dist(y, m))[0];
        goal = th ? { id: th.id, x: th.x, y: th.y } : { id: -i, x: 40 + r() * (a.width - 80), y: 40 + r() * ((a.map.floors ? a.map.floors[0].rows * 16 : a.height) - 80) };
        since = t;
      }
      if (i % 24 === 0) AB.input(a, { goTo: foe ? { x: foe.x, y: foe.y } : { x: goal.x, y: goal.y } });
      if (foe && i % 16 === 0) AB.input(a, { attack: m.moves[0] });
      o.quiz += a.inst.quiz && a.inst.quiz.card && last !== a.inst.quiz ? 1 : 0; last = a.inst.quiz;
    }
    answerCard(AB, a, { rand: r, think: 0 });
    if (a.inst.aiming) AB.fire(a);
    const x0 = m.x, y0 = m.y;
    for (const e of AB.step(a, DT)) if (e.kind === "foe-down") { o.beaten++; o.letters += e.letters || 0; } else if (e.kind === "hit" && e.target === "me") o.dmg += (e.dmg || 0) / Math.max(1, m.max);
    const p = me(), walked = p && Math.hypot(p.x - x0, p.y - y0) > 0.3;
    const there = live.filter((f) => !f.leave && Math.abs(f.x - p.x) < W && Math.abs(f.y - p.y) < H && reach.far(f.x, f.y) < dist(f, p) * 1.7 + 80);
    for (const f of there) if (!met.has(f.id)) { met.add(f.id); if (lone > 0.5) o.lone.push(lone); lone = 0; o.met++; }
    o.most = Math.max(o.most, a.foes.filter((f) => !f.leave && !f.guardian).length); o.view = Math.max(o.view, there.length); o.t += DT;
    if (there.length) shut(); else if (walked) { gap += DT; lone += DT; o.none += DT; const k = NR.whyOf ? NR.whyOf(a) || "none" : "?"; why[k] = (why[k] || 0) + DT; }
  }
  shut(); o.worst.push(worst); if (lone > 0.5) o.lone.push(lone);
}
const fresh = () => ({ gaps: [], worst: [], lone: [], why: {}, quiz: 0, beaten: 0, letters: 0, dmg: 0, most: 0, view: 0, met: 0, t: 0, none: 0 });
for (const area of Object.keys(TIER).filter((x) => !ONLY || ONLY.split(",").includes(x))) {
  const o = fresh();
  for (let k = 0; k < MAPS; k++) walk(area, 7100 + k * 13, o);
  if (JSONL) { console.log(JSON.stringify([area, o])); continue; }
  const min = o.t / 60, sum = Object.values(o.why).reduce((n, x) => n + x, 0) || 1, f = (x, d = 0) => x.toFixed(d).padStart(4);
  console.log(area.padEnd(9), `gap mid${f(pct(o.gaps, 0.5))} 9in10${f(pct(o.gaps, 0.9))} worst${f(Math.max(...o.gaps))} | maps with one over 20 s: ${o.worst.filter((x) => x > 20).length}/${MAPS} | alone ${Math.round((100 * o.none) / o.t)}% | met/min${f(o.met / min, 1)} beaten${f(o.beaten / min, 1)} letters${f(o.letters / min)} cards${f(o.quiz / min, 1)} hurt ${Math.round((100 * o.dmg) / min)}% | most ${o.most}, in view ${o.view} |`,
    Object.entries(o.why).sort((x, y) => y[1] - x[1]).slice(0, 5).map(([k, v]) => `${k} ${Math.round((100 * v) / sum)}%`).join(", "));
}
