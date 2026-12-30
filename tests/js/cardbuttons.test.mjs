// A card in a game always has its buttons, and every answer that can be given counts (Chris, 2026-12-29, on the phone: new
// words without their buttons, and one move that asked card after card because quick answers were thrown away unsaid).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { OPEN_MS, TURNED_MS, cardButtonsShown, seen, waitLeft } from "../../web/js/review/cardbuttons.js";
import { CARD_FAST_MS } from "../../web/js/game/livebattle.js";
import { FAST_MS } from "../../web/js/game/adventure.js";
import { FAST_MS_BY } from "../../web/js/game/loot.js";

const read = (f) => readFileSync(fileURLToPath(new URL(`../../${f}`, import.meta.url)), "utf8");
const REVIEW = read("web/js/pages/review.js"), CARD = read("web/js/game/battlecard.js"), CSS = read("web/css/review.css");

const node = (o = {}, parent = null) => ({ nodeType: 1, parentElement: parent, look: { visibility: "visible", opacity: "1", ...o }, getClientRects: () => (o.none ? [] : [{}]) });
const style = (n) => n.look;
function reviewer({ top = {}, act = {}, done = false, buttons = 2 } = {}) {
  const el = node(), a = node(act, el), list = Array.from({ length: buttons }, () => node({ visibility: act.visibility || "visible" }, a));
  return Object.assign(el, { classList: { contains: (c) => c === "rv-done" && done }, querySelector: () => node(top, el), querySelectorAll: () => list });
}

test("the safety net sees every way the buttons went missing", () => {
  assert.equal(cardButtonsShown(reviewer(), style), true);
  assert.equal(cardButtonsShown(reviewer({ done: true }), style), false, "the end screen's mark left on: the paper lies over the answers");
  assert.equal(cardButtonsShown(reviewer({ top: { visibility: "hidden" } }), style), false);
  assert.equal(cardButtonsShown(reviewer({ act: { visibility: "hidden" } }), style), false);
  assert.equal(cardButtonsShown(reviewer({ act: { opacity: "0" } }), style), false);
  assert.equal(cardButtonsShown(reviewer({ buttons: 0 }), style), false);
  assert.equal(seen(node({ none: true }), style), false);
  assert.match(REVIEW, /if \(!inGame\) return;\n    clearTimeout\(seeing\);/);
  assert.match(CSS, /\.rv-docked\.rv-plain :is\(\.rv-top, \.rv-actions\) \{ visibility: visible !important; opacity: 1 !important; \}/);
});

test("the end screen leaves the page as the next card is laid, before the card is measured", () => {
  const show = REVIEW.slice(REVIEW.indexOf("  function show(showBack = false) {"), REVIEW.indexOf("  async function flip() {"));
  assert.match(show, /panel\.hidden = true;[\s\S]*:scope > \.rv-finish[\s\S]*end\.remove\(\);\n\s+tellDone\(\);[\s\S]*cardMoves\.in\(card\)/);
  assert.match(REVIEW, /const there = !panel\.hidden && !!panel\.querySelector\(":scope > \.rv-finish"\)/);
});

test("an answer that can be pressed always counts, in every game's own rule", () => {
  for (const rule of [CARD_FAST_MS, FAST_MS, FAST_MS_BY.cards]) assert.ok(OPEN_MS >= rule);
  assert.equal(waitLeft({ open: 1000, turned: TURNED_MS }), 0);
  assert.equal(waitLeft({ open: 5000, turned: 0 }), TURNED_MS, "one who thought first waits only for the turn");
  assert.equal(waitLeft({ open: 300, turned: 200 }), 700, "one who turned it at once: the question's whole second");
  assert.ok(TURNED_MS <= 460);
  assert.match(REVIEW, /if \(!flipped \|\| busy \|\| !todo\.length \|\| hold\(\) \|\| early\(\) > 0\) return;/, "buttons, keys, controller and swipe all come through grade");
  assert.match(REVIEW, /if \(decided && !early\(\)\) \{ grade\(/, "a swipe too soon goes back to its place");
  assert.equal((REVIEW.match(/onAnswer\(\{[^}]*ms: openFor\(\)/g) || []).length, 3, "the time the games judge is the one the buttons wait for");
  for (const f of ["web/js/game/battlecard.js", "web/js/game/reviewplay.js"]) assert.doesNotMatch(read(f), /Too quick/);
});

test("a move's cards close after the one answer, whatever the engine made of it", () => {
  const tell = CARD.slice(CARD.indexOf("  const tell = async"), CARD.indexOf("  dock = await dockReview"));
  assert.match(tell, /finally \{ setTimeout\(\(\) => \{ if \(dock\) dock\.close\(\); if \(m\) m\.over\(\); \}, 0\); \}/);
  for (const way of ["act", "again", "practiceAct"]) assert.match(CARD, new RegExp(`${way}: async \\((ans|p)\\) => tell\\(`), `${way}: due, new, practice and a question all end it`);
});
