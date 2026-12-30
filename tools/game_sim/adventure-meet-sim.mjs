// Adventure meet sim: how often does a player meet an enemy? (Chris, 2026-12-29: "I don't really get many creatures.")
//
//   node tools/game_sim/adventure-meet-sim.mjs --real [runs = 4] [seconds = 180] [--only shore,willow] [--root <a checkout>]
//        [--boss] (the Waystone is awake and the player walks away from its boss) [--far] (the old way: all over the map, by
//        the clock) [--who] (instead: a new player's level 5 team, a middle one and a strong level 80 one, in the first,
//        third and sixth area of a run, health as it is: a team that is out counts as a defeat and starts afresh)
//        [--real] THE RULES EVERYONE PLAYS (real-rules.mjs); without it the old rules, as in the other sims
//        [--stay 5] (minutes already spent in the area) [--slow 20] (seconds over each card)
//
// The player walks a normal route: from the start to the nearest chest, find or stone not yet seen, and so on, then
// across the area, and fights whatever comes within FIGHT px. By the rules everyone plays (real-rules.mjs). Health is
// filled up, so a defeat never cuts a walk short: what a run costs is adventure-run-sim.mjs's to say.
//
// Printed for each area: seconds until the first enemy is in view, how long the stretches without one are (middle, 9 in
// 10, longest), the share of time with none in view, how many are in view and within one and a half windows, enemies
// beaten and health lost a minute, the most in the area and in view at once (a phone's drawing), and `pops`: enemies
// that came in inside the window or just beside it (never wanted).
import { pathToFileURL } from "node:url";
import { resolve } from "node:path";

const args = process.argv.slice(2);
const flag = (n, d) => { const i = args.indexOf(n); return i >= 0 ? args.splice(i, 2)[1] : d; };
const bool = (n) => { const i = args.indexOf(n); if (i >= 0) args.splice(i, 1); return i >= 0; };
const ROOT = flag("--root", null), ONLY = flag("--only", ""), BOSS = bool("--boss"), FAR = bool("--far"), WHO = bool("--who"), STAY = Number(flag("--stay", 0)), SLOW = Number(flag("--slow", 0)), JSONL = bool("--json");
const from = (p) => import(ROOT ? pathToFileURL(resolve(ROOT, p)).href : new URL(`../../${p}`, import.meta.url).href);
const AB = await from("web/js/game/advbattle.js"), { fighters, wildTeam } = await from("web/js/game/battle.js"), { rng } = await from("web/js/game/genome.js");
const IT = await from("web/js/game/advitems.js"), { newGenome } = await from("web/js/game/genome.js");
const PL = await from("web/js/game/bossplaces.js").catch(() => null);
import { answerCard, startRules, oldRulesNote } from "./real-rules.mjs";
const REAL = bool("--real"), RR = ROOT ? await from("tools/game_sim/real-rules.mjs") : { startRules }, RULES = { ...(ROOT ? RR.startRules(REAL, {}) : startRules(REAL, {})), ...(FAR ? { near: false } : {}) };
oldRulesNote(REAL);
const RUNS = Number(args[0]) || 4, SECS = Number(args[1]) || 180, DT = 1 / 30;
const VIEW = { w: 360, h: 280 }, FIGHT = 130; // (a phone's window, px of the map)
const TIER = { shore: 0, willow: 0, wells: 0, pass: 0, ember: 1, storm: 1, grotto: 2, mistmere: 2, dungeon: 3, fort: 3, mines: 3, archive: 4 };
const ask = () => ({ uid: "u", prompt: "p", sentence: "", options: ["a", "b", "c", "d"], answer: 0, reverse: false });
const dist = (p, q) => Math.hypot(p.x - q.x, p.y - q.y);
const q = (l, k) => { const s = [...l].sort((x, y) => x - y); return s.length ? s[Math.min(s.length - 1, Math.floor(s.length * k))] : 0; };

const PLAYERS = { "new, level 5": { growth: 0.05, items: 0.5, right: 0.7 }, "middle": { growth: 0.4, items: 1, right: 0.85 }, "strong, level 80": { growth: 0.8, items: 1.6, right: 0.95 } };
function walk(area, seed, out, who = null, n = TIER[area]) {
  const rand = rng(seed), r = rng(seed * 7 + 1), team = who ? Array.from({ length: 3 }, () => Object.assign(newGenome((rand() * 2 ** 32) >>> 0), { growth: who.growth })) : wildTeam(rng(seed), 3);
  const a = AB.newArea({ area, team: fighters(null, team, who ? { wild: true, vsGame: true } : {}), cards: 400, ask, rand, seed, auto: true, run: { cleared: n, minutes: 5 * n + STAY }, ...RULES });
  if (who) { const ir = rng(seed ^ 0x17e5); for (let i = 0; i < Math.round(3.5 * who.items * n); i++) AB.addItem(a, IT.rollChest("satchel", ir, a.run.items)[0]); }
  const me = () => a.inst.mine[a.inst.me], ai = a.inst.ai.me, seen = new Set(), known = new Map();
  const floor = (p) => (a.floors && AB.floorOf ? AB.floorOf(a, p) : 0);
  if (BOSS) { a.phase = "guardian"; a.foes = []; if (a.place) PL.arm(a); }
  const inView = (f, k = 1) => Math.abs(f.x - me().x) < (VIEW.w / 2) * k && Math.abs(f.y - me().y) < (VIEW.h / 2) * k && floor(f) === floor(me());
  let goal = null, since = 0, first = null, gap = 0, walked = false;
  for (let i = 0; i < SECS / DT; i++) {
    if (a.over) { out.defeats = (out.defeats || 0) + 1; break; }
    const t = i * DT, m = me();
    if (!m) break;
    if (!who) for (const c of a.inst.mine) c.hp = c.max;
    const live = a.foes.filter((f) => !f.leave && !f.guardian);
    if (i % 8 === 0) {
      const foe = live.filter((f) => dist(f, m) < FIGHT && floor(f) === floor(m) && a.inst.ground.canStand(a.inst.map, f.x, f.y, { type: m.type, species: m.species })).sort((x, y) => dist(x, m) - dist(y, m))[0];
      a.inst.ai.me = foe ? ai : null;
      if (goal && (dist(goal, m) < 40 || t - since > 20)) { seen.add(goal.id); goal = null; }
      if (!goal) {
        const th = a.things.filter((x) => !x.hidden && !seen.has(x.id) && floor(x) === floor(m)).sort((x, y) => dist(x, m) - dist(y, m))[0];
        goal = th ? { id: th.id, x: th.x, y: th.y } : { id: -i, x: 40 + r() * (a.width - 80), y: 40 + r() * ((a.map.floors ? a.map.floors[0].rows * 16 : a.height) - 80) };
        since = t;
      }
      if (i % 24 === 0) AB.input(a, { goTo: foe ? { x: foe.x, y: foe.y } : { x: goal.x, y: goal.y } });
      if (foe && i % 16 === 0) AB.input(a, { attack: m.moves[0] });
    }
    answerCard(AB, a, { rand: r, think: SLOW, ...(who ? { right: who.right } : {}) });
    if (a.inst.aiming) AB.fire(a);
    for (const e of AB.step(a, DT)) {
      if (e.kind === "foe-down") { out.beaten++; out.letters += e.letters || 0; }
      else if (e.kind === "hit" && e.target === "me") out.dmg += (e.dmg || 0) / Math.max(1, m.max);
    }
    for (const f of a.foes) if (f.cameAt && known.get(f.id) !== f.cameAt) { known.set(f.id, f.cameAt); out.came++; if (dist(f, me()) < 325) out.pops++; } // (come in by advnear.js, new or from far off)
    const now = a.foes.filter((f) => !f.leave && !f.guardian), v = now.filter((f) => inView(f)).length;
    if (v && first == null) first = t;
    if (v) { if (gap > 0.5 && walked) out.gaps.push(gap); gap = 0; walked = true; } else gap += DT;
    out.t += DT; out.none += v ? 0 : DT; out.view += v * DT; out.near += now.filter((f) => inView(f, 1.5)).length * DT;
    out.most = Math.max(out.most, now.length); out.mostView = Math.max(out.mostView, v);
  }
  if (gap > 0.5) out.gaps.push(gap);
  out.hand += a.run.hand || 1;
  out.first.push(first == null ? SECS : first);
}
const fresh = () => ({ first: [], gaps: [], t: 0, none: 0, view: 0, near: 0, beaten: 0, letters: 0, dmg: 0, came: 0, pops: 0, most: 0, mostView: 0, defeats: 0, hand: 0 });
const total = [];
if (WHO) for (const [name, who] of Object.entries(PLAYERS)) for (const [zone, areas] of [[1, ["shore", "willow", "wells"]], [3, ["grotto", "mistmere", "storm"]], [6, ["dungeon", "mines", "fort"]]]) {
  const o = fresh();
  for (const area of areas) for (let k = 0; k < RUNS; k++) walk(area, 7100 + k * 13, o, who, zone - 1);
  console.log(`${name}, area ${zone}:`.padEnd(26), `hand ${(o.hand / RUNS / areas.length).toFixed(2)} defeats ${o.defeats}/${RUNS * areas.length}`); line("", o);
}
if (!WHO) for (const area of Object.keys(TIER).filter((x) => !ONLY || ONLY.split(",").includes(x))) {
  const o = fresh();
  for (let k = 0; k < RUNS; k++) walk(area, 7100 + k * 13, o);
  total.push([area, o]);
  if (!JSONL) line(area, o); else console.log(JSON.stringify([area, o]));
}
function line(area, o) {
  const min = o.t / 60;
  console.log(area.padEnd(9), "first", q(o.first, 0.5).toFixed(0).padStart(4), "worst", Math.max(...o.first).toFixed(0).padStart(4), "| gap mid", q(o.gaps, 0.5).toFixed(0).padStart(3), "9in10", q(o.gaps, 0.9).toFixed(0).padStart(3), "max", Math.max(0, ...o.gaps).toFixed(0).padStart(3),
    "| none", `${Math.round((100 * o.none) / o.t)}%`.padStart(4), "| view", (o.view / o.t).toFixed(1), "near", (o.near / o.t).toFixed(1), "| beaten/min", (o.beaten / min).toFixed(1).padStart(4), "letters/min", (o.letters / min).toFixed(0).padStart(4), "hurt/min", `${Math.round((100 * o.dmg) / min)}%`.padStart(4), "| most", o.most, "in view", o.mostView, "pops", o.pops, `of ${o.came}`);
}
if (!JSONL && total.length > 1) {
  const all = fresh();
  for (const [, o] of total) for (const k of Object.keys(all)) if (Array.isArray(all[k])) all[k].push(...o[k]); else if (/^most/.test(k)) all[k] = Math.max(all[k], o[k]); else all[k] += o[k];
  line("ALL", all);
}
