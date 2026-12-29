// A practice raid with the player's own flashcards (prototype battle_same) beside the same raid with questions: how often
// it is won, how long the fighting takes, how much the player is asked. Everybody is played by the computer, the player's
// creature too; questions are answered right three times in four after 2.2 s, as the helpers' are; a card always counts.
//   node tools/game_sim/raid-cards.mjs [--n 40] [--power 1] [--hit 0.6]
// and a group raid (prototype raid_cards) of 1 to 8 people, each with cards of their own while the raid goes on, a card
// taking `--read` seconds from the attack to the marking (some quicker, some slower):
//   node tools/game_sim/raid-cards.mjs --group 3 [--n 40] [--read 7] [--hp 1] [--hit 1]
import { pathToFileURL } from "node:url";
import * as CB from "../../web/js/game/crowdbattle.js";
import { fighters, rentalPool, wildTeam } from "../../web/js/game/battle.js";
import { GROUP_TUNE, RAID_TUNE } from "../../web/js/game/battleform.js";
import { rng } from "../../web/js/game/genome.js";
import { RAID_BOSSES, raidVersion } from "../../web/js/game/raid.js";

const ask = () => ({ uid: "u", prompt: "p", sentence: "", options: ["a", "b", "c", "d"], answer: 0, reverse: false });
/** `n` raids against `boss`: {won, seconds, asked, dealt: the player's own creatures left standing} on average. */
export function raidTrials(boss, { n = 40, cards = false, tune = RAID_TUNE, helpers = 3 } = {}) {
  const t = { won: 0, seconds: 0, asked: 0, left: 0 };
  for (let k = 0; k < n; k++) {
    const rand = rng(k * 101 + 7), pool = rentalPool(k + 1), players = [{ id: "me", team: fighters(null, wildTeam(rand, 3)), cards: 300, v2: true, auto: true },
      ...Array.from({ length: helpers }, (_, i) => ({ id: `ally${i}`, team: fighters(null, pool.slice(i * 2, i * 2 + 2)), cards: 300, auto: true }))];
    const b = CB.newCrowdBattle({ players, seed: k + 1, boss, me: "me", ask, rand, v2: true, variants: true, look: raidVersion(boss), elements: true, fair: true, focus: true, autoAnswer: { right: 0.75, delay: 2.2 },
      ...(cards ? { cardMode: true, cardPower: tune.cardPower, zoneHit: tune.zoneHit, cardHp: tune.cardHp || 1 } : {}) });
    const p = b.byId.get("me"), mind = p.inst.ai.me; let asked = 0, open = null;
    while (!b.over) {
      if (cards) p.inst.ai.me = b.shield ? null : mind; // (nobody reads a card to hit a shield: they go and break it)
      CB.step(b, 1 / 30);
      const q = p.stone || p.inst.quiz;
      if (q && q !== open) asked++;
      open = q;
      if (CB.cardOpen(b)) CB.cardAnswer(b, { remembered: true, ms: 3000 });
    }
    t.won += b.won ? 1 : 0; t.seconds += b.time; t.asked += asked; t.left += p.inst.mine.filter((f) => !f.fainted).length;
  }
  for (const key of Object.keys(t)) t[key] /= n;
  return t;
}
/** `n` group raids of `size` players against `boss`: {won, seconds, cards a player, left: creatures standing a player}. */
export function groupTrials(boss, { n = 40, size = 3, read = 7, tune = GROUP_TUNE } = {}) {
  const t = { won: 0, seconds: 0, cards: 0, left: 0 };
  for (let k = 0; k < n; k++) {
    const rand = rng(k * 131 + 5), ids = Array.from({ length: size }, (_, i) => `p${i}`);
    const players = ids.map((id) => ({ id, team: fighters(null, wildTeam(rand, 3)), cards: 300, v2: true, auto: true, asksCards: true }));
    const b = CB.newCrowdBattle({ players, seed: k + 1, boss, me: "p0", ask, rand, v2: true, variants: true, look: raidVersion(boss), elements: true, fair: true, focus: true, autoAnswer: { right: 0.75, delay: 2.2 }, cardLive: true, ...tune });
    const due = new Map(), minds = ids.map((id) => b.byId.get(id).inst.ai.me);
    while (!b.over) {
      ids.forEach((id, i) => { b.byId.get(id).inst.ai.me = b.shield ? null : minds[i]; }); // (nobody reads a card to hit a shield: they go and break it)
      CB.step(b, 1 / 30);
      for (const id of ids) {
        if (!CB.cardOpen(b, id)) { due.delete(id); continue; }
        if (!due.has(id)) due.set(id, b.time + read * (0.6 + 0.8 * rand()));
        if (b.time >= due.get(id)) { due.delete(id); CB.cardAnswer(b, { ms: 9999 }, id); }
      }
    }
    t.won += b.won ? 1 : 0; t.seconds += b.time;
    for (const id of ids) { t.cards += CB.result(b, id).cards / size; t.left += b.byId.get(id).inst.mine.filter((f) => !f.fainted).length / size; }
  }
  for (const key of Object.keys(t)) t[key] /= n;
  return t;
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const arg = (name, d) => { const i = process.argv.indexOf(`--${name}`); return i > 0 ? Number(process.argv[i + 1]) : d; }, n = arg("n", 40);
  const tune = { cardPower: arg("power", RAID_TUNE.cardPower), zoneHit: arg("hit", RAID_TUNE.zoneHit), cardHp: arg("hp", RAID_TUNE.cardHp) }, say = (r) => `won ${(r.won * 100).toFixed(0)}%, ${r.seconds.toFixed(0)} s, asked ${r.asked.toFixed(1)}, standing ${r.left.toFixed(1)}`;
  const size = arg("group", 0), had = GROUP_TUNE, all = [];
  if (size) for (const boss of Object.keys(RAID_BOSSES)) {
    const r = groupTrials(boss, { n, size, read: arg("read", 7), tune: { cardPower: arg("power", had.cardPower), zoneHit: arg("hit", had.zoneHit), cardHp: arg("hp", had.cardHp) } });
    all.push(r);
    console.log(`${boss.padEnd(12)} ${size} players: won ${(r.won * 100).toFixed(0)}%, ${r.seconds.toFixed(0)} s, ${r.cards.toFixed(1)} cards each, ${r.left.toFixed(1)} standing`);
  }
  if (size) console.log(`${"all".padEnd(12)} won ${(all.reduce((s, r) => s + r.won, 0) / all.length * 100).toFixed(0)}%, ${(all.reduce((s, r) => s + r.seconds, 0) / all.length).toFixed(0)} s, ${(all.reduce((s, r) => s + r.cards, 0) / all.length).toFixed(1)} cards each`);
  else for (const boss of Object.keys(RAID_BOSSES)) for (const helpers of [3]) console.log(`${boss.padEnd(12)} questions: ${say(raidTrials(boss, { n, helpers }))} | cards: ${say(raidTrials(boss, { n, helpers, cards: true, tune }))}`);
}
