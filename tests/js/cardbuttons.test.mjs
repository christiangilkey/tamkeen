// A card in a game always has its buttons, and every answer that can be given counts (Chris, 2026-12-29, on the phone: new
// words without their buttons, and one move that asked card after card because quick answers were thrown away unsaid).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { cardButtonsShown, seen } from "../../web/js/review/cardbuttons.js";
import { newSeal, sealAnswer } from "../../web/js/game/adventure.js";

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

test("every answer in a game counts, however quick; only the press that turned the card presses nothing", () => {
  assert.equal((REVIEW.match(/onAnswer\(\{[^}]*ms: Infinity/g) || []).length, 3, "the games are never told a time to turn down");
  assert.equal((REVIEW.match(/ms: inGame \? Infinity : /g) || []).length, 2, "nor is a roll lost by it; the Vocab screen is as it was");
  assert.match(REVIEW, /if \(landing && flipped && performance\.now\(\) - turnedAt >= IN_VIEW_MS\) \{ wanted = rating; return; \}/, "pressed while it lands: kept");
  assert.match(REVIEW, /if \(wanted !== null\) \{ const r = wanted; wanted = null; grade\(r\); return; \}/, "...and given as it lies flat");
  const seal = newSeal(3, 0);
  for (const at of [1, 2, 3]) sealAnswer(seal, { remembered: at === 2 }, at);
  assert.equal(seal.got, 3, "three answers in three milliseconds");
  for (const f of ["web/js/game/battlecard.js", "web/js/game/reviewplay.js"]) assert.doesNotMatch(read(f), /Too quick/);
});

test("a move's cards close after the one answer, whatever the engine made of it", () => {
  const tell = CARD.slice(CARD.indexOf("  const tell = async"), CARD.indexOf("  dock = await dockReview"));
  assert.match(tell, /finally \{ setTimeout\(\(\) => \{ if \(dock\) dock\.close\(\); if \(m\) m\.over\(\); \}, 0\); \}/);
  for (const way of ["act", "again", "practiceAct"]) assert.match(CARD, new RegExp(`${way}: async \\((ans|p)\\) => tell\\(`), `${way}: due, new, practice and a question all end it`);
});
