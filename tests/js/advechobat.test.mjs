// The Echo bat echoes in the card fights too (prototype "adv_echo_bat"): it repeats the player's last attack back at
// them, but only heard the attacks made without a card, so in the game as it is played it never did.
import "./fixtures/before-new-year.mjs";
import test from "node:test";
import assert from "node:assert/strict";
import * as AB from "../../web/js/game/advbattle.js";
import { fighters, wildTeam } from "../../web/js/game/battle.js";
import { rng } from "../../web/js/game/genome.js";
import { startRules, answerCard } from "../../tools/game_sim/real-rules.mjs";

const ask = () => ({ uid: "u", prompt: "p", sentence: "", options: ["a", "b", "c", "d"], answer: 0, reverse: false });
function bats(echoes) {
  const seen = {}; let warn = 9;
  for (let s = 1; s <= 6; s++) {
    const a = AB.newArea({ area: "mines", team: fighters(null, wildTeam(rng(s), 3)), cards: 400, ask, rand: rng(s), seed: s, auto: true, ...startRules(true, { cardMode: true }), echoes }), met = new Set();
    for (let i = 0; i < 30 * 60 && !a.over; i++) {
      if (a.inst.quiz) answerCard(AB, a, { rand: a.rand });
      a.foes = a.foes.filter((f) => f.kind === "echo_bat");
      for (const z of a.zones) if (!met.has(z.id)) { met.add(z.id); seen[z.move] = (seen[z.move] || 0) + 1; if (z.move === "echo") warn = Math.min(warn, z.warn); }
      AB.step(a, 1 / 30); for (const m of a.inst.mine) m.hp = Math.max(m.hp, m.max / 2);
    }
  }
  return { seen, warn };
}
test("on, it answers a card's attack with its echo, warned like any other; off, it stays as it was", () => {
  const on = bats(true), off = bats(false);
  assert.ok(on.seen.echo >= 3, JSON.stringify(on.seen)); assert.ok(on.warn >= 1);
  assert.equal(off.seen.echo || 0, 0);
});
