// Add words → One by one shows which field is which, and that either one can come first (the owner, 2026-11-29: "it's not
// obvious enough that the [target-language word] goes on the top one and that the English [meaning] goes in the second
// one ... I also want them to know that they can enter in either one"; his pick, A).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const read = (p) => readFileSync(new URL(`../../${p}`, import.meta.url), "utf8");
const js = read("web/js/components/wordbuilder.js");
const css = read("web/css/app.css");

test("the word has the language learned's name over it, the meaning the learner's, always in view under it", () => {
  assert.match(js, /<div class="cb-tag cb-tag-word"><b><\/b><span><\/span><\/div>\s*<div class="cb-head">/);
  assert.match(js, /el\.querySelector\("\.cb-tag-word b"\)\.textContent = t\(info\.name\);/);
  assert.match(js, /el\.querySelector\("\.cb-pair \.cb-label"\)\.textContent = t\("\{0\} · its meaning", own\);/);
  // (the meaning is no longer behind the card's arrow: it sits in .cb-pair, before .cb-body)
  assert.ok(js.indexOf('<div class="cb-pair">') < js.indexOf('<div class="cb-body">'));
  assert.ok(js.indexOf('data-f="meaning"') < js.indexOf('<div class="cb-body">'));
  assert.doesNotMatch(js, /cb-sum|cb-mf-hint/, "no summary of the meaning beside a closed card, no hint in words");
});

test("a two-way mark between them says either one can come first (only where a card can start from its meaning)", () => {
  assert.match(js, /<div class="cb-join" aria-hidden="true">\$\{icon\("swap", 16\)\}<span><\/span><\/div>/);
  assert.match(js, /if \(meaningFirst\) join\.querySelector\("span"\)\.textContent = t\("Type either one: Tamkeen fills in the other"\);\n\s*else join\.hidden = true;/);
  assert.match(read("web/js/icons.js"), /\n  swap: `<path /);
});

test("the word is the big one, in its own font; the tags are small", () => {
  assert.match(css, /\.cb-row \.cb-word \{ font-size: var\(--fs-34\);/);
  assert.match(css, /\.cb-tag \{[^}]*font-size: var\(--fs-12\);/);
  assert.match(css, /\.cb-tag b \{ color: var\(--teal\);/);
});
