// The games' "Game words from a folder" picker (battle-ui.js wordModePicker → pickFolder). The owner, 2026-11-29, with a
// picture of rows like "Spanish 1 words" and the footer "81 of 20 words": "it should probably have the amount due for
// review in our brand's purple to the left like '8 due' then 8 words. If none are due then put nothing."
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { markDue, setWords } from "../../web/js/game/rules.js";

const read = (p) => readFileSync(new URL(`../../${p}`, import.meta.url), "utf8");
const ui = read("web/js/game/battle-ui.js");
const pick = ui.slice(ui.indexOf("function pickFolder()"), ui.indexOf("const paint = () =>"));

test("each folder row: \"N due\" before its word count, only when some are due", () => {
  assert.match(pick, /<span class="bt-folder-name"><\/span><span class="bt-folder-due" hidden><\/span><span class="bt-folder-n"><\/span>/, "before the count, hidden at first");
  assert.match(pick, /const dueWords = new Set\(setWords\(vocab, "due", \{ due \}\)\);/);
  assert.match(pick, /const dueIn = \(words\) => words\.filter\(\(v\) => dueWords\.has\(v\)\)\.length;/);
  assert.match(pick, /if \(dueHere\) Object\.assign\(b\.querySelector\("\.bt-folder-due"\), \{ hidden: false, textContent: t\("\{0\} due", fmt\(dueHere\)\) \}\);/, "nothing when none are due");
});

test("the count of due words in a folder: the folder's words the flashcards have due (the same words as its count)", () => {
  const vocab = [
    { uid: "a", text: "casa", meaning: "house", folders: ["F1"], created_at: 3 },
    { uid: "b", text: "perro", meaning: "dog", folders: ["F1"], created_at: 2 },
    { uid: "c", text: "agua", meaning: "water", folders: ["F2"], created_at: 1 },
    { uid: "d", text: "libro", meaning: "book", folders: ["F1"], created_at: 4 },
  ];
  markDue(vocab, new Set(["a", "c"]));
  const due = new Set(setWords(vocab, "due", { due: vocab.reviewDue }));
  const inF1 = setWords(vocab, "folder", { folder: ["F1"] });
  const inF2 = setWords(vocab, "folder", { folder: ["F2"] });
  assert.deepEqual(inF1.map((v) => v.uid), ["d", "a", "b"], "the folder's words");
  assert.equal(inF1.filter((v) => due.has(v)).length, 1, "F1: casa is due");
  assert.equal(inF2.filter((v) => due.has(v)).length, 1, "F2: agua is due");
  markDue(vocab, new Set());
  const none = new Set(setWords(vocab, "due", { due: vocab.reviewDue }));
  assert.equal(inF1.filter((v) => none.has(v)).length, 0, "none due: 0, and the row shows nothing");
});

test("one word is \"1 word\"; the footer says how many are chosen and how many are needed", () => {
  assert.match(pick, /words\.length === 1 \? t\("1 word"\) : t\("\{0\} words", fmt\(words\.length\)\)/);
  assert.match(pick, /n === 1 \? t\("1 word chosen · \{0\} needed", fmt\(MIN_SET\)\) : t\("\{0\} words chosen · \{1\} needed", fmt\(n\), fmt\(MIN_SET\)\)/);
  assert.doesNotMatch(pick, /"\{0\} of \{1\} words"/, "not \"81 of 20 words\" any more");
});

test("its look: the brand's purple (the same token as Get more words) with white text", () => {
  const css = read("web/css/app.css");
  assert.match(css, /\.bt-folder-due \{[^}]*background: var\(--plum-900\); color: var\(--plum-ink\);/);
  assert.match(css, /--plum-ink: #ffffff;/, "white on the purple in both themes");
  assert.match(read("web/css/review.css"), /\.rv-panel \.rv-get \{[^}]*background: var\(--plum-900\)/, "Get more words' purple");
});

test("its words in every app language", () => {
  for (const code of ["ar", "ca", "ceb", "de", "es", "fa", "fr", "hi", "it", "ja", "ko", "pt", "ru", "th", "tl", "zh"]) {
    const dict = JSON.parse(read(`web/i18n/${code}.json`));
    for (const k of ["{0} due", "1 word", "1 word chosen · {0} needed", "{0} words chosen · {1} needed"]) assert.ok(dict[k], `${code}: ${k}`);
  }
});
