// Raid simulation (prototype "raid_live"): computer-played players against each raid boss on a larger map, to see how
// long a raid lasts and how often it is won. Run: node tools/raid-sim.mjs [runs] [mood] (a raid_variants mood: enraged, ...)
// Set TRICKS=1 for each boss's own half-health trick (raid_variants), EXTRA=1 for its raid-only attacks, SIZES=1,2 for other group sizes,
// ONE=1: each player has a single creature, all of one element (every element in turn; the others another's, SAME=1 for everyone's); LOOK=<version> the version the boss
// comes in; ELEMENTS=1 its element and the gentler strong and weak hits (prototype raid_elements).
// FAIR=1 the longer warnings (prototype raid_fair); LATE=0.35 every player but the first moves out of an attack that much later (another device).
// WALK=0.8: players who walk out of an attack as a person would (tools/game_sim/walkout.mjs: 0.3 s to notice, LATE on another device,
// the shortest straight way), and miss this 1 in 5 altogether; without it the engine's own quick dodge.
// FOCUS=1 for the focus shield (prototype pve_focus) while each player's card is open.
import { newGenome } from "../web/js/game/genome.js";
import { teamFrom } from "../web/js/game/partylive.js";
import { input, newCrowdBattle, step } from "../web/js/game/crowdbattle.js";
import { current, speedOf } from "../web/js/game/livebattle.js";
import { REACT, wayOut } from "./game_sim/walkout.mjs";
import { generateMap } from "../web/js/game/battlemap.js";
import { rng } from "../web/js/game/genome.js";
import { RAID_BOSSES } from "../web/js/game/raid.js";
import { MOODS, RAID_EXTRA, TRICKS } from "../web/js/game/raidvariants.js";

let b0 = 0;
const runs = Number(process.argv[2]) || 3;
const MOOD = process.argv[3] || null; // a raid_variants mood (raidvariants.js MOODS) for every run, or none
const DT = 1 / 20;
const genome = (seed, type) => ({ ...newGenome(seed, type), growth: 0.9, loadout: undefined });
const TYPES = process.env.TYPES ? process.env.TYPES.split(",") : ["ember", "tide", "grove", "spark", "stone", "dusk"];
const ask = () => ({ uid: "x", prompt: "", sentence: "", options: ["a", "b", "c", "d"], answer: 0 });
const WALK = Number(process.env.WALK) || 0, LATE = Number(process.env.LATE) || 0;
/** Each player's own legs: what they see, when they see it, and where they go. */
function walkers(b, rand) {
  const seen = b.players.map(() => new Map()), till = b.players.map(() => 0), spot = [];
  const go = (p, i, x, y) => { spot[i] = { x: Math.max(8, Math.min(b.width - 8, x)), y: Math.max(8, Math.min(b.height - 8, y)) }; steer(p, i, current(p.inst, "me")); };
  const steer = (p, i, m) => { const s = spot[i], d = s ? Math.hypot(s.x - m.x, s.y - m.y) : 0; input(b, { move: d > 4 ? { x: (s.x - m.x) / d, y: (s.y - m.y) / d } : null }, p.id); };
  return () => b.players.forEach((p, i) => {
    const m = current(p.inst, "me"); if (p.out || p.down || !m || m.fainted) return;
    const ai = p.inst.ai.me, hold = (list) => { till[i] = b.time + Math.max(0.1, ...list.map((z) => z.warn - z.t + (z.kind === "ring" ? 0.8 : 0.1) + (z.stay || 0))); };
    if (b.time < till[i] && ai) { ai.replan = b.time + 1; steer(p, i, m); Object.assign(p.inst.ctl.me, { dest: { x: m.x, y: m.y }, path: null }); }
    else if (spot[i]) { spot[i] = null; input(b, { move: null }, p.id); p.inst.ctl.me.dest = null; } // (it stays out of it, attacking all the while)
    let news = false;
    for (const z of b.zones) { if (z.landed || z.t < 0) continue; let s = seen[i].get(z.move + z.born); if (!s) seen[i].set(z.move + z.born, (s = { on: rand() < WALK, at: new Map() })); if (!s.at.has(z.id)) s.at.set(z.id, b.time + REACT + (i ? LATE : 0)); if (s.on && b.time >= s.at.get(z.id) && b.time - DT < s.at.get(z.id)) news = true; }
    if (!news) return;
    const zones = b.zones.filter((z) => { const s = seen[i].get(z.move + z.born); return z.t >= 0 && s && s.on && s.at.get(z.id) <= b.time; }), who = { type: m.type, species: m.species };
    const own = zones.find((z) => z.follow === p.id);
    hold(zones);
    if (own) { const a = Math.atan2(m.y - b.boss.y, m.x - b.boss.x) + 1.2; go(p, i, m.x + Math.cos(a) * 110, m.y + Math.sin(a) * 110); return; }
    const w = wayOut({ m, zones, b, stand: (x, y) => [[-6, -4], [5.9, -4], [-6, 3.9], [5.9, 3.9]].every(([u, v]) => b.ground.canStand(b.map, x + u, y + v, who)), speedAt: (x, y) => { const e = b.ground.terrainAt(b.map, x, y); return speedOf(m.spd) * ((e && e.speed) || 1); } });
    spot[i] = null; if (w) go(p, i, w.x, w.y);
  });
}
const SIZES = (process.env.SIZES || "2,4,8").split(",").map(Number);
const ONE = process.env.ONE === "1", ELEMENTS = process.env.ELEMENTS === "1";
for (const boss of (process.env.BOSS || Object.keys(RAID_BOSSES).join()).split(",")) for (const only of ONE ? TYPES : [null]) for (const n of SIZES) {
  let broke = 0, won = 0, secs = 0, downs = 0, left = 0, hits = 0, maxhp = 0, lost = 0, struck = 0, warned = 0;
  for (let r = 0; r < runs; r++) {
    const rand = rng(1000 + r * 31 + n);
    const players = Array.from({ length: n }, (_, i) => ({ id: `p${i}`, username: `p${i}`, cards: 800, auto: true, late: WALK ? 1e9 : i ? LATE : 0,
      team: teamFrom((only ? [0] : [0, 1, 2]).map((k) => genome(r * 100 + i * 7 + k, only && (i === 0 || process.env.SAME === "1") ? only : TYPES[(i + k) % TYPES.length]))) }));
    b0 = 0;
    const b = newCrowdBattle({ players, map: generateMap(77 + r), boss, me: null, ask, rand, autoAnswer: { right: 0.75, delay: 2.2 }, focus: process.env.FOCUS === "1", fair: process.env.FAIR === "1", look: process.env.LOOK || null, elements: ELEMENTS });
    if (MOOD) { const m = MOODS[MOOD]; b.mood = MOOD; if (m.hp) { b.boss.max = Math.round(b.boss.max * m.hp); b.boss.hp = b.boss.max; } b.nextMoodAt = m.every || Infinity; }
    if (process.env.TRICKS === "1") b.trick = TRICKS[boss];
    if (process.env.EXTRA === "1") b.extra = RAID_EXTRA[boss];
    b0 = b.boss.max;
    const legs = WALK ? walkers(b, rng(77 + r * 13 + n)) : () => {};
    while (!b.over && b.time < 900) { legs(); for (const e of step(b, DT)) { if (e.kind === "hit" && e.target === "me" && e.player !== "boss") struck++; if (e.kind === "boss-move") warned++; } }
    lost += b.players.reduce((s, p) => s + p.inst.mine.reduce((t, f) => t + f.max - Math.max(0, f.hp), 0) / p.inst.mine.reduce((t, f) => t + f.max, 0), 0) / n;
    if (b.won) won++;
    if (b.shieldDone) broke++;
    secs += b.time;
    downs += b.players.filter((p) => p.down).length;
    left += b.boss.hp / b.boss.max; hits += b.players.reduce((s, p) => s + p.inst.answers.right, 0); maxhp += b.players.reduce((s, p) => s + p.inst.mine.reduce((t, f) => t + f.max, 0), 0) / n;
  }
  console.log(`${boss.padEnd(11)} ${only ? `${only.padEnd(6)} ` : ""}${n} players: won ${won}/${runs}, shield broken ${broke}/${runs}, ${Math.round(secs / runs)} s on average, ${(downs / runs).toFixed(1)} knocked out, boss left ${Math.round(100 * left / runs)}%, ${Math.round(hits / runs)} right answers, ${Math.round(100 * lost / runs)}% of the party's health lost, ${(struck / n / (secs / 60)).toFixed(1)} hits taken a minute each, ${(warned / (secs / 60)).toFixed(1)} attacks a minute, team hp ${Math.round(maxhp / runs)}, boss max ${b0}`);
}
