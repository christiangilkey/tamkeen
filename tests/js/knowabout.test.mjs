// "You know about 85% of this" (prototype know_about): the counting (web/js/lexicon/coverage.js), with the real word
// lists and real sentences in Spanish, Arabic, Korean, Japanese and Chinese, and how it is wired in.
import test from "node:test";
import assert from "node:assert/strict";
import { gunzipSync } from "node:zlib";
import { readFileSync } from "node:fs";
import { regroupWords, setWordSplitter } from "../../web/js/languages.js";
import { LemmaTable } from "../../web/js/lexicon/romance.js";
import { Dictionary } from "../../web/js/lexicon/arabic.js";
import { KoreanWords } from "../../web/js/lexicon/korean.js";
import { JapaneseDictionary } from "../../web/js/lexicon/kuromoji.js";
import { japaneseWords } from "../../web/js/lexicon/japanese.js";
import { ChineseDictionary, chineseWords } from "../../web/js/lexicon/chinese.js";
import { FEWEST, capitalNames, cardKeys, cardsSay, commonMap, countText, knownCount, knownTest, readRanges, saying, share,
  usefulWords } from "../../web/js/lexicon/coverage.js";

const file = (name) => gunzipSync(readFileSync(new URL(`../../docs/lexicon/${name}`, import.meta.url)));
const json = (name) => JSON.parse(file(name));
const read = (path) => readFileSync(new URL(`../../${path}`, import.meta.url), "utf8");
const rest = async () => true;
/** Lines of text as a page is stored: pieces between spaces, each with its line's number. */
function stored(lines) {
  const W = { start: [], end: [], seg: [], text: [] };
  lines.forEach((line, s) => { for (const w of line.split(/\s+/).filter(Boolean)) { W.text.push(w); W.seg.push(s); W.start.push(0); W.end.push(0); } });
  return W;
}
const count = (lang, lines, dicts, common = [], more = {}) =>
  countText({ W: stored(lines), lang, across: false, dicts, common: commonMap(common, lang), words: true, rest, ...more });
const knows = (lang, words, dicts) => { const k = new Set(words.flatMap((w) => cardKeys(w, lang, dicts))); return (key) => k.has(key); };
const unknown = (c, isKnown) => c.words.filter((w) => !isKnown(w.key)).map((w) => w.form);

test("Spanish: every form counts as its word; names and numbers are left out", async () => {
  const dicts = [new LemmaTable(json("es-lemmas.json.gz"))];
  const c = await count("es", ["Ayer hablé con Marta y con Pedro en el mercado.", "Nosotros tuvimos 3 perros, y Marta quería otro.",
    "Los perros comen mucho."], dicts, ["con", "y", "en", "el"]);
  assert.equal(c.names, 3, "Marta twice, Pedro once");
  assert.equal(c.counted, 8 + 6 + 4, "3 is a number");
  const isKnown = knows("es", ["ayer", "hablar", "con", "y", "en", "el", "nosotros", "tener", "querer", "otro", "comer", "mucho"], dicts);
  assert.deepEqual(unknown(c, isKnown), ["mercado", "perros"]);
  const s = share(c, "es", isKnown);
  assert.deepEqual([s.known, s.counted], [15, 18], "a word said twice counts twice");
  assert.deepEqual(saying(s.share), { kind: "about", percent: 85 });
});

test("Arabic: prefixes and endings come off; it can't be counted without its word lists", async () => {
  const dicts = [new Dictionary(json("ar-msa.json.gz"))];
  const lines = ["ذهب الولد إلى المدرسة صباحاً.", "قرأت البنت كتابها في البيت.", "سافر محمد إلى القاهرة."];
  const c = await count("ar", lines, dicts);
  assert.equal(c.names, 2, "محمد and القاهرة");
  const isKnown = knows("ar", ["ذهب", "ولد", "إلى", "مدرسة", "قرأ", "بنت", "كتاب", "في", "بيت"], dicts);
  assert.deepEqual(unknown(c, isKnown), ["صباحاً", "سافر"]);
  assert.equal(await count("ar", lines, null), null);
});

test("Korean: particles and verb endings come off", async () => {
  const dicts = [new KoreanWords(json("ko-words.json.gz"))];
  const c = await count("ko", ["저는 아침에 빵을 먹었어요.", "친구가 학교에 갔어요.", "우리는 영화를 봤습니다.", "iPhone 샀어요."], dicts);
  const isKnown = knows("ko", ["저", "아침", "빵", "먹다", "친구", "학교", "가다", "우리", "보다"], dicts);
  assert.equal(c.counted, 11, "iPhone isn't Korean: left out");
  assert.deepEqual(unknown(c, isKnown), ["영화를", "샀어요"]);
});

test("Japanese: split by the word list, endings joined to their verb, names left out", async () => {
  const dict = new JapaneseDictionary(file("ja-ipadic.bin.gz"));
  setWordSplitter("ja", { split: (t) => japaneseWords(dict, t).map((w) => ({ index: w.index, segment: w.text })) });
  try {
    const c = await count("ja", ["昨日、田中さんと寿司を食べました。", "山田さんは学校に行きました。", "本を読みたいです。"], [dict]);
    assert.equal(c.names, 2);
    const isKnown = knows("ja", ["昨日", "と", "を", "食べる", "は", "学校", "に", "行く", "本", "読む"], [dict]);
    assert.deepEqual(unknown(c, isKnown), ["寿司"]);
  } finally { setWordSplitter("ja", null); }
});

test("Chinese: traditional and simplified are one word; the words after a number are split too", async () => {
  const dict = new ChineseDictionary(json("zh-cedict.json.gz"));
  setWordSplitter("zh", { split: (t) => chineseWords(dict, t).map((w) => ({ index: w.index, segment: w.text })) });
  try {
    const c = await count("zh", ["我們學習中文。", "他学习了5分钟就走了。"], [dict]);
    const forms = c.words.map((w) => w.key.split("|")[1]);
    assert.ok(forms.includes("学习") && forms.includes("分钟") && forms.includes("走"), forms.join(" "));
    assert.equal(c.words.find((w) => w.key === "zh|学习|x").n, 2);
  } finally { setWordSplitter("zh", null); }
});

test("names are only told apart where the writing shows them", () => {
  const names = (lines, lang, common = []) => {
    const W = stored(lines);
    return W.text.filter((_, i) => capitalNames(W.text, W.seg, lang, commonMap(common, lang))[i]);
  };
  assert.deepEqual(names(["We met Alice in Paris on a cold Monday evening.", "Alice laughed."], "en", ["monday", "we"]), ["Alice", "Paris", "Alice"]);
  assert.deepEqual(names(["Pedro llegó tarde."], "es"), [], "only at the start of a sentence: taken as a word");
  assert.deepEqual(names(["THE MAN WHO KNEW TOO MUCH", "He knew."], "en"), [], "all in capitals");
  assert.deepEqual(names(["Der Hund sah Anna im Garten."], "de"), [], "German writes every noun with a capital");
});

test("a very long text is read in evenly spaced pieces, and says about the same", async () => {
  const book = JSON.parse(gunzipSync(readFileSync(new URL("../../docs/books/es/cuentos-quiroga.json.gz", import.meta.url))));
  const dicts = [new LemmaTable(json("es-lemmas.json.gz"))];
  const W = stored(book.blocks.filter((b) => b.text).map((b) => b.text));
  const { ranges, total } = readRanges(W, "es");
  assert.equal(ranges.length, 14);
  assert.ok(total > 40000 && ranges.reduce((n, [a, b]) => n + b - a, 0) < 9000);
  for (let i = 1; i < ranges.length; i++) assert.ok(ranges[i][0] >= ranges[i - 1][1], "no piece twice");
  const common = (await import("../../web/js/wordlists/es.js")).default;
  const isKnown = knows("es", common, dicts);
  const whole = { bag: "", counted: 0 };
  for (let a = 0; a < W.text.length; a += 7000) {
    const cut = Object.fromEntries(Object.entries(W).map(([k, v]) => [k, v.slice(a, a + 7000)]));
    const c = await countText({ W: cut, lang: "es", across: false, dicts, common: commonMap(common, "es"), rest });
    whole.bag += (whole.bag ? "\n" : "") + c.bag; whole.counted += c.counted;
  }
  const some = share(await countText({ W, lang: "es", across: false, dicts, common: commonMap(common, "es"), rest }), "es", isKnown).share;
  assert.ok(Math.abs(some - share(whole, "es", isKnown).share) < 0.025, String(some));
});

test("a page that is left stops the counting", async () => {
  let n = 0;
  const c = await countText({ W: stored(Array(200).fill("uno dos tres cuatro cinco seis siete ocho nueve diez")), lang: "es", across: false, dicts: [], rest: async () => ++n < 3 });
  assert.equal(c, null);
  assert.equal(n, 3);
});

test("a card remembered is known; one being learned, or a word only looked up, is not", async () => {
  const cards = [{ text: "casa", id: 1 }, { text: "perro", id: 2, episode_id: 9 }, { text: "gato", id: 3 }, { text: "libro", id: 4 }, { text: "buenos días", id: 5 }, { text: "chien", id: 6, language: "fr" }];
  const says = await cardsSay(cards, { lang: "es", keysOf: (t) => [`es|${t}|x`], langOf: (c) => c.language || "es", isKnown: (c) => c.id === 1, answered: (c) => c.id === 4, rest });
  assert.deepEqual([...says], [["es|casa|x", true], ["es|perro|x", false], ["es|gato|x", null], ["es|libro|x", false]]);
  const known = new Set(["es|perro|x", "es|gato|x", "es|mesa|x", "es|silla|x", "fr|chien|x"]);
  const looked = new Set(["es|silla|x"]);
  const isKnown = knownTest({ known, looked, says });
  assert.ok(isKnown("es|casa|x") && isKnown("es|mesa|x"));
  assert.ok(isKnown("es|gato|x"), "a course's card never practised doesn't undo a word marked as known");
  assert.ok(!isKnown("es|perro|x") && !isKnown("es|silla|x") && !isKnown("es|libro|x") && !isKnown("es|sol|x"));
  assert.equal(knownCount({ known, looked, says }, "es"), 3);
  assert.equal(knownCount({ known, looked, says }, "es", 2), 2, "counts no further than asked");
});

test("what is said: about, to the nearest 5; no low number; nothing for a few words", async () => {
  assert.deepEqual(saying(0.843), { kind: "about", percent: 85 });
  assert.deepEqual(saying(0.97), { kind: "about", percent: 95 });
  assert.equal(saying(0.98).kind, "most");
  assert.equal(saying(0.12).kind, "new");
  const c = await count("es", ["Uno dos tres cuatro cinco."], []);
  assert.ok(c.counted < FEWEST);
  assert.equal(share(c, "es", () => true), null);
  assert.equal(share(null, "es", () => true), null);
});

test("useful words: the ones that come most often here, then the commonest, without your cards", async () => {
  const c = await count("es", ["El barco sale temprano.", "El barco es azul.", "Un farol azul brilla.", "La puerta cierra."], []);
  const words = usefulWords(c.words, "es", { isKnown: knows("es", ["el", "es", "un", "la"], []), skip: (key) => key === "es|brilla|x", common: commonMap(["puerta", "temprano"], "es"), max: 4 });
  assert.deepEqual(words.map((w) => w.form), ["barco", "azul", "puerta", "temprano"]);
  assert.equal(words[0].n, 2);
  assert.equal(c.read.text[words[0].at], "barco");
});

test("wired in: a hidden prototype, on every page, that only the learner's own tap adds words from", () => {
  const row = /  know_about: \{[^\n]*\}/.exec(read("web/js/prototype.js"));
  assert.ok(row && /released: (?:true|false)/.test(row[0]));
  for (const page of ["web/js/pages/library.js", "web/js/pages/player.js", "web/js/pages/reader.js", "web/js/pages/book.js", "web/js/pages/reels.js", "web/js/components/lessonview.js"]) {
    assert.match(read(page), /feature\("know_about"\)/, page);
  }
  assert.match(read("mobile/scripts/build-www.mjs"), /"js\/components\/knowabout\.js"/);
  const ui = read("web/js/components/knowabout.js");
  assert.match(ui, /add\.onclick = async/);
  assert.equal(ui.match(/method: "POST"/g).length, 1, "the one thing it sends is the card the learner taps Add for");
  const seen = read("web/js/lexicon/seen.js");
  assert.match(seen, /const only = lookup && feature\("know_about"\) \? fresh : \[\];/);
  assert.match(seen, /if \(key\.startsWith\(LOOKED\)\) \{ known\.delete\(key\); looked\.add\(key\.slice\(LOOKED\.length\)\); \}/);
  assert.match(read("app/api/episodes.py"), /def transcript\(episode_id: int, quiet: bool = False\)/);
  assert.match(read("mobile/src/js/backend.js"), /q\.get\("quiet"\)/);
});
