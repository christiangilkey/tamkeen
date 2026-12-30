// Real sentences found on this device for words that have none, so they can come as reading checks (review/sentencehunt.js).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { LOOK_AGAIN, seeker, triedDay, wordsWanted } from "../../web/js/review/sentencehunt.js";
import { emptyStore, noteAiSentence, noteFound, noteTap, pickCheck, readStore, sentenceFor } from "../../web/js/review/readcheck.js";

const card = (uid, text, more = {}) => ({ uid, id: uid, text, meaning: uid, sentence: "", translation: "", ...more });
const known = (ivl, first = 90) => ({ known: true, learning: false, ivl, day: 97, first });
const find = (word, lines, lang = "ar", opts = {}, how = {}) => { const s = seeker([card("w", word)], lang, opts); for (const l of lines) s.take(l, how); return (s.best().get("w") || {}).s || ""; };

test("only a sentence that has the word itself, whole: never a part of another word", () => {
  assert.equal(find("يد", ["هذا كتاب جديد جدا"]), "", "يد is inside جديد, and is not that word");
  assert.equal(find("يد", ["هذا كتاب جديد جدا", "في يده كتاب", "غسل يد الطفل بالماء."]), "غسل ⟦يد⟧ الطفل بالماء.");
  assert.equal(find("كتاب", ["قرأت الكِتابَ، ثم نمت"]), "قرأت ⟦الكِتابَ⟧، ثم نمت", "with its little word in front and its vowel marks, the comma left out");
  assert.equal(find("قطة", ["هذه أجمل لقطة في الفيلم."]), "", "لقطة (a scene) is not ل + قطة (a cat)");
  const cat = seeker([card("w", "قطة", { meaning: "cat" })], "ar", { enough: Infinity }), how = (translation) => ({ translation, whole: true });
  cat.take("هذه أجمل لقطة في الفيلم.", how("The best scene in the film."));
  assert.equal(cat.best().size, 0);
  cat.take("اشتريت طعاما لقطة صديقي.", how("I bought food for my friend's cat."));
  assert.equal(cat.best().get("w").s, "اشتريت طعاما ⟦لقطة⟧ صديقي.", "the translation says it is the cat");
  const head = seeker([card("w", "head", { meaning: "head" }), card("k", "shot", { meaning: "shot" })], "en");
  head.take("Sami shot Layla in the head.", { translation: "Sami shot Layla in the head.", whole: true });
  assert.deepEqual([...head.best().keys()], ["k"], "a harsh sentence only for a word that is about it");
  assert.equal(find("بيت", ["رجعنا والبيت مظلم جدا."]), "رجعنا ⟦والبيت⟧ مظلم جدا.");
  assert.equal(find("car", ["The carpet is old."], "en"), "");
  assert.equal(find("por favor", ["Pásame la sal, por favor.", "Lo hizo por un favor grande."], "es"), "Pásame la sal, ⟦por favor⟧.");
  assert.equal(find("book", ["book", "A book"], "en"), "", "a word by itself is no sentence");
  assert.equal(find("学校", ["我明天去学校上课。"], "zh"), "我明天去⟦学校⟧上课。");
  assert.equal(find("大", ["我明天去大学上课。"], "zh"), "", "one character alone is mostly part of another word");
});

test("another form counts with the word tables, after the word as written; the word's own source goes first", () => {
  const lexeme = (w) => ({ hablar: "h", hablaba: "h", habla: "h" })[w.toLowerCase().replace(/\W/g, "")] || "";
  assert.equal(find("hablar", ["Ella hablaba muy bajo."], "es"), "");
  assert.equal(find("hablar", ["Ella hablaba muy bajo."], "es", { lexeme }), "Ella ⟦hablaba⟧ muy bajo.");
  assert.equal(find("hablar", ["Ella hablaba muy bajo.", "No quiero hablar hoy."], "es", { lexeme }), "No quiero ⟦hablar⟧ hoy.");
  const s = seeker([card("w", "casa", { episode_id: 7 })], "es");
  s.take("Una casa muy grande y bonita.", { own: "3" }); s.take("La casa es roja.", { own: "7" });
  assert.equal(s.best().get("w").s, "La ⟦casa⟧ es roja.");
});

test("which words: known ones first, never one with a sentence, one never answered, or one looked for lately", () => {
  const words = [card("missed", "a"), card("young", "b"), card("old", "c"), card("has", "d", { sentence: "here d is" }), card("new", "e"), card("tried", "f"), card("waited", "g")];
  const cards = new Map([["missed", { known: false, learning: true, ivl: 0, first: 97 }], ["young", known(3)], ["old", known(60)], ["has", known(60)], ["tried", known(60)], ["waited", known(1)]]);
  const got = wordsWanted({ words, cards, store: emptyStore(), today: 100, tried: { tried: 100 - LOOK_AGAIN + 1, waited: 100 - LOOK_AGAIN }, langOf: () => "en", lang: "en" });
  assert.deepEqual(got.map((v) => v.uid), ["old", "young", "waited", "missed"]);
  const again = (hadExamples, today) => wordsWanted({ words, cards, store: emptyStore(), today, tried: { old: triedDay(100, hadExamples) }, langOf: () => "en", lang: "en" }).some((v) => v.uid === "old");
  assert.deepEqual([again(false, 100), again(false, 101), again(true, 101), again(true, 100 + LOOK_AGAIN)], [false, true, false, true], "without the examples file: again the next day");
});

test("kept with the reading data and asked; a line the learner tapped takes its place, it never takes anything's", () => {
  const v = card("w", "كتاب"), cards = new Map([["w", known(3)]]), ask = (store) => pickCheck({ words: [v], cards, store, now: 100 * 86400000, today: 100 });
  let store = emptyStore();
  assert.equal(ask(store), null);
  noteFound(store, "w", "هذا ⟦كتاب⟧ قديم", "an old book", 5);
  store = readStore(JSON.stringify(store));
  assert.equal(ask(store).word.uid, "w");
  assert.deepEqual([sentenceFor(v, store.words.w).src, sentenceFor(v, store.words.w).translation], ["found", "an old book"]);
  noteTap(store, "w", "في ⟦الكتاب⟧ صورة", 6);
  noteFound(store, "w", "x ⟦كتاب⟧ y", "", 7);
  assert.deepEqual([store.words.w.src, store.words.w.s, "tr" in store.words.w], ["tap", "في ⟦الكتاب⟧ صورة", false]);
  const ai = noteAiSentence(emptyStore(), "w", "⟦كتاب⟧ جميل", "", 1);
  assert.equal(noteFound(ai, "w", "x ⟦كتاب⟧ y").words.w.src, "ai");
});

test("nothing downloaded, no AI, and only on an ordinary screen", () => {
  const src = readFileSync(new URL("../../web/js/review/sentencehunt.js", import.meta.url), "utf8");
  assert.doesNotMatch(src, /lexicon\/download|lexicon\/status|examplesOf|freeExample|askAi|sentencefind|method: "POST"/);
  assert.match(src, /transcript\?quiet=1/);
  // the examples file by the name it is served under (a wrong one is simply never found: seen in the browser, 2026-12-29)
  assert.match(src, /api\(`\/lexicon\/data\/ex-\$\{lang\}`\)/);
  assert.match(readFileSync(new URL("../../app/lexicon.py", import.meta.url), "utf8"), /f"ex-\{lang\}": f"\{lang\}-examples\.json\.gz"/);
  assert.match(src, /while \(!ordinaryScreen\(\)\)/);
  assert.match(src, /await free\(\);\n  const store = loadStore\(\)/, "written on the newest store, with no review open");
});
