// The same floor for the raid bosses' attacks (boss-floor.mjs has Adventure's). It only measures: raids run on several
// devices at once, and nothing here changes them. Each attack is laid by crowdbattle.js openZones on a player standing 30
// to 118 px from the boss with one friend beside; they stand still 0.3 s and take the shortest straight way out.
//   node tools/game_sim/raid-floor.mjs [boss] [--n 40]
import * as CB from "../../web/js/game/crowdbattle.js";
import * as LB from "../../web/js/game/livebattle.js";
import { RAID_BOSSES } from "../../web/js/game/raid.js";
import { RAID_EXTRA } from "../../web/js/game/raidvariants.js";
import { fighters, wildTeam } from "../../web/js/game/battle.js";
import { rng } from "../../web/js/game/genome.js";
import { DT, REACT, wayOut } from "./walkout.mjs";

const args = process.argv.slice(2), ONLY = args[0] && !args[0].startsWith("--") ? args[0] : null, N = args.includes("--n") ? +args[args.indexOf("--n") + 1] : 40;
const ask = () => ({ uid: "u", prompt: "p", sentence: "", options: ["a", "b", "c", "d"], answer: 0, reverse: false });
for (const [id, B] of Object.entries(RAID_BOSSES)) {
  if (ONLY && ONLY !== id) continue;
  for (const move of [...B.moves, B.rage, ...(B.patterns || []), ...(RAID_EXTRA[id] || []), ...(id === "forgetting" ? ["swarm_chaser"] : [])]) {
    const t = { n: 0, hit: 0, shut: 0, need: 0, warn: 99, follow: false };
    for (let k = 0; k < N; k++) {
      const rand = rng(k * 13 + 5), players = ["me", "pal"].map((p) => ({ id: p, username: p, team: fighters(null, wildTeam(rand, 3)), cards: 400 }));
      const b = CB.newCrowdBattle({ players, seed: k + 1, boss: id, me: "me", ask, rand, v2: true, variants: true });
      b.mood = null; b.nextBossAt = 1e9; b.nextMeaningAt = 1e9; b.nextMoodAt = Infinity;
      const P = b.byId.get("me"), m = LB.current(P.inst, "me"), pal = LB.current(b.byId.get("pal").inst, "me"), who = { type: m.type, species: m.species }, stand = (x, y) => b.ground.canStand(b.map, x, y, who);
      let ok = false;
      for (let q = 0; q < 60 && !ok; q++) { const a = (k * 7 + q) * 2.399, r = 30 + ((k + q) % 8) * 12.6, x = b.boss.x + Math.cos(a) * r, y = b.boss.y + Math.sin(a) * r; if (!stand(x, y)) continue; Object.assign(m, { x, y }); Object.assign(pal, { x: x + 34, y }); ok = true; }
      if (!ok) continue;
      b.boss.target = "me"; CB.openZones(b, move);
      const g = (x, y) => { const e = b.ground.terrainAt ? b.ground.terrainAt(b.map, x, y) : null; return LB.speedOf(m.spd) * (e && e.speed ? e.speed : 1); };
      const zs = b.zones.slice(), chase = zs.some((z) => z.follow), chain = zs.some((z) => z.kind === "chain"); let went = false, way = null, from = null, hit = false;
      t.follow = chase; t.warn = Math.min(t.warn, ...zs.map((z) => z.warn));
      for (let i = 0; i < 9 / DT && b.zones.some((z) => zs.includes(z)); i++) {
        if (!went && i * DT >= REACT) {
          went = true;
          if (chase) { const a = Math.atan2(m.y - b.boss.y, m.x - b.boss.x); let best = a, far = 0; for (let q = 0; q < 16; q++) { let r = 0; while (r < 200 && stand(m.x + Math.cos(a + q * 0.393) * r, m.y + Math.sin(a + q * 0.393) * r)) r += 8; if (r > far) { far = r; best = a + q * 0.393; } } CB.input(b, { move: { x: Math.cos(best), y: Math.sin(best) } }, "me"); } // (it follows: keep running, the longest open way)
          else if (chain) { CB.input(b, { move: { x: -1, y: 0 } }, "me"); }
          else { way = wayOut({ m, zones: zs, stand, speedAt: g, b }); if (!way) t.shut++; else { t.need = Math.max(t.need, way.r); if (way.r) { from = { x: m.x, y: m.y }; CB.input(b, { move: { x: way.u, y: way.v } }, "me"); } } }
        }
        if (from && Math.hypot(m.x - from.x, m.y - from.y) >= way.r) { from = null; CB.input(b, { move: null }, "me"); }
        for (const p of b.players) for (const f of p.inst.mine) { f.hp = f.max; f.slow = 0; f.stun = 0; }
        CB.step(b, DT); if (zs.some((z) => z.hit.includes("me"))) hit = true;
      }
      t.n++; if (hit) t.hit++;
    }
    console.log([id.padEnd(10), move.padEnd(18), `warn ${t.warn.toFixed(2)}${t.follow ? " (follows 60%)" : ""}`.padEnd(24), `n ${t.n}`, `struck ${String(Math.round((100 * t.hit) / t.n)).padStart(3)}%`, `no way ${String(Math.round((100 * t.shut) / t.n)).padStart(3)}%`, `walk ${t.need} px`].join(" | "));
  }
}
