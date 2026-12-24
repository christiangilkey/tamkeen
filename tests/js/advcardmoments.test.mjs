// Adventure's card moments (prototype "adv_card_moments"): the cards a player chooses, which bring back the studying that
// free attacks take out of a run: a rest after a fight, and a held attack (web/js/game/advcardmoments.js).
import { test } from "node:test";
import assert from "node:assert/strict";
import * as AB from "../../web/js/game/advbattle.js";
import * as LB from "../../web/js/game/livebattle.js";
import { MOM } from "../../web/js/game/advcardmoments.js";
import { fighters, wildTeam } from "../../web/js/game/battle.js";
import { rng } from "../../web/js/game/genome.js";
import { moveById } from "../../web/js/game/data.js";
import { AREA_SWITCHES, realRules } from "../../tools/game_sim/real-rules.mjs";
import { PROTOTYPES } from "../../web/js/prototype.js";

const area = (over = {}, seed = 7, opts = {}) => {
  const rand = rng(seed);
  return AB.newArea({ team: fighters(null, wildTeam(rand, 3)), cards: 400, ask: null, rand, seed, ...realRules({ finish: true, cardMoments: true, roles: true, cardMode: true, v2: true, ...over }), ...opts });
};
const meOf = (a) => LB.current(a.inst, "me");
const strikes = (m) => m.moves.filter((id) => moveById(id).kind === "attack");
const run = (a, s) => { const ev = []; for (let t = 0; t < s; t += 1 / 30) { for (const f of a.foes) f.nextAt = 1e9; ev.push(...AB.step(a, 1 / 30)); } return ev; };
/** One foe that can take a lot, by the creature, holding its attacks. */
function face(a) {
  const m = meOf(a), f = a.foes.find((x) => !x.guardian && !x.fly && !x.hidden);
  a.foes.length = 0; a.points = -1e9;
  Object.assign(f, { x: m.x + 40, y: m.y, hp: 1e6, max: 1e6, nextAt: 1e9, state: "chase", path: null, guard: undefined });
  a.foes.push(f); a.engaged = f.id;
  return { m, f };
}
/** A fight just over: a foe hit, then gone. */
function calm(a) {
  const { m, f } = face(a);
  a.chosen.owed = true;
  a.foes.length = 0; a.engaged = null;
  run(a, MOM.rest.after + 0.2);
  return { m, f };
}
const answer = (a, remembered, ms = 3000) => AB.cardAnswer(a, { remembered, ms });

test("off for everyone, and never live without the finishing moves", () => {
  assert.equal(PROTOTYPES.adv_card_moments.released, false);
  assert.ok(!PROTOTYPES.adv_card_moments.released || PROTOTYPES.adv_finishers.released);
  assert.equal(AREA_SWITCHES.cardMoments, "adv_card_moments");
  assert.equal(realRules().cardMoments, false);
  assert.equal(area({ finish: false }).chosen, null, "on without the finishing moves, it does nothing");
  const a = area({ cardMoments: false });
  assert.equal(a.chosen, null);
  assert.equal("chosen" in AB.view(a).adv, false);
  const { m } = face(a);
  AB.input(a, { attack: strikes(m)[0], heavy: true });
  assert.ok(!AB.step(a, 1 / 60).some((e) => e.kind === "card-open"), "off, a held attack is free");
});

test("a rest is offered after a fight once no foe is near, and not before one or beside one", () => {
  const a = area(), { m, f } = face(a);
  assert.equal(AB.cardMoment(a), null);
  AB.input(a, { attack: strikes(m).find((id) => moveById(id).range !== "far") || strikes(m)[0] });
  for (let i = 0; i < 20 && !a.chosen.owed; i++) { AB.input(a, { attack: strikes(m)[i % strikes(m).length] }); run(a, 0.5); Object.assign(f, { x: m.x + 40, y: m.y }); }
  assert.ok(a.chosen.owed, "the foe was hit");
  run(a, 3);
  assert.equal(AB.cardMoment(a), null, "the foe is still there");
  a.foes.length = 0; a.engaged = null;
  run(a, MOM.rest.after + 0.2);
  assert.deepEqual(AB.cardMoment(a), { kind: "rest", left: MOM.rest.most });
  assert.deepEqual(AB.view(a).adv.chosen.offer, AB.cardMoment(a));
});

test("a rest: each card heals the team and readies one strong attack, marked right or wrong the same", () => {
  const go = (remembered) => {
    const a = area();
    calm(a);
    for (const x of a.inst.mine) x.hp = x.max * 0.5;
    assert.ok(AB.takeMoment(a).some((e) => e.kind === "card-open" && e.moment === "rest"));
    const t0 = a.inst.time, out = [];
    AB.step(a, 1);
    assert.equal(a.inst.time, t0, "the world holds still");
    for (let i = 0; i < MOM.rest.most; i++) {
      assert.ok(a.inst.quiz && a.inst.quiz.card, `card ${i + 1} is open`);
      assert.ok(answer(a, remembered, 200).every((e) => e.kind === "card-fast"), "a glance doesn't count");
      answer(a, remembered);
      out.push([a.chosen.charges, ...a.inst.mine.map((x) => +(x.hp / x.max).toFixed(4))]);
    }
    assert.equal(a.inst.quiz, null, "and it ends by itself");
    assert.equal(AB.cardMoment(a), null, "one rest a fight");
    return { out, answers: a.inst.answers.cards, letters: a.run.letters, items: { ...a.run.items } };
  };
  const right = go(true), wrong = go(false);
  assert.deepEqual(right, wrong);
  assert.equal(right.answers, MOM.rest.most);
  assert.deepEqual(right.out.map((x) => x[0]), Array.from({ length: MOM.rest.most }, (_, i) => i + 1));
  assert.ok(right.out[0][1] > 0.5);
});

test("a rest can be stopped at any card, or left alone, and nothing is lost", () => {
  const a = area(), { m } = calm(a), hp = a.inst.mine.map((x) => x.hp);
  AB.takeMoment(a);
  AB.cardCancel(a);
  assert.equal(a.inst.quiz, null);
  assert.ok(AB.cardMoment(a), "closed before its first card, it is still there");
  AB.takeMoment(a); answer(a, false); AB.cardCancel(a);
  assert.equal(a.chosen.charges, 1, "the card answered counts");
  assert.equal(AB.cardMoment(a), null);
  a.chosen.owed = true; a.chosen.charges = 0;
  run(a, 20);
  assert.ok(AB.cardMoment(a), "left alone, it waits");
  assert.ok(a.inst.mine.every((x, i) => x.hp >= hp[i]));
  assert.ok(!m.fainted);
});

test("a strong attack waits until one lands, then is spent; a worn-down foe never uses one up", () => {
  const dealt = (charges, worn = false) => {
    const a = area(), { m, f } = face(a);
    a.chosen.charges = charges;
    const id = strikes(m)[0];
    let ev = [];
    for (let i = 0; i < 12 && !ev.some((e) => e.kind === "hit" && e.target === "foe"); i++) { Object.assign(f, { x: m.x + 40, y: m.y, hp: 1e6 }); AB.input(a, { attack: id }); ev = run(a, 1); }
    return { lost: 1e6 - f.hp, left: a.chosen.charges };
  };
  const plain = dealt(0), strong = dealt(2);
  assert.ok(plain.lost > 0);
  assert.equal(strong.left, 1);
  assert.ok(Math.abs(strong.lost / plain.lost - MOM.rest.charge) < 0.1, `${strong.lost} against ${plain.lost}`);
});

test("a held attack opens a card and hits harder; closed, it goes off as a held attack always did", () => {
  const go = (what) => {
    const a = area(), { m, f } = face(a), id = strikes(m)[0];
    AB.input(a, { attack: id, heavy: true });
    const ev = AB.step(a, 1 / 60);
    assert.ok(ev.some((e) => e.kind === "card-open" && e.heavy), "a card opens");
    if (what === "close") AB.cardCancel(a); else answer(a, what === "right");
    if (a.inst.aiming) AB.fire(a);
    const out = run(a, 2);
    assert.equal(a.inst.answers.cards, what === "close" ? 0 : 1);
    assert.ok(out.some((e) => e.kind === "attack" && e.heavy) || f.hp < 1e6);
    return 1e6 - f.hp;
  };
  const right = go("right"), wrong = go("wrong"), closed = go("close");
  assert.equal(right, wrong);
  assert.ok(closed > 0, "closed, it still lands");
  assert.ok(Math.abs(right / closed - MOM.held.mult) < 0.1, `${right} against ${closed}`);
});

test("an ordinary attack stays free, and nothing here gives letters, items or strength that lasts", () => {
  const a = area(), { m } = face(a);
  AB.input(a, { attack: strikes(m)[0] });
  assert.ok(!AB.step(a, 1 / 60).some((e) => e.kind === "card-open"));
  const b = area(), res = (x) => { const r = AB.result(x); return { items: r.items, letters: r.letters }; };
  calm(b);
  const before = res(b);
  AB.takeMoment(b);
  while (b.inst.quiz) answer(b, true);
  assert.deepEqual(res(b), before);
  assert.equal("charges" in AB.result(b), false);
});
