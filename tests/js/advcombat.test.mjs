// Adventure's free attacks and finishing moves (prototype "adv_finishers", the owner 2026-12-23: "one card per attack
// feels like too much ... once they get low enough, then you should be able to do like a finishing move on them, and
// that maybe that will take a card"; web/js/game/advcombat.js).
import { ON } from "./fixtures/before-new-year.mjs";
import { test } from "node:test";
import assert from "node:assert/strict";
import * as AB from "../../web/js/game/advbattle.js";
import * as CB from "../../web/js/game/advcombat.js";
import * as LB from "../../web/js/game/livebattle.js";
import { roleRow } from "../../web/js/game/advfoes.js";
import { fighters, wildTeam } from "../../web/js/game/battle.js";
import { rng } from "../../web/js/game/genome.js";
import { MOVES, moveById } from "../../web/js/game/data.js";
import { realRules } from "../../tools/game_sim/real-rules.mjs";
import { PROTOTYPES } from "../../web/js/prototype.js";

const { FIN } = CB;
const area = (over = {}, seed = 7, opts = {}) => {
  const rand = rng(seed);
  return AB.newArea({ team: fighters(null, wildTeam(rand, 3)), cards: 400, ask: null, rand, seed, ...realRules({ finish: true, roles: true, cardMode: true, v2: true, ...over }), ...opts });
};
const meOf = (a) => LB.current(a.inst, "me");
const strikes = (m) => m.moves.filter((id) => moveById(id).kind === "attack");
/** Only `n` foes of `kind`, by the creature, holding their attacks; the first is the one aimed at. */
function face(a, kind = "thornhog", n = 1, gap = 24) {
  const m = meOf(a), out = [];
  a.foes.length = 0; a.points = -1e9;
  for (let i = 0; i < n; i++) {
    const f = { ...structuredClone(TEMPLATE(a, kind)), id: ++a.seq, x: m.x + 50, y: m.y + i * gap };
    a.foes.push(f); out.push(f);
  }
  a.engaged = out[0].id;
  return { m, f: out[0], all: out };
}
/** A foe made by the engine itself, of this kind. */
function TEMPLATE(a, kind) {
  const b = area({}, 11, { foes: [kind] });
  const f = b.foes.find((x) => x.kind === kind);
  return { ...f, nextAt: 1e9, state: "chase", path: null, guard: undefined };
}
const press = (a, move) => { AB.input(a, { attack: move }); return AB.step(a, 1 / 60); };
const run = (a, s, each = null) => { const ev = []; for (let t = 0; t < s; t += 1 / 30) { if (each) each(); ev.push(...AB.step(a, 1 / 30)); } return ev; };
const hold = (a) => () => { for (const f of a.foes) f.nextAt = 1e9; };
const wear = (a, f, ev = []) => { AB.hurtFoe(a, f, 1e9, ev); return ev; };

test("the switch is off for everyone; off, an attack opens a card and nothing of this shows", () => {
  assert.equal(ON.adv_finishers, true);
  assert.equal(realRules().finish, false);
  const a = area({ finish: false });
  const { m, f } = face(a);
  assert.ok(press(a, strikes(m)[0]).some((e) => e.kind === "card-open"));
  assert.equal(AB.view(a).adv.finish, undefined);
  assert.ok(AB.view(a).adv.foes.every((x) => !("fin" in x)));
  AB.cardCancel(a);
  AB.hurtFoe(a, f, 1e9, []);
  assert.ok(f.leave > 0, "a foe falls to damage, as today");
  assert.equal(area({ cardMode: false }).finish, false, "it needs the card fights");
});

test("an attack is free; a guard, a heal or a power-up still opens a card", () => {
  const a = area();
  const { m, f } = face(a);
  assert.ok(press(a, strikes(m)[0]).some((e) => e.kind === "aim"), "a player who aims by hand still points it first");
  AB.fire(a);
  run(a, 4, hold(a));
  Object.assign(f, { hp: f.max, worn: null });
  AB.input(a, { aimMoment: false }); // (Auto aim, the usual way)
  const hp = f.hp, ev = press(a, strikes(m)[0]);
  assert.ok(!ev.some((e) => e.kind === "card-open") && !a.inst.quiz);
  assert.ok(ev.some((e) => e.kind === "attack"), "the move goes at once");
  run(a, 2, hold(a));
  assert.ok(f.hp < hp, "and hits");
  assert.equal(a.inst.answers.cards, 0);
  const guard = m.moves.find((id) => moveById(id).kind !== "attack");
  assert.ok(press(a, guard).some((e) => e.kind === "card-open"));
});

test("no foe falls without a card: any damage stops at the worn line, and nothing more hurts it", () => {
  const a = area();
  const { f } = face(a);
  const ev = wear(a, f);
  assert.equal(f.hp, Math.ceil(f.max * FIN.worn));
  assert.ok(f.worn && !f.leave && ev.some((e) => e.kind === "foe-worn"));
  for (const extra of [{}, { burn: true }, { self: true }, { echo: "copy" }]) AB.hurtFoe(a, f, 1e9, [], extra);
  assert.ok(!f.leave && f.hp > 0);
  assert.deepEqual(a.run.beaten, {});
});

test("worn down it attacks nothing; left alone it gets its breath back and fights on", () => {
  const a = area();
  const { f } = face(a);
  a.zones.push({ id: 99, foe: f.id, landed: false, t: 0, warn: 1, kind: "circle", x: 0, y: 0, r: 5 });
  wear(a, f);
  assert.ok(!a.zones.some((z) => z.foe === f.id), "its attack on the way is dropped");
  f.nextAt = 0;
  const at = [f.x, f.y], ev = run(a, FIN.wornS - 0.5);
  assert.ok(!ev.some((e) => e.kind === "foe-move" && e.foe === f.id));
  assert.deepEqual([f.x, f.y], at, "it stands where it is");
  const later = run(a, 1);
  assert.ok(later.some((e) => e.kind === "foe-breath"));
  assert.equal(f.worn, null);
  assert.equal(f.hp, Math.round(f.max * FIN.breath));
});

test("the finishing move: one card, whatever the cooldowns, the world still, right or wrong the same, and it never misses", () => {
  const out = [];
  for (const remembered of [true, false]) {
    const a = area();
    const { m, f } = face(a);
    wear(a, f);
    for (const id of m.moves) m.cd[id] = 9;
    const v = AB.view(a);
    assert.equal(v.adv.finish.foe, f.id);
    assert.ok(v.moves.filter((x) => x.kind === "attack").every((x) => x.ready && x.finish), "every attack button is ready");
    f.x = m.x + 180; // (farther than the move reaches)
    const ev = press(a, strikes(m)[0]);
    assert.ok(ev.some((e) => e.kind === "card-open" && e.finish));
    const t = a.inst.time;
    for (let i = 0; i < 300; i++) AB.step(a, 1 / 30);
    assert.equal(a.inst.time, t, "the world holds still while it is read");
    const ans = AB.cardAnswer(a, { remembered, ms: remembered ? 2500 : 40 }); // (however quick)
    assert.ok(ans.some((e) => e.kind === "card-answer"));
    assert.equal(a.inst.answers.cards, 1);
    const end = run(a, 1.2);
    const down = end.find((e) => e.kind === "foe-down");
    assert.ok(down && end.some((e) => e.kind === "finish"), "the foe falls");
    assert.ok(down.letters > 0);
    assert.equal(m.cd[strikes(m)[0]] > 0, true, "the cooldowns are as they were");
    out.push([down.letters, a.run.beaten[f.kind]]);
  }
  assert.deepEqual(out[0], out[1], "marked right or wrong pays the same");
});

test("the finishing card put away: no blow, nothing paid, the foe still worn down", () => {
  const a = area();
  const { m, f } = face(a);
  wear(a, f);
  press(a, strikes(m)[0]);
  AB.cardCancel(a);
  run(a, 1, hold(a));
  assert.ok(f.worn && !f.leave);
  assert.deepEqual(a.run.beaten, {});
});

test("worn-down foes close by go down with it on the same card; one farther off does not", () => {
  const a = area();
  const { m, f, all } = face(a, "thornhog", 4, 30);
  all[3].x += 300;
  for (const o of all) wear(a, o);
  all[2].elite = "ember"; // (a Haze-crowned one asks one card like any other)
  press(a, strikes(m)[0]);
  AB.cardAnswer(a, { remembered: true, ms: 2000 });
  const ev = run(a, 1.2);
  assert.equal(ev.filter((e) => e.kind === "foe-down").length, 3);
  const blows = ev.filter((e) => e.kind === "finish");
  assert.deepEqual(blows.map((e) => [e.k, e.n, e.last]), [[0, 3, false], [1, 3, false], [2, 3, true]], "one after another, the last told apart");
  assert.ok(f.leave > 0 || !a.foes.includes(f));
  assert.ok(!all[2].worn && all[3].worn);
  assert.equal(a.inst.answers.cards, 1);
});

test("one card finishes every ordinary foe, a big one and a Haze-crowned one too; a mini boss asks two", () => {
  assert.deepEqual([FIN.closeCards, FIN.bigCards, FIN.crownCards], [1, 1, 1]);
  for (const elite of [null, "ember"]) {
    const a = area(), { m, f } = face(a, "storm_ram");
    f.elite = elite;
    assert.ok(CB.isBig(f.row));
    wear(a, f);
    press(a, strikes(m)[0]);
    AB.cardAnswer(a, { ms: 2000 });
    assert.equal(a.inst.quiz, null);
    assert.ok(run(a, 1.2).some((e) => e.kind === "foe-down"));
    assert.equal(a.inst.answers.cards, 1);
  }
  assert.equal(CB.cardsOf({}, { mini: true }), FIN.miniCards);
  assert.equal(CB.cardsOf({ guardian: true }, {}), 1);
  assert.deepEqual([0, 1, 2, 3].map((brk) => CB.cardsOf({ guardian: true, brk }, {})), [1, 1, 1, 4]); // (Chris, 2026-12-29: "they stagger for far too long")
});

test("the blow: a wind-up, the move, contact, the throw; over in under 0.9 s, the same however the card was marked", () => {
  const go = (remembered) => {
    const a = area(), { m, f } = face(a);
    wear(a, f);
    press(a, strikes(m)[0]);
    AB.cardAnswer(a, { remembered, ms: 2000 });
    const at = {}, t0 = a.inst.time, seen = [];
    for (let i = 0; i < 60 && a.foes.includes(f); i++) {
      f.nextAt = 1e9;
      for (const e of AB.step(a, 1 / 60)) { at[e.kind] ??= a.inst.time - t0; if (/^(finish|attack|foe-down)/.test(e.kind)) seen.push([e.kind, e.guardian, e.last, e.dir && +e.dir.x.toFixed(3)]); }
      if (f.leave > 0) assert.ok(f.fell && Math.abs(Math.hypot(f.fell.dir.x, f.fell.dir.y) - 1) < 0.01, "thrown away from the creature");
    }
    assert.ok(at["finish-wind"] < 0.05);
    assert.ok(at.finish >= FIN.windS && at.finish <= FIN.hitS + 0.03, `contact at ${at.finish}`);
    const all = a.inst.time - t0;
    assert.ok(all <= 0.9, `over after ${all} s`);
    return { seen, all };
  };
  assert.deepEqual(go(true), go(false));
  assert.ok(FIN.hitS + FIN.allS + FIN.leaveS <= 1.05, "a whole group too, or nearly");
});

test("a guardian is worn down four times: one blow each, four the last time, each one press and one card, and only the last beats it", () => {
  const a = area();
  const m = meOf(a);
  a.foes.length = 0; a.points = -1e9;
  const way = a.things.find((t) => t.kind === "waystone");
  m.x = way.x; m.y = way.y + 10;
  assert.ok(AB.openSeal(a, way.id).ok);
  let now = 1e12;
  while (a.seal && a.seal.got < a.seal.need) AB.sealAnswer(a, {}, (now += 5000));
  AB.closeSeal(a);
  const g = a.foes.find((f) => f.guardian);
  run(a, 1.2, hold(a));
  for (let k = 0; k < FIN.breaks.length; k++) {
    assert.ok(!g.leave, `still standing before opening ${k + 1}`);
    a.engaged = g.id; g.x = m.x + 60; g.y = m.y;
    wear(a, g);
    assert.equal(g.hp, Math.max(1, Math.round(g.max * FIN.breaks[k])));
    for (let i = 0; i < CB.breakBlows(k); i++) {
      assert.ok(g.worn, `down for blow ${i + 1}`);
      press(a, strikes(m)[i % strikes(m).length]); // (another card of the hand each time)
      assert.deepEqual([a.inst.quiz.got, a.inst.quiz.need], [i, CB.breakBlows(k)]);
      assert.ok(AB.cardAnswer(a, { ms: 2000 }).some((e) => e.kind === "card-answer"));
      assert.equal(a.inst.quiz, null, "one press, one card");
      const ev = run(a, i === 1 ? FIN.wornS - 1 : 1, hold(a)); // (its breath begins anew with every blow)
      assert.equal(ev.filter((e) => e.kind === "finish-blow").length, i < CB.breakBlows(k) - 1 ? 1 : 0);
      assert.ok(!ev.some((e) => e.kind === "card-open"), "no card opens by itself");
    }
  }
  assert.ok(g.leave > 0 || !a.foes.includes(g));
  assert.notEqual(a.phase, "guardian");
  assert.equal(a.inst.answers.cards, CB.bossBlows());
});

test("free attacks earn nothing: a minute of hitting and never finishing leaves no letters, items or beaten foes", () => {
  const a = area();
  const m = meOf(a);
  for (const f of a.foes) f.guard = undefined;
  a.drops.length = 0;
  let t = 0;
  const ev = run(a, 60, () => {
    m.hp = m.max; t++;
    const f = a.foes.find((x) => !x.leave && !x.worn && !x.hidden);
    if (f) { a.engaged = f.id; if (t % 10 === 0) { m.x = f.x - 30; m.y = f.y; } }
    for (const o of a.foes) o.nextAt = 1e9;
    const go = strikes(m).find((id) => !(m.cd[id] > 0));
    if (go && f && !a.inst.quiz) AB.input(a, { attack: go });
    if (a.inst.quiz) AB.cardCancel(a);
  });
  assert.ok(ev.some((e) => e.kind === "foe-worn"), "foes were worn down");
  assert.ok(!ev.some((e) => e.kind === "foe-down" && e.letters > 0));
  assert.deepEqual(a.run.items, {});
  assert.equal(a.run.letters + a.drops.filter((d) => d.kind === "letters").length, 0);
});

test("a thing (a jar, a planted banner) breaks to free attacks and pays nothing", () => {
  const a = area();
  const { f } = face(a);
  Object.assign(f, { kind: "collector_jar", row: null });
  const ev = [];
  AB.hurtFoe(a, f, 1e9, ev);
  assert.ok(f.leave > 0);
  assert.equal(ev.find((e) => e.kind === "foe-down").letters, 0);
  assert.equal(a.drops.length, 0);
});

test("`hits` ordinary attacks bring a foe to its worn line, as they fell it with the switch off", () => {
  for (const kind of ["thornhog", "puffcap", "inkling", "storm_ram", "vent_toad"]) {
    const on = area({}, 5, { foes: [kind] }).foes[0], off = area({ finish: false }, 5, { foes: [kind] }).foes[0];
    assert.ok(Math.abs(on.max - CB.lineOf(on, on.row) - off.max) <= 2, `${kind}: ${on.max} against ${off.max}`);
    assert.ok(roleRow(kind).hits >= 1);
  }
});

test("nobody in sight: a guard, a heal or a power-up still opens its card and goes off; an attack is dropped (its card says so)", () => {
  for (const id of ["guard", "heal", "boost", "terrain"].map((k) => MOVES.find((m) => m.kind === k)).filter(Boolean).map((m) => m.id)) {
    const a = area({}), m = meOf(a);
    a.foes.length = 0; a.engaged = null; a.points = -1e9; a.dirPoints = -1e9;
    m.moves[0] = id; m.cd[id] = 0;
    assert.ok(press(a, id).some((e) => e.kind === "card-open"), id);
    AB.cardAnswer(a, { remembered: true, ms: 3000 }); run(a, 0.2);
    assert.ok(m.cd[id] > 0, `${id} went off`);
    const hit = strikes(m)[0];
    m.recover = 0; m.cd[hit] = 0; a.foes.length = 0; a.engaged = null;
    press(a, hit); assert.equal(m.cd[hit], 0); assert.equal(AB.view(a).adv.engaged, null);
  }
});
