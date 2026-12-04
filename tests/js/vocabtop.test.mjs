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

test("Add words and Ask by voice are icons beside ⋯ (Add words only without the prototype vocab_add)", () => {
  assert.match(vocab, /\$\{top && !bigAdd \? `<button type="button" class="icon vocab-more" id="add-words"[^`]*aria-label="Add words">\$\{icon\("plus", 24\)\}<\/button>` : ""\}\s*\$\{top \? `<button type="button" class="icon vocab-more" id="ask-voice"[^`]*aria-label="Ask by voice">\$\{icon\("mic", 24\)\}<\/button>` : ""\}\s*<button type="button" class="icon vocab-more" id="more"/);
});

// (prototype vocab_add; the owner, 2026-12-04: "I think the add words button should be more obvious on the vocab page")
test("vocab_add: a big \"+ Add words\" across the page under the strip, in the brand teal, in place of the small +", async () => {
  const { PROTOTYPES } = await import("../../web/js/prototype.js");
  assert.ok(PROTOTYPES.vocab_add, "the row is there");
  assert.match(vocab, /const bigAdd = top && feature\("vocab_add"\);/);
  assert.match(vocab, /<div id="vstrip" hidden><\/div>` : ""\}\s*\$\{bigAdd \? `<button type="button" class="vocab-add" id="add-words"[^`]*>\$\{icon\("plus", 20\)\}<span>Add words<\/span><\/button>` : ""\}/,
    "under the strip, with its name");
  assert.equal((vocab.match(/id="add-words"/g) || []).length, 3, "one #add-words in each layout: the icon, the big button, the old row");
  const app = read("web/css/app.css");
  assert.match(app, /\.vocab-add \{[^}]*background: var\(--teal\); color: var\(--teal-ink\);/, "the brand teal and its text colour, as Start (the owner: \"our brands teal color\")");
  assert.match(app, /\.vocab-add \{ display: flex; width: 100%; min-height: 48px;/, "across the page, a fingertip tall");
});

test("one strip: the counts large, the goal small, Start, and a thin bar along its bottom for today", () => {
  assert.match(strip, /main\.innerHTML = count\(view\.fresh, "new"\) \+ count\(view\.due, "due"\);/);
  assert.match(strip, /sub\.append\(span\(`Goal \$\{g\.pct\}%`\)\); if \(g\.left\) sub\.append\(span\(g\.left\)\);/);
  assert.match(strip, /const share = total \? done \/ total : 1;/, "the bar: today's cards done, full when nothing is left");
  // (the owner's pick of three, 2026-12-02: "1 b": a thin bar, not a ring or numbers only)
  assert.ok(strip.includes(`<span class="vs-bar" aria-hidden="true"><i></i></span>`));
  assert.doesNotMatch(strip, /vs-ring/);
  assert.ok(css.includes(".vs-bar i { position: absolute; inset-block: 0; inset-inline-start: 0; width: calc(var(--vs-p, 0) * 1%); background: var(--teal); }"));
  assert.ok(css.includes(".vstrip:not(.due):not(.fresh) .vs-bar { display: none; }"), "no bar when all is done");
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
