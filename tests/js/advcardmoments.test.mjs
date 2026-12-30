// Adventure's held attacks (prototype "adv_card_moments"): holding an attack asks one card and it hits twice as hard; the
// card can be skipped (web/js/game/advcardmoments.js). A rest after a fight was built and turned down by the owner.
import { ON } from "./fixtures/before-new-year.mjs";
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
const answer = (a, remembered, ms = 3000) => AB.cardAnswer(a, { remembered, ms });

test("off for everyone, and never live without the finishing moves", () => {
  assert.equal(ON.adv_card_moments, true);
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
  assert.ok(Math.abs(right / closed - MOM.mult) < 0.1, `${right} against ${closed}`);
});

test("an ordinary attack stays free, and nothing here gives letters, items or strength that lasts", () => {
  const a = area(), { m } = face(a);
  AB.input(a, { attack: strikes(m)[0] });
  assert.ok(!AB.step(a, 1 / 60).some((e) => e.kind === "card-open"));
  const b = area(), res = (x) => { const r = AB.result(x); return { items: r.items, letters: r.letters }; };
  const { m: n } = face(b), before = res(b);
  AB.input(b, { attack: strikes(n)[0], heavy: true });
  AB.step(b, 1 / 60);
  answer(b, true);
  run(b, 2);
  assert.deepEqual(res(b), before);
});

test("resting is gone: nothing offers a card outside a fight", () => {
  assert.equal(AB.cardMoment, undefined);
  assert.equal(AB.takeMoment, undefined);
  const a = area();
  assert.deepEqual(AB.view(a).adv.chosen, { held: MOM.mult });
  assert.ok(!/rest\b/i.test(PROTOTYPES.adv_card_moments.name));
});
