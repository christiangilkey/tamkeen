// The fairness floor for the raid bosses' attacks (boss-floor.mjs has Adventure's). Each attack is laid by
// crowdbattle.js openZones on a player standing 30 to 118 px from the boss with one friend beside. They see a warning
// when it shows (a pattern's second part only as the first lands), stand still 0.3 s, then take the shortest straight
// way out of what they see (with one turn in it when something stands in the way). From one that follows they run, the longest open way.
//   node tools/game_sim/raid-floor.mjs [boss|attack] [--n 40] [--fair] [--late 0.25]
// --fair: with the prototype raid_fair (raidfair.js). --late: a player on another device: seconds lost on the way, the
// picture's and their steps' together.
import { pathToFileURL } from "node:url";
import * as CB from "../../web/js/game/crowdbattle.js";
import * as LB from "../../web/js/game/livebattle.js";
import { RAID_BOSSES } from "../../web/js/game/raid.js";
import { RAID_EXTRA } from "../../web/js/game/raidvariants.js";
import { fighters, wildTeam } from "../../web/js/game/battle.js";
import { rng } from "../../web/js/game/genome.js";
import { DT, REACT, wayOut } from "./walkout.mjs";

const ask = () => ({ uid: "u", prompt: "p", sentence: "", options: ["a", "b", "c", "d"], answer: 0, reverse: false });
/** Every attack a raid boss makes, by boss. */
export const attacksOf = (id) => { const B = RAID_BOSSES[id]; return [...B.moves, B.rage, ...(B.patterns || []), ...(RAID_EXTRA[id] || []), ...(id === "forgetting" ? ["swarm_chaser"] : [])]; };
/** One attack, `n` times: how many were struck, how many saw no way out, the furthest walk, the shortest warning. */
export function floorOf(id, move, { n = 40, fair = false, late: late0 = 0, scatter = 0 } = {}) {
  const t = { n: 0, hit: 0, shut: 0, need: 0, warn: 99, follow: false };
  for (let k = 0; k < n; k++) {
    const more = rng(k * 17 + 3), late = Math.max(0, late0 + scatter * Math.sqrt(-2 * Math.log(1 - more())) * Math.cos(6.283 * more())); // (`scatter`: give or take)
    const rand = rng(k * 13 + 5), players = ["me", "pal"].map((p) => ({ id: p, username: p, team: fighters(null, wildTeam(rand, 3)), cards: 400 }));
    const b = CB.newCrowdBattle({ players, seed: k + 1, boss: id, me: "me", ask, rand, v2: true, variants: true, fair });
    b.mood = null; b.nextBossAt = 1e9; b.nextMeaningAt = 1e9; b.nextMoodAt = Infinity;
    const P = b.byId.get("me"), m = LB.current(P.inst, "me"), pal = LB.current(b.byId.get("pal").inst, "me"), who = { type: m.type, species: m.species }, cs = (x, y) => b.ground.canStand(b.map, x, y, who),
      { rx, ry } = LB.FEET, fits = (x, y) => cs(x - rx, y - ry) && cs(x + rx - 0.01, y - ry) && cs(x - rx, y + ry - 0.01) && cs(x + rx - 0.01, y + ry - 0.01), // (its whole feet, as the battle walks it)
      stand = (x, y) => fits(x, y) && Math.hypot(x - b.boss.x, y - b.boss.y) >= CB.BOSS_BODY - 1;
    let ok = false;
    for (let q = 0; q < 60 && !ok; q++) { const a = (k * 7 + q) * 2.399, r = 31 + ((k + q) % 8) * 12.4, x = b.boss.x + Math.cos(a) * r, y = b.boss.y + Math.sin(a) * r; if (!stand(x, y) || [0, 1, 2, 3, 4, 5, 6, 7].filter((i) => stand(x + Math.cos(i * 0.785) * 24, y + Math.sin(i * 0.785) * 24)).length < 4) continue; Object.assign(m, { x, y }); Object.assign(pal, { x: x + 34, y }); ok = true; }
    if (!ok) continue;
    b.boss.target = "me"; CB.openZones(b, move);
    const speedAt = (x, y) => { const e = b.ground.terrainAt ? b.ground.terrainAt(b.map, x, y) : null; return LB.speedOf(m.spd) * (e && e.speed ? e.speed : 1); };
    const zs = b.zones.slice(), chase = zs.some((z) => z.follow), chain = zs.some((z) => z.kind === "chain"), seenAt = new Map();
    const open = (a, far = 200) => { let r = 0; while (r < far && stand(m.x + Math.cos(a) * r, m.y + Math.sin(a) * r)) r += 8; return r; };
    const run = (away) => { let best = away, top = -1; for (let q = 0; q < 16; q++) { const a = away + q * 0.393, r = open(a) + 30 * Math.cos(a - away); if (r > top) { top = r; best = a; } } CB.input(b, { move: { x: Math.cos(best), y: Math.sin(best) } }, "me"); return best; };
    let way = null, from = null, hit = false, shut = false, heading = null;
    t.follow = chase; t.warn = Math.min(t.warn, ...zs.map((z) => z.warn));
    for (let i = 0; i < 12 / DT && b.zones.some((z) => zs.includes(z)); i++) {
      const T = i * DT; let news = false;
      for (const z of zs) { if (z.t >= 0 && !seenAt.has(z)) seenAt.set(z, T); if (seenAt.has(z) && T - seenAt.get(z) >= REACT + late && T - seenAt.get(z) < REACT + late + DT) news = true; }
      if (chase || chain) {
        if (T >= REACT + late && (heading == null || open(heading, 24) < 24)) heading = run(heading ?? (chain ? Math.atan2(m.y - pal.y, m.x - pal.x) : Math.atan2(m.y - b.boss.y, m.x - b.boss.x)));
      } else if (news) { // (what they see now, the parts still to come unseen)
        const seen = b.zones.filter((z) => seenAt.has(z) && T - seenAt.get(z) >= REACT + late - 1e-9);
        way = wayOut({ m, zones: seen, stand, speedAt, b, bend: true });
        if (!way) { shut = true; from = null; CB.input(b, { move: null }, "me"); } else { t.need = Math.max(t.need, way.r + (way.then ? way.then.r : 0)); from = way.r ? { x: m.x, y: m.y } : null; CB.input(b, { move: way.r ? { x: way.u, y: way.v } : null }, "me"); }
      }
      if (from && Math.hypot(m.x - from.x, m.y - from.y) >= way.r) { way = way.then || null; from = way ? { x: m.x, y: m.y } : null; CB.input(b, { move: way ? { x: way.u, y: way.v } : null }, "me"); }
      for (const p of b.players) for (const f of p.inst.mine) { f.hp = f.max; f.slow = 0; f.stun = 0; }
      CB.step(b, DT); if (zs.some((z) => z.hit.includes("me"))) hit = true;
    }
    t.n++; if (hit) t.hit++; if (shut) t.shut++;
  }
  return t;
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const args = process.argv.slice(2), val = (k, d) => (args.includes(k) ? +args[args.indexOf(k) + 1] : d), ONLY = args[0] && !args[0].startsWith("--") ? args[0] : null;
  const pc = (a, n) => `${String(Math.round((100 * a) / Math.max(1, n))).padStart(3)}%`;
  for (const id of Object.keys(RAID_BOSSES)) for (const move of attacksOf(id)) {
    if (ONLY && ONLY !== id && ONLY !== move) continue;
    const t = floorOf(id, move, { n: val("--n", 40), fair: args.includes("--fair"), late: val("--late", 0), scatter: val("--scatter", 0) });
    console.log([id.padEnd(10), move.padEnd(18), `warn ${t.warn.toFixed(2)}${t.follow ? " (follows)" : ""}`.padEnd(21), `n ${t.n}`, `struck ${pc(t.hit, t.n)}`, `no way ${pc(t.shut, t.n)}`, `walk ${t.need} px`].join(" | "));
  }
}
