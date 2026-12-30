// The run's items, opened from the strip over the map (prototype "adv_bag"; the owner, 2026-12-12: tap the strip to
// see every item carried and what each one does). advitems.js bagRows is the data; advbag-ui.js the gold-rimmed popup,
// which needs the page, so it is read as source here (as adventure.test.mjs does).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import * as I from "../../web/js/game/advitems.js";

const read = (p) => readFileSync(new URL(`../../web/${p}`, import.meta.url), "utf8").replace(/\r\n/g, "\n");

test("bagRows: the relic first, then each carried item with its count and card; nothing unknown or empty", () => {
  const relic = I.RELIC_IDS[0];
  const rows = I.bagRows({ pebble_charm: 2, not_an_item: 1, thick_hide: 0, lucky_feather: 1 }, relic);
  assert.deepEqual(rows.map((r) => [r.id, r.n, r.relic]), [[relic, 1, true], ["pebble_charm", 2, false], ["lucky_feather", 1, false]]);
  for (const r of rows) {
    assert.ok(r.card && r.card.name && r.card.text, `${r.id} has a name and what it does`);
    assert.equal(r.card.id, r.id);
  }
  assert.deepEqual(I.bagRows({}, null), []);
  assert.deepEqual(I.bagRows(null, "not_a_relic"), []);
});

test("every item and relic has the words the bag shows: a name, what it does, its tier", () => {
  for (const id of [...I.ITEM_IDS, ...I.RELIC_IDS]) {
    const c = I.cardOf(id);
    assert.ok(c.name && c.text && c.tierName, id);
  }
});

test("the bag is the game's gold-rimmed popup, holds the battle while open and lets go when closed", () => {
  const UI = read("js/game/advbag-ui.js");
  assert.match(UI, /cls: "gs-game adv-bag-back"/);
  assert.match(UI, /release = typeof hold === "function" \? hold\(\) : null;/);
  assert.match(UI, /onClose: \(\) => \{ if \(release\) \{ release\(\); release = null; \} if \(onClose\) onClose\(\); \}/);
  // readable on a 390 px phone: the box fits the screen, the list scrolls
  assert.match(UI, /\.adv-bag-back \.modal-box \{ width: min\(420px, calc\(100vw - 24px\)\); \}/);
  assert.match(UI, /max-height: min\(60vh, 520px\); overflow-y: auto;/);
  for (const s of ["Your 1 item", "Your {0} items", "No items yet: open satchels and chests to find some."]) assert.ok(UI.includes(`t("${s}"`), s);
});

test("the bag is a prototype until the owner releases it", () => {
  const P = read("js/prototype.js");
  assert.match(P, /\n {2}adv_bag: \{ name: "[^"]+", released: true, since: "2026-12-12" \},/);
});

test("the strip opens the bag (prototype adv_bag): not from the hint chip, not with the cards up; the battle holds", () => {
  const UI = read("js/game/adventure-ui.js"), LB = read("js/game/livebattle-ui.js");
  assert.match(UI, /if \(feature\("adv_bag"\)\) \{\n    line\.classList\.add\("tappable"\);/);
  assert.match(UI, /line\.addEventListener\("click", \(e\) => \{ if \(!e\.target\.closest\("\.lb-hints"\)\) openIt\(\); \}\);/);
  assert.match(UI, /if \(stopped \|\| dock \|\| a\.over\) return;\n      if \(bag\) \{ bag\.close\(\); return; \}/);
  assert.match(UI, /\(inFrame \? openBagPage : openBag\)\(\{ wrap, items: carried\.items, relic: carried\.relic, ground: groundWords\(\), hold: wrap\.lbHold,/);
  assert.match(UI, /carried = \{ items: adv\.items, relic: adv\.relic \|\| null \};/);
  assert.match(UI, /if \(bag\) bag\.close\(\);/, "the bag closes with the area");
  assert.match(UI, /\.adv-hud\.tappable \{ pointer-events: auto; cursor: pointer; border: 1px solid rgba\(241, 207, 123, \.55\); \}/);
  // the hold: as the pause box (pausedBy), never during a question or against a person, and let go only once
  assert.match(LB, /el\.lbHold = \(\) => \{\n    if \(b\.over \|\| closed \|\| b\.quiz \|\| !HOLDS\) return null;\n    pausedBy\+\+;\n    let on = true;\n    return \(\) => \{ if \(on\) \{ on = false; pausedBy--; \} \};/);
});

test("the same inside the game's frame (prototype run_pages): nothing scrolls, all items have a place, the way out is the X", async () => {
  const UI = read("js/game/advbag-ui.js"), at = UI.indexOf("export function packOf"), src = UI.slice(at, UI.indexOf("\n}\n", at) + 2);
  const packOf = new Function(`${src.replace("export ", "")} return packOf;`)();
  for (const [w, ht] of [[326, 258], [326, 190], [440, 330], [230, 240]]) for (let n = 0; n <= 90; n++) {
    const p = packOf(n, w, ht), nav = p.pages > 1 ? 44 : 0;
    assert.ok(p.cols * p.px + (p.cols - 1) * p.gap <= w && p.rows * p.px + (p.rows - 1) * p.gap + nav <= ht, `${n} in ${w}x${ht}`);
    assert.ok(p.pages * p.each >= n && p.px >= 44, `${n}`);
  }
  assert.equal(packOf(5, 326, 258).big, true);
  assert.equal(packOf(30, 326, 258).pages, 1);
  assert.match(UI, /release = typeof hold === "function" \? hold\(\) : null;[\s\S]*openBagPage[\s\S]*release = typeof hold/);
  assert.match(UI, /closest\("\.lb-exit, \.lb-pause"\)/);
});
