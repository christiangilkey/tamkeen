// Tips for DLI students on taking words from their units (prototype "dli_vocab_tip"; the owner, 2026-12-16): a box on
// Vocab above the reviewer (folds, × for good, a link to Words on the DLI Basic Course) and one on Words with the Basic
// Course shown (× for good): pick the unit, Not known → Known, or Add into the unit's own folder.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { PROTOTYPES } from "../../web/js/prototype.js";
import { deckFolderName } from "../../web/js/dli.js";

const read = (path) => readFileSync(new URL(`../../${path}`, import.meta.url), "utf8");
const tips = read("web/js/components/dlitips.js");
const vocab = read("web/js/pages/vocab.js");
const library = read("web/js/pages/library.js");
const panel = read("web/js/components/coursepanel.js");
const words = read("web/js/dliwords.js");

test("a hidden prototype, and both boxes ask for it", () => {
  assert.equal(PROTOTYPES.dli_vocab_tip.released, true);
  assert.match(PROTOTYPES.dli_vocab_tip.since, /^\d{4}-\d{2}-\d{2}$/);
  assert.equal((tips.match(/feature\("dli_vocab_tip"\)/g) || []).length, 2, "vocabTip and wordsTip each check it");
});

test("only for those Words shows the DLI decks to, and only with the Basic Course among them", () => {
  assert.match(tips, /dliWordsFor\(lang\)\.then\(\(found\) => \{\s*if \(!alive \|\| !el\.isConnected \|\| !found \|\| !found\.decks\.some\(\(d\) => d\.id === basicDeckId\(lang\)\)\) return;/);
  assert.match(tips, /export const isBasicDeck = \(deck\) => !!deck && \/\^\[a-z\]\{2,3\}-basic\$\/\.test/);
  assert.match(read("tools/dli/anki_decks.py"), /"ar": \{"id": "ar-basic"/, "the Basic Course's id is <lang>-basic");
});

test("Vocab: the tip sits above the reviewer and is cleaned up with the page", () => {
  const at = vocab.indexOf(`<div id="dli-tip"></div>`);
  assert.ok(at > 0 && at < vocab.indexOf(`<section class="review-block">`), "before the review block");
  assert.match(vocab, /const closeTip = vocabTip\(\$\("#dli-tip"\)\);/);
  assert.match(vocab, /closeTip\(\); \};\n\}/);
});

test("Vocab's tip folds, and its × puts it away for good on this device", () => {
  assert.match(tips, /aria-expanded="\$\{folded \? "false" : "true"\}"/);
  assert.match(tips, /write\(VOCAB_KEY, fold \? "folded" : "open"\)/);
  assert.match(tips, /write\(VOCAB_KEY, "closed"\); box\.remove\(\);/);
  assert.match(tips, /read\(VOCAB_KEY\) === "closed"\) return/);
  assert.match(tips, /write\(WORDS_KEY, "closed"\); box\.remove\(\);/);
  assert.match(tips, /read\(WORDS_KEY\) === "closed"\) return;/);
});

test("the link opens Words with the Basic Course chosen, as the list picker names it", () => {
  assert.match(tips, /`#\/library\?show=courses&list=\$\{encodeURIComponent\(`dli:\$\{basicDeckId\(lang\)\}`\)\}`/);
  assert.match(library, /<option value="dli:\$\{esc\(d\.id\)\}"/, "the picker's values are dli:<deck id>");
  assert.match(library, /const asked = query\.get\("list"\);\n\s+if \(asked && \[\.\.\.pick\.options\]\.some\(\(o\) => o\.value === asked\)\) \{/);
  assert.match(library, /kept = asked;\n\s+try \{ sessionStorage\.setItem\(DLI_PICK, asked\);/, "kept for the visit, as a pick by hand is");
  assert.match(library, /wordsTip\(\$\("#dli-words-tip"\), dliPick\);/, "Words' tip follows the list chosen");
  assert.ok(library.indexOf(`<div id="dli-words-tip"></div>`) > library.indexOf(`id="variety-pick"`), "under the list picker");
});

test("Words' tip names the buttons as the unit's word rows show them", () => {
  assert.match(panel, /<span>Not known<\/span>/);
  assert.match(panel, /\$\{esc\(t\("Add"\)\)\}/);
  assert.match(tips, /Tap Not known to switch it to Known/);
  assert.match(tips, /tap Add to put just that word in a folder named after the unit/);
  assert.match(tips, /\(This keeps you from spending time on words you already know, and from getting the same word twice from other lists\.\)/);
});

test("Add on a Basic Course word really files it in a folder named after its unit", () => {
  // A word added from a DLI deck's unit goes in source.folderName(unit), one at a time and all at once...
  assert.match(panel, /addListWords\(words, \{ course, source, unit, lang \}\)/);
  assert.match(readFileSync(new URL("../../web/js/coursecards.js", import.meta.url), "utf8"), /const folder = source \? await namedFolder\(source\.folderName\(unit\), lang\) : await courseFolder\(course\);/);
  // ...which is the chapter's own name (each chapter of the Basic Course is one of its units)...
  assert.match(words, /folderName: \(unit\) => dli\.deckFolderName\(deck, chOf\.get\(unit\.id\) \|\| \{ title: unit\.title \}\)/);
  assert.equal(deckFolderName({ short: "DLI Arabic" }, { title: "Chapter 1 (Unit 1)" }), "DLI Arabic · Chapter 1 (Unit 1)");
  // ...and Vocab's folder picker lists every folder there is.
  assert.match(vocab, /id="folder-pick"/);
});
