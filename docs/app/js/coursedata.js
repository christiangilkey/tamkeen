// The basics courses' pure part: where their files are, how far the learner has got, and the cards a
// course's words become. No screen code: tests/js/course.test.mjs runs it as it is.
//
// A course (made by tools/course/build_course.py, published in docs/course; app/course.py explains
// it) is a language's 1000 most common words, most common first, 50 to a unit. Each word has an
// everyday sentence, its translation (⟦ ⟧ round the part that translates the word) and one audio
// file: the word, a pause, then the sentence, with `times` saying where each is
// ({start, end, sent_start, sent_end}, the shape of a card voice: cardvoice.js). A word "in the
// learner's cards" is any card with the same word, however it got there (a course, a podcast, typed),
// compared as the app compares words: Arabic without vowel marks and with one alef, ya and ta marbuta.
// But a card written WITH vowel marks (the course's own cards are) is compared with them, so the noun
// عَمَل "work" and the verb عَمِلَ "to work", spelled alike without vowels, stay two words.

import { splitAnswer } from "./review/deck.js";

export const COURSE_BASE = "https://christiangilkey.github.io/tamkeen/course/";
const SITE_HOST = "christiangilkey.github.io";

/** Where course file `name` ("index.json", "ar/course.json", "ar/audio/0001.ogg") is fetched from: the
 * computer asks its own server (app/api/course.py: the repository's copy when running from source,
 * else the published one, kept); the web app, published on the same website, by its own path; the
 * phones from the website. */
export function courseUrl(name, { platform = "", host = "" } = {}) {
  if (platform === "desktop") return `/api/course/${name}`;
  if (host === SITE_HOST) return `/tamkeen/course/${name}`;
  return COURSE_BASE + name;
}

const MARKS = /[ؐ-ًؚ-ٰٟۖ-ۭـ]/g;

/** A word as compared with the learner's cards. */
export function wordKey(text, lang = "") {
  let s = String(text ?? "").normalize("NFC").replace(/[⟦⟧]/g, "").trim();
  if (lang === "ar" || /[؀-ۿ]/.test(s)) {
    s = s.replace(MARKS, "").replace(/[آأإٱ]/g, "ا").replace(/ى/g, "ي").replace(/ة/g, "ه");
  }
  return s.toLowerCase().replace(/\s+/g, " ");
}

/** A word as compared when it is written with vowel marks: the same, but the marks kept. */
export function vowelledKey(text) {
  return String(text ?? "").normalize("NFC").replace(/[⟦⟧ـ]/g, "").trim().replace(/\s+/g, " ");
}
const hasMarks = (text) => /[ً-ْ]/.test(String(text ?? ""));

/** A course's id, which names its folder: "ar", or an Arabic dialect's "ar-lev" (whose `lang` is "ar"). */
export const courseIdOf = (course) => String((course && (course.id || course.lang)) || "");

/** The course's units: [{n, from, to, ready, words: [...]}] (a unit not made yet has no words). A unit with `ns` (a DLI
 *  deck's chapter: dliCourseOf) has exactly those words, in that order; a Frequency unit has the numbers from..to. */
export function unitsOf(course) {
  const words = (course && course.words) || [];
  const byN = new Map(words.map((w) => [w.n, w]));
  return ((course && course.units) || []).map((u) => ({ ...u,
    words: Array.isArray(u.ns) ? u.ns.map((n) => byN.get(n)).filter(Boolean) : words.filter((w) => w.n >= u.from && w.n <= u.to) }));
}

/**
 * A DLI vocabulary deck (dli.js: the index's deck and each chapter's opened word list, dli.chapterWords) as a course
 * Content → Words can show the way it shows the Frequency words (prototype "dli_words"; the owner, 2026-12-01: "I want
 * DLI decks to be setup the exact same way"). A unit is a chapter, with the words it lists (a word met again in a later
 * chapter is in that one too; its sentence is written where it is first met). `lists`: the chapters' word lists in the
 * deck's order (null for one that couldn't be read: it shows as coming soon). Each word keeps where it is written
 * (`ch`, the chapter id, for its card's source and its audio).
 */
export function dliCourseOf(deck, lists, lang) {
  const written = new Map();
  deck.chapters.forEach((ch, i) => {
    for (const w of ((lists[i] && lists[i].words) || [])) {
      if (w.also || written.has(w.n)) continue;
      written.set(w.n, { n: w.n, word: w.text, meaning: w.meaning, sentence: w.sentence, translation: w.translation, note: w.notes, ch: ch.id });
    }
  });
  const units = deck.chapters.map((ch, i) => {
    const ns = ((lists[i] && lists[i].words) || []).map((w) => w.n).filter((n) => written.has(n));
    return { n: i + 1, id: ch.id, title: ch.title, ns: [...new Set(ns)], ready: ns.length > 0 };
  });
  const words = [...written.values()].sort((a, b) => a.n - b.n);
  // (its id without dashes, "dli_ar_icpt": a course id with a dash is an Arabic dialect's, "ar-lev")
  return { id: dliCourseId(deck), lang, title: deck.title, short: deck.short, kind: "dli", words, units, planned: Math.max(1, words.length) };
}
/** The id a DLI deck has as a course (its Known ticks are kept under it): "ar-icpt" → "dli_ar_icpt". */
export function dliCourseId(deck) {
  return `dli_${String((deck && deck.id) || "").replace(/-/g, "_")}`;
}

/**
 * How far the learner has got: which of the course's words are among their cards (`cards`: the vocab
 * list), per unit and in all. {have: Set of word numbers, total: words made so far, planned, units:
 * [{n, from, to, ready, count, have}], next: the first unit made and not finished (or null)}.
 */
export function progress(course, cards) {
  const lang = (course && course.lang) || "";
  const plain = new Set(), vowelled = new Set();
  for (const v of cards || []) {
    if (v.deleted) continue;
    if (lang === "ar" && hasMarks(v.text)) vowelled.add(vowelledKey(v.text));
    else plain.add(wordKey(v.text, lang));
  }
  const have = new Set();
  for (const w of (course && course.words) || []) {
    if (vowelled.has(vowelledKey(w.word)) || plain.has(wordKey(w.word, lang))) have.add(w.n);
  }
  const units = unitsOf(course).map((u) => ({ n: u.n, from: u.from, to: u.to, ready: !!u.ready && u.words.length > 0,
    count: u.words.length, have: u.words.filter((w) => have.has(w.n)).length }));
  const next = units.find((u) => u.ready && u.have < u.count) || null;
  return { have, total: ((course && course.words) || []).length, planned: (course && course.planned) || 1000, units, next };
}

/** A course's titles, the one it has now first. The courses were "<Language> basics" until 2026-11-29 (the owner:
 * "Spanish basics" becomes "Spanish words", and every language to match); cards and folders made before keep the old
 * title ("Spanish basics · word 12", the "Spanish basics" folder), so both count as this course's. */
export function courseTitles(course) {
  const now = String((course && course.title) || "");
  return / words$/.test(now) ? [now, now.replace(/ words$/, " basics")] : [now];
}

/** The card a course word becomes (POST /vocab/batch). Its audio is added after it (saveVoice). Its meaning is the
 * course's without what names the word or its forms ("(despedirse) to say goodbye" is "to say goodbye": the owner,
 * 2026-12-12; review/deck.js splitAnswer); what was taken out goes to its notes ("despedirse"), so nothing is lost. */
export function cardOf(word, course, folder = "") {
  const clean = (s, n) => String(s ?? "").trim().slice(0, n);
  const { meaning, removed } = splitAnswer(clean(word.meaning, 500), word.word);
  const taken = removed.map((r) => r.replace(/^[(\[（]\s*|\s*[)\]）]$/gu, "").trim()).filter(Boolean).join(" · ");
  return {
    text: clean(word.word, 200),
    meaning,
    sentence: clean(word.sentence, 1000),
    translation: clean(word.translation, 1000),
    // (a dialect word's note on the Standard word that looks the same; then what came out of the meaning)
    notes: clean([clean(word.note, 2000), taken].filter(Boolean).join("\n"), 2000),
    folders: folder ? [folder] : [],
    source: clean(`${course.title} · word ${word.n}`, 200),
  };
}

/**
 * Cards added from this course before its sentences said where their word is (⟦ ⟧, v0.38): the sentence
 * each should now have. A card counts when it came from this course (its source, "Arabic basics · word 13")
 * and its sentence is still exactly the course's, marks aside; one the learner changed is left alone.
 * [{id, sentence, sentence_if}] for PATCH /vocab/{id}.
 */
export function markUpdates(course, cards) {
  const byN = new Map(((course && course.words) || []).map((w) => [w.n, w]));
  const prefixes = courseTitles(course).map((t) => `${t} · word `); // (the old title too: courseTitles)
  const out = [];
  for (const c of cards || []) {
    const src = String(c.episode_title || c.source || "");
    const prefix = prefixes.find((p) => src.startsWith(p));
    if (!course || !prefix || c.deleted) continue;
    const w = byN.get(Number(src.slice(prefix.length)));
    const have = String(c.sentence || "");
    if (!w || !/[⟦⟧]/u.test(w.sentence) || have === w.sentence || /[⟦⟧]/u.test(have)) continue;
    if (have.trim() === String(w.sentence).replace(/[⟦⟧]/gu, "").trim()) out.push({ id: c.id, sentence: w.sentence, sentence_if: have });
  }
  return out;
}

/** The translation as HTML: the part that translates the word in bold. `esc` escapes text. */
export function markedHtml(translation, esc) {
  return esc(String(translation || "")).replace(/⟦([^⟦⟧]*)⟧/g, "<b>$1</b>");
}

// ---------------------------------------------------------------- Arabic dialects

/**
 * The kinds of Arabic the Library's Courses teach: Standard Arabic (MSA), then the dialects, which build
 * on it (none of a dialect's basics words is an MSA word: tools/course/dialect/overlap.mjs). A dialect's
 * basics course is "ar-<id>" (docs/course/ar-lev), its grammar course "<from>-ar-<id>" ("en-ar-lev").
 */
export const ARABIC_VARIETIES = [
  { id: "", name: "Standard Arabic (MSA)" },
  { id: "lev", name: "Levantine" },
  { id: "egy", name: "Egyptian" },
  { id: "glf", name: "Gulf" },
  { id: "mor", name: "Moroccan" },
  { id: "irq", name: "Iraqi" },
];
export const VARIETY_KEY = "courseVariety:ar"; // (localStorage: the kind of Arabic chosen last on this device)

/** A basics course's id: the language ("ar"), or the language and a dialect ("ar-lev"). */
export const basicsId = (lang, dialect = "") => (dialect ? `${lang}-${dialect}` : lang);

/**
 * The kinds of Arabic the picker offers: MSA, then each dialect that has a basics course (`courses`: the
 * basics index, docs/course/index.json) or a grammar course (`grammar`: docs/grammar/index.json) published.
 * [] when the learner isn't learning Arabic, or no dialect has a course yet: then there is no picker.
 */
export function varietiesOffered(lang, courses, grammar) {
  if (lang !== "ar") return [];
  const basics = (courses && courses.courses) || {};
  const lessons = Object.keys((grammar && grammar.courses) || {});
  const has = (d) => !!basics[basicsId(lang, d)] || lessons.some((id) => id.endsWith(`-${lang}-${d}`));
  const out = ARABIC_VARIETIES.filter((v) => !v.id || has(v.id));
  return out.length > 1 ? out : [];
}

/** The kind of Arabic shown: the one chosen before (`remembered`) while it is still offered, else MSA (""), or the
 * first dialect when MSA isn't offered (a DLI student's Basics: dialectsOnly). */
export function varietyChoice(offered, remembered) {
  const list = offered || [];
  if (list.some((v) => v.id && v.id === remembered)) return remembered;
  return list.length && !list.some((v) => !v.id) ? list[0].id : "";
}

/**
 * A DLI student's Basics (prototype "dli_basics"; the owner, 2026-11-27: "if a student is a dli student it should get
 * rid of courses except for the dialects in arabic"): their DLI course already teaches the standard language, so Basics
 * keeps only the Arabic dialects (Levantine, Egyptian…). `offered` is varietiesOffered's list; [] when no dialect is
 * published, and then Basics has nothing for them.
 */
export function dialectsOnly(offered) {
  return (offered || []).filter((v) => v.id);
}

/**
 * Which of the Library's Basics tabs opens ("basics", the Frequency words, or "grammar"; "" when the language has
 * neither). `basics` / `grammar`: whether the language has that course. A link that asks for one (`asked`,
 * #/library?tab=basics) comes first, then the tab the learner chose earlier in this visit (`chosen`), then the
 * Frequency words (the owner, 2026-11-27: "Words should come before the grammar lessons… it should still be selected
 * first"), or Grammar when there is no word list. (DLI material was a third tab here until
 * 2026-11-27; it is the Library's own DLI entry now, and pages/library.js sends ?tab=dli there.)
 */
export function courseTabChoice({ basics = false, grammar = false, asked = "", chosen = "" } = {}) {
  const can = { basics: !!basics, grammar: !!grammar };
  for (const tab of [asked, chosen]) if (Object.prototype.hasOwnProperty.call(can, tab) && can[tab]) return tab;
  return can.basics ? "basics" : can.grammar ? "grammar" : "";
}

/**
 * How far the learner is through a course's words, for the Wellspring Glyph (the Frequency words of the language
 * being learned, up to 3,000) and for an Arabic dialect's mini glyph (that dialect course's words; dialect words
 * never count toward the Glyph's 3,000: the owner, 2026-11-27). The same matching as progress(): a word counts when
 * any card has it, however it got there. {total, inCards, known}: `total` the course's words written so far, `inCards`
 * how many are in the learner's cards, `known` how many of those have a card `isKnown(card)` says is known (the game
 * passes its own rule: rules.js knownWords, the review box). Cards deleted don't count.
 */
export function courseCount(course, cards, isKnown = () => false) {
  const lang = (course && course.lang) || "";
  const plain = new Map(), vowelled = new Map();
  const put = (map, key, v) => { const was = map.get(key); map.set(key, !!(was || isKnown(v))); };
  for (const v of cards || []) {
    if (!v || v.deleted) continue;
    if (lang === "ar" && hasMarks(v.text)) put(vowelled, vowelledKey(v.text), v);
    else put(plain, wordKey(v.text, lang), v);
  }
  let inCards = 0, known = 0;
  const words = (course && course.words) || [];
  for (const w of words) {
    const vk = vowelledKey(w.word), pk = wordKey(w.word, lang);
    if (!vowelled.has(vk) && !plain.has(pk)) continue;
    inCards++;
    if (vowelled.get(vk) || plain.get(pk)) known++;
  }
  return { total: words.length, inCards, known };
}
