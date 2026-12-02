// A shorter top on the Vocab page (prototype "vocab_top"; the owner, 2026-12-01: "I feel like this looks too
// overwhelming, and it doesn't show the words quick enough with the folders. So you have all this stuff before the user
// has anything they can interact with").
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const read = (p) => readFileSync(new URL(`../../${p}`, import.meta.url), "utf8");
const vocab = read("web/js/pages/vocab.js");
const strip = read("web/js/review/vocabstrip.js");
const css = read("web/css/review.css");

test("a prototype row, checked by feature(); without it the page is as before", async () => {
  const { PROTOTYPES } = await import("../../web/js/prototype.js");
  assert.ok(PROTOTYPES.vocab_top, "the row is there");
  assert.match(vocab, /const top = feature\("vocab_top"\);/);
  assert.match(vocab, /\$\{top \? "" : `<div class="vocab-actions">/, "the Add words row only without it");
  assert.match(vocab, /const strip = top \? vocabStrip\(\$\("#vstrip"\), \{ onChange: \(\) => renderReview\(\) \}\) : null;/);
});

test("Add words and Ask by voice are icons beside ⋯", () => {
  assert.match(vocab, /\$\{top \? `<button type="button" class="icon vocab-more" id="add-words"[^`]*aria-label="Add words">\$\{icon\("plus", 24\)\}<\/button>\s*<button type="button" class="icon vocab-more" id="ask-voice"[^`]*aria-label="Ask by voice">\$\{icon\("mic", 24\)\}<\/button>` : ""\}\s*<button type="button" class="icon vocab-more" id="more"/);
});

test("one strip: a ring for today, the counts large, the goal small, Start", () => {
  assert.match(strip, /main\.innerHTML = count\(view\.fresh, "new"\) \+ count\(view\.due, "due"\);/);
  assert.match(strip, /sub\.append\(span\(`Goal \$\{g\.pct\}%`\)\); if \(g\.left\) sub\.append\(span\(g\.left\)\);/);
  assert.match(strip, /const share = total \? done \/ total : 1;/, "the ring: today's cards done, full when nothing is left");
  assert.match(strip, /<button type="button" class="vs-go" id="\$\{goId\}"><\/button>/, "its Start is the page's Review button");
  assert.match(vocab, /if \(top\) \$\("\.review-banner"\)\.id = "review-box";/, "(and the box it stands for gives up the id)");
  // it keeps the Review box's colours
  assert.match(css, /\.vstrip\.due \{ background: var\(--teal\); border-color: var\(--teal\); color: var\(--teal-ink\); \}/);
  assert.match(css, /\.vstrip\.fresh \{ background: color-mix\(in srgb, var\(--plum-600\) 20%, var\(--surface\)\); border-color: transparent; \}/);
  assert.match(css, /\.vstrip\.done \{ background: transparent; border-style: dashed; \}/);
  assert.match(css, /\.vtop \.review-block > \.review-banner, \.vtop #goal, \.vtop #progress \{ display: none; \}/);
});

test("a tap on the strip opens today's bar, the goal and the calendar; no second Learn button", () => {
  assert.match(strip, /const m = openModal\(\{ title: "Your progress", wide: true, cls: "vs-sheet"/);
  assert.match(strip, /const calendar = heatmap\(/);
  assert.match(strip, /const bar = goalBar\(/);
  assert.match(strip, /const goal = longGoal\(m\.body\.querySelector\("\.vs-goal"\), \{ learnButton: false \}\);/);
  assert.match(read("web/js/review/longgoalview.js"), /\$\{learnButton && offer && !offer\.none && offer\.extra > 0 \? `<button type="button" class="lg-learn">/);
});

test("the words said apart from their numbers are in the translations' extra list", () => {
  const extra = read("tools/i18n/extra.txt").split(/\r?\n/);
  assert.ok(extra.includes("new") && extra.includes("due"));
});
