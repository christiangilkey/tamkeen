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
import * as SHOP from "../../web/js/game/advshop.js";
import { fighters, wildTeam } from "../../web/js/game/battle.js";
import { rng } from "../../web/js/game/genome.js";
import { moveById } from "../../web/js/game/data.js";
import { realRules } from "../../tools/game_sim/real-rules.mjs";

const { FIN } = CB;
// (the button's and the shield's own words, read out of advchests-ui.js, which needs the page around it)
const CHUI = (() => {
  const src = readFileSync(new URL("../../web/js/game/advchests-ui.js", import.meta.url), "utf8"), i = src.indexOf("export function buttonText"), j = src.indexOf("export function progress");
  assert.ok(i > 0 && j > i);
  const say = (k, ...v) => k.replace(/\{(\d)\}/g, (_, n) => v[n]);
  return new Function("t", `${src.slice(i, j).replace(/export /g, "")}; return { buttonText, shieldLine };`)(say);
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
  assert.deepEqual([FIN.chestCards, FIN.vaultCards, FIN.breakCards, FIN.miniCards, FIN.closeCards], [13, 20, 4, 2, 1]);
  assert.deepEqual([A.SATCHEL_CARDS, CH.CHEST_KINDS.vault.cards, A.WAYSTONE_CARDS], [10, 15, 10]);
});

test("every chest asks its count on its button and takes just that many, right or wrong", () => {
  for (const finish of [true, false]) for (const [kind, more] of [...LETTERED, ["vault", {}]]) {
    const want = kind === "vault" ? (finish ? 20 : 15) : finish ? 13 : 10, a = area(finish), t = thingAt(a, kind, more), near = AB.nearThing(a), who = `${kind}, ${finish ? "on" : "off"}`;
    assert.equal(near.cards, want, who);
    for (const line of [CHUI.buttonText(near, 999), CHUI.shieldLine(near)]) assert.ok(line.includes(String(want)), `${who}: ${line}`);
    assert.ok(AB.openSeal(a, t.id).ok, who);
    assert.equal(P.countOf(P.taskOf(a)), `${want} more cards`, who);
    for (let i = 1; i < want; i++) card(a, { remembered: i % 2 === 0 });
    assert.ok(!t.open, `${who}: one card short, still shut`);
    assert.equal(P.countOf(P.taskOf(a)), "1 more card");
    card(a);
    assert.ok(P.taskOf(a).done, who);
  }
});

test("what asks no letters keeps its count: a shrine, a stone, a secret's prize, the Waystone", () => {
  for (const finish of [true, false]) {
    for (const [kind, cards] of [["shrine", 3], ["stone", 1], ["lantern", 1], ["capsule", 1]]) { const a = area(finish); thingAt(a, kind); assert.equal(AB.nearThing(a).cards, cards, kind); }
    const a = area(finish);
    thingAt(a, "satchel", { free: true });
    assert.equal(AB.nearThing(a).cards, 1);
    assert.equal(a.things.find((t) => t.kind === "waystone").need, 10);
  }
});

test("a chest walked away from keeps its cards and asks for the rest of 13", () => {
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

test("the stall's shown item asks as many cards as a chest; its soup and its cup as before", () => {
  const cards = (more) => Object.fromEntries(SHOP.SHOP_WARES.map((w) => [w.id, SHOP.priceOf(w, 2, 1, more).cards]));
  assert.deepEqual(cards(null), { soup: 3, cup: 5, shown: 10 });
  assert.deepEqual(cards(FIN), { soup: 3, cup: 5, shown: 13 });
  for (const w of SHOP.SHOP_WARES) assert.equal(SHOP.priceOf(w, 2, 1, FIN).letters, SHOP.priceOf(w, 2).letters, "the letters stay");
  for (const finish of [true, false]) {
    const a = area(finish), m = me(a);
    thingAt(a, "stall", { up: true, wares: SHOP.SHOP_WARES.map((w) => ({ ...w, sold: false })) });
    a.phase = "cleared";
    const near = AB.nearThing(a);
    assert.equal(near.kind, "stall");
    assert.equal(near.wares.find((w) => w.id === "shown").cards, finish ? 13 : 10);
    assert.equal(AB.openWare(a, near.thing, "shown").cards, finish ? 13 : 10);
    assert.equal(a.seal.need, finish ? 13 : 10);
    assert.ok(!m.fainted);
  }
});

test("a finishing move of several cards shows its count in the pop-up; one of a single card needs none", () => {
  const press = (a) => { const id = me(a).moves.find((x) => moveById(x).kind === "attack"); AB.input(a, { attack: id }); return AB.step(a, 1 / 60); };
  const a = area(true), m = me(a), f = a.foes.find((x) => !x.guardian && !x.fly && !x.hidden && !x.part);
  a.points = -1e9; a.foes = [f]; Object.assign(f, { x: m.x + 40, y: m.y, nextAt: 1e9, guard: undefined }); a.engaged = f.id;
  AB.hurtFoe(a, f, 1e9, []);
  press(a);
  assert.ok(a.inst.quiz && a.inst.quiz.finish === f.id);
  assert.equal(P.taskOf(a), null, "one card: nothing to count");
  AB.cardCancel(a);
  // a guardian's opening: four in a row
  const way = a.things.find((t) => t.kind === "waystone");
  a.foes = []; a.engaged = null; Object.assign(m, { x: way.x, y: way.y + 10 });
  assert.ok(AB.openSeal(a, way.id).ok);
  while (a.seal && a.seal.got < a.seal.need) card(a);
  AB.closeSeal(a);
  const g = a.foes.find((x) => x.guardian);
  for (let i = 0; i < 40; i++) { g.nextAt = 1e9; AB.step(a, 1 / 30); }
  Object.assign(g, { x: m.x + 60, y: m.y }); a.engaged = g.id;
  AB.hurtFoe(a, g, 1e9, []);
  press(a);
  let prev = null;
  for (let k = 0; k < FIN.breakCards; k++) {
    const task = P.taskOf(a);
    assert.deepEqual([task.kind, task.got, task.need], ["finish", k, 4]);
    assert.equal(P.change(prev, task), prev ? "tick" : "open");
    assert.equal(P.countOf(task), k < 3 ? `${4 - k} more cards` : "1 more card");
    assert.ok(P.titleOf(task) && !/\d/.test(P.titleOf(task)));
    prev = task;
    if (k === 1) { AB.cardCancel(a); assert.equal(P.change(prev, P.taskOf(a)), "cancel"); press(a); assert.equal(P.taskOf(a).got, 1, "put away and taken up again: the answered one counts"); }
    AB.cardAnswer(a, { remembered: k % 2 === 0, ms: 2000 });
  }
  assert.equal(P.taskOf(a), null, "gone before the blow, never over it");
});

test("no count is written into any words of Adventure's", () => {
  const dir = new URL("../../web/js/game/", import.meta.url);
  for (const f of readdirSync(dir).filter((x) => /^(adv|adventure)/.test(x))) {
    const src = readFileSync(new URL(f, dir), "utf8");
    for (const m of src.matchAll(/\bt\("((?:[^"\\]|\\.)*)"/g)) assert.doesNotMatch(m[1], /\b(10|13|15|20|ten|thirteen|fifteen|twenty)\b[^.]*\bcards?\b/i, `${f}: ${m[1]}`);
  }
});
