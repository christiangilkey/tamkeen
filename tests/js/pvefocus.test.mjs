// The focus shield against the game (prototype "pve_focus"; the owner, 2026-12-16: "Against other players it should stay
// as is, against PVE then it should be focused on just the flash cards ... rewards honesty ... the creature should
// stand still"). livebattle.js `focus`: the creature stands still while its card is open, focusOn(b) for the card's first
// FOCUS_S, right answers grow the chain at any speed, answer(b, IDK) keeps the chain. advbattle.js: no foe starts an
// attack while it is up; what was already on its way still lands; once it drops (answered, or FOCUS_S gone) they strike.
import { test } from "node:test";
import assert from "node:assert/strict";
import * as LB from "../../web/js/game/livebattle.js";
import * as AB from "../../web/js/game/advbattle.js";
import { PROTOTYPES } from "../../web/js/prototype.js";
import { FOES } from "../../web/js/game/advfoes.js";
import { fighters, wildTeam } from "../../web/js/game/battle.js";
import { rng } from "../../web/js/game/genome.js";

const ask = () => ({ uid: "u", prompt: "p", sentence: "", options: ["a", "b", "c", "d"], answer: 0, reverse: false });

test("it is a prototype: hidden from everyone but the owner", () => {
  assert.ok(PROTOTYPES.pve_focus, "a row in prototype.js");
  assert.equal(PROTOTYPES.pve_focus.released, false);
});

// ---------- the engine ----------
function duel(opts = {}) {
  const b = LB.newLiveBattle({ mine: fighters(null, wildTeam(rng(3), 1)), theirs: fighters(null, wildTeam(rng(4), 1)), ask, rand: rng(5), walkQuiz: true, ...opts });
  return b;
}
/** Press the creature's first move whose card opens (the engine refuses one out of reach: try the others). */
function openCard(b) {
  const me = LB.current(b, "me"), foe = LB.current(b, "foe");
  Object.assign(foe, { x: me.x + 30, y: me.y });
  for (const id of me.moves) {
    LB.input(b, { attack: id });
    LB.step(b, 0.02);
    if (b.quiz) return id;
  }
  assert.fail("no card opened");
}

test("focus: the creature stands still while its card is open (without focus it walks on)", () => {
  for (const focus of [true, false]) {
    const b = duel({ focus });
    openCard(b);
    const me = LB.current(b, "me"), foe = LB.current(b, "foe");
    Object.assign(foe, { x: me.x - 300, y: me.y, stun: 99 }); // (out of the way: nothing pushes it)
    LB.input(b, { move: { x: 1, y: 0 } });
    for (let k = 0; k < 6; k++) LB.step(b, 0.05); // (it comes to a stop: slowing as it always does)
    const x0 = me.x;
    for (let k = 0; k < 20; k++) LB.step(b, 0.05);
    if (focus) assert.ok(Math.abs(me.x - x0) < 0.5, `still: moved ${me.x - x0}`);
    else assert.ok(Math.abs(me.x - x0) > 5, "walks on");
  }
});

test("focusOn: up for the card's first FOCUS_S, down the moment it is answered; never without focus", () => {
  const b = duel({ focus: true });
  openCard(b);
  assert.equal(LB.focusOn(b), true);
  assert.ok(LB.view(b).focus > 2.5);
  for (let k = 0; k < 20; k++) LB.step(b, 0.1); // 2 s
  assert.equal(LB.focusOn(b), true);
  for (let k = 0; k < 11; k++) LB.step(b, 0.1); // past 3 s
  assert.ok(b.quiz, "the card is still open (5 s)");
  assert.equal(LB.focusOn(b), false, "the shield is gone after 3 s");
  const c = duel({ focus: true });
  openCard(c);
  LB.answer(c, 0);
  assert.equal(LB.focusOn(c), false);
  const d = duel({});
  openCard(d);
  assert.equal(LB.focusOn(d), false, "no focus option, no shield");
  assert.equal(duel({ focus: true, race: true }).focus, false, "never in the answer race");
});

test("focus: a slow right answer grows the chain (no bonus for speed); without focus it ends it", () => {
  for (const focus of [true, false]) {
    const b = duel({ focus });
    openCard(b);
    for (let k = 0; k < 30; k++) LB.step(b, 0.1); // 3 s: slow
    const ev = LB.answer(b, 0);
    const a = ev.find((e) => e.kind === "answer");
    assert.equal(a.correct, true);
    assert.equal(a.fast, false);
    assert.equal(b.combo, focus ? 1 : 0, focus ? "the chain grows" : "too slow: the chain ends");
  }
  const c = duel({ focus: true });
  openCard(c);
  assert.equal(LB.answer(c, 0).find((e) => e.kind === "answer").fast, false, "no fast bonus at all with focus");
});

test("I don't know: the answer shown, the move fails, the chain kept, counted apart from wrong answers", () => {
  const b = duel({ focus: true });
  openCard(b);
  LB.answer(b, 0);
  b.aiming = null;
  assert.equal(b.combo, 1);
  for (let k = 0; k < 40 && !b.quiz; k++) { LB.step(b, 0.1); if (!b.quiz) openCardQuiet(b); }
  assert.ok(b.quiz, "a second card");
  const ev = LB.answer(b, LB.IDK);
  const a = ev.find((e) => e.kind === "answer");
  assert.equal(a.idk, true);
  assert.equal(a.correct, false);
  assert.equal(a.right, 0, "the right answer, for the screen to show");
  assert.ok(ev.some((e) => e.kind === "failed" && e.why === "idk"));
  assert.equal(b.combo, 1, "kept");
  assert.equal(b.answers.wrong, 0);
  assert.equal(b.answers.idk, 1);
  const w = duel({ focus: true });
  openCard(w);
  LB.answer(w, 0);
  w.aiming = null;
  for (let k = 0; k < 40 && !w.quiz; k++) { LB.step(w, 0.1); if (!w.quiz) openCardQuiet(w); }
  LB.answer(w, 1);
  assert.equal(w.combo, 0, "a wrong guess ends the chain");
});
function openCardQuiet(b) {
  const me = LB.current(b, "me"), foe = LB.current(b, "foe");
  Object.assign(foe, { x: me.x + 30, y: me.y });
  for (const id of me.moves) { if (b.quiz) return; LB.input(b, { attack: id }); LB.step(b, 0.02); }
}

// ---------- Adventure ----------
function area(focus, seed = 21) {
  const a = AB.newArea({ area: "willow", team: fighters(null, wildTeam(rng(seed), 3)), cards: 400, ask, rand: rng(seed + 1), seed, focus,
    run: { v: 1, seed, level: 1, area: "willow", seen: ["willow"], cleared: 0, minutes: 0, letters: 0, items: {}, relic: null, cards: 0, beaten: {}, hp: [], loop: 0 } });
  const f = a.foes.find((x) => !x.leave && !x.guardian);
  for (const x of a.foes) if (x !== f) x.leave = 1;
  const m = a.inst.mine[a.inst.me];
  return { a, f, m };
}
const theirs = (a, f) => a.zones.filter((z) => z.foe === f.id).length;
function cardIn(a, m, f) {
  for (const id of m.moves) {
    AB.input(a, { attack: id });
    AB.step(a, 0.02);
    if (a.inst.quiz) return id;
  }
  assert.fail("no card opened");
}
function place(a, m, f) {
  const at = { x: m.x + 34, y: m.y };
  Object.assign(f, { x: at.x, y: at.y, state: "chase", act: null, nextAt: Infinity, path: null });
}

test("Adventure: while the card's shield is up no foe starts an attack; once answered it strikes", () => {
  const { a, f, m } = area(true);
  place(a, m, f);
  cardIn(a, m, f);
  f.nextAt = 0;
  const before = theirs(a, f);
  for (let k = 0; k < 40; k++) { AB.step(a, 0.05); Object.assign(f, { x: m.x + 34, y: m.y }); } // 2 s, kept in reach
  assert.equal(theirs(a, f), before, "no attack started under the shield");
  assert.ok(AB.view(a).adv.focus > 0, "drawn as up");
  AB.answer(a, 0);
  a.inst.aiming = null;
  for (let k = 0; k < 30 && theirs(a, f) === before; k++) { AB.step(a, 0.05); Object.assign(f, { x: m.x + 34, y: m.y }); }
  assert.ok(theirs(a, f) > before, "it strikes once the card is answered");
});

test("Adventure without the prototype: the foe attacks while the card is open (as today)", () => {
  const { a, f, m } = area(false);
  place(a, m, f);
  cardIn(a, m, f);
  f.nextAt = 0;
  const before = theirs(a, f);
  for (let k = 0; k < 40 && theirs(a, f) === before; k++) { AB.step(a, 0.05); Object.assign(f, { x: m.x + 34, y: m.y }); }
  assert.ok(theirs(a, f) > before);
  assert.equal(AB.view(a).adv.focus, 0);
});

test("Adventure: a card left open can't stall the foes: after FOCUS_S they strike, the card still open", () => {
  const { a, f, m } = area(true);
  place(a, m, f);
  cardIn(a, m, f);
  f.nextAt = 0;
  const before = theirs(a, f);
  let at = null;
  for (let k = 0; k < 90 && at === null; k++) { AB.step(a, 0.05); Object.assign(f, { x: m.x + 34, y: m.y }); if (theirs(a, f) > before) at = a.inst.time; }
  assert.ok(at !== null, "it struck");
  assert.ok(a.inst.quiz, "while the card was still open");
  assert.ok(a.inst.quiz.total - a.inst.quiz.timeLeft >= LB.FOCUS_S - 0.06, "only after the shield's 3 s");
});

test("Adventure: what was already on its way still lands on the focused creature", () => {
  const { a, f, m } = area(true);
  place(a, m, f); // (in reach, but it holds its attacks: nextAt never comes)
  a.zones.push({ id: 99999, kind: "circle", x: m.x, y: m.y - 4, r: 24, move: FOES[f.kind].moves[0], element: "plain", foe: f.id, t: 0, warn: 0.3, landed: false, hit: false });
  const hp = m.hp;
  cardIn(a, m, f);
  assert.ok(LB.focusOn(a.inst));
  for (let k = 0; k < 20; k++) AB.step(a, 0.05);
  assert.ok(m.hp < hp, "the zone down before the card still hit");
});
