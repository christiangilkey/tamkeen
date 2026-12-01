// Move audit: how every live battle move really does, from the computer fighting the computer on real arenas.
//
//   node tools/game_sim/move-audit.mjs duels [fights a pair = 12] [skill = 0.7]
//       every attack move against every other, one move each, the same creature on both sides (no elements, no
//       ground bonus that only one has): which moves win, and each move's uses, hit rate and damage a second
//   node tools/game_sim/move-audit.mjs mixed [fights = 2000] [skill = 0.7]
//       random teams of creatures with random elements and four random moves each (as players pick them): each
//       move's and element's win rate, uses, hit rate and damage
//
// Both sides play with the same brain (brainOf(skill)) and answer 95% of their questions right; a question freezes the
// world, so it costs no battle time. Prints a table (and writes JSON next to it with --json <file>).

import { MOVES, liveMove, moveById } from "../../web/js/game/data.js";
import { generateMap } from "../../web/js/game/battlemap.js";
import { rng } from "../../web/js/game/genome.js";
import { answer, brainOf, newLiveBattle, step } from "../../web/js/game/livebattle.js";
import { writeFileSync } from "node:fs";

const QUESTION = { uid: "w", prompt: "?", options: ["a", "b", "c", "d"], answer: 0 };
const DT = 1 / 30;
const RIGHT = 0.95;
const TYPES = ["ember", "tide", "grove", "spark", "stone", "dusk"];
const BODY = { blob: { hp: 120, atk: 20, def: 21, spd: 16 }, biped: { hp: 100, atk: 23, def: 18, spd: 20 },
               quad: { hp: 105, atk: 20, def: 23, spd: 17 }, floater: { hp: 90, atk: 21, def: 18, spd: 24 } };
const K = 1.5; // a grown creature's strength next to its body plan's base numbers

export const ATTACKS = MOVES.filter((m) => m.kind === "attack").map((m) => m.id);
export const OTHERS = MOVES.filter((m) => m.kind !== "attack").map((m) => m.id);

function creature(species, type, moves, versions = {}) {
  const s = BODY[species];
  return { versions, name: "", look: { species }, species, type, max: Math.round(s.hp * K), hp: Math.round(s.hp * K), atk: s.atk * K, def: s.def * K, spd: s.spd, moves, heals: 2 };
}

/** Play one battle to the end; returns {won, time, over, stats} (stats per side: move -> {uses, hits, misses, dmg}). */
export function fight(mine, theirs, seed, { skill = 0.7, cols = 90, rows = 54, v2 = false } = {}) {
  const rand = rng(seed);
  const map = generateMap(seed, { cols, rows });
  const b = newLiveBattle({ mine, theirs, map, rand, auto: true, autoSkill: skill, foeForm: RIGHT, brain: brainOf(skill), ask: () => QUESTION, v2 });
  const stats = { me: {}, foe: {} };
  const of = (side, move) => (stats[side][move] ||= { uses: 0, hits: 0, misses: 0, dmg: 0 });
  const take = (events) => {
    for (const e of events) {
      if (e.kind === "attack") of(e.side, e.move).uses++;
      else if (e.kind === "hit") { const s = of(e.side, e.move); s.hits++; s.dmg += e.dmg; }
      else if (e.kind === "miss") of(e.side, e.move).misses++;
    }
  };
  for (let i = 0; i < 30 * 300 && !b.over; i++) {
    if (b.quiz) { b.quiz.timeLeft = b.quiz.total - 1; take(answer(b, rand() < RIGHT ? 0 : 1)); continue; }
    take(step(b, DT));
  }
  return { won: b.over ? !!b.won : null, time: b.time, over: b.over, stats };
}

const add = (to, from) => { for (const [id, s] of Object.entries(from)) { const t = (to[id] ||= { uses: 0, hits: 0, misses: 0, dmg: 0, wins: 0, games: 0, time: 0 }); t.uses += s.uses; t.hits += s.hits; t.misses += s.misses; t.dmg += s.dmg; } };
const row = (to, id) => (to[id] ||= { uses: 0, hits: 0, misses: 0, dmg: 0, wins: 0, games: 0, time: 0 });

/** Every attack move against every other, one move each, on a plain biped with no element. */
export function duels(n = 12, skill = 0.7, ids = ATTACKS, opts = {}) {
  const per = {};
  let seed = 9001;
  for (let i = 0; i < ids.length; i++) for (let j = i + 1; j < ids.length; j++) for (let k = 0; k < n; k++) {
    const flip = k % 2 === 1; // each move starts on each side half the time
    const a = ids[flip ? j : i], c = ids[flip ? i : j];
    const r = fight([creature("biped", null, [a])], [creature("biped", null, [c])], (seed += 7), { skill, ...opts });
    add(per, r.stats.me); add(per, r.stats.foe);
    for (const [id, side] of [[a, "me"], [c, "foe"]]) {
      const t = row(per, id);
      t.games++; t.time += r.time;
      if (r.won !== null && (side === "me") === r.won) t.wins++;
      else if (r.won === null) t.wins += 0.5;
    }
  }
  return per;
}

/** Each attack's three versions against each other (v2): light against normal, normal against heavy, light against heavy. */
export function versionDuels(n = 30, skill = 0.7, ids = ATTACKS, opts = {}) {
  const out = {};
  let seed = 4242;
  const pairs = [["light", "normal"], ["normal", "heavy"], ["light", "heavy"]];
  for (const id of ids) {
    const w = { light: 0, normal: 0, heavy: 0, games: { light: 0, normal: 0, heavy: 0 } };
    for (const [x, y] of pairs) for (let k = 0; k < n; k++) {
      const flip = k % 2 === 1;
      const a = flip ? y : x, c = flip ? x : y;
      const r = fight([creature("biped", null, [id], { [id]: a })], [creature("biped", null, [id], { [id]: c })], (seed += 11), { skill, v2: true, ...opts });
      w.games[a]++; w.games[c]++;
      if (r.won === null) { w[a] += 0.5; w[c] += 0.5; } else if (r.won) w[a]++; else w[c]++;
    }
    out[id] = { light: w.light / w.games.light, normal: w.normal / w.games.normal, heavy: w.heavy / w.games.heavy };
  }
  return out;
}

/** Random teams of three creatures with random elements, body plans and four moves each. `slots` "any": any four
 * (about one in three not an attack); "3+1": three attacks and one other. With v2, each attack in a random version. */
export function mixed(n = 2000, skill = 0.7, { slots = "any", ...opts } = {}) {
  const per = {}, el = {}, ver = {};
  let time = 0;
  const pick = (rand, list) => list[Math.floor(rand() * list.length)];
  for (let k = 0; k < n; k++) {
    const rand = rng(31337 + k * 101);
    const team = () => Array.from({ length: 3 }, () => {
      const moves = new Set();
      if (slots === "3+1") { while (moves.size < 3) moves.add(pick(rand, ATTACKS)); moves.add(pick(rand, OTHERS)); }
      else while (moves.size < 4) moves.add(rand() < 0.3 ? pick(rand, OTHERS) : pick(rand, ATTACKS));
      if (![...moves].some((id) => moveById(id).kind === "attack")) moves.add("tackle");
      const ids = [...moves].slice(0, 4);
      const versions = {};
      if (opts.v2) for (const id of ids) versions[id] = pick(rand, ["light", "normal", "heavy"]);
      return creature(pick(rand, Object.keys(BODY)), pick(rand, TYPES), ids, versions);
    });
    const mine = team(), theirs = team();
    const r = fight(mine, theirs, 5000 + k * 17, { skill, ...opts });
    time += r.time;
    add(per, r.stats.me); add(per, r.stats.foe);
    for (const [t, side] of [[mine, "me"], [theirs, "foe"]]) {
      const won = r.won === null ? 0.5 : (side === "me") === r.won ? 1 : 0;
      for (const ids of new Set(t.flatMap((c) => c.moves))) { const s = row(per, ids); s.games++; s.wins += won; s.time += r.time; }
      for (const ty of new Set(t.map((c) => c.type))) { const s = (el[ty] ||= { wins: 0, games: 0 }); s.games++; s.wins += won; }
      if (opts.v2) for (const c of t) for (const id of c.moves) if (moveById(id).kind === "attack") { const s = (ver[c.versions[id]] ||= { wins: 0, games: 0 }); s.games++; s.wins += won; }
      const nAtk = Math.round(t.reduce((a, c) => a + c.moves.filter((id) => moveById(id).kind === "attack").length, 0) / 3);
      const s = (ver[`${nAtk} attacks`] ||= { wins: 0, games: 0 }); s.games++; s.wins += won;
    }
  }
  return { per, el, ver, time: time / n };
}

function table(per, title, v2 = false) {
  const lines = [title, "move            form     power  cd   uses/min  landed  dmg/use  dmg/s   won"];
  const rows = Object.entries(per).filter(([, s]) => s.games).map(([id, s]) => {
    const m = moveById(id), lm = liveMove(m, { v2 });
    const mins = s.time / 60;
    return { id, form: lm.form, power: v2 ? lm.power : m.power, cd: lm.cooldown, rate: s.uses / Math.max(1e-9, mins), landed: s.hits / Math.max(1, s.uses),
             per: s.dmg / Math.max(1, s.uses), dps: s.dmg / Math.max(1e-9, s.time), won: s.wins / s.games, time: s.time / s.games };
  }).sort((x, y) => y.won - x.won);
  for (const r of rows) lines.push(`${r.id.padEnd(15)} ${r.form.padEnd(8)} ${String(r.power).padStart(5)} ${r.cd.toFixed(1).padStart(4)} ${r.rate.toFixed(1).padStart(9)} ${(Math.round(r.landed * 100) + "%").padStart(7)} ${r.per.toFixed(1).padStart(8)} ${r.dps.toFixed(2).padStart(6)} ${(Math.round(r.won * 100) + "%").padStart(5)}`);
  return { text: lines.join("\n"), rows };
}

if (process.argv[1] && process.argv[1].endsWith("move-audit.mjs")) {
  const args = process.argv.slice(2).filter((a, i, all) => !a.startsWith("--") && !(all[i - 1] || "").startsWith("--json") && !(all[i - 1] || "").startsWith("--slots"));
  const [mode = "duels", nArg, skillArg] = args;
  const jsonAt = process.argv.indexOf("--json");
  const slotsAt = process.argv.indexOf("--slots");
  const v2 = process.argv.includes("--v2");
  const skill = Number(skillArg) || 0.7;
  const t0 = Date.now();
  const tag = v2 ? "rebalanced moves (v2)" : "today's moves";
  let out;
  if (mode === "mixed") {
    const slots = slotsAt > 0 ? process.argv[slotsAt + 1] : "any";
    const { per, el, ver, time } = mixed(Number(nArg) || 2000, skill, { v2, slots });
    out = table(per, `Mixed teams, ${tag}, ${Number(nArg) || 2000} battles, skill ${skill}, moves: ${slots}, ~${time.toFixed(0)} s a battle`, v2);
    console.log(out.text);
    console.log("\nelement / version / attacks carried: won");
    for (const [ty, s] of [...Object.entries(el), ...Object.entries(ver)]) console.log(`${ty.padEnd(10)} ${Math.round((s.wins / s.games) * 100)}%  (${s.games})`);
    Object.assign(out, { el, ver, time });
  } else if (mode === "versions") {
    out = versionDuels(Number(nArg) || 30, skill);
    console.log(`Each attack's versions against each other, ${Number(nArg) || 30} fights a pair, skill ${skill}\nmove            light normal heavy`);
    for (const [id, w] of Object.entries(out)) console.log(`${id.padEnd(15)} ${[w.light, w.normal, w.heavy].map((x) => (Math.round(x * 100) + "%").padStart(6)).join(" ")}`);
  } else {
    out = table(duels(Number(nArg) || 12, skill, ATTACKS, { v2 }), `One move each, ${tag}, every pair ${Number(nArg) || 12} times, skill ${skill}`, v2);
    console.log(out.text);
  }
  console.log(`(${((Date.now() - t0) / 1000).toFixed(0)} s)`);
  if (jsonAt > 0) writeFileSync(process.argv[jsonAt + 1], JSON.stringify(out, null, 1));
}
