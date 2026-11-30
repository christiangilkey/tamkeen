// Memorization notes are the learner's own. Nothing ever writes a mnemonic there without the learner's tap on that
// word (the owner, 2026-11-30: "Memorization notes shouldn't be automatically filled in … that should be a personal
// choice by the user"; then "I added those words and it auto filled the mnemonic, that should never happen").
// The one place that did it was Add words' "Mnemonic: Make one for me" (web/js/components/wordbuilder.js, through
// addwords.js CHOICES.mnemonic); it is gone. Every way a word is added is checked here: Add words (one word, a pasted
// list, a scanned photo: all are rows of the word builder), a word tapped in Content or a lesson, the courses (Basics,
// dialects, DLI decks and classes), Frequency lists, conversations, imports and sync: none sends a mnemonic, and the
// servers (the computer's app/api/vocab.py, tests/test_add_words.py; the phone's backend.js) keep only what is sent.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import { CHOICES, DEFAULT_CHOICES, cardOf, cleanChoices, filled, typed } from "../../web/js/addwords.js";

const root = fileURLToPath(new URL("../../", import.meta.url));
const read = (p) => readFileSync(join(root, p), "utf8");
function jsFiles(dir) {
  const out = [];
  for (const name of readdirSync(join(root, dir))) {
    const p = join(dir, name);
    if (statSync(join(root, p)).isDirectory()) out.push(...jsFiles(p));
    else if (name.endsWith(".js")) out.push(p.replace(/\\/g, "/"));
  }
  return out;
}
const SOURCES = [...jsFiles("web/js"), ...jsFiles("mobile/src/js")];

test("Add words (one word, a list, a photo) has no mnemonic choice, and its cards come with empty notes", () => {
  assert.ok(!("mnemonic" in CHOICES), "no 'Mnemonic: Make one for me'");
  assert.ok(!("mnemonic" in DEFAULT_CHOICES));
  // A choice an older version saved on the device ("auto", and the version that made it count) is ignored.
  assert.ok(!("mnemonic" in cleanChoices({ mnemonic: "auto", v: 2 })));
  assert.ok(!("mnemonic" in cleanChoices({ mnemonic: "auto" })));
  // A card the builder fills in for every part it can: its notes stay empty.
  const row = { text: "platino", meaning: filled("platinum"), sentence: filled("Un anillo de platino."), translation: filled("A platinum ring."),
    notes: "", memo: typed(""), audio: "auto" };
  const all = { meaning: "auto", sentence: "auto", audio: "auto", mnemonic: "auto", folder: "" };
  assert.equal(cardOf(row, { choices: all }).memo, "");
  assert.equal(cardOf(row, { choices: DEFAULT_CHOICES }).memo, "");
  // What the learner types in the row's Memorization notes is theirs, and is kept.
  assert.equal(cardOf({ ...row, memo: typed("PLA-TI-NUM") }).memo, "PLA-TI-NUM");
  const wb = read("web/js/components/wordbuilder.js");
  assert.doesNotMatch(wb, /\b(?:makeMnemonics|freeMnemonics|makeFreeMnemonics|noteText|soundAlike|needsMemo)\b/, "the builder makes none");
  assert.doesNotMatch(wb, /\.memo\s*=\s*fillIn\(/, "and fills none in");
  assert.doesNotMatch(wb, /"Make one for me"|"No mnemonic"/);
});

test("only the review card's Mnemonic maker makes mnemonics for notes, and only Use writes one", () => {
  // The makers and the note writer are used only where they belong: their own files, the card's Mnemonic maker
  // (review/cardtools.js), the free maker's word lists (examples.js) and Settings' "Try it" (aisetup.js, no notes).
  const allowed = new Set(["web/js/review/mnemonic.js", "web/js/review/freemnemonic.js", "web/js/review/ownmnemonic.js",
    "web/js/examples.js", "web/js/review/cardtools.js", "web/js/components/aisetup.js"]);
  for (const f of SOURCES) {
    if (allowed.has(f)) continue;
    assert.doesNotMatch(read(f), /\b(?:makeMnemonics|freeMnemonics|makeFreeMnemonics|noteText|soundAlike)\b/, `${f} makes a mnemonic`);
  }
  assert.doesNotMatch(read("web/js/components/aisetup.js"), /\bmemo\b/, "Settings' test shows keywords, never saves them");
  const ct = read("web/js/review/cardtools.js");
  assert.equal((ct.match(/noteText\(/g) || []).length, 1, "the note text is made in one place");
  assert.match(ct, /function keep\(s, st, button\) \{\s*onUse\(noteText\(/, "in keep(), which puts it in the notes");
  assert.deepEqual(ct.match(/\bkeep\(s, st, up\)/g), ["keep(s, st, up)"], "keep() runs only from one place");
  assert.match(ct, /up\.onclick = \(\) => keep\(s, st, up\)/, "the Use button's tap");
  // Opening the Mnemonic tile shows keywords; it writes nothing (wordtools.js onUse is that Use).
  assert.match(read("web/js/components/wordtools.js"), /mnemonicMaker\(box, v, \{[^}]*onUse: useMnemonic/);
});

test("every other way a word is saved sends no notes: Content taps, lessons, courses, DLI, lists, conversations, imports", () => {
  const saving = SOURCES.filter((f) => /["`]\/vocab(?:\/batch)?["`]/.test(read(f)) && /method: "POST"/.test(read(f)));
  assert.ok(saving.length >= 10, `the saving paths were found (${saving.length})`);
  // The builder sends notes only through addwords.js cardOf (the learner's typing, tested above); the review page and
  // the phone's own server only read and keep notes; no other sender mentions them at all.
  const own = new Set(["web/js/components/wordbuilder.js", "web/js/pages/review.js", "mobile/src/js/backend.js"]);
  for (const f of saving) if (!own.has(f)) assert.doesNotMatch(read(f), /\bmemo\b/, `${relative(root, join(root, f))} sends notes`);
  assert.match(read("web/js/components/wordbuilder.js"), /cards: list\.map\(\(r\) => cardOf\(r/, "the builder's cards are cardOf's");
  assert.doesNotMatch(read("web/js/pages/review.js"), /\bmakeMnemonics|freeMnemonics/);
});

test("the phone's server keeps only the notes it is sent, and makes none", () => {
  const backend = read("mobile/src/js/backend.js");
  assert.doesNotMatch(backend, /mnemonic\.js|freemnemonic|examples\.js/, "no mnemonic maker on the phone's server");
  assert.match(backend, /\.\.\.\(s\(c\.memo, 2000\) \? \{ memo: s\(c\.memo, 2000\) \} : \{\}\)/, "a batch card's notes only as sent");
  // A single saved word (a tap in Content, a lesson, a course) carries no notes at all.
  const one = backend.slice(backend.indexOf('["POST", /^\\/vocab$/'), backend.indexOf('["POST", /^\\/vocab\\/batch$/'));
  assert.ok(one.length > 100, "the one-word route was found");
  assert.doesNotMatch(one, /\bmemo\b/);
});
