// How often does a tapped walk jump, and does it work out? (prototype adv_jump; web/js/game/advroute.js; the owner,
// 2026-12-25: "if there's a shorter path to a thing that would be possible via jumping, have the tap to go to location
// system jump over the thing that's in the way".) Taps on random spots of every Adventure area, each walked out in the
// real engine twice: with the routes that jump, and on foot as before. Prints for each area how many taps jump, how many of
// those had no other way, the seconds saved, and everything that went wrong: a jump that turned back, a landing somewhere
// else than planned, a walk that never got there.
//
//   node tools/game_sim/jump-routes.mjs [taps per area and seed, 60] [seeds, 3] [--real] [--levels] [--foes]
//       --real     the rules everyone plays (real-rules.mjs), with the jump on top
//       --levels   the cliffs and hills, the second floors, the big areas and the new secrets too
//       --foes     with the area's foes about, attacking; else none, so that the two walks are timed alike
import * as AB from "../../web/js/game/advbattle.js";
import { AREAS } from "../../web/js/game/advareas.js";
import { fighters, wildTeam } from "../../web/js/game/battle.js";
import { rng } from "../../web/js/game/genome.js";
import { startRules, oldRulesNote } from "./real-rules.mjs";

const num = process.argv.slice(2).filter((x) => /^\d+$/.test(x)).map(Number), TAPS = num[0] || 60, SEEDS = num[1] || 3, FOES = process.argv.includes("--foes"), REAL = process.argv.includes("--real"), LEVELS = process.argv.includes("--levels");
const RULES = startRules(REAL, { jump: true, target: true, roles: FOES, high: LEVELS, floors: LEVELS, big: LEVELS, finds: LEVELS, secrets2: LEVELS });
oldRulesNote(REAL);
const DT = 1 / 30, dist = (p, q) => Math.hypot(p.x - q.x, p.y - q.y);
const me = (a) => a.inst.mine[a.inst.me];
const area = (id, seed) => AB.newArea({ area: id, team: fighters(null, wildTeam(rng(seed), 3)), cards: 400, ask: () => null, rand: rng(seed + 1), seed: seed * 977,
  ...RULES,
  run: { v: 1, seed, level: 1, area: id, seen: [id], cleared: 0, minutes: 0, letters: 0, items: {}, relic: null, cards: 0, beaten: {}, hp: [], loop: 0 } });
/** Put the creature down, tap, and play until it stops (or for `most` seconds). */
function walk(a, from, to, most) {
  const m = me(a);
  AB.input(a, { move: null, goTo: null });
  Object.assign(m, { x: from.x, y: from.y, vx: 0, vy: 0, stun: 0, slow: 0, air: null });
  a.jump = null; a.hopAt = -99; a.hopBar = null; a.jumpAt = 0;
  AB.input(a, { goTo: to });
  const c = a.inst.ctl.me, planned = (c.path || []).filter((p) => p.jump).length, out = { planned, made: 0, back: 0, off: 0, s: 0, idle: 0 };
  let t = 0, still = 0, want = null;
  while (t < most && (c.dest || a.jump)) {
    if (!FOES) { a.foes = []; a.points = 0; a.zones = []; if (a.hazard) a.hazard = null; }
    for (const f of a.inst.mine) f.hp = f.max;
    const was = { x: m.x, y: m.y }, ahead = c.path && c.path[0] && c.path[0].jump ? c.path[0].jump.to : null;
    const ev = AB.step(a, DT);
    t += DT;
    for (const e of ev) {
      if (e.kind === "jump") { out.made++; want = ahead; }
      if (e.kind === "jump-back") out.back++;
      if (e.kind === "jump-land" && want) { if (dist(e, want) > 16) out.off++; want = null; }
    }
    still = dist(was, m) < 0.05 && !a.jump ? still + DT : 0;
    out.idle = Math.max(out.idle, still);
    if (a.over) break;
  }
  return Object.assign(out, { s: t, end: dist(m, to), there: !c.dest });
}
const all = { taps: 0, jump: 0, only: 0, saved: 0, n: 0, slower: 0, made: 0, back: 0, off: 0, stuck: 0, stuckBefore: 0, idle: 0 }, worst = [];
for (const id of Object.keys(AREAS)) {
  const row = { taps: 0, jump: 0, only: 0, saved: 0, n: 0, slower: 0, made: 0, back: 0, off: 0, stuck: 0, stuckBefore: 0, idle: 0 };
  for (let seed = 1; seed <= SEEDS; seed++) {
    let a = area(id, seed), b = area(id, seed);
    b.inst.route = null; // (the walk as it was)
    const rand = rng(seed * 31 + 7), who = { type: me(a).type, species: me(a).species };
    const spot = (x, y) => a.ground.safeSpotNear(a.map, x, y, who);
    for (let k = 0; k < TAPS; k++) {
      const from = spot(rand() * a.width, rand() * a.height);
      const to = from && { x: Math.max(8, Math.min(a.width - 8, from.x + (rand() - 0.5) * 420)), y: Math.max(8, Math.min(a.height - 8, from.y + (rand() - 0.5) * 300)) }; // (a tap somewhere on the screen)
      if (!to || dist(from, to) < 24) continue;
      if (a.over) a = area(id, seed);
      if (b.over) { b = area(id, seed); b.inst.route = null; }
      b.map = a.map; b.inst.map = a.map;
      row.taps++;
      const ra = walk(a, from, to, 90);
      if (!ra.there && !a.over) { row.stuck++; worst.push(`${id} ${seed} ${k}: not there after 90 s, ${ra.end.toFixed(0)} px off, planned ${ra.planned}, from ${from.x | 0},${from.y | 0} to ${to.x | 0},${to.y | 0}`); }
      if (!ra.there && !ra.planned && !a.over && !walk(b, from, to, 90).there) { row.stuck--; row.stuckBefore++; } // (on foot as before it doesn't get there either: not the jumps' doing)
      row.made += ra.made; row.back += ra.back; row.off += ra.off;
      if (ra.planned && ra.idle > 1) { row.idle++; worst.push(`${id} ${seed} ${k}: stood still ${ra.idle.toFixed(1)} s`); }
      if (!ra.planned) continue;
      row.jump++;
      if (!ra.made) worst.push(`${id} ${seed} ${k}: planned a jump and made none`);
      if (ra.back) worst.push(`${id} ${seed} ${k}: turned back`);
      const rb = walk(b, from, to, 90);
      if (rb.end > ra.end + 6) { row.only++; continue; }
      row.n++; row.saved += rb.s - ra.s;
      if (rb.s - ra.s < 0) { row.slower++; worst.push(`${id} ${seed} ${k}: ${(ra.s - rb.s).toFixed(2)} s slower (${ra.s.toFixed(1)} against ${rb.s.toFixed(1)})`); }
    }
  }
  for (const k of Object.keys(all)) all[k] += row[k];
  print(id, row);
}
function print(name, r) {
  console.log(`${name.padEnd(9)} taps ${String(r.taps).padStart(4)}  jump ${String(r.jump).padStart(3)} (${((100 * r.jump) / Math.max(1, r.taps)).toFixed(1)}%)  only way ${String(r.only).padStart(3)}  saved ${(r.saved / Math.max(1, r.n)).toFixed(2)} s on average of ${r.n}, slower ${r.slower}  jumps made ${r.made}, turned back ${r.back}, landed elsewhere ${r.off}, stood still ${r.idle}, stuck ${r.stuck} (and on foot as before ${r.stuckBefore})`);
}
print("all", all);
for (const w of worst.slice(0, 40)) console.log("  " + w);
