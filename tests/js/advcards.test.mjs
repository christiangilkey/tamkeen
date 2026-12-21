// Adventure's flashcard fights (prototype "adv_cards", the owner 2026-12-18): a move opens a real flashcard instead of
// the battle's own four-choice question; "remembered" or not, the move lands at full strength (the grade only goes to
// the card scheduler: "You should attack either way. Not even making it weaker"); no streak; the world stands still
// while the card is open; the foe answers afterwards (COUNTER, plan question 3 still open with the owner).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import * as AB from "../../web/js/game/advbattle.js";
import * as IT from "../../web/js/game/advitems.js";
import { fighters, wildTeam } from "../../web/js/game/battle.js";
import { rng } from "../../web/js/game/genome.js";
import * as LB from "../../web/js/game/livebattle.js";
import { moveById } from "../../web/js/game/data.js";

const ask = () => ({ uid: "u", prompt: "p", sentence: "", options: ["a", "b", "c", "d"], answer: 0, reverse: false });
const area = (cardMode = true, seed = 7) => {
  const rand = rng(seed);
  return AB.newArea({ team: fighters(null, wildTeam(rand, 3)), cards: 400, ask, rand, seed, auto: true, cardMode });
};
const meOf = (a) => LB.current(a.inst, "me");

/** A foe stood next to the creature and engaged, with an attack the creature may use now. */
function faceFoe(a) {
  const m = meOf(a), f = a.foes.find((x) => !x.leave && !x.guardian);
  f.x = m.x + 60; f.y = m.y; f.nextAt = 99; f.act = null;
  a.engaged = f.id;
  const move = m.moves.find((id) => moveById(id).kind === "attack");
  return { m, f, move };
}
function press(a, move) {
  AB.input(a, { attack: move });
  return AB.step(a, 1 / 60);
}

test("a move opens a card, not the four-choice question, and the world stands still until it is answered", () => {
  const a = area();
  const { f, move } = faceFoe(a);
  const ev = press(a, move);
  assert.ok(ev.some((e) => e.kind === "card-open"), "the card opens");
  assert.ok(a.inst.quiz && a.inst.quiz.card && !a.inst.quiz.q, "a card, with no question of the game's own");
  assert.equal(LB.answer(a.inst, 0).length, 0, "a four-choice answer does nothing to a card");
  const t = a.inst.time, fx = [f.x, f.y], hp = f.hp, me = meOf(a).hp;
  for (let i = 0; i < 300; i++) AB.step(a, 1 / 30);
  assert.equal(a.inst.time, t, "the clock stands still");
  assert.deepEqual([f.x, f.y, f.hp, meOf(a).hp], [...fx, hp, me], "foes and hurt stand still");
  assert.ok(AB.view(a).quiz && AB.view(a).quiz.card, "the view says a card is open");
});

test("remembered or not, the move lands at full strength; under a second it doesn't count", () => {
  const hits = [];
  for (const remembered of [true, false]) {
    const a = area();
    const { f, move } = faceFoe(a);
    press(a, move);
    const fast = AB.cardAnswer(a, { remembered, ms: 400 });
    assert.ok(fast.some((e) => e.kind === "card-fast") && a.inst.quiz, "too quick: the card stays, no move");
    const hp = f.hp;
    const ev = AB.cardAnswer(a, { remembered, ms: 2500 });
    assert.ok(ev.some((e) => e.kind === "card-answer" && e.remembered === remembered));
    assert.equal(a.inst.quiz, null);
    assert.equal(a.inst.answers.cards, 1);
    assert.equal(a.inst.answers.right + a.inst.answers.wrong, 0, "no right or wrong kept for the streak");
    for (let i = 0; i < 90 && f.hp === hp; i++) AB.step(a, 1 / 30);
    hits.push(hp - f.hp);
    assert.equal(AB.result(a).fightCards, 1, "the end screen can count the cards");
  }
  assert.ok(hits[0] > 0, "the move hit");
  assert.equal(hits[0], hits[1], "the same hit either way");
});

test("the foe answers each card: its warning shows at once (COUNTER warning), or one sure hit (sure)", () => {
  const a = area();
  const { f, move } = faceFoe(a);
  press(a, move);
  AB.cardAnswer(a, { remembered: true, ms: 2000 });
  assert.ok(f.nextAt <= a.inst.time, "the foe may attack now");
  const was = AB.COUNTER.mode;
  try {
    AB.COUNTER.mode = "sure";
    const b = area(true, 11);
    const s = faceFoe(b);
    meOf(b).grace = 0;
    press(b, s.move);
    const hp = meOf(b).hp;
    AB.cardAnswer(b, { remembered: false, ms: 2000 });
    assert.ok(meOf(b).hp < hp, "one sure hit");
  } finally { AB.COUNTER.mode = was; }
});

test("the card put away unanswered: no move, the world goes on", () => {
  const a = area();
  const { move } = faceFoe(a);
  press(a, move);
  assert.ok(AB.cardCancel(a).some((e) => e.kind === "card-cancel"));
  assert.equal(a.inst.quiz, null);
  const t = a.inst.time;
  AB.step(a, 0.1);
  assert.ok(a.inst.time > t);
});

test("without the prototype nothing changes: the battle's own question as before", () => {
  const a = area(false);
  const { move } = faceFoe(a);
  press(a, move);
  assert.ok(!a.inst.quiz || !a.inst.quiz.card);
  assert.equal(AB.cardAnswer(a, { ms: 2000 }).length, 0);
});

test("Glyph chalk draws for every card answered, remembered or not; the Collector's jar shortens foes' warnings", () => {
  const ist = IT.newItemState(), items = { glyph_chalk: 1 };
  IT.onAnswer(ist, items, { right: false });
  assert.equal(IT.glyphs(ist, items).got, 0, "the old way: a wrong answer draws nothing");
  IT.onAnswer(ist, items, { any: true });
  assert.equal(IT.glyphs(ist, items).got, 1, "a card answered draws one");
  assert.equal(IT.warnMult({ collectors_jar: 1 }), 0.8);
  assert.equal(IT.warnMult({}), 1);
  assert.match(IT.cardOf("collectors_jar", { cards: true }).price, /20%/);
  assert.doesNotMatch(IT.cardOf("collectors_jar").price, /20%/, "outside the prototype the old line");
  const a = area();
  a.run.items.collectors_jar = 1;
  const { f } = faceFoe(a);
  f.nextAt = 0;
  for (let i = 0; i < 200 && !a.zones.length; i++) AB.step(a, 1 / 30);
  const b = area(false);
  b.run.items.collectors_jar = 1;
  const g = faceFoe(b).f;
  g.nextAt = 0;
  for (let i = 0; i < 200 && !b.zones.length; i++) AB.step(b, 1 / 30);
  if (a.zones.length && b.zones.length && a.zones[0].move === b.zones[0].move) assert.ok(a.zones[0].warn < b.zones[0].warn);
});

test("the prototype is listed, hidden until the owner releases it", () => {
  const P = readFileSync(new URL("../../web/js/prototype.js", import.meta.url), "utf8");
  assert.match(P, /adv_cards:\s*\{[^}]*released:\s*false/);
});

// Question 4 (luck rolls): "both" (A), Adventure's cards roll the same either way with no streak; "app" (B), every card.
test("adv_cards: an even luck roll treats a missed card as a remembered one, and leaves the streak alone", async () => {
  const { rollAnswer, LUCK } = await import("../../web/js/game/loot.js");
  const { newState } = await import("../../web/js/game/rules.js");
  const NOW = new Date("2026-11-10T10:00:00");
  const low = () => 0.999999;
  const s = newState(7);
  const base = { source: "cards", ms: 4000 };
  assert.equal(rollAnswer(s, { ...base, correct: true, uid: "a" }, low, NOW).streak, 1);
  const missEven = rollAnswer(s, { ...base, correct: false, uid: "b", even: true }, low, NOW);
  assert.equal(missEven.rolled, true, "a missed Adventure card still rolls");
  assert.equal(missEven.streak, 1, "and neither breaks nor grows the streak");
  const rightEven = rollAnswer(s, { ...base, correct: true, uid: "c", even: true }, low, NOW);
  assert.equal(rightEven.streak, 1);
  assert.equal(rollAnswer(s, { ...base, correct: true, uid: "x", even: true, ms: 200 }, low, NOW).why, "fast", "too quick still doesn't count");
  const miss = rollAnswer(s, { ...base, correct: false, uid: "d" }, low, NOW);
  assert.equal(miss.rolled, false, "elsewhere in the app a missed card doesn't roll (switch A)");
  assert.equal(LUCK.mode, "both");
  LUCK.mode = "app";
  try {
    assert.equal(rollAnswer(s, { ...base, correct: false, uid: "e" }, low, NOW).rolled, true, "switch B: every card rolls the same");
    assert.equal(rollAnswer(s, { source: "fish", correct: false, ms: 4000, uid: "f" }, low, NOW).rolled, false, "only flashcards");
  } finally { LUCK.mode = "both"; }
});

test("card fights' foes are tuned per COUNTER mode (a foe answers every card), and the multiple-choice fights keep theirs", () => {
  for (const mode of ["warning", "sure"]) {
    AB.COUNTER.mode = mode;
    const on = area(true, 11), off = area(false, 11);
    const t = AB.CARD_TUNE[mode];
    assert.ok(t.hp < 1 && t.atk < 1 && t.guardHp < 1 && t.guardAtk < 1, mode);
    const pairs = on.foes.map((f) => [f, off.foes.find((g) => g.kind === f.kind && !g.elite && !f.elite)]).filter(([, g]) => g);
    assert.ok(pairs.length > 0);
    for (const [f, g] of pairs) {
      assert.ok(Math.abs(f.max - g.max * t.hp) <= 1, `${mode} ${f.kind} health ${f.max} against ${g.max}`); // (each rounded)
      assert.ok(Math.abs(f.atk - g.atk * t.atk) < 1e-9, `${mode} ${f.kind} hits`);
    }
  }
  AB.COUNTER.mode = "warning";
});
