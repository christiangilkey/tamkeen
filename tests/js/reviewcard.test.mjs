// The Review box on the Vocab page changes colour with what is waiting (the owner, 2026-11-30: "Review looks ugly now
// when things are due, I feel like it should be color reactive to if something is due or not and attractive
// visually"; his pick of three: "B solid colour agreed").
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const read = (p) => readFileSync(new URL(`../../${p}`, import.meta.url), "utf8");
const vocab = read("web/js/pages/vocab.js");
const css = read("web/css/review.css");

test("cards due: the box is teal, the count big, Start beside it", () => {
  assert.match(vocab, /look\("due", \{ n: String\(o\.due\), head: o\.due === 1 \? "card due" : "cards due",/);
  assert.match(css, /\.review-banner\.due, \.review-banner\.due:hover:not\(:disabled\) \{ background: var\(--teal\); border-color: var\(--teal\); color: var\(--teal-ink\); \}/);
  assert.match(css, /\.review-banner\.due \.rb-go \{ background: var\(--teal-ink\); color: var\(--teal\); \}/);
  assert.match(css, /\.review-banner \.rb-n \{ flex: none; font: 700 var\(--fs-48\)\/1 var\(--ui-font\);/);
  // the count, its words and Start sit together in the middle, not Start alone at the far edge
  assert.match(css, /\.review-banner \{\n\s*display: flex; align-items: center; justify-content: center;/);
  assert.match(css, /\.review-banner \.rb-text \{[^}]*flex: 0 1 auto;/);
});

test("only new words: a softer plum; all done: a dashed outline, a tick and when cards come back", () => {
  assert.match(vocab, /look\("fresh", \{ n: String\(fresh\), head: fresh === 1 \? "new word to learn" : "new words to learn" \}\);/);
  assert.match(css, /\.review-banner\.fresh, \.review-banner\.fresh:hover:not\(:disabled\) \{ background: color-mix\(in srgb, var\(--plum-600\) 20%, var\(--surface\)\);/);
  assert.match(vocab, /look\("done", \{ head: "All caught up", tick: true,/);
  assert.ok(vocab.includes("cardsBack(next.count, next.days)"));  // ("3 cards back tomorrow", one sentence in every language: review/seeit.js, seeit.test.mjs)
  assert.match(css, /\.review-banner\.done, \.review-banner\.done:hover:not\(:disabled\) \{ background: transparent; border-style: dashed; \}/);
});

test("all done with no new words left: Find words, and the line under it wraps rather than being cut off", () => {
  // (the owner, 2026-11-30: "Get words should be Find words"; his picture showed "…up · No new wo…" cut off on a phone)
  assert.ok(vocab.includes('getWords ? "Find words" :'));
  assert.ok(!vocab.includes('? "Get words"'));
  assert.match(css, /\.review-banner \.rb-sub \{ font-size: var\(--fs-14\); color: var\(--ink-2\); overflow: hidden; text-overflow: ellipsis; text-wrap: pretty; \}/);
  assert.doesNotMatch(css, /\.review-banner \.rb-sub \{[^}]*white-space: nowrap/);
  // (and "All caught up" too, on the narrowest phones: a button keeps its words on one line unless told otherwise)
  assert.match(css, /\.review-banner \.rb-text strong \{[^}]*text-wrap: balance; \}/);
});

test("the two-word labels are in the translations' extra list (the extractor takes them for class names)", () => {
  const extra = read("tools/i18n/extra.txt").split(/\r?\n/);
  assert.ok(extra.includes("card due") && extra.includes("cards due"));
});
