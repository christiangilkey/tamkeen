// How many real cards a chest, a vault, the stall and a guardian ask, with the finishing moves (prototype
// "adv_finishers") and without them. The owner, 2026-12-24: "Chests and bosses, ask a few more, sure": attacks are free
// then, and the cards they no longer ask move here. Without the switch every count is the live game's.
import "./fixtures/before-new-year.mjs";
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import * as A from "../../web/js/game/adventure.js";
import * as AB from "../../web/js/game/advbattle.js";
import * as CB from "../../web/js/game/advcombat.js";
import * as CH from "../../web/js/game/advchests.js";
import * as LB from "../../web/js/game/livebattle.js";
import * as P from "../../web/js/game/advprogress.js";
import { CREW } from "../../web/js/game/advcrew.js";
import { DOORS } from "../../web/js/game/advareas.js";
import * as SHOP from "../../web/js/game/advshop.js";
import { fighters, wildTeam } from "../../web/js/game/battle.js";
import { rng } from "../../web/js/game/genome.js";
import { moveById } from "../../web/js/game/data.js";
import { realRules } from "../../tools/game_sim/real-rules.mjs";

const { FIN } = CB;
// (the button's and the shield's own words, read out of advchests-ui.js, which needs the page around it)
const CHUI = (() => {
  const src = readFileSync(new URL("../../web/js/game/advchests-ui.js", import.meta.url), "utf8"), i = src.indexOf("export function buttonText"), j = src.indexOf("/** A line for the chest events");
  assert.ok(i > 0 && j > i);
  const say = (k, ...v) => k.replace(/\{(\d)\}/g, (_, n) => v[n]);
  return new Function("t", `${src.slice(i, j).replace(/export /g, "")}; return { buttonText, shieldLine, progress };`)(say);
})();
const area = (finish, more = {}, seed = 5) => { const rand = rng(seed); return AB.newArea({ area: "willow", team: fighters(null, wildTeam(rand, 3)), cards: 400, ask: null, rand, seed, ...realRules({ finish, roles: true, cardMode: true, v2: true, keep: true, ...more }) }); };
const me = (a) => LB.current(a.inst, "me");
function thingAt(a, kind, more = {}) {
  const m = me(a);
  a.foes.length = 0; a.points = -1e9;
  for (const t of a.things) if (Math.hypot(t.x - m.x, t.y - m.y) < 200) t.x += 2000;
  const t = { id: ++a.seq, kind, x: m.x, y: m.y, open: false, ...more };
  a.things.push(t);
  a.run.letters = 999;
  return t;
}
let clock = Date.now() + 60000;
const card = (a, ans = { remembered: true }) => AB.sealAnswer(a, ans, (clock += 9000));
const LETTERED = [["satchel", {}], ["cloaked", { found: true }], ["big", {}], ["cart", { cart: "small" }], ["cart", { cart: "big" }]];

test("the numbers: a few more with the finishing moves, the live game's own without them", () => {
  assert.deepEqual([FIN.breakCards, FIN.miniCards, FIN.closeCards], [[1, 1, 1, 4], 2, 1]);
  assert.deepEqual([A.FIND_CARDS, A.SATCHEL_CARDS, CH.CHEST_KINDS.vault.cards, CH.CHEST_KINDS.shrine.cards, CREW.cards, ...SHOP.SHOP_WARES.map((w) => w.cards), A.WAYSTONE_CARDS, DOORS.sealedCards], [1, 1, 1, 1, 1, 1, 1, 1, 5, 5]); // (the sealed door as what wakes a boss: Chris, 2026-12-30)
});

test("every chest asks its count on its button and takes just that many, right or wrong", () => {
  for (const finish of [true, false]) for (const [kind, more] of [...LETTERED, ["vault", {}]]) {
    const want = 1, a = area(finish), t = thingAt(a, kind, more), near = AB.nearThing(a), who = `${kind}, ${finish ? "on" : "off"}`;
    assert.equal(near.cards, want, who);
    for (const line of [CHUI.buttonText(near, 999), CHUI.shieldLine(near), CHUI.progress(kind, null, 1)]) assert.ok(/\b(1|a) (flash)?card\b/.test(line) && !/cards/.test(line), `${who}: ${line}`);
    assert.ok(AB.openSeal(a, t.id).ok, who);
    assert.equal(P.countOf(P.taskOf(a)), `0 of ${want}`, who);
    assert.ok(!t.open, `${who}: still shut`);
    card(a, { remembered: finish });
    assert.ok(P.taskOf(a).done, who);
  }
});

test("what asks no letters keeps its count: a shrine, a stone, a secret's prize, the Waystone", () => {
  for (const finish of [true, false]) {
    for (const [kind, cards] of [["shrine", 1], ["stone", 1], ["lantern", 1], ["capsule", 1]]) { const a = area(finish); thingAt(a, kind); assert.equal(AB.nearThing(a).cards, cards, kind); }
    const a = area(finish);
    thingAt(a, "satchel", { free: true });
    assert.equal(AB.nearThing(a).cards, 1);
    assert.equal(a.things.find((t) => t.kind === "waystone").need, 5);
  }
});

test("a chest walked away from of several cards keeps them and asks for the rest", (tc) => {
  const row = CH.CHEST_KINDS.satchel, now = row.cards; row.cards = 13; tc.after(() => { row.cards = now; });
  const a = area(true), t = thingAt(a, "satchel");
  AB.openSeal(a, t.id);
  for (let i = 0; i < 11; i++) card(a);
  AB.stepAway(a);
  assert.equal(t.kept, 11, "more than the old whole price, and still not open");
  assert.ok(!t.open);
  a.awayUntil = 0;
  const n = AB.nearThing(a);
  assert.deepEqual([n.cards, n.kept, n.of], [2, 11, 13]);
  assert.ok(CHUI.buttonText(n, 999).includes("2"));
  AB.openSeal(a, t.id);
  assert.deepEqual([P.taskOf(a).got, P.taskOf(a).need], [11, 13]);
});

test("the stall's shown item asks one card, as its soup and its cup do", () => {
  assert.deepEqual(SHOP.SHOP_WARES.map((w) => [w.id, SHOP.priceOf(w, 1).letters, SHOP.priceOf(w, 1).cards]), [["soup", 10, 1], ["cup", 15, 1], ["shown", 20, 1]]);
  for (const finish of [true, false]) {
    const a = area(finish), m = me(a);
    thingAt(a, "stall", { up: true, wares: SHOP.SHOP_WARES.map((w) => ({ ...w, sold: false })) });
    a.phase = "cleared";
    const near = AB.nearThing(a);
    assert.equal(near.kind, "stall");
    assert.equal(near.wares.find((w) => w.id === "shown").cards, 1);
    assert.equal(AB.openWare(a, near.thing, "shown").cards, 1);
    assert.equal(a.seal.need, 1);
    assert.ok(!m.fainted);
  }
});

test("no finishing move has a count in the pop-up: each is one card", () => {
  const press = (a) => { const id = me(a).moves.find((x) => moveById(x).kind === "attack"); AB.input(a, { attack: id }); return AB.step(a, 1 / 60); };
  const a = area(true), m = me(a), f = a.foes.find((x) => !x.guardian && !x.fly && !x.hidden && !x.part);
  a.points = -1e9; a.foes = [f]; Object.assign(f, { x: m.x + 40, y: m.y, nextAt: 1e9, guard: undefined }); a.engaged = f.id;
  AB.hurtFoe(a, f, 1e9, []);
  press(a);
  assert.ok(a.inst.quiz && a.inst.quiz.finish === f.id);
  assert.equal(P.taskOf(a), null, "one card: nothing to count");
  AB.cardCancel(a);
  // a guardian's last opening: four blows, a press and a card each, their number at its bar (the first three: one)
  const way = a.things.find((t) => t.kind === "waystone");
  a.foes = []; a.engaged = null; Object.assign(m, { x: way.x, y: way.y + 10 });
  assert.ok(AB.openSeal(a, way.id).ok);
  while (a.seal && a.seal.got < a.seal.need) card(a);
  AB.closeSeal(a);
  const g = a.foes.find((x) => x.guardian), on = (s) => { for (let i = 0; i < s * 30; i++) { g.nextAt = 1e9; AB.step(a, 1 / 30); } };
  on(1.4);
  Object.assign(g, { x: m.x + 60, y: m.y, brk: FIN.breaks.length - 1 }); a.engaged = g.id;
  const need = FIN.breakCards.at(-1);
  AB.hurtFoe(a, g, 1e9, []);
  for (let k = 0; k < need; k++) {
    press(a);
    assert.equal(P.taskOf(a), null);
    assert.deepEqual([a.inst.quiz.got, a.inst.quiz.need], [k, need]);
    if (k === 1) { AB.cardCancel(a); on(2); press(a); assert.equal(a.inst.quiz.got, 1, "put away and taken up again: the blow struck counts"); }
    AB.cardAnswer(a, { remembered: k % 2 === 0, ms: 2000 });
    assert.equal(a.inst.quiz, null);
    if (k < need - 1) assert.deepEqual([AB.view(a).adv.blows.got, AB.view(a).adv.finish], [k + 1, null], "on its way");
    on(0.6);
  }
  assert.ok(g.leave > 0 || !a.foes.includes(g));
});

test("no count is written into any words of Adventure's", () => {
  const dir = new URL("../../web/js/game/", import.meta.url);
  for (const f of readdirSync(dir).filter((x) => /^(adv|adventure)/.test(x))) {
    const src = readFileSync(new URL(f, dir), "utf8");
    for (const m of src.matchAll(/\bt\("((?:[^"\\]|\\.)*)"/g)) assert.doesNotMatch(m[1], /\b(10|13|15|20|ten|thirteen|fifteen|twenty)\b[^.]*\bcards?\b/i, `${f}: ${m[1]}`);
  }
});

test("a run saved when things took more cards: the next answer opens them, right or wrong", () => {
  const cases = [["waystone", { got: 7 }], ["satchel", { kept: 9 }], ["vault", { kept: 14 }], ["shrine", { kept: 2 }], ["sealed_door", { got: 2, need: 1, road: "market" }], ["crew_cage", { got: 3, need: CREW.cards, who: "till", ready: true }]];
  for (const [kind, more] of cases) {
    const a = area(true, { crew: true }), t = thingAt(a, kind, kind === "waystone" ? {} : more);
    if (kind === "waystone") Object.assign(t, more, { need: A.WAYSTONE_CARDS });
    const near = AB.nearThing(a);
    assert.ok(near && near.thing === t.id, kind);
    assert.equal(near.cards, 1, kind);
    assert.ok(AB.openSeal(a, t.id).ok, kind);
    const ev = card(a, { remembered: false });
    assert.ok(ev.some((e) => ["waystone", "satchel", "offer", "sealed-open", "crew-joined"].includes(e.kind)), `${kind}: ${JSON.stringify(ev)}`);
  }
});
