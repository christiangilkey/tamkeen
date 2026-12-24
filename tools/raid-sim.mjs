// Raid simulation (prototype "raid_live"): computer-played players against each raid boss on a larger map, to see how
// long a raid lasts and how often it is won. Run: node tools/raid-sim.mjs [runs] [mood] (a raid_variants mood: enraged, ...)
// Set TRICKS=1 for each boss's own half-health trick (raid_variants), EXTRA=1 for its raid-only attacks, SIZES=1,2 for other group sizes,
// ONE=1: each player has a single creature, all of one element (every element in turn; the others another's, SAME=1 for everyone's); LOOK=<version> the version the boss
// comes in; ELEMENTS=1 its element and the gentler strong and weak hits (prototype raid_elements).
// FOCUS=1 for the focus shield (prototype pve_focus) while each player's card is open.
import { newGenome } from "../web/js/game/genome.js";
import { teamFrom } from "../web/js/game/partylive.js";
import { newCrowdBattle, step } from "../web/js/game/crowdbattle.js";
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
const SIZES = (process.env.SIZES || "2,4,8").split(",").map(Number);
const ONE = process.env.ONE === "1", ELEMENTS = process.env.ELEMENTS === "1";
for (const boss of (process.env.BOSS || Object.keys(RAID_BOSSES).join()).split(",")) for (const only of ONE ? TYPES : [null]) for (const n of SIZES) {
  let broke = 0, won = 0, secs = 0, downs = 0, left = 0, hits = 0, maxhp = 0;
  for (let r = 0; r < runs; r++) {
    const rand = rng(1000 + r * 31 + n);
    const players = Array.from({ length: n }, (_, i) => ({ id: `p${i}`, username: `p${i}`, cards: 800, auto: true,
      team: teamFrom((only ? [0] : [0, 1, 2]).map((k) => genome(r * 100 + i * 7 + k, only && (i === 0 || process.env.SAME === "1") ? only : TYPES[(i + k) % TYPES.length]))) }));
    b0 = 0;
    const b = newCrowdBattle({ players, map: generateMap(77 + r), boss, me: null, ask, rand, autoAnswer: { right: 0.75, delay: 2.2 }, focus: process.env.FOCUS === "1", look: process.env.LOOK || null, elements: ELEMENTS });
    if (MOOD) { const m = MOODS[MOOD]; b.mood = MOOD; if (m.hp) { b.boss.max = Math.round(b.boss.max * m.hp); b.boss.hp = b.boss.max; } b.nextMoodAt = m.every || Infinity; }
    if (process.env.TRICKS === "1") b.trick = TRICKS[boss];
    if (process.env.EXTRA === "1") b.extra = RAID_EXTRA[boss];
    b0 = b.boss.max;
    while (!b.over && b.time < 900) step(b, DT);
    if (b.won) won++;
    if (b.shieldDone) broke++;
    secs += b.time;
    downs += b.players.filter((p) => p.down).length;
    left += b.boss.hp / b.boss.max; hits += b.players.reduce((s, p) => s + p.inst.answers.right, 0); maxhp += b.players.reduce((s, p) => s + p.inst.mine.reduce((t, f) => t + f.max, 0), 0) / n;
  }
  console.log(`${boss.padEnd(11)} ${only ? `${only.padEnd(6)} ` : ""}${n} players: won ${won}/${runs}, shield broken ${broke}/${runs}, ${Math.round(secs / runs)} s on average, ${(downs / runs).toFixed(1)} knocked out, boss left ${Math.round(100 * left / runs)}%, ${Math.round(hits / runs)} right answers, team hp ${Math.round(maxhp / runs)}, boss max ${b0}`);
}
