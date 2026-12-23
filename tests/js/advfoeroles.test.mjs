// Far attackers and close-up attackers, prototype adv_foe_roles (the owner, 2026-12-23: "most enemies have sort of the
// same attack distance ... maybe like 3 attacks for the ones that are closer, and like 1 attack for the ones that are
// farther away, generally speaking, at like the beginning of a run"): hidden for everyone; off, every foe is exactly as
// before; on, every one of the 35 kinds has a band, its distance and its health follow it, far attackers never pile up,
// and nothing about answering cards changes.
import { test } from "node:test";
import assert from "node:assert/strict";
import * as F from "../../web/js/game/advfoes.js";
import * as AB from "../../web/js/game/advbattle.js";
import { PROTOTYPES } from "../../web/js/prototype.js";
import { fighters, wildTeam } from "../../web/js/game/battle.js";
import { rng } from "../../web/js/game/genome.js";

const DT = 1 / 30;
const ask = () => ({ uid: "u", prompt: "p", sentence: "", options: ["a", "b", "c", "d"], answer: 0, reverse: false });
const area = (seed, { roles = false, foes = null, id = "willow", auto = true, cardMode = false } = {}) => AB.newArea({ area: id, team: fighters(null, wildTeam(rng(seed), 3)), cards: 400, ask,
  rand: rng(seed + 1), seed, auto, roles, foes, cardMode,
  run: { v: 1, seed, level: 1, area: id, seen: [id], cleared: 0, minutes: 0, letters: 0, items: {}, relic: null, cards: 0, beaten: {}, hp: [], loop: 0 } });
const me = (a) => a.inst.mine[a.inst.me];
/** The computer plays as the sims' fighter; `right` the share of battle questions it answers right. */
function play(a, seed, secs, right = 0.9) {
  const r = rng(seed * 7 + 1), out = { events: [], hits: 0, beaten: 0, from: [] };
  for (let i = 0; i < Math.round(secs / DT) && !a.over; i++) {
    const m = me(a);
    const f = a.foes.filter((x) => !x.leave).sort((p, q) => Math.hypot(p.x - m.x, p.y - m.y) - Math.hypot(q.x - m.x, q.y - m.y))[0];
    if (f && i % 30 === 0) AB.input(a, { goTo: { x: f.x, y: f.y } });
    if (i % 20 === 0) AB.input(a, { attack: m.moves[0] });
    if (a.inst.quiz && a.inst.quiz.card) AB.cardAnswer(a, { remembered: r() < right, ms: 4000 }); // (the card fights: a real card, marked by the learner)
    else if (a.inst.quiz) AB.answer(a, r() < right ? a.inst.quiz.q.answer : (a.inst.quiz.q.answer + 1) % 4);
    if (a.inst.aiming) AB.fire(a);
    for (const e of AB.step(a, DT)) {
      out.events.push(e);
      if (e.kind === "foe-down") out.beaten++;
      else if (e.kind === "hit" && e.target === "foe") out.hits++;
      else if (e.kind === "foe-move") out.from.push(Math.hypot(e.x - me(a).x, e.y - me(a).y));
    }
  }
  return out;
}
const mean = (l) => l.reduce((s, x) => s + x, 0) / Math.max(1, l.length);

test("it is hidden: a row in PROTOTYPES, not released, quoting the owner and the day", () => {
  const p = PROTOTYPES.adv_foe_roles;
  assert.ok(p && p.released === false && p.since === "2026-12-23");
  assert.match(p.name, /the owner, 2026-12-23/);
  assert.match(p.name, /3 attacks for the ones that are closer/);
});

test("off (everyone today): the foes' table is untouched, and an area plays moment for moment as with no switch at all", () => {
  // the table the game reads is the same rows as ever: nothing in it knows of bands
  for (const k of F.FOE_IDS) { assert.equal(F.FOES[k].band, undefined, k); assert.equal(F.FOES[k].hits, undefined, k); assert.equal(F.FOES[k].zones, undefined, k); }
  assert.equal(F.FOES.inkling.hp, 48); assert.equal(F.FOES.thornhog.reach, 170); assert.equal(F.FOES.page_wisp.keep, 110);
  const a = area(21), b = area(21, { roles: false });
  assert.equal(a.roles, false);
  for (const f of a.foes) { assert.equal(f.row, undefined); assert.equal(f.max, Math.round(F.FOES[f.kind].hp)); }
  const ea = play(a, 21, 40), eb = play(b, 21, 40);
  assert.deepEqual(ea.events, eb.events);
  assert.ok(ea.events.length > 50);
});

test("every one of the 35 kinds has a band, and its numbers follow it", () => {
  for (const k of F.COMMON_FOES) {
    const t = F.ROLE_TUNE[k], base = F.FOES[k], row = F.roleRow(k);
    assert.ok(t && (t.band === "far" || t.band === "close"), `${k} has a band`);
    assert.equal(row.band, t.band);
    assert.deepEqual(row.moves, base.moves, `${k}: its own moves, unchanged`);
    assert.equal(row.def, base.def); assert.equal(row.speed, base.speed); assert.equal(row.every, base.every); assert.equal(row.role, base.role);
    if (t.band === "far") {
      assert.ok(row.reach >= 150 && row.reach <= 190, `${k}: it shoots from far off (${row.reach})`);
      if (!base.rooted) { assert.ok(row.reach <= F.FAR.reach + 20, `${k}: on the screen of an upright phone when it aims`); assert.ok(row.keep >= 100 && row.keep < row.reach, `${k}: it keeps its distance (${row.keep})`); }
      assert.ok(row.hp <= base.hp, `${k}: a far attacker's health is never raised`);
      assert.equal(row.atk, base.atk); assert.equal(row.letters, base.letters);
      assert.ok(t.hits <= 3);
    } else {
      assert.ok(row.reach >= 40 && row.reach <= 90, `${k}: it comes right up (${row.reach})`);
      assert.equal(row.keep, 0, `${k}: it never backs off`);
      assert.ok(t.hits >= 1 && t.hits <= 4);
      if (t.hits >= 2 && k !== "shield_guard") {
        assert.equal(row.hp, F.hpFor(t.hits, base.def), `${k}: its health from its attacks to fall`);
        assert.ok(row.hp > base.hp, `${k}: more health than today`);
        assert.ok(Math.abs(row.atk - base.atk * F.CLOSE.atk) < 1e-9, `${k}: softer blows, as it stays close three times as long`);
        assert.equal(row.letters, Math.round(base.letters * F.CLOSE.letters));
        assert.ok(Math.abs(row.costK - (1 + F.CLOSE.cost * (t.hits - 1))) < 1e-9, `${k}: it comes a little less often`);
      } else assert.ok(row.hp <= base.hp, `${k}: one of a pack, a seal that splits, the shield guard: no more health than today`);
    }
    // a shape made shorter is still that move's own shape, only smaller
    for (const [mv, z] of Object.entries(t.zones || {})) {
      assert.ok(base.moves.includes(mv), `${k}: ${mv} is its own move`);
      const own = F.foeMove(mv).zone;
      for (const [key, v] of Object.entries(z)) assert.ok(typeof own[key] === "number" && v < own[key], `${k}: ${mv}.${key} is smaller`);
    }
  }
  // close-up attackers have more health than far attackers of the same size, as the owner asked
  const small = (band) => F.COMMON_FOES.filter((k) => F.FOES[k].size === 32 && F.ROLE_TUNE[k].band === band && F.ROLE_TUNE[k].hits >= (band === "close" ? 2 : 1));
  const tough = (k) => F.roleRow(k).hp * F.roleRow(k).def;
  assert.ok(Math.min(...small("close").map(tough)) > 2 * Math.max(...small("far").map(tough)));
  // parts are as they were
  for (const k of F.FOE_IDS.filter((x) => F.FOES[x].part)) assert.equal(F.roleRow(k), F.FOES[k], k);
  // the guardians are not foes of a band
  for (const g of Object.values(F.GUARDIANS)) assert.equal(g.band, undefined);
});

test("on: a foe comes onto the map with its band's health; a split seal's halves and elites keep their own rules", () => {
  const a = area(22, { roles: true, foes: ["thornhog", "page_wisp"] });
  assert.equal(a.roles, true);
  assert.ok(a.foes.length >= 4);
  for (const f of a.foes) {
    assert.equal(f.row, F.roleRow(f.kind));
    assert.equal(f.max, F.roleRow(f.kind).hp, `${f.kind} at the start of a run (no fog yet)`);
  }
  assert.ok(a.foes.find((f) => f.kind === "thornhog").max > 2.5 * F.FOES.thornhog.hp);
  assert.equal(a.foes.find((f) => f.kind === "page_wisp").max, F.FOES.page_wisp.hp);
});

test("on: at the start of a run a close-up attacker takes about 3 of the player's attacks, a far attacker about 1", () => {
  const hitsFor = (kind, roles) => { let hits = 0, beaten = 0; for (let s = 0; s < 4; s++) { const r = play(area(300 + s, { roles, foes: [kind] }), 300 + s, 60); hits += r.hits; beaten += r.beaten; } return hits / Math.max(1, beaten); };
  for (const k of ["inkling", "thornhog", "tide_jelly"]) {
    const on = hitsFor(k, true), off = hitsFor(k, false);
    assert.ok(on >= 2.2 && on <= 3.8, `${k}: about 3 with the prototype (${on.toFixed(2)})`);
    assert.ok(off < 1.5, `${k}: about 1 today (${off.toFixed(2)})`);
  }
  for (const k of ["page_wisp", "fog_gull", "lampshell"]) assert.ok(hitsFor(k, true) <= 1.5, `${k}: about 1`);
});

test("on: a close-up attacker begins its attacks close by, a far attacker from far off; today both begin from the middle", () => {
  const fromFor = (kind, roles) => mean([1, 2, 3].flatMap((s) => play(area(400 + s, { roles, foes: [kind] }), 400 + s, 45).from));
  const hogOff = fromFor("thornhog", false), hogOn = fromFor("thornhog", true), wispOn = fromFor("page_wisp", true), wispOff = fromFor("page_wisp", false);
  assert.ok(hogOff > 100 && wispOff > 100, `today a hog (${hogOff.toFixed(0)}) and a wisp (${wispOff.toFixed(0)}) attack from much the same distance`);
  assert.ok(hogOn < 70, `a Thornhog comes right up (${hogOn.toFixed(0)} px)`);
  assert.ok(wispOn > 100 && wispOn <= F.FAR.reach + 1, `a Page wisp shoots from far off, on the screen (${wispOn.toFixed(0)} px)`);
  assert.ok(wispOn - hogOn > 50);
});

test("on: a close-up foe's long shape is a short one (a Thornhog's roll is a short charge), still warned first", () => {
  const a = area(23, { roles: true, foes: ["thornhog"], auto: false });
  const lens = [], warns = [];
  for (let i = 0; i < 30 * 60; i++) {
    const m = me(a), f = a.foes.filter((x) => !x.leave)[0];
    if (f && i % 30 === 0) AB.input(a, { goTo: { x: f.x, y: f.y } });
    AB.step(a, DT);
    for (const z of a.zones) if (z.move === "thorn_roll" && !z.seen) { z.seen = true; lens.push(z.len); warns.push(z.warn); }
    if (m.hp < m.max * 0.4) m.hp = m.max; // (the watcher only watches)
  }
  assert.ok(lens.length > 0, "it rolled");
  assert.ok(Math.max(...lens) <= 96 + 1e-6, `its roll is short (${Math.max(...lens)})`);
  assert.ok(Math.min(...warns) >= F.foeMove("thorn_roll").warn - 1e-9, "its warning is as long as ever");
  assert.equal(F.foeMove("thorn_roll").zone.len, 190, "the move's own table is untouched");
});

test("on: far attackers never pile up: at most two have an attack on its way at once, begun 0.6 s apart", () => {
  const a = area(24, { roles: true, foes: ["page_wisp", "hush_moth", "fog_gull"], auto: false });
  const m = me(a);
  // the area's first far attackers (a secret's guards put aside), set all round the creature, awake and ready; the
  // creature never faints and never fights
  const farOnes = (x) => { x.foes = x.foes.filter((f) => ["page_wisp", "hush_moth", "fog_gull"].includes(f.kind)); };
  farOnes(a);
  assert.ok(a.foes.length >= 4);
  a.foes.forEach((f, k) => Object.assign(f, { x: m.x + Math.cos(k) * 130, y: m.y + Math.sin(k) * 130, state: "chase", nextAt: 0 }));
  let most = 0, starts = [];
  for (let i = 0; i < 30 * 30; i++) {
    for (const e of AB.step(a, DT)) if (e.kind === "foe-move") starts.push(a.inst.time);
    const aiming = new Set(a.zones.filter((z) => !z.landed).map((z) => z.foe));
    most = Math.max(most, aiming.size);
    me(a).hp = me(a).max;
  }
  assert.ok(starts.length >= 6, "they do attack");
  assert.ok(most <= F.FAR.atOnce, `never more than ${F.FAR.atOnce} aiming at once (saw ${most})`);
  for (let i = 1; i < starts.length; i++) assert.ok(starts[i] - starts[i - 1] >= F.FAR.gap - DT - 1e-6, "begun apart");
  // today, the same far attackers: more than two at once
  const b = area(24, { roles: false, foes: ["page_wisp", "hush_moth", "fog_gull"], auto: false });
  const mb = me(b);
  farOnes(b);
  b.foes.forEach((f, k) => Object.assign(f, { x: mb.x + Math.cos(k) * 130, y: mb.y + Math.sin(k) * 130, state: "chase", nextAt: 0 }));
  let mostB = 0;
  for (let i = 0; i < 30 * 30; i++) { AB.step(b, DT); mostB = Math.max(mostB, new Set(b.zones.filter((z) => !z.landed).map((z) => z.foe)).size); me(b).hp = me(b).max; }
  assert.ok(mostB > F.FAR.atOnce, `today they do pile up (${mostB})`);
});

test("on: fewer foes are awake at once (6, not 8), and a tough close-up foe costs the director more", () => {
  assert.ok(F.CROWD.awake < AB.MAX_FOES && F.CROWD.awake >= 5);
  const most = (roles) => { let n = 0; for (let s = 0; s < 3; s++) { const a = area(600 + s, { roles, auto: false }); const first = a.foes.length;
    for (let i = 0; i < 30 * 90; i++) { AB.step(a, DT); me(a).hp = me(a).max; n = Math.max(n, a.foes.filter((f) => !f.leave && !F.FOES[f.kind].part).length - Math.max(0, first - (roles ? F.CROWD.awake : AB.MAX_FOES))); } } return n; };
  // (nobody fights for 90 s: the director fills the map as far as it may; the foes an area begins with are its own)
  assert.ok(most(true) <= F.CROWD.awake, `with the prototype at most ${F.CROWD.awake} (saw ${most(true)})`);
  assert.equal(most(false), AB.MAX_FOES, "today the map fills to 8");
});

test("the owner's reward rule holds: on a card the learner marks, wrong brings a foe down in as many attacks as right", () => {
  // (the card fights, prototype adv_cards: the move goes off at full strength either way; the bands change no part of
  // that, so nothing here makes "correct" pay more than answering)
  const count = (right) => { let hits = 0, beaten = 0; for (let s = 0; s < 4; s++) { const r = play(area(500 + s, { roles: true, foes: ["thornhog"], cardMode: true }), 500 + s, 60, right); hits += r.hits; beaten += r.beaten; } return { per: hits / Math.max(1, beaten), beaten }; };
  const right = count(1), wrong = count(0);
  assert.ok(right.beaten > 3 && wrong.beaten > 3);
  assert.ok(Math.abs(right.per - wrong.per) / right.per < 0.25, `marked right ${right.per.toFixed(2)} attacks a foe, marked wrong ${wrong.per.toFixed(2)}`);
  // and what a foe leaves comes from its own row, whatever was answered
  assert.equal(F.roleRow("thornhog").letters, Math.round(F.FOES.thornhog.letters * F.CLOSE.letters));
});
