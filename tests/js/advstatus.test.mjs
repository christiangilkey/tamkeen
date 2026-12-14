// Full stop (stun) and Jumbled letters (a muddled foe), prototype adv_status (the owner, 2026-12-13: "also add stun
// effect", and Confused "Both"): off for everyone, in the pools only with the prototype on; the muddle's two halves.
import { test } from "node:test";
import assert from "node:assert/strict";
import * as IT from "../../web/js/game/advitems.js";
import * as ST from "../../web/js/game/advstatus.js";
import * as AB from "../../web/js/game/advbattle.js";
import * as B from "../../web/js/game/advbook.js";
import { FOES } from "../../web/js/game/advfoes.js";
import { PROTOTYPES } from "../../web/js/prototype.js";
import { fighters, wildTeam } from "../../web/js/game/battle.js";
import { rng } from "../../web/js/game/genome.js";

const ask = () => ({ uid: "u", prompt: "p", sentence: "", options: ["a", "b", "c", "d"], answer: 0, reverse: false });
const area = (id, seed, items = {}) => AB.newArea({ area: id, team: fighters(null, wildTeam(rng(seed), 3)), cards: 400, ask, rand: rng(seed + 1), seed, auto: true,
  run: { v: 1, seed, level: 1, area: id, seen: [id], cleared: 0, minutes: 0, letters: 0, items, relic: null, cards: 0, beaten: {}, hp: [], loop: 0 } });
const NEW = ["full_stop", "jumbled_letters"];
function withProto(on, fn) { IT.forceProto("adv_status", on); try { return fn(); } finally { IT.forceProto("adv_status", null); } }

test("it is a prototype, off for everyone until the owner releases it", () => {
  assert.equal(PROTOTYPES.adv_status.released, false);
});

test("off: neither item is in any pool nor the Item book, and rolls are as before; a save keeps them either way", () => {
  const ids = IT.itemsOfTier("uncommon").map((i) => i.id);
  for (const id of NEW) { assert.ok(!ids.includes(id), id); assert.ok(IT.itemById(id), `${id} still known, for saves`); assert.ok(IT.ITEM_IDS.includes(id)); }
  const pages = B.bookPages({});
  assert.ok(!pages.pages.flatMap((p) => p.entries).some((e) => NEW.includes(e.id)));
  withProto(true, () => {
    const on = IT.itemsOfTier("uncommon").map((i) => i.id);
    for (const id of NEW) assert.ok(on.includes(id), `${id} in the Uncommons with the prototype on`);
    assert.ok(B.bookPages({}).pages.flatMap((p) => p.entries).some((e) => e.id === "full_stop"));
  });
  const r1 = rng(5), r2 = rng(5);
  const a = Array.from({ length: 50 }, () => IT.rollItem(r1, "uncommon"));
  const b = Array.from({ length: 50 }, () => IT.rollItem(r2, "uncommon"));
  assert.deepEqual(a, b);
  assert.ok(!a.some((id) => NEW.includes(id)));
});

test("on hit: Full stop stuns 8% of the time (15% with 2), Jumbled letters muddles 8%; nothing drawn without them", () => {
  let draws = 0;
  const counted = () => { draws++; return 0.5; };
  IT.onHit(IT.newItemState(), { pebble_charm: 1 }, { dmg: 10, rand: counted });
  assert.equal(draws, 1, "no item of theirs: only the one draw there always was (the Tinder pouch's)");
  const st = IT.newItemState();
  assert.ok(IT.onHit(st, { full_stop: 1 }, { dmg: 10, rand: () => 0.05 }).fx.some((x) => x.do === "stun" && x.s === IT.FULL_STOP_S));
  assert.ok(!IT.onHit(st, { full_stop: 1 }, { dmg: 10, rand: () => 0.09 }).fx.some((x) => x.do === "stun"));
  assert.ok(IT.onHit(st, { full_stop: 2 }, { dmg: 10, rand: () => 0.14 }).fx.some((x) => x.do === "stun"));
  assert.deepEqual(IT.cardOf("full_stop").perArgs, ["8", "15", "21"]);
  const c = IT.onHit(st, { jumbled_letters: 2 }, { dmg: 10, rand: () => 0.05 }).fx.find((x) => x.do === "confuse");
  assert.ok(c && Math.abs(c.s - 3.5) < 1e-9, "2.5 s, +1 s a copy");
  assert.ok(!IT.onHit(st, { jumbled_letters: 1 }, { dmg: 10, rand: () => 0.09 }).fx.some((x) => x.do === "confuse"));
});

test("a muddle: half wander, half attack (the owner's \"Both\"); a guardian 1 s at most; a longer one already on stays", () => {
  const r = rng(9);
  let wander = 0;
  for (let k = 0; k < 4000; k++) if (ST.confuse({}, 2.5, r, 0).mode === "wander") wander++;
  assert.ok(wander > 1800 && wander < 2200, `${wander} of 4000 wander`);
  assert.equal(ST.confuse({ guardian: "willow" }, 2.5, () => 0.1, 10).until, 11);
  assert.equal(ST.confuse({}, 2.5, () => 0.1, 10).until, 12.5);
  const f = { confused: { until: 20, mode: "attack" } };
  let drew = false;
  assert.equal(ST.confuse(f, 2.5, () => { drew = true; return 0; }, 10), f.confused);
  assert.equal(drew, false);
  const foes = [{ x: 0, y: 0 }, { x: 50, y: 0 }, { x: 30, y: 0, leave: 1 }, { x: 20, y: 0, hidden: true }, { x: 400, y: 0 }];
  assert.equal(ST.confusedTarget(foes[0], foes), foes[1], "the nearest other foe still in the fight");
  assert.equal(ST.confusedTarget(foes[4], [foes[4], foes[0]]), null, "none within reach");
});

test("in an area: a stunned foe stands still; a muddled foe going for another hurts it, never the player", () => {
  const a = area("willow", 21, { full_stop: 1 });
  const live = a.foes.filter((f) => !f.leave && !f.guardian);
  assert.ok(live.length >= 2, "two foes to work with");
  const [f, o] = live;
  const m = a.inst.mine[a.inst.me];
  Object.assign(m, { x: 40, y: 40 });
  Object.assign(f, { x: 600, y: 600, state: "chase", act: null, nextAt: 0 });
  Object.assign(o, { x: 620, y: 600, state: "chase", act: null });
  for (const x of a.foes) if (x !== f && x !== o) x.leave = 1;
  f.dizzy = 1.2;
  const at = { x: f.x, y: f.y };
  AB.step(a, 0.1);
  assert.deepEqual({ x: f.x, y: f.y }, at, "stunned: it doesn't move");
  f.dizzy = 0;
  f.confused = { until: a.inst.time + 5, mode: "attack", to: null, at: 0 };
  o.confused = { until: a.inst.time + 5, mode: "wander", to: null, at: 0 };
  const hpMe = m.hp, hpO = o.hp;
  for (let k = 0; k < 60 && o.hp === hpO; k++) AB.step(a, 0.05);
  assert.ok(o.hp < hpO, "the muddled foe's hit landed on the other foe");
  assert.equal(m.hp, hpMe, "the player was never hit");
});

test("a rooted foe (a turret, a maw) never walks while muddled: it only hits a foe already in reach", () => {
  const a = area("willow", 23, {});
  const live = a.foes.filter((f) => !f.leave && !f.guardian);
  const [f, o] = live;
  const m = a.inst.mine[a.inst.me];
  Object.assign(m, { x: 40, y: 40 });
  for (const x of a.foes) if (x !== f && x !== o) x.leave = 1;
  f.rooted = true; // (as advfoes.js marks a turret or a banner)
  Object.assign(f, { x: 600, y: 600, state: "chase", act: null, nextAt: 0 });
  Object.assign(o, { x: 700, y: 600, state: "chase", act: null });
  o.confused = { until: a.inst.time + 9, mode: "wander", to: null, at: 0 };
  for (const mode of ["wander", "attack"]) {
    f.confused = { until: a.inst.time + 3, mode, to: null, at: 0 };
    for (let k = 0; k < 20; k++) AB.step(a, 0.05);
    assert.deepEqual([Math.round(f.x), Math.round(f.y)], [600, 600], `${mode}: it stays put`);
  }
  Object.assign(o, { x: 620, y: 600 });
  const hp = o.hp;
  f.confused = { until: a.inst.time + 5, mode: "attack", to: null, at: 0 };
  f.nextAt = 0;
  for (let k = 0; k < 60 && o.hp === hp; k++) { o.x = 620; o.y = 600; AB.step(a, 0.05); }
  assert.ok(o.hp < hp, "in reach: it hits the other foe");
  assert.deepEqual([Math.round(f.x), Math.round(f.y)], [600, 600]);
});

test("a muddled foe's hit skips a hidden foe (burrowed, a statue)", () => {
  const a = area("willow", 21, {});
  const [f, o] = a.foes.filter((x) => !x.leave && !x.guardian);
  Object.assign(a.inst.mine[a.inst.me], { x: 40, y: 40 });
  for (const x of a.foes) if (x !== f && x !== o) x.leave = 1;
  Object.assign(f, { x: 600, y: 600, act: null, nextAt: 0 });
  Object.assign(o, { x: 615, y: 600, act: null, hidden: true });
  assert.ok(FOES[f.kind].moves[0], "a foe with a plain hit");
  const hp = o.hp;
  a.zones.push({ id: 99999, kind: "circle", x: o.x, y: o.y - 4, r: 18, move: FOES[f.kind].moves[0], element: "plain", foe: f.id, t: 0, warn: 0.01, landed: false, hit: false, vs: true });
  AB.step(a, 0.05);
  assert.equal(o.hp, hp);
});
