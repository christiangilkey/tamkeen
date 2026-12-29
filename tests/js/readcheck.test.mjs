// Reading checks (prototype reading_checks; the owner, 2026-12-17): a known word underlined in a real sentence, between
// the reviewer's cards, in swapped colours. A reading score of its own that never touches the schedule; tapped words
// first, then long-known ones; the sentence they met it in first; "Needs reading practice" and a practice round.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { PROTOTYPES } from "../../web/js/prototype.js";
import { CLEAR_RUN, DEFAULT_LEVEL, LONG_KNOWN_DAYS, MAX_WORDS, NEED_RUN, PRACTICE_MAX, RECHECK_DAYS, bare, candidates,
  checkDue, emptyStore, every, level, needsPractice, noteAiSentence, noteAnswer, noteTap, pickCheck, practiceWords,
  readStore, sentenceFor, tapSentence, trimStore } from "../../web/js/review/readcheck.js";

const read = (p) => readFileSync(new URL(`../../${p}`, import.meta.url), "utf8").replace(/\r\n/g, "\n");
const DAY = 86400000;
const word = (uid, text, sentence = "", meaning = `meaning of ${text}`) => ({ uid, id: uid, text, meaning, sentence, translation: "" });
const known = (ivl) => ({ known: true, learning: false, ivl, s: ivl, due: 100 + ivl });

test("released (the owner, 2026-12-21), on by default at A few: one check every 15 cards, More every 6, Off none", () => {
  assert.equal(PROTOTYPES.reading_checks.released, true);
  assert.match(PROTOTYPES.reading_checks.since, /^\d{4}-\d{2}-\d{2}$/);
  assert.equal(DEFAULT_LEVEL, "few");
  assert.equal(level(undefined), "few");
  assert.equal(level("nonsense"), "few");
  assert.equal(every("few"), 15);
  assert.equal(every("more"), 6);
  assert.equal(every("off"), 0);
  assert.equal(checkDue(14, "few"), false);
  assert.equal(checkDue(15, "few"), true);
  assert.equal(checkDue(6, "more"), true);
  assert.equal(checkDue(1000, "off"), false);
});

test("the sentence a word was tapped in: to the sentence ends, at most 12 words a side, the word marked", () => {
  const tokens = "He left. I read the book, then slept well. Done".split(" ");
  assert.equal(tapSentence(tokens, 5), "I read the ⟦book⟧, then slept well.");
  assert.equal(tapSentence(["كتب", "الولد", "كتابه،", "ثم", "نام."], 2, 2, "ar"), "كتب الولد ⟦كتابه⟧، ثم نام.");
  const long = Array.from({ length: 40 }, (_, i) => `w${i}`);
  const s = tapSentence(long, 20);
  assert.equal(s, `…${long.slice(8, 20).join(" ")} ⟦w20⟧ ${long.slice(21, 33).join(" ")}…`);
  assert.equal(tapSentence(["我", "看", "书", "。"], 2, 2, "zh"), "我看⟦书⟧。", "no spaces in Chinese, Japanese, Thai");
  assert.equal(tapSentence(["a", "b"], 5), "");
  assert.equal(tapSentence(["a", "b", "c"], 0, 1), "⟦a b⟧ c", "a phrase");
});

test("the sentence shown: where they met it first, then the card's own; the word always found in it", () => {
  const v = word("1", "كِتَاب", "قرأت الكتاب أمس");
  const store = emptyStore();
  const own = sentenceFor(v, store.words["1"]);
  assert.equal(own.src, "card");
  assert.deepEqual(own.text.slice(own.marks[0][0], own.marks[0][1]), "كتاب", "found without vowel marks");
  noteTap(store, "1", "أخذ ⟦كتابه⟧ معه", 1000);
  const met = sentenceFor(v, store.words["1"]);
  assert.equal(met.src, "tap");
  assert.equal(met.text, "أخذ كتابه معه");
  assert.deepEqual(met.marks, [[4, 9]]);
  noteTap(store, "1", "⟦كتاب⟧ آخر", 2000);
  assert.equal(store.words["1"].s, "أخذ ⟦كتابه⟧ معه", "the first sentence it was met in is kept");
  assert.equal(store.words["1"].taps, 2);
  assert.equal(sentenceFor(word("2", "x"), undefined), null, "no sentence: no check");
  assert.equal(sentenceFor(word("3", "dog", "the cat sat"), undefined), null, "a sentence without the word: no check");
  assert.equal(bare("كِتَابُهُ", "ar"), "كتابه", "Arabic shown as in running text");
  assert.equal(bare("café", "fr"), "café");
});

test("an AI sentence is kept only until a real one is met, and never replaces one", () => {
  const store = emptyStore();
  noteAiSentence(store, "9", "Ich habe einen ⟦Hund⟧.", "I have a dog.");
  assert.equal(store.words["9"].src, "ai");
  assert.equal(sentenceFor(word("9", "Hund"), store.words["9"]).translation, "I have a dog.");
  noteTap(store, "9", "Der ⟦Hund⟧ bellt.");
  assert.equal(store.words["9"].src, "tap");
  assert.equal(store.words["9"].tr, undefined);
  noteAiSentence(store, "9", "Ein ⟦Hund⟧.", "");
  assert.equal(store.words["9"].s, "Der ⟦Hund⟧ bellt.");
});

test("the reading score: missed twice running needs practice, right twice running clears it; the schedule untouched", () => {
  const store = emptyStore();
  noteTap(store, "a", "x ⟦a⟧ y", 1);
  noteAnswer(store, "a", false, 10);
  assert.equal(needsPractice(store, "a"), false);
  assert.equal(store.words.a.tap, undefined, "the tap has been checked");
  noteAnswer(store, "a", false, 20);
  assert.equal(NEED_RUN, 2);
  assert.equal(needsPractice(store, "a"), true);
  noteAnswer(store, "a", true, 30);
  assert.equal(needsPractice(store, "a"), true, "one right isn't enough");
  noteAnswer(store, "a", true, 40);
  assert.equal(CLEAR_RUN, 2);
  assert.equal(needsPractice(store, "a"), false);
  assert.deepEqual([store.words.a.n, store.words.a.ok, store.words.a.at], [4, 2, 40]);
  // Nothing here knows the review log: the module never imports the answer step or FSRS.
  const src = read("web/js/review/readcheck.js") + read("web/js/review/readcheckview.js");
  assert.doesNotMatch(src, /recordAnswer|fsrs\.js|\/reviews|answerstep/);
});

test("which word: needs practice first, then tapped cards (oldest tap first), then long-known ones not checked lately", () => {
  const now = 100 * DAY;
  const words = [word("k", "old", "an old one"), word("t2", "late", "a late tap"), word("t1", "early", "an early tap"),
    word("n", "miss", "a miss here"), word("new", "fresh", "a fresh one"), word("young", "young", "a young one")];
  const cards = new Map([["k", known(LONG_KNOWN_DAYS)], ["t1", known(3)], ["t2", known(3)], ["n", known(5)],
    ["young", known(LONG_KNOWN_DAYS - 1)]]);
  const store = emptyStore();
  noteTap(store, "t2", "", 50);
  noteTap(store, "t1", "", 40);
  noteTap(store, "new", "a ⟦fresh⟧ tap", 30);  // (never answered: not yet a word they know)
  noteAnswer(store, "n", false, 1); noteAnswer(store, "n", false, 2);
  const order = candidates({ words, cards, store, now }).map((c) => `${c.word.uid}:${c.reason}`);
  assert.deepEqual(order, ["n:need", "t1:tap", "t2:tap", "k:known"]);
  assert.equal(pickCheck({ words, cards, store, now, skip: new Set(["n"]) }).word.uid, "t1", "a word checked this session is skipped");
  noteAnswer(store, "k", true, now - (RECHECK_DAYS - 1) * DAY);
  assert.ok(!candidates({ words, cards, store, now }).some((c) => c.word.uid === "k"), "a long-known word rests between checks");
  assert.equal(pickCheck({ words: [word("z", "z")], cards: new Map([["z", known(90)]]), store, now }), null, "no sentence, no check");
  assert.equal(candidates({ words: [word("z", "z")], cards: new Map([["z", known(90)]]), store, now, withoutSentence: true }).length, 1,
    "found for the AI to write one ahead");
});

test("Reading practice takes only the words that need it, the most missed first, at most 15", () => {
  const store = emptyStore();
  const words = Array.from({ length: 20 }, (_, i) => word(`w${i}`, `w${i}`, `the w${i} here`));
  for (let i = 0; i < 20; i++) { noteAnswer(store, `w${i}`, false, i); noteAnswer(store, `w${i}`, false, i); if (i === 7) noteAnswer(store, "w7", false, 99); }
  const list = practiceWords(words, store);
  assert.equal(list.length, PRACTICE_MAX);
  assert.equal(list[0].uid, "w7", "missed three times running comes first");
  assert.deepEqual(practiceWords([word("q", "q", "q here")], store), []);
});

test("the store reads back safely and stays small", () => {
  const store = readStore('{"words":{"a":{"taps":2,"s":"⟦a⟧","src":"tap","need":true,"run":-2},"b":null,"c":{"n":"x"}}}');
  assert.equal(store.words.a.need, true);
  assert.equal(store.words.a.s, "⟦a⟧");
  assert.equal(store.words.b, undefined);
  assert.equal(store.words.c.n, 0);
  assert.deepEqual(readStore("not json"), emptyStore());
  const big = emptyStore();
  for (let i = 0; i < MAX_WORDS + 5; i++) big.words[`u${i}`] = { need: i === 0, touched: i };
  trimStore(big);
  assert.equal(Object.keys(big.words).length, MAX_WORDS);
  assert.ok(big.words.u0, "a word that needs practice is kept");
  assert.equal(big.words.u1, undefined, "the least recently touched go");
});

test("wired in: between the reviewer's cards (not practice rounds; in the games tests/js/readgames.test.mjs), the setting, taps, Vocab, all versions", () => {
  const review = read("web/js/pages/review.js");
  assert.match(review, /const reading = !inGame \? \(feature\("reading_checks"\) \? readingChecks\(\{ words: allWords, cards \}\) : null\)/);
  // (grade() only: a practice answer returns to practiseAnswer before it, which never counts or checks)
  assert.match(review, /if \(reading && !inGame && todo\.length && !closed && reading\.due\(\)\) await reading\.turn\(\{ wrap: \$\("\.rv-wrap"\), card, actions \}\);/);
  assert.match(review, /if \(reading\) reading\.answered\(\);/);
  assert.ok(review.indexOf("if (practising) return practiseAnswer(rating, from);") < review.indexOf("reading.answered();"));
  assert.match(review, /if \(reading\) reading\.cancel\(\);/);
  assert.match(review, /data-reading="off">Off<\/button><button type="button" data-reading="few">A few<\/button><button type="button" data-reading="more">More often<\/button>/);
  const view = read("web/js/review/readcheckview.js");
  assert.match(view, /if \(!feature\("reading_checks"\)\) return false;\n\s+if \(byShare \? !isOwed\(owed, readingShare\(\)\) : !checkDue\(since, readingLevel\(\)\)\) return false;/);
  assert.match(view, /class="rv-no"><span>\$\{esc\(t\("Missed it"\)\)\}/);
  const seen = read("web/js/lexicon/seen.js");
  assert.match(seen, /markSeen: \(i, j = i\) => \{ noteTapped\(view, tokens, i, j\); return markLexemes\(view\.range\(i, j\), \{ lookup: true \}\); \}/);
  assert.match(seen, /function noteTapped\(view, tokens, i, j\) \{\n(?:\s+\/\/.*\n\s+if \(view\.missing .*\n)?\s+if \(!feature\("reading_checks"\)\) return;/);
  const vocab = read("web/js/pages/vocab.js");
  assert.match(vocab, /readingNeed\.has\(uidOf\(v\)\) \? `<div class="vi-reading">Needs reading practice<\/div>`/);
  assert.match(vocab, /openReadingPractice\(\{ words: all,/);
  const css = read("web/css/review.css");
  assert.match(css, /\.rc-card \{[^}]*background: var\(--ink\); color: var\(--surface\);/, "the card's colours swapped, tokens only");
  assert.match(css, /\.rc-sentence b \{[^}]*text-decoration: underline;/, "the word always underlined");
  assert.match(read("mobile/scripts/build-www.mjs"), /"js\/review",/, "the phone and web app take the whole review folder");
});

// ---------- its buttons (the owner, 2026-12-22: "The reading check buttons don't press in like the normal buttons") ----------
/** readingCard (readcheckview.js), lifted out and run on a stand-in for the page. `plays`: the card's movements under
 * way, each ended by calling it. */
function card() {
  const src = read("web/js/review/readcheckview.js");
  const body = [src.match(/const TURN = [\s\S]*?\n(?=\/\*\* Plays one)/)[0], src.match(/export function readingCard\([\s\S]*?\n\}\n/)[0].replace("export ", "")].join("\n");
  const node = () => ({ dataset: {}, classList: { add() {} }, addEventListener(type, fn) { this[`on${type}`] = fn; }, remove() { this.gone = true; },
    parts: {}, querySelector(q) { return this.parts[q] || (this.parts[q] = node()); } });
  const el = node(), room = node(), plays = [], keys = [];
  room.dataset.lean = "yes";  // (the last card was "Remembered": the reviewer still leans to it)
  room.style = { setProperty(name, value) { this[name] = value; } };
  const actions = { parts: {}, set innerHTML(html) { this.html = html; this.parts = {}; }, get innerHTML() { return this.html; },
    querySelector(q) { return this.html.includes(`class="${q.slice(1)}"`) ? this.parts[q] || (this.parts[q] = {}) : null; } };
  const deps = { esc: String, h: () => el, t: (x) => x, langAttrs: () => "", langOf: () => "ar", litTextHtml: () => "", bare: String, stripMarks: String,
    feature: () => false, icon: () => "", wearReverse: () => () => {}, calm: () => false, KEY_GUARD_MS: 0,
    play: (_, [frames]) => new Promise((done) => plays.push(Object.assign(done, { frames }))),
    document: { addEventListener: (_, fn) => keys.push(fn), removeEventListener: () => keys.pop() } };
  const names = Object.keys(deps);
  const make = new Function(...names, `${body}\nreturn readingCard;`)(...names.map((n) => deps[n]));
  const got = make({ host: { closest: () => room, append() {} }, actions, word: word("1", "x"), check: { text: "x", marks: [] } });
  const ended = async () => { while (plays.length) plays.shift()(); await new Promise((r) => setTimeout(r, 0)); };
  return { ...got, el, room, actions, plays, ended, key: (k) => keys.at(-1) && keys.at(-1)({ key: k, target: {}, preventDefault() {}, stopPropagation() {} }) };
}

test("a pressed button stays while the card turns, and while it leaves with its answer: that is when the press shows", async () => {
  for (const [button, right, lean] of [[".rv-yes", true, "yes"], [".rv-no", false, "no"]]) {
    const c = card();
    assert.equal(c.room.dataset.lean, undefined, "no answer is swollen before it is pressed: it would not press in");
    assert.equal(c.room.style["--tilt"], "0");
    const show = c.actions.querySelector(".rv-show");
    show.onclick();
    assert.equal(c.actions.querySelector(".rv-show"), show, "the very button pressed is still there");
    show.onclick();
    c.key("2");
    assert.equal(c.plays.length, 1, "pressed twice, or a key too early: one turn, no answer");
    await c.ended();
    assert.equal(c.actions.querySelector(".rv-show"), null);
    const pressed = c.actions.querySelector(button);
    pressed.onclick();
    pressed.onclick();
    assert.equal(c.actions.querySelector(button), pressed);
    assert.equal(c.room.dataset.lean, lean, "the answer swells, as on a normal card");
    assert.equal(c.el.gone, undefined);
    await c.ended();
    assert.equal(await c.done, right);
    assert.equal(c.actions.innerHTML, "");
    assert.equal(c.room.dataset.lean, undefined);
    assert.ok(c.el.gone);
  }
});

test("closing the reviewer takes a reading check away at once, also while it turns", async () => {
  for (const turning of [false, true]) {
    const c = card();
    if (turning) c.actions.querySelector(".rv-show").onclick();
    c.cancel();
    assert.equal(await c.done, null);
    assert.ok(c.el.gone);
    await c.ended();
    assert.equal(c.actions.innerHTML, "", "no answer buttons after it has gone");
  }
});

test("its movements take the reviewer's own times", () => {
  const review = read("web/js/pages/review.js"), view = read("web/js/review/readcheckview.js");
  for (const part of ["{ duration: 140, easing: \"ease-in\" }", "{ duration: 260, easing: \"cubic-bezier(.2, 1.4, .4, 1)\" }", "{ duration: 300, easing: \"cubic-bezier(.5, 0, .9, .5)\" }",
    "translateX(${dir * 115}vw) rotate(${dir * 22}deg)"]) {
    assert.ok(review.includes(part), part);
    assert.ok(view.includes(part), part);
  }
});
