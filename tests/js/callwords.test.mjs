// The learner's own words in a voice call's suggestions (web/js/callwords.js; prototype call_folder_words): which words go
// with a request, what the AI is told, and which words of its answer are believed to be theirs.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

import { BATCH, asWritten, choiceOf, folderWords, holds, startWith, stillThere, wordPicker, wordsRule, wordsUsed } from "../../web/js/callwords.js";
import { sayPrompt } from "../../web/js/callscript.js";
import { cleanHelp, helpPrompt } from "../../web/js/livehelp.js";
import { PROTOTYPES } from "../../web/js/prototype.js";

const read = (p) => readFileSync(new URL(`../../${p}`, import.meta.url), "utf8");
const card = (text, meaning = "x", more = {}) => ({ uid: text, text, meaning, language: "es", folders: ["d1"], ...more });
const texts = (l) => l.map((w) => w.text);

test("a hidden prototype, in every version, its AI text kept out of the translations", () => {
  assert.equal(PROTOTYPES.call_folder_words.released, false);
  const www = read("mobile/scripts/build-www.mjs");
  assert.ok(www.includes('"js/callwords.js"') && www.includes('"js/components/callfolders.js"'));
  assert.match(read("tools/i18n/extract.mjs"), /callwords\\\.js/);
});

test("the words of the chosen folders: no sentences, none without a meaning, of this language, each once", () => {
  const all = [card("cocinar", "to cook; to stew"), card("⟦echar de menos⟧", "to miss"), card("¿Dónde está el baño?", "Where is the bathroom?"),
    card("me gusta mucho la comida mexicana", "I like Mexican food a lot"), card("nada", ""), card("Cocinar", "to cook"), card("pain", "bread", { language: "fr" }),
    card("viaje", "trip", { folders: ["d2"] }), card("suelto", "loose", { folders: [] })];
  assert.deepEqual(folderWords(all, "d1", "es").map((w) => [w.text, w.meaning]), [["cocinar", "to cook"], ["echar de menos", "to miss"]]);
  assert.deepEqual(texts(folderWords(all, ["d2", "none"], "es")), ["viaje", "suelto"]);
  assert.deepEqual(folderWords(all, "", "es"), [], "no folder chosen is not every word");
  assert.deepEqual(texts(folderWords(all, "d1", "es", ["cocinar"])), ["cocinar"], "only those ticked before the call");
  assert.deepEqual(texts(folderWords([card("食べる", "to eat", { language: "ja" }), card("昨日は学校に行きました", "I went to school yesterday", { language: "ja" })], "d1", "ja")), ["食べる"]);
});

test("a small batch: due first, then weak, new, well-known; others next time; not what was just said", () => {
  const words = folderWords([card("fuerte"), card("nuevo"), card("vencido"), card("flojo")], "d1", "es");
  const cards = new Map([["fuerte", { s: 300, day: 99, due: 400 }], ["vencido", { s: 3, day: 80, due: 84 }], ["flojo", { s: 6, day: 98, due: 104 }]]);
  const p = wordPicker(words, cards, 100, "es", () => 0.5);
  assert.deepEqual(texts(p.next([], 4)), ["vencido", "flojo", "nuevo", "fuerte"]);
  const q = wordPicker(words, cards, 100, "es", () => 0.5);
  assert.deepEqual([texts(q.next([], 2)), texts(q.next([], 2))].flat().sort(), ["flojo", "fuerte", "nuevo", "vencido"], "each has its turn");
  assert.ok(!texts(wordPicker(words, cards, 100, "es").next(["Es un plan nuevo."])).includes("nuevo"));
  const many = folderWords(Array.from({ length: 400 }, (_, i) => card(`palabra${i}`)), "d1", "es");
  assert.equal(wordPicker(many, new Map(), 100, "es").next().length, BATCH);
  assert.ok(holds("¡Quiero cocinar!", "cocinar", "es") && !holds("cocinaré", "cocinar", "es"));
});

test("the request: words with their meanings, never forced, and small; without words it is today's", () => {
  const batch = [{ text: "cocinar", meaning: "to cook" }, { text: "viaje", meaning: "trip" }];
  const words = wordsRule(batch, { lang: "es" });
  const ask = helpPrompt({ lang: "es", heard: ["Hola."], words });
  assert.match(ask.system, /cocinar = to cook; viaje = trip/);
  assert.match(ask.system, /two at most/);
  assert.match(ask.system, /never force one in/);
  assert.match(ask.system, /never break the rules on formality or the learner's level/);
  assert.deepEqual(ask.schema.properties.ideas.items.required, ["text", "meaning", "kind", "used"]);
  assert.equal(wordsRule([], { lang: "es" }), "");
  const plain = helpPrompt({ lang: "es", heard: ["Hola."] });
  assert.deepEqual(helpPrompt({ lang: "es", heard: ["Hola."], words: "" }), plain);
  assert.ok(!JSON.stringify(plain).includes("used"));
  const full = wordsRule(Array.from({ length: BATCH }, () => ({ text: "a".repeat(40), meaning: "b".repeat(40) })), { lang: "es" });
  assert.ok(full.length < 2300, `at the very most: ${full.length} characters`);
  assert.ok(!/STUDYING/.test(sayPrompt({ lang: "es", typed: "x" }).system), "what is typed stays as typed");
});

test("only what the AI named, that is in the batch and stands in the text, is marked", () => {
  const batch = [{ text: "cocinar", meaning: "to cook" }, { text: "ir", meaning: "to go" }, { text: "viaje", meaning: "trip" }];
  const idea = (text, used) => wordsUsed({ text, used }, batch, "es");
  assert.deepEqual(idea("Ayer cociné y voy al mercado.", [{ word: "ir", as: "voy" }, { word: "cocinar", as: "cociné" }]), [{ from: 5, to: 11, word: "cocinar" }, { from: 14, to: 17, word: "ir" }]);
  assert.deepEqual(idea("Me gusta el arte.", [{ word: "pintar", as: "arte" }]), [], "not a word of theirs");
  assert.deepEqual(idea("Ayer cociné.", [{ word: "cocinar", as: "cocino" }]), [], "not in the text");
  assert.deepEqual(idea("Los viajeros llegan.", [{ word: "viaje", as: "viaje" }]), [], "only part of a word");
  assert.deepEqual(idea("Ayer cociné arroz con pollo.", [{ word: "cocinar", as: "cociné arroz con pollo" }]), [], "far more than the word");
  assert.deepEqual(idea("Voy a cocinar.", undefined), [], "not named: not guessed");
  assert.equal(idea("Cocino, voy, un viaje.", [{ word: "cocinar", as: "Cocino" }, { word: "ir", as: "voy" }, { word: "viaje", as: "viaje" }]).length, 2);
  assert.deepEqual(wordsUsed({ text: "昨日食べました。", used: [{ word: "食べる", as: "食べました" }] }, [{ text: "食べる", meaning: "to eat" }], "ja"), [{ from: 2, to: 7, word: "食べる" }]);
  assert.deepEqual(wordsUsed({ text: "أحب السفر كثيرًا.", used: [{ word: "سَفَر", as: "السفر" }] }, [{ text: "سفر", meaning: "travel" }], "ar"), [{ from: 4, to: 9, word: "سفر" }]);
  assert.deepEqual(cleanHelp({ ideas: [{ text: "Hola", meaning: "Hi", kind: "answer", used: "x" }] }).ideas[0], { text: "Hola", meaning: "Hi", kind: "answer" });
  assert.deepEqual(wordsUsed(asWritten({ text: "¿Y tu viaje?" }, batch, "es"), batch, "es").map((m) => m.word), ["viaje"], "the built-in ideas");
});

test("the choice: kept for each language; the folder set up for this conversation comes first; a deleted one drops out", () => {
  const all = { es: { on: true, folders: "d1,none" }, fr: "odd" };
  assert.deepEqual(choiceOf(all, "es"), { on: true, folders: ["d1", "none"] });
  assert.deepEqual(choiceOf(all, "fr"), { on: null, folders: [] });
  assert.deepEqual(startWith(choiceOf(null, "es"), null), { on: false, folders: [], only: null }, "off until asked for");
  assert.deepEqual(startWith(choiceOf(all, "es"), { folder: "d9", picked: ["a"] }), { on: true, folders: ["d9"], only: ["a"] });
  assert.equal(startWith({ on: false, folders: [] }, { folder: "d9", picked: null }).on, false, "switched off stays off");
  assert.deepEqual(stillThere(["d1", "d2", "none"], [{ uid: "d1" }]), { live: ["d1", "none"], gone: true });
});

test("cards are only read: nothing is answered, changed or rewarded, and no folder name reaches the AI", () => {
  for (const f of ["web/js/callwords.js", "web/js/components/callfolders.js"]) assert.ok(!/method:|POST|PATCH|grade|coins|award/i.test(read(f).replace(/\/\/.*|\/\*[\s\S]*?\*\//g, "")), f);
  assert.deepEqual(Object.keys(folderWords([card("cocinar")], "d1", "es")[0]), ["uid", "text", "meaning"]);
});
