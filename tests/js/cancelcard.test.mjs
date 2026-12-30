// Cancelling an attack's card (prototype cancel_card; the owner, 2026-12-25: "there should be a button to allow you to
// cancel it as well. As in, like, leave the card viewer and go back to moving around and stuff"). The attack doesn't go off
// and isn't used up, the word isn't marked, and it is no free pause, no shield and no way to look for an easier card.
import { ON } from "./fixtures/before-new-year.mjs";
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import * as AB from "../../web/js/game/advbattle.js";
import * as LB from "../../web/js/game/livebattle.js";
import { fighters, wildTeam } from "../../web/js/game/battle.js";
import { rng } from "../../web/js/game/genome.js";
import { moveById } from "../../web/js/game/data.js";
import { PROTOTYPES } from "../../web/js/prototype.js";
import { realRules } from "../../tools/game_sim/real-rules.mjs";

const read = (p) => readFileSync(new URL(`../../${p}`, import.meta.url), "utf8");
const ADV = read("web/js/game/adventure-ui.js"), LIVE = read("web/js/game/livebattle-ui.js"), PLAY = read("web/js/game/reviewplay.js"), REVIEW = read("web/js/pages/review.js");

// ----- Adventure -----
const area = (over = {}, on = true) => {
  const rand = rng(7);
  const a = AB.newArea({ team: fighters(null, wildTeam(rand, 3)), cards: 400, ask: null, rand, seed: 7, ...realRules({ cardMode: true, v2: true, ...over }) });
  if (on) a.cancelCards = true;
  return a;
};
const me = (a) => LB.current(a.inst, "me");
function face(a) {
  const m = me(a), f = a.foes.find((x) => !x.guardian && !x.fly && !x.hidden);
  a.foes.length = 0; a.points = -1e9;
  Object.assign(f, { x: m.x + 40, y: m.y, hp: 1e6, max: 1e6, nextAt: a.inst.time + 5, state: "chase", path: null, guard: undefined });
  a.foes.push(f); a.engaged = f.id;
  return { m, f, move: m.moves.find((id) => moveById(id).kind === "attack") };
}
const press = (a, id, heavy = false) => { AB.input(a, { attack: id, heavy }); return AB.step(a, 1 / 60); };
const opened = (ev) => ev.some((e) => e.kind === "card-open");

test("off, and in ranked battles, friends' battles and raids, everything is as before", () => {
  assert.equal(ON.cancel_card, true);
  const a = area({}, false), { move } = face(a);
  assert.ok(opened(press(a, move)));
  AB.cardCancel(a);
  assert.ok(opened(press(a, move)), "no wait when the switch is off");
  assert.match(LIVE, /const CANCEL = feature\("cancel_card"\) && !NET && \(\["wild", "gym", "rental"\]\.includes\(setup\.mode\) \|\| \(SAME && FORM\.kind === "friend"\)\);/);
});

test("cancelled: no attack, no cooldown, nothing gained or lost, and the foe goes on from exactly where it was", () => {
  const a = area(), { m, f, move } = face(a);
  const what = () => JSON.stringify([m.cd, m.x, m.y, m.hp, f.x, f.y, f.hp, f.nextAt, f.act, a.zones.length, a.run.letters, a.run.items, a.run.cards, a.inst.answers, a.inst.time]);
  press(a, move);
  const open = what();
  for (let i = 0; i < 300; i++) AB.step(a, 1 / 30); // (ten seconds of looking at the card)
  assert.equal(what(), open, "the world stood still");
  const ev = AB.cardCancel(a);
  assert.deepEqual(ev.map((e) => e.kind), ["card-cancel"]);
  assert.equal(what(), open, "and cancelling changed nothing");
  assert.equal(a.inst.quiz, null);
  assert.equal(a.fired.length, 0);
  const at = m.x;
  AB.input(a, { move: { x: -1, y: 0 } });
  for (let i = 0; i < 20; i++) AB.step(a, 1 / 30);
  assert.notEqual(m.x, at, "it walks again at once");
});

test("no shield: a second of the fight passes before a card can open again, however often it is pressed", () => {
  const a = area(), { move } = face(a);
  let openings = 0, ran = 0;
  const t0 = a.inst.time;
  while (a.inst.time - t0 < 10) {
    if (opened(press(a, move))) { openings++; for (let i = 0; i < 60; i++) AB.step(a, 1 / 30); AB.cardCancel(a); }
    ran++;
    assert.ok(ran < 5000);
  }
  assert.ok(openings >= 9 && openings <= 11, `${openings} cards opened in ten seconds of fighting`);
});

test("a held attack that asks a card (adv_card_moments): Cancel drops it, \"without the card\" lets it go as before", () => {
  const go = (drop) => {
    const a = area({ finish: true, cardMoments: true, roles: true }), { f, move } = face(a);
    assert.ok(opened(press(a, move, true)));
    a.cancelCards = drop;
    AB.cardCancel(a);
    a.cancelCards = true;
    f.nextAt = 1e9;
    if (a.inst.aiming) AB.fire(a);
    let hits = 0;
    for (let i = 0; i < 60; i++) hits += AB.step(a, 1 / 30).filter((e) => e.kind === "attack" && e.side === "me").length;
    return hits;
  };
  assert.equal(go(true), 0);
  assert.ok(go(false) > 0);
  assert.match(ADV, /leave\.onclick = \(\) => \{ if \(cardsBusy\(\)\) return; const d = dock; leave\.hidden = true; a\.cancelCards = false; if \(d\) d\.close\(\); a\.cancelCards = CANCEL; \};/);
});

test("free attacks stay free in that second; a finishing move's cards already answered are kept", () => {
  const a = area({ finish: true, roles: true }), { f, move } = face(a);
  LB.cancelWait(a.inst);
  assert.ok(!press(a, move).some((e) => e.kind === "refused"), "a free attack asks no card, so nothing holds it back");
  const c = area({ finish: true, roles: true }), s = face(c);
  Object.assign(s.f, { worn: { at: c.inst.time, until: c.inst.time + 60, got: 0 }, elite: true });
  if (!opened(press(c, s.move))) assert.fail("the finishing move asks a card");
  const need = c.inst.quiz.need;
  if (need > 1) {
    AB.cardAnswer(c, { remembered: true, ms: 3000 });
    const got = c.inst.quiz.got;
    AB.cardCancel(c);
    for (let i = 0; i < 40; i++) AB.step(c, 1 / 30);
    assert.ok(opened(press(c, s.move)));
    assert.equal(c.inst.quiz.got, got);
  }
  assert.ok(f);
});

// ----- the other battles against the computer -----
const at = (c, r) => ({ x: c * LB.TILE + 8, y: r * LB.TILE + 8 });
const mk = (type, moves) => ({ name: "", look: { species: "biped", beast: "test", type }, type, max: 100, hp: 100, atk: 20, def: 20, spd: 20, moves, heals: 2 });
function duel(opts = {}) {
  const tiles = Array.from({ length: 30 * 21 }, () => "grass");
  const map = { seed: 1, theme: "meadow", cols: 30, rows: 21, width: 30 * LB.TILE, height: 21 * LB.TILE, base: "grass", tiles, props: [], propTiles: tiles.map(() => null), starts: { me: at(10, 10), foe: at(16, 10) } };
  let n = 0;
  const b = LB.newLiveBattle({ mine: [mk("ember", ["tackle", "guard"])], theirs: [mk("grove", ["tackle"])], map, rand: rng(3), ask: () => ({ uid: `w${++n}`, prompt: `p${n}`, sentence: "", options: ["a", "b", "c", "d"], answer: 0 }), ...opts });
  b.ai.foe = null;
  b.asked = () => n;
  return b;
}
const steps = (b, s) => { const ev = []; for (let t = 0; t < s; t += 1 / 60) ev.push(...LB.step(b, 1 / 60)); return ev; };
const attack = (b, id = "tackle") => { LB.input(b, { attack: id }); return LB.step(b, 1 / 60); };

test("a battle's question cancelled: the move is ready still, the chain kept, nothing answered", () => {
  const b = duel();
  b.combo = 2;
  attack(b);
  const answers = JSON.stringify(b.answers);
  assert.deepEqual(LB.quizCancel(b).map((e) => e.kind), ["card-cancel"]);
  assert.equal(b.quiz, null);
  assert.equal(b.combo, 2);
  assert.equal(JSON.stringify(b.answers), answers);
  assert.ok(!(LB.current(b, "me").cd.tackle > 0));
  assert.ok(!steps(b, 0.5).some((e) => e.kind === "attack" || e.kind === "failed"));
});

test("the same question comes back, on any move, with the time it had left and its hint spent", () => {
  const b = duel();
  b.hints = 1;
  attack(b);
  const uid = b.quiz.q.uid;
  LB.spendHint(b);
  steps(b, 1.5);
  const left = b.quiz.timeLeft;
  LB.quizCancel(b);
  assert.ok(attack(b).some((e) => e.kind === "refused"), "not in the first second");
  assert.equal(b.quiz, null);
  steps(b, 1);
  attack(b, "guard");
  assert.equal(b.quiz.q.uid, uid);
  assert.equal(b.asked(), 1, "no other word was asked for");
  assert.ok(Math.abs(b.quiz.timeLeft - Math.max(LB.CANCEL_LEFT_S, left)) < 0.05);
  assert.equal(b.quiz.hinted, true);
  LB.answer(b, 0);
  steps(b, 4);
  attack(b);
  assert.notEqual(b.quiz.q.uid, uid, "answered: the next word");
});

test("a quick rival isn't shaken off: its answer comes as soon as it would have", () => {
  const b = duel({ race: true, foeForm: 1 });
  attack(b);
  const rival = b.quiz.rivalAt;
  assert.ok(rival > 0);
  LB.quizCancel(b);
  steps(b, 1.1);
  attack(b, "guard"); // (nothing to dodge: the rival waits)
  assert.equal(b.quiz.rivalAt, null);
  LB.quizCancel(b);
  steps(b, 1.1);
  attack(b);
  assert.equal(b.quiz.rivalAt, rival);
});

test("only my own attack: a dodge, a real card or another person's battle can't be cancelled this way", () => {
  const b = duel({ race: true });
  b.quiz = { side: "foe", move: "tackle", q: { options: [] }, timeLeft: 3, total: 5 };
  assert.deepEqual(LB.quizCancel(b), []);
  b.quiz = { side: "me", move: "tackle", card: true };
  assert.deepEqual(LB.quizCancel(b), []);
  b.quiz = { side: "me", move: "tackle", q: { options: [] }, timeLeft: 3, total: 5 };
  b.remote = true;
  assert.deepEqual(LB.quizCancel(b), []);
});

// ----- the screen -----
test("the same card comes back until it is marked: the reviewer keeps the one on the table", () => {
  assert.match(ADV, /same: CANCEL \? SAME_CARD : null,/);
  assert.match(PLAY, /first: same \? same\.uid : "",/);
  assert.match(PLAY, /if \(same && !quiet\) same\.uid = practice \? \(practice\.done \? "" : String\(practice\.last\)\) : \(handle && handle\.current\(\)\) \|\| "";/);
  assert.equal((REVIEW.match(/firstOf\(/g) || []).length, 2, "the day's cards and a practice round alike");
  assert.equal((REVIEW.match(/uid = uidOf\(word\);\n    onTable = "";/g) || []).length, 2, "marked: it is off the table");
  const firstOf = new Function("first", "uidOf", `${REVIEW.match(/const firstOf = .*;/)[0]} return firstOf;`);
  const cards = ["a", "b", "c", "d"], id = (x) => x;
  assert.deepEqual(firstOf("c", id)(cards), ["c", "a", "b", "d"]);
  assert.deepEqual(firstOf("a", id)(cards), cards);
  assert.deepEqual(firstOf("gone", id)(cards), cards, "a word no longer waiting: the usual order");
  assert.equal(firstOf("", id)(cards), cards);
});

test("closing the reviewer marks nothing: only the two answers send a review", () => {
  const close = REVIEW.slice(REVIEW.indexOf("  function close(byHistory"), REVIEW.indexOf("  /** Put the reviewer away"));
  assert.doesNotMatch(close, /send\(|recordAnswer|onAnswer/);
});

test("one tap, Escape and the phone's back button; a chest's \"Step away\" is never up with it", () => {
  assert.match(ADV, /const canCancel = \(\) => !!\(CANCEL && dock && !sealDock && a\.inst\.quiz && a\.inst\.quiz\.card/);
  assert.match(ADV, /const canAway = \(\) => !!\(feature\("adv_progress"\) && dock && sealDock/);
  assert.match(ADV, /pressNow\(cancel, /);
  assert.match(ADV, /e\.key === "Escape" && !e\.defaultPrevented && !cancel\.hidden/);
  assert.match(LIVE, /if \(e\.key === "Escape" && !b\.over\) \{ e\.preventDefault\(\); if \(!cancelQuestion\(\)\) pause\(\); \}/);
  const pad = read("web/js/gamepad.js"), top = pad.slice(pad.indexOf("export function closeTopBox"), pad.indexOf("function back()"));
  assert.ok(top.indexOf("overlay()") < top.indexOf(".card-cancel") && top.indexOf(".card-cancel") < top.indexOf(".lb-exit"), "a box over the card first, then the card, then the battle");
  assert.match(read("web/css/app.css"), /\.lbq-cancel \{[^}]*min-height: 44px;/);
});

test("a thing that asks a single card (a lantern, a stone, a jar) can be stepped away from too: nothing counted, nothing paid", () => {
  assert.match(ADV, /a\.seal\.need > \(CANCEL \? 0 : 1\) && a\.seal\.got < a\.seal\.need/);
  const a = area(), m = me(a), t = { id: ++a.seq, kind: "capsule", x: m.x, y: m.y, open: false };
  a.foes.length = 0; a.points = -1e9; a.dirPoints = -1e9; a.run.letters = 999;
  for (const o of a.things) if (Math.hypot(o.x - m.x, o.y - m.y) < 200) o.x += 2000;
  a.things.push(t);
  assert.ok(AB.openSeal(a, t.id).ok);
  assert.equal(a.seal.need, 1);
  const cards = a.run.cards, letters = a.run.letters;
  assert.deepEqual(AB.stepAway(a).map((e) => e.kind), ["stepped-away"]);
  assert.deepEqual([a.seal, t.open, a.run.cards, a.run.letters], [null, false, cards, letters]);
  assert.equal(AB.openSeal(a, t.id).ok, false, "and its cards don't open again at once");
});
