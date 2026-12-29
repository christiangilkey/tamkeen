// DLI decks in Content → Words (prototype "dli_words"; the owner, 2026-12-01): a deck drawn as the Frequency words are,
// each saved word in a folder named after its chapter, the Frequency words still there for DLI students.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dliCourseOf, progress, unitsOf } from "../../web/js/coursedata.js";
import { PROTOTYPES } from "../../web/js/prototype.js";
import { deckFolderName, deckSource, deckWordOf } from "../../web/js/dli.js";

const read = (path) => readFileSync(new URL(`../../${path}`, import.meta.url), "utf8");
const W = (n, text, chapter) => ({ n, text, meaning: `m${n}`, notes: "", sentence: `${text}.`, translation: `t${n}`, in: [chapter] });
const deck = { id: "ar-icpt", title: "DLI Arabic ICPT prep", short: "DLI Arabic ICPT",
  chapters: [{ id: "c001", title: "Politics & government · Level 1–1+" }, { id: "c002", title: "Military & security · Level 1–1+" }, { id: "c003", title: "Sports · Level 2" }] };
const lists = [
  { words: [W(1, "حُكُومَة", "c001"), W(2, "وَزِير", "c001")] },
  { words: [W(3, "جَيْش", "c002"), { n: 2, also: true }, W(4, "قَاعِدَة", "c002")] },
  null, // (a chapter not in this version)
];

test("a deck becomes a course: a unit per chapter, with every word it lists, written where it is first met", () => {
  const c = dliCourseOf(deck, lists, "ar");
  assert.equal(c.kind, "dli");
  assert.equal(c.id, "dli_ar_icpt", "no dash: a course id with one is an Arabic dialect's");
  assert.equal(c.title, "DLI Arabic ICPT prep");
  assert.deepEqual(c.words.map((w) => [w.n, w.ch]), [[1, "c001"], [2, "c001"], [3, "c002"], [4, "c002"]]);
  assert.equal(c.planned, 4);
  const units = unitsOf(c);
  assert.deepEqual(units.map((u) => [u.n, u.title, u.ready, u.words.map((w) => w.n)]), [
    [1, "Politics & government · Level 1–1+", true, [1, 2]],
    [2, "Military & security · Level 1–1+", true, [3, 2, 4]], // (the word met again is in the later chapter too)
    [3, "Sports · Level 2", false, []],
  ]);
  const p = progress(c, [{ text: "وَزِير" }]);
  assert.deepEqual(p.units.map((u) => [u.have, u.count]), [[1, 2], [1, 3], [0, 0]]);
  assert.equal(p.next.n, 1);
});

test("a Frequency unit is still its range of numbers", () => {
  const course = { words: [1, 2, 3, 4].map((n) => ({ n, word: `w${n}` })), units: [{ n: 1, from: 1, to: 2, ready: true }, { n: 2, from: 3, to: 4, ready: true }] };
  assert.deepEqual(unitsOf(course).map((u) => u.words.map((w) => w.n)), [[1, 2], [3, 4]]);
});

test("a saved deck word goes in the folder named after the chapter, with the deck's own source line", () => {
  const ch = deck.chapters[1];
  assert.equal(deckFolderName(deck, ch), "DLI Arabic ICPT · Military & security · Level 1–1+");
  const src = deckSource(deck, ch, 3);
  assert.equal(deckWordOf(deck, { source: src }), 3, "its audio finds it later (dlicontent.js addDeck)");
  const words = read("web/js/dliwords.js");
  assert.match(words, /folderName: \(unit\) => dli\.deckFolderName\(deck, chOf\.get\(unit\.id\)/);
  assert.match(words, /source: dli\.deckSource\(deck, chOf\.get\(w\.ch\)/);
  const panel = read("web/js/components/coursepanel.js");
  assert.match(panel, /addListWords\(words, \{ course, source, unit, lang \}\)/);
  assert.match(read("web/js/coursecards.js"), /const folder = source \? await namedFolder\(source\.folderName\(unit\), lang\) : await courseFolder\(course\);/);
  assert.match(panel, /folder: dli \? source\.folderName\(unit\) : ""/, "a word saved by tapping a deck's sentence goes there too");
});

test("a unit's folder that can't be made is an error, never words saved with no folder (a student's email, 2026-12)", async () => {
  const panel = read("web/js/components/coursepanel.js");
  const cards = read("web/js/coursecards.js"), body = /\nexport (async function namedFolder\(name, lang\) \{[\s\S]*?\n\}\n)/.exec(cards)[1];
  const namedFolder = (api) => new Function("api", `${body}; return (name) => namedFolder(name, "ar");`)(api);
  const fail = async () => { throw new Error("no connection"); };
  await assert.rejects(namedFolder(fail)("DLI Arabic · Unit 1"), /no connection/);
  await assert.rejects(namedFolder(async (path, o) => (o ? fail() : []))("DLI Arabic · Unit 1"), /no connection/);
  const ok = namedFolder(async (path, o) => (o ? { uid: "new", ...o.body } : [{ uid: "f1", name: "DLI Arabic · Unit 1" }]));
  assert.equal(await ok("DLI Arabic · Unit 1"), "f1");
  assert.equal(await ok("DLI Arabic · Unit 2"), "new");
  // The folder comes before the cards, and `add` shows the error.
  assert.ok(cards.indexOf("await namedFolder(source.folderName(unit), lang)") < cards.indexOf("await makeCards(words"));
  assert.match(panel, /catch \(e\) \{\s+toast\(e\.message \|\| String\(e\), \{ error: true \}\);/);
});

test("it is a prototype; decks are no longer added whole while it is on; DLI students keep the Frequency words", () => {
  assert.equal(PROTOTYPES.dli_words.released, true);
  const content = read("web/js/dlicontent.js");
  assert.match(content, /const todo = feature\("dli_words"\) \? \[\] : deck\.chapters\.filter/);
  const lib = read("web/js/pages/library.js");
  assert.match(lib, /const noBasics = \(\) => dliStudent\(\) && studyLanguage\(\) !== "ar" && !feature\("dli_words"\);/);
  assert.match(lib, /varietiesShown\(courseLang, courses, grammar, dliStudent\(\)\)/);
  assert.match(read("web/js/wordlistrule.js"), /student && !feature\("dli_words"\) \? dialectsOnly\(all\) : all/);
  assert.match(lib, /<optgroup label="\$\{esc\(t\("DLI decks"\)\)\}">.*<optgroup label="\$\{esc\(t\("Frequency words"\)\)\}">/, "the decks first, then a labelled divider");
  assert.match(lib, /choose\(valid \? kept : `dli:\$\{dliWords\.decks\[0\]\.id\}`\)/, "Words opens on the first deck");
});

test("the admin's switch: creators only, off unless switched on, never keeps the password", () => {
  const words = read("web/js/dliwords.js");
  assert.match(words, /isCreator\(\)\.then\(\(yes\) => \{ if \(alive && yes\) \{ card\.hidden = false;/);
  assert.match(words, /export const adminViewOn = \(\) => read\(VIEW_KEY\) === "on";/);
  assert.match(words, /if \(key && !\(await isCreator\(\)\)\) key = "";/);
  assert.match(words, /write\(ADMIN_KEY, await dli\.contentKey\(pw\.value\)\);/);
  assert.doesNotMatch(words, /write\([A-Z_]+, pw\.value/);
  for (const page of ["web/js/pages/settings.js", "mobile/src/js/pages/settings.js"]) assert.match(read(page), /dliAdminCard\(body\)/, page);
  assert.match(read("mobile/scripts/build-www.mjs"), /"js\/dliwords\.js",/);
});
