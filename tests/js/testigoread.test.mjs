// El Testigo, fought at a person's pace: however long the card on its hand takes, the answer counts, and the fight can be
// won (Chris, 2026-12-30: "no matter how many times I do this ... he just won't die").
import { test } from "node:test";
import assert from "node:assert/strict";
import * as AB from "../../web/js/game/advbattle.js";
import * as LB from "../../web/js/game/livebattle.js";
import * as CB from "../../web/js/game/advcombat.js";
import { fighters, wildTeam } from "../../web/js/game/battle.js";
import { moveById } from "../../web/js/game/data.js";
import { rng } from "../../web/js/game/genome.js";
import { startRules } from "../../tools/game_sim/real-rules.mjs";
import { DT, guardian } from "../../tools/game_sim/walkout.mjs";

const far = (p, q) => Math.hypot(p.x - q.x, p.y - q.y);
const TEAM = 3;
/** Fights it with cards that take `readS` seconds each; `skip`: every second reading is put away unanswered. */
function fight(seed, readS, { skip = false } = {}) {
  const rand = rng(seed * 31 + 7), ask = () => ({ uid: "u", prompt: "p", sentence: "", options: ["a", "b", "c", "d"], answer: 0 });
  const a = AB.newArea({ area: "wells", team: fighters(null, wildTeam(rng(seed), TEAM)), cards: 400, ask, rand, seed, auto: false, run: { cleared: 0 }, ...startRules(true, { bossesNew: true }) });
  const f = guardian(a); let t = 0, n = 0, opened = 0, lost = 0, hands = 0, clock = Date.now() + 1e7;
  const wait = (s) => { for (let q = 0; q < s; q += DT) { AB.step(a, DT); t += DT; } };
  while (t < 400 && !f.leave && !a.over) {
    a.foes = a.foes.filter((o) => o === f || o.of === f.id);
    for (const c of a.inst.mine) c.hp = c.max; // (how hard it hits is other tests' business)
    const m = a.inst.mine[a.inst.me], q = a.inst.quiz;
    if (q && q.card) { wait(readS); if (a.inst.quiz) AB.cardAnswer(a, { remembered: true, ms: 4000, word: `w${++n}` }); wait(DT); continue; }
    if (a.inst.aiming) AB.fire(a);
    const th = a.things.find((x) => x.of === f.id && x.kind === "stone" && !x.secret && !x.lit), near = AB.nearThing(a);
    if (th && near && near.thing === th.id && AB.openSeal(a, th.id).ok) {
      opened++; if (th.hand) hands++;
      const was = f.adv.reads; wait(readS);
      if (skip && opened % 2) { AB.closeSeal(a); wait(2); continue; }
      AB.sealAnswer(a, { remembered: opened % 3 > 0, word: `r${++n}`, uid: `r${n}` }, (clock += 1e7)); AB.closeSeal(a); wait(0.5);
      if (f.adv.reads === was && !f.worn) lost++;
      continue;
    }
    const d = far(f, m);
    if (th && !f.worn) AB.input(a, { goTo: { x: th.x, y: th.y + (th.chest ? 14 : 6) } });
    else if (d > 46) AB.input(a, { goTo: { x: f.x + ((m.x - f.x) / d) * 34, y: f.y + ((m.y - f.y) / d) * 34 } });
    const l = m.moves.filter((x) => moveById(x).kind === "attack" && (CB.target(a) || !LB.whyNot(a.inst, "me", x)));
    if (l.length && d < 100) AB.input(a, { attack: l[0] });
    AB.step(a, DT); t += DT;
  }
  return { won: !!f.leave, t: Math.round(t), opened, hands, lost };
}

for (const readS of [1, 5, 12]) test(`cards of ${readS} s: no reading is thrown away, and it is beaten`, () => {
  let hands = 0;
  for (const seed of [1, 2, 3]) { const r = fight(seed, readS); assert.ok(r.won, JSON.stringify({ seed, ...r })); assert.equal(r.lost, 0, JSON.stringify({ seed, ...r })); hands += r.hands; }
  assert.ok(hands > 0, "its hand was read at all");
});
test("a card put away unanswered: the hand goes, comes again, and the fight still ends", () => {
  for (const seed of [1, 2]) { const r = fight(seed, 5, { skip: true }); assert.ok(r.won, JSON.stringify({ seed, ...r })); }
});
