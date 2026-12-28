// A practice raid with the player's own flashcards (prototype battle_same) beside the same raid with questions: how often
// it is won, how long the fighting takes, how much the player is asked. Everybody is played by the computer, the player's
// creature too; questions are answered right three times in four after 2.2 s, as the helpers' are; a card always counts.
//   node tools/game_sim/raid-cards.mjs [--n 40] [--power 1] [--hit 0.6]
import { pathToFileURL } from "node:url";
import * as CB from "../../web/js/game/crowdbattle.js";
import { fighters, rentalPool, wildTeam } from "../../web/js/game/battle.js";
import { RAID_TUNE } from "../../web/js/game/battleform.js";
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
      ...(cards ? { cardMode: true, cardPower: tune.cardPower, zoneHit: tune.zoneHit } : {}) });
    const p = b.byId.get("me"); let asked = 0, open = null;
    while (!b.over) {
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
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const arg = (name, d) => { const i = process.argv.indexOf(`--${name}`); return i > 0 ? Number(process.argv[i + 1]) : d; }, n = arg("n", 40);
  const tune = { cardPower: arg("power", RAID_TUNE.cardPower), zoneHit: arg("hit", RAID_TUNE.zoneHit) }, say = (r) => `won ${(r.won * 100).toFixed(0)}%, ${r.seconds.toFixed(0)} s, asked ${r.asked.toFixed(1)}, standing ${r.left.toFixed(1)}`;
  for (const boss of Object.keys(RAID_BOSSES)) for (const helpers of [3]) console.log(`${boss.padEnd(12)} questions: ${say(raidTrials(boss, { n, helpers }))} | cards: ${say(raidTrials(boss, { n, helpers, cards: true, tune }))}`);
}
