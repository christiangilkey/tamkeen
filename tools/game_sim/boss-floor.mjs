// The fairness floor of every Adventure boss, measured (the owner, 2026-12-24: the lessons of the skill boss-design
// for "all of our bosses"). One line an attack: how long it warns, how many players who react in 0.3 s and take the
// shortest straight way out are struck, how many have no such way at all, how far they must walk, and the rest after it.
//   node tools/game_sim/boss-floor.mjs [guardians|minis|witness|all] [--only fort,mines] [--seeds 4] [--secs 120] [--cues] [--ideas] [--fair] [--levels]
// (--real: the rules everyone plays, as in the other Adventure sims; use it. --cues: with the area's own dangers left on; --ideas: with the prototype adv_boss_ideas, its new fights; --fair: with adv_fair_warnings; --levels: on the levels as they will be, hills, second floors, the new ground.) Nobody jumps.
import * as AB from "../../web/js/game/advbattle.js";
import { GUARDIANS } from "../../web/js/game/advfoes.js";
import { MINIBOSSES } from "../../web/js/game/advminiboss.js";
import { fighters, wildTeam } from "../../web/js/game/battle.js";
import { rng } from "../../web/js/game/genome.js";
import { oldRulesNote, startRules } from "./real-rules.mjs";
import { guardian, tried } from "./walkout.mjs";

const args = process.argv.slice(2), flag = (n, d) => { const i = args.indexOf(n); return i >= 0 ? args[i + 1] : d; };
const WHAT = args[0] && !args[0].startsWith("--") ? args[0] : "all", ONLY = flag("--only", ""), SEEDS = +flag("--seeds", 4), SECS = +flag("--secs", 120), CUES = args.includes("--cues"), IDEAS = args.includes("--ideas"), FAIR = args.includes("--fair"), REAL = args.includes("--real"), LV = args.includes("--levels");
const rules = (o) => startRules(REAL, { jump: LV, high: LV, floors: LV, levelArt: LV, bossIdeas: IDEAS, fairWarn: FAIR, ...o });
if (!REAL) console.log(oldRulesNote(REAL));
const ask = () => ({ uid: "u", prompt: "p", sentence: "", options: ["a", "b", "c", "d"], answer: 0, reverse: false });
const areaOf = (area, s, o) => { const rand = rng(s); return AB.newArea({ area, team: fighters(null, wildTeam(rand, 3)), cards: 400, ask, rand, seed: s, auto: false, ...rules(o) }); };
const show = (who, out) => { for (const [id, t] of Object.entries(out)) console.log([who.padEnd(20), id.padEnd(20), `warn ${t.warn.toFixed(2)}`, `n ${String(t.n).padStart(3)}`, `struck ${String(Math.round((100 * t.hit) / t.n)).padStart(3)}%`, `no way ${String(Math.round((100 * t.shut) / t.n)).padStart(3)}%`, `walk ${String(t.need).padStart(3)} px`, `rest ${t.rest > 90 ? "-" : t.rest.toFixed(1)} s`].join(" | ")); };
const want = (id) => !ONLY || ONLY.split(",").includes(id);
if (WHAT === "guardians" || WHAT === "all") for (const [key, g] of Object.entries(GUARDIANS)) {
  if (key === "witness" || key === "silat_you" || !want(key)) continue;
  const out = {};
  for (let s = 1; s <= SEEDS; s++) { const a = areaOf(key, s), f = guardian(a); if (f) tried(a, f, SECS, out, { start: s, reach: 142, cues: CUES }); }
  show(g.name, out);
}
if (WHAT === "witness" || WHAT === "all") { const out = {}; for (let s = 1; s <= SEEDS; s++) { const a = areaOf("wells", s, { bossesNew: true }), f = guardian(a); if (f) tried(a, f, SECS, out, { start: s, reach: 142, cues: CUES }); } show("El Testigo", out); }
if (WHAT === "minis" || WHAT === "all") for (const b of Object.values(MINIBOSSES)) {
  if (!want(b.id)) continue;
  const out = {};
  for (const area of [b.area, ...(b.also || [])]) for (let s = 1; s <= SEEDS; s++) { const a = areaOf(area, s, { minibosses: true }), f = a.foes.find((x) => x.kind === b.id); if (f) tried(a, f, SECS, out, { start: s, reach: 86, cues: CUES }); }
  show(b.id, out);
}
