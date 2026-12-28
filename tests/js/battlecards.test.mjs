// The player's own flashcards in the battles against the game (prototype battle_same, step 3): wild creatures, champions
// and rental duels ask as Adventure does. How a card is marked never changes the fight (the owner, 2026-12-18: "they
// shouldn't be penalized for answering the cards honestly"), and the fights stay as hard as they were with questions.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fighters, wildTeam } from "../../web/js/game/battle.js";
import { formOf, tuneOf } from "../../web/js/game/battleform.js";
import { rng } from "../../web/js/game/genome.js";
import { LEADERS, gymSetup } from "../../web/js/game/gyms.js";
import * as LB from "../../web/js/game/livebattle.js";
import { gymTrials, rentalTrials, wildTrials } from "../../tools/game_sim/gym-trials.mjs";

const read = (p) => readFileSync(new URL(`../../${p}`, import.meta.url), "utf8");
const LIVE = read("web/js/game/livebattle-ui.js"), CARD = read("web/js/game/battlecard.js");

const TILE = LB.TILE, at = (c, r) => ({ x: c * TILE + 8, y: r * TILE + 8 });
function duel(opts = {}) {
  const tiles = Array.from({ length: 30 * 21 }, () => "grass");
  const map = { seed: 1, theme: "meadow", cols: 30, rows: 21, width: 30 * TILE, height: 21 * TILE, base: "grass", tiles, props: [], propTiles: tiles.map(() => null), starts: { me: at(10, 10), foe: at(13, 10) } };
  const mk = (type, moves) => ({ name: "", look: { species: "biped", beast: "test", type }, type, max: 400, hp: 400, atk: 20, def: 20, spd: 20, moves, heals: 2 });
  const b = LB.newLiveBattle({ mine: [mk("ember", ["tackle", "guard"])], theirs: [mk("grove", ["tackle"])], map, rand: rng(3), ask: () => { throw new Error("no question is asked"); }, cardMode: true, ...opts });
  b.ai.foe = null;
  return b;
}
const run = (b, s) => { const ev = []; for (let t = 0; t < s; t += 1 / 60) ev.push(...LB.step(b, 1 / 60)); return ev; };
const press = (b) => { LB.input(b, { attack: "tackle" }); return run(b, 0.02); };
const hitOf = (opts, remembered) => { const b = duel(opts); press(b); const ev = [...LB.cardAnswer(b, { remembered, ms: 3000 }), ...run(b, 2)]; return ev.find((e) => e.kind === "hit"); };

test("remembered or not, the same attack at the same strength; the world waits while the card is open", () => {
  const yes = hitOf({}, true), no = hitOf({}, false);
  assert.ok(yes && no);
  assert.deepEqual([yes.dmg, yes.move], [no.dmg, no.move]);
  const b = duel();
  assert.ok(press(b).some((e) => e.kind === "card-open"));
  const when = b.time;
  assert.deepEqual(run(b, 3), []);
  assert.equal(b.time, when);
});

test("the strengths that keep the fights as hard as they were: the card's attack and the rival's", () => {
  assert.ok(hitOf({ cardPower: 1.5 }, true).dmg > hitOf({}, true).dmg);
  const taken = (foePower) => { const b = duel({ foePower, foeForm: 0.95 }); b.ai.foe = LB.newLiveBattle({ mine: fighters(null, wildTeam(rng(1), 1)), theirs: fighters(null, wildTeam(rng(2), 1)), rand: rng(1) }).ai.foe; run(b, 12); return 400 - LB.current(b, "me").hp; };
  assert.ok(taken(1.5) > taken(1), "a rival's attack too");
  assert.deepEqual(formOf({ mode: "wild" }).tune, { cardPower: 1, foePower: 1 });
  for (const l of LEADERS) assert.deepEqual(formOf(gymSetup(l)).tune, tuneOf("gym", l.id));
});

test("no answer race: the other side's attacks open no question, they are stepped away from", () => {
  const b = duel({ race: true });
  assert.equal(b.cardMode, false, "the race and the cards never go together");
  assert.match(LIVE, /race: RACING && !CARDS, \.\.\.\(CARDS \? \{ cardMode: true, \.\.\.FORM\.tune \} : \{\}\),/);
  assert.match(LIVE, /const CARDS = SAME && \(!NET \|\| !!\(NET\.raid && NET\.ownCards\)\) && FORM\.question === "card";/, "only with the switch, never against a person");
});

test("the feat of a flawless win: every creature standing, whatever the cards were marked", () => {
  const b = duel();
  Object.assign(b, { won: true, over: true });
  b.answers.cards = 2;
  assert.equal(LB.battleResult(b).flawless, false, "a fight of three cards at least");
  b.answers.cards = 3;
  assert.equal(LB.battleResult(b).flawless, true);
  b.mine[0].fainted = true;
  assert.equal(LB.battleResult(b).flawless, false);
  const q = duel({ cardMode: false });
  Object.assign(q, { won: true });
  Object.assign(q.answers, { right: 3, wrong: 0 });
  assert.equal(LB.battleResult(q).flawless, true, "with questions: as before");
  q.answers.wrong = 1;
  assert.equal(LB.battleResult(q).flawless, false);
});

test("a card put away unmarked: no attack, nothing used up, and the same card comes back", () => {
  assert.match(CARD, /same: CANCEL \? SAME_CARD : null/);
  assert.match(CARD, /if \(stopped \|\| !waiting\(\)\) return;\n    engine\.cardCancel\(b\);/);
  const b = duel();
  press(b);
  assert.deepEqual(LB.cardCancel(b).map((e) => e.kind), ["card-cancel"]);
  assert.ok(!(LB.current(b, "me").cd.tackle > 0));
  assert.equal(b.answers.cards, 0);
});

test("the fights are about as hard as with questions (a small trial; the big one is in tools/game_sim/gym-trials.mjs)", () => {
  const of = (cards) => { const o = { v2: true, skill: 0.55, cards }; return [wildTrials(12, o), rentalTrials(24, o), ...gymTrials(12, o)]; };
  const was = of(false), is = of(true);
  const all = (rows) => rows.reduce((s, r) => s + r.rate, 0) / rows.length;
  assert.ok(Math.abs(all(was) - all(is)) < 0.12, `${all(was).toFixed(2)} and ${all(is).toFixed(2)} won`);
  assert.ok(is[0].rate >= 0.8, "a wild creature stays easy");
});

test("a card never fails: the player's attack always goes off, and the other side's own miss isn't called Failed", () => {
  for (const remembered of [true, false]) {
    const b = duel();
    press(b);
    const ev = [...LB.cardAnswer(b, { remembered, ms: 3000 }), ...run(b, 2)];
    assert.ok(!ev.some((e) => e.kind === "failed"), `remembered ${remembered}`);
    assert.ok(ev.some((e) => e.kind === "hit"), `remembered ${remembered}`);
  }
  assert.match(LIVE, /case "failed": .*if \(!CARDS\) float\(t\("Failed"\)/, "with the cards the word would read as the player's");
});
