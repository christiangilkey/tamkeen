// Orders and selling inside the farm (prototype "farm_in_game"; the owner, 2026-12-10, picks 1 B and 2 A): a Muffle's
// bubble over the field once the barn holds enough for one of today's orders, filled with one tap; a gold-edged Sell
// button at the top that opens the fruit stall over the farm. Rewards as in the village.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { FOLK_NAME, orderReady } from "../../web/js/game/farmingame.js";
import { ORDER_COINS, ORDER_FOLK, fillOrder, ordersToday, sell, sellPrice } from "../../web/js/game/farmuses.js";
import { farmOf } from "../../web/js/game/farm.js";
import { PROTOTYPES, feature } from "../../web/js/prototype.js";

const read = (f) => readFileSync(new URL(`../../${f}`, import.meta.url), "utf8");
const DAY = new Date(2026, 11, 10, 12);
const fresh = () => ({ review: {}, stats: {}, day: { key: "2026-12-10" }, items: {}, roster: [], coins: 0, owned: [], decor: [], tags: [] });

test("a prototype, off for everyone until the owner releases it", () => {
  assert.equal(PROTOTYPES.farm_in_game?.released, false);
  assert.equal(feature("farm_in_game"), false);
});

test("the bubble shows only once the barn holds enough for an order, the first one it can fill", () => {
  const s = fresh();
  const [first] = ordersToday(s, DAY);
  assert.equal(orderReady(s, new Set(), DAY), null, "an empty barn: no bubble");
  farmOf(s).barn = { [`${first.crop.id}:0`]: first.n - 1 };
  assert.equal(orderReady(s, new Set(), DAY), null, "one short: still none");
  farmOf(s).barn[`${first.crop.id}:0`] = first.n;
  assert.equal(orderReady(s, new Set(), DAY)?.i, first.i, "enough: that order");
  assert.notEqual(orderReady(s, new Set([first.i]), DAY)?.i, first.i, "put off: not shown again this visit");
});

test("Give fills the same order as the village, for its usual coins, and it isn't asked again", () => {
  const s = fresh();
  const [o] = ordersToday(s, DAY);
  farmOf(s).barn = { [`${o.crop.id}:0`]: o.n + 2 };
  assert.equal(orderReady(s, new Set(), DAY).i, o.i);
  const r = fillOrder(s, { glow: 0 }, o.i, DAY);
  assert.deepEqual(r, { coins: ORDER_COINS });
  assert.equal(s.coins, ORDER_COINS, "the order's coins, nothing more");
  assert.equal(farmOf(s).barn[`${o.crop.id}:0`], 2, "its crops leave the barn");
  assert.notEqual(orderReady(s, new Set(), DAY)?.i, o.i, "filled: its bubble goes");
  assert.ok(ordersToday(s, DAY).find((x) => x.i === o.i).done, "and the village sees it filled");
});

test("every Muffle who can ask has a name and a sprite", () => {
  for (const id of ORDER_FOLK) {
    assert.ok(FOLK_NAME[id], id);
    assert.ok(readFileSync(new URL(`../../web/game-art/muffle/${id}.png`, import.meta.url)).length > 0, id);
  }
});

test("Sell all fetches what selling one at a time does: no pay for fewer taps", () => {
  const one = fresh(), all = fresh();
  farmOf(one).barn = { "carrot:1": 6 };
  farmOf(all).barn = { "carrot:1": 6 };
  const g1 = { glow: 0 }, g2 = { glow: 0 };
  for (let i = 0; i < 6; i++) sell(one, g1, "carrot:1", 1);
  sell(all, g2, "carrot:1", 6);
  assert.equal(g1.glow, g2.glow);
  assert.ok(g2.glow > 0);
});

test("the farm page: the Sell button and the bubble only with the prototype on", () => {
  const src = read("web/js/game/farmpage.js");
  assert.match(src, /const inGame = feature\("farm_in_game"\);/);
  assert.match(src, /\$\{inGame \? `<button type="button" class="farmp-chip farmp-sell">\$\{icon\("market"\)\}/, "the Sell button, with the stall's pixel icon");
  assert.match(src, /if \(inGame\) \$\("\.farmp-sell"\)\.onclick = \(\) => \{ sfx\("tick"\); openFruitStall\(/, "a tap opens the fruit stall over the farm");
  assert.match(src, /const orders = inGame \? orderBubble\(/, "the bubble only with it on");
  assert.match(src, /if \(orders\) orders\.paint\(game\);/, "painted with the page, as the barn changes");
  const ui = read("web/js/game/farmingame-ui.js");
  assert.match(ui, /fillOrder\(game, garden\(game\), o\.i\)/, "Give fills the order as the village does");
  assert.match(ui, /game-art\/muffle\//, "the Muffle's own sprite beside its bubble");
  assert.doesNotMatch(ui, /coins\s*\+=|\.coins\s*=/, "no coins of its own: only the order's");
  const stall = read("web/js/game/farm-ui.js");
  assert.match(stall, /if \(feature\("farm_in_game"\) && it\.n > 1\) \{/, "Sell all only with the prototype on");
});

test("the Sell button wears the game's gold edge; the stall covers the cards, so they wait", () => {
  const css = read("web/css/app.css");
  assert.match(css, /\.farmp-sell \{[^}]*border: 2px solid var\(--gold\)/);
  assert.match(css, /\.farmp-sell\.full \{[^}]*background: var\(--gold\)/);
  const rp = read("web/js/game/reviewplay.js");
  assert.match(rp, /const COVERS = "[^"]*\.modal-back/, "a popup (the stall) pauses the cards and their clocks");
});
