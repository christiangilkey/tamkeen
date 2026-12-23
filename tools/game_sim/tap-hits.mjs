// How many attacks one foe takes to fall, counted in the Adventure engine itself, one foe at a time.
//
// "One attack" here is what a player does most: a normal tap (not a held, heavy one) of a line move, Tackle or the
// creature's own element's first move (Cinder, Splash, Vine whip, Zap, Pebble, Shade: all the same strength), by an
// ordinary creature as a new player has it (its kind's own numbers: no age, talents or farm food on top).
//   neutral   Tackle: no element, so no foe resists it and none is weak to it
//   strong    the creature's own element's move against a foe weak to that element (x1.5, and x1.1 for its own element)
//   resisted  the same move against a foe that resists that element (x0.67, and x1.1)
// The far and close-up foes (advfoes.js ROLE_TUNE) are tuned with this, by the rules everyone plays (real-rules.mjs),
// and tests/js/advfoeroles.test.mjs holds them to it. Used by adventure-roles-sim.mjs (mode "taps").
import * as AB from "../../web/js/game/advbattle.js";
import * as A from "../../web/js/game/adventure.js";
import * as IT from "../../web/js/game/advitems.js";
import { FOES } from "../../web/js/game/advfoes.js";
import { TYPE_CHART } from "../../web/js/game/data.js";
import { fighters, wildTeam } from "../../web/js/game/battle.js";
import { rng } from "../../web/js/game/genome.js";
import { realRules, answerCard } from "./real-rules.mjs";

const DT = 1 / 30;
/** The cards the made-up player has saved (every Adventure sim's player: creatures at x1.4, livebattle.js cardScale). */
export const CARDS = 400;
export const LINE_MOVE = { ember: "cinder", tide: "splash", grove: "vine", spark: "zap", stone: "pebble", dusk: "shade" };
const ELEMENTS = Object.keys(LINE_MOVE);
const ask = () => ({ uid: "u", prompt: "p", sentence: "", options: ["a", "b", "c", "d"], answer: 0, reverse: false });

/** Ordinary creatures by element, the same ones every time: `each` of every element, of whatever kinds come up. */
let POOL = null;
export function creatures(each = 4) {
  if (POOL && POOL.each === each) return POOL.by;
  const by = Object.fromEntries(ELEMENTS.map((e) => [e, []]));
  for (let s = 1; s < 400 && ELEMENTS.some((e) => by[e].length < each); s++) {
    for (const g of wildTeam(rng(s), 3)) {
      const f = fighters(null, [g])[0];
      if (by[f.type].length < each && f.moves.includes("tackle") && f.moves.includes(LINE_MOVE[f.type])) by[f.type].push(g);
    }
  }
  POOL = { each, by };
  return by;
}
/** The elements whose own move is `how` ("strong" or "resisted") against a foe of element `type`. */
export const elementsThat = (how, type) => ELEMENTS.filter((e) => TYPE_CHART[e][how === "strong" ? "strong" : "weak"].includes(type));

/** One creature against foes of one kind for `secs` s of the area's clock. Returns how many attacks each fallen foe
 * took ({hits: [n, n ...]}; the Haze-crowned ones apart, in `crowned`), and the cards answered and the health lost
 * over the whole fight. `elite`: a crown's id, to crown every foe the director sends (to count those). */
export function fightOne({ kind, lead, mates = [], move, rules, seed = 1, secs = 60, cards = CARDS, cleared = 0, minutes = null, items = 0, elite = null, right = 1, held = false, auto = false }) {
  const area = FOES[kind].area && FOES[kind].area !== "archive" ? FOES[kind].area : "willow";
  const rand = rng(seed);
  const a = AB.newArea({ area, team: fighters(null, [lead, ...mates]), cards, ask, rand, seed, auto, foes: [kind], ...rules,
    run: { cleared, minutes: minutes == null ? 5 * cleared : minutes } });
  const ir = rng(seed ^ 0x17e5);
  for (let i = 0; i < Math.round(items); i++) AB.addItem(a, IT.rollChest("satchel", ir, a.run.items)[0]);
  const me = () => a.inst.mine[a.inst.me];
  const r = rng(seed * 7 + 1), got = new Map(), kinds = new Set(), crowns = new Set(), out = { hits: [], crowned: [], cards: 0, hurt: 0, secs: 0, lost: false, max: [] };
  for (let i = 0; i < secs / DT && !a.over; i++) {
    const m = me();
    if (a.inst.me !== 0) break; // (the creature under test fainted: the next one is another creature)
    if (elite && a.nextKind && !a.nextElite) a.nextElite = elite; // (every foe a Fog-crowned one, to count those)
    const f = a.foes.filter((x) => !x.leave).sort((p, q) => Math.hypot(p.x - m.x, p.y - m.y) - Math.hypot(q.x - m.x, q.y - m.y))[0];
    if (f && i % 30 === 0) AB.input(a, { goTo: { x: f.x, y: f.y } });
    if (i % 20 === 0) AB.input(a, held ? { attack: move, heavy: true } : { attack: move });
    if (answerCard(AB, a, { right, rand: r })) out.cards++;
    else if (a.inst.quiz) { out.cards++; AB.answer(a, r() < right ? a.inst.quiz.q.answer : (a.inst.quiz.q.answer + 1) % 4); } // (rules without the card fights)
    if (a.inst.aiming) AB.fire(a);
    const ev = AB.step(a, DT);
    const mine = ev.filter((e) => e.kind === "hit" && e.target === "foe").length;
    for (const e of ev) {
      if (e.kind === "hit" && e.target === "me") out.hurt += (e.dmg || 0) / Math.max(1, me().max);
      if (e.kind !== "foe-hit" && e.kind !== "foe-down") continue;
      if (!kinds.has(e.foe)) continue; // (a foe of another kind: a satchel's keeper, a part)
      if (mine) got.set(e.foe, (got.get(e.foe) || 0) + mine);
      if (e.kind === "foe-down" && got.has(e.foe)) { (crowns.has(e.foe) ? out.crowned : out.hits).push(got.get(e.foe)); got.delete(e.foe); }
    }
    for (const x of a.foes) if (x.kind === kind && !x.guardian) { kinds.add(x.id); if (x.elite) crowns.add(x.id); if (!!x.elite === !!elite && !out.max.includes(x.max)) out.max.push(x.max); }
    out.secs = a.inst.time;
  }
  out.lost = a.inst.mine[0].fainted;
  return out;
}

/** Attacks to fell foes of `kind`, over ordinary creatures of every element that suits `how`, `seeds` fights each.
 * With `elite` (a crown's id) only the Haze-crowned ones are counted, without it only the others.
 * Returns {n, mean, share: {1: .., 2: .., 3: .., 4: .., 5: ..(5 or more)}, most, cards (answered for each foe felled),
 * health (the foe's, as the fight shows it)}; null when no creature suits (no element is strong against it). */
export function tapHits(kind, how = "neutral", { roles = null, seeds = 3, each = 2, secs = 60, rules = null, ...more } = {}) {
  const by = creatures(Math.max(each, 2));
  const type = FOES[kind].element;
  const els = how === "neutral" ? ELEMENTS : elementsThat(how, type);
  const use = rules || realRules(roles == null ? {} : { roles });
  const all = [], max = new Set();
  let cards = 0;
  for (const el of els) {
    for (let c = 0; c < each; c++) {
      const lead = by[el][c], mates = [by[ELEMENTS[(ELEMENTS.indexOf(el) + 1) % 6]][0], by[ELEMENTS[(ELEMENTS.indexOf(el) + 2) % 6]][0]];
      for (let s = 0; s < seeds; s++) {
        const o = fightOne({ kind, lead, mates, move: how === "neutral" ? "tackle" : LINE_MOVE[el], rules: use, seed: 500 + 31 * s + 7 * c + ELEMENTS.indexOf(el), secs, ...more });
        all.push(...(more.elite ? o.crowned : o.hits)); cards += o.cards; o.max.forEach((x) => max.add(x));
      }
    }
  }
  if (!all.length) return null;
  const share = {};
  for (let k = 1; k <= 5; k++) share[k] = all.filter((n) => (k === 5 ? n >= 5 : n === k)).length / all.length;
  return { n: all.length, mean: all.reduce((s, n) => s + n, 0) / all.length, share, most: Math.max(...all), cards: cards / all.length, health: [...max].sort((p, q) => p - q) };
}
/** A row of the table, in words: "1.0 (1: 100%)" or "3.1 (2: 4%, 3: 82%, 4: 14%)". */
export function tapLine(t) {
  if (!t) return "-";
  const parts = Object.entries(t.share).filter(([, v]) => v >= 0.005).map(([k, v]) => `${k === "5" ? "5+" : k}: ${(v * 100).toFixed(0)}%`);
  return `${t.mean.toFixed(1)} (${parts.join(", ")})`;
}
export { A };
