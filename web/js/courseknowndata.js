// The rules of "Known" in Basics (prototype "course_known"; the screens: components/courseknown.js), with no page code,
// so the tests run them without a browser: the check before a whole unit is marked known, and how a course word is
// read as a dictionary word.

import { wordRanges } from "./languages.js";
import { lexemesFor, needsDictionaries } from "./lexicon/words.js";

export const QUIZ_SIZE = 20;      // the most words a unit's check asks
export const PASS_SHARE = 0.8;    // the share it needs right to mark the whole unit known
export const QUIZ_SECONDS = 8;    // to pick each meaning, as a spot check (game/spotcheck.js CHECK_SECONDS)

/**
 * Each course word's dictionary words (lexemes: {key, lemma, pos, root}), the word read ON ITS OWN, never as running
 * text: Arabic weighs a word by the one before it, so read as one long list word 172 حَدَثَ ("to happen") came out the
 * noun حَدَث ("event") beside 171 while its Known button had marked the verb, and a tap never showed (the owner,
 * 2026-11-30: "Clicking not known doesn't change it to known for me"; 222 of the 3,000 Standard Arabic words and a
 * quarter of the dialects' did that). Marking, unmarking, the list and a whole unit's box all read words here, so
 * they always agree. A dialect course (`dialect`: course.json's "egy", "lev", "glf") reads its words in that dialect
 * when its dictionary is loaded (Egyptian مِين is "who", not ميناء "port"), as a text in that dialect reads them;
 * otherwise as a word alone always was (Standard, Iraqi, Moroccan: what earlier taps marked). One array per word,
 * in order (empty: nothing to mark), or null when the language needs dictionaries and none are loaded.
 */
export function courseLexemes(words, lang, dicts = null, dialect = null) {
  if (needsDictionaries(lang) && !(dicts && dicts.length)) return null;
  const opts = readsDialect(dicts, dialect) ? { dialect } : {};
  return (words || []).map((w) => {
    const tokens = tokensOf(w, lang);
    return tokens.length ? (lexemesFor(tokens, lang, dicts, opts) || []).filter((l) => l && l.key) : [];
  });
}
const readsDialect = (dicts, dialect) => !!dialect && (dicts || []).some((d) => d && d.name === dialect);
const tokensOf = (w, lang) => {
  const s = String((w && w.word) ?? "");
  return wordRanges(s, lang).map(([a, b]) => s.slice(a, b));
};

/**
 * What earlier versions (to v0.82.0) marked a word as, where that differs from courseLexemes: a Map of word number to
 * lists of keys. Only Arabic reads a word differently by its neighbours, so only Arabic has any. A word tapped Known
 * was read alone with no dialect; a whole unit marked with its box was read as one text, its 50 words in a row (the
 * owner's unit 2, 2026-11-30: 56 عَمَل, 57 عَمِلَ, 89 عَلِمَ and 92 أَمْر are each another word that way). Those marks still
 * count, so nothing marked before turns Not known with this fix; unmarking a word clears them as well. `words`: ALL
 * the course's words (a unit's neighbours are needed); `size`: a unit's (course.json "unit"); `now`: courseLexemes of
 * `words`, when it is to hand (it is the slow part, so it is read once).
 */
export function pastReadings(...of) { return finish(pastSteps(...of)); }
const finish = (it) => { let r = it.next(); while (!r.done) r = it.next(); return r.value; };
/** courseLexemes of a whole course and its pastReadings, {lex, past}, a word or a unit a step: the 3,000 Arabic words in
 * one go stood a phone still for two seconds and more some seconds after every start (measured 2026-12-29). */
export function* readingSteps(words, lang, dicts = null, dialect = null, size = 50) {
  const lex = courseLexemes([], lang, dicts, dialect);
  if (!lex) return { lex: null, past: new Map() };
  for (const w of words || []) { lex.push(courseLexemes([w], lang, dicts, dialect)[0]); yield; }
  return { lex, past: yield* pastSteps(words, lang, dicts, dialect, size, lex) };
}
/** Runs them with the page going on in between, at most `step` ms in a row. */
export async function inTurns(it, { step = 8, rest = () => new Promise((ok) => setTimeout(ok, 0)), clock = () => performance.now() } = {}) {
  for (let from = clock(); ;) {
    const r = it.next(); if (r.done) return r.value;
    if (clock() - from >= step) { await rest(); from = clock(); }
  }
}
function* pastSteps(words, lang, dicts = null, dialect = null, size = 50, now = null) {
  const out = new Map();
  if (!needsDictionaries(lang) || !(dicts && dicts.length)) return out;
  now = now || courseLexemes(words, lang, dicts, dialect);
  const keys = (ls) => ls.filter((l) => l && l.key).map((l) => l.key);
  const add = (w, i, ks) => {
    if (!ks.length || ks.join(" ") === keys(now[i]).join(" ")) return;
    const have = out.get(w.n) || [];
    if (!have.some((h) => h.join(" ") === ks.join(" "))) out.set(w.n, [...have, ks]);
  };
  if (readsDialect(dicts, dialect)) { // (otherwise a word alone is read as today)
    for (const [i, w] of words.entries()) { add(w, i, keys(courseLexemes([w], lang, dicts, null)[0])); yield; }
  }
  const units = new Map();
  words.forEach((w, i) => { const u = Math.floor((Number(w.n) - 1) / (size || 50)); units.set(u, [...(units.get(u) || []), i]); });
  for (const at of units.values()) {
    const toks = at.map((i) => tokensOf(words[i], lang));
    const read = lexemesFor(toks.flat(), lang, dicts) || [];
    let p = 0;
    at.forEach((i, j) => { add(words[i], i, keys(read.slice(p, p + toks[j].length))); p += toks[j].length; });
    yield;
  }
  return out;
}

/**
 * Known, by row: a word of a course is known when ITS mark is in the seen list, `course|<course>|<number>` (the same
 * synced list as the dictionary words: it travels between devices with them, and a key no text has never colours a
 * word). The owner, by the main chat, 2026-11-30: "Tapping one word must never flip another." A dictionary word can
 * stand for two course words: some are the same word (56 عَمَل "work", 57 عَمِلَ "to work"), but the analyzer leaves out
 * the vowels, so others are not (5 كَانَ "to be" and 2207 تَكَوَّنَ "to consist of"; 4 عَلَى "on" and 1848 فِعْلِيّ "actual"):
 * 300 of the 3,000 Arabic words share one. So the list reads only the rows' own marks. A tap still marks the word's
 * dictionary words too, so it is drawn as met (white) in every text, as before.
 */
export const rowKey = (id, n) => `course|${id}|${n}`;
/** Set once a course's earlier marks have been turned into row marks (migrate). */
export const doneKey = (id) => `course|${id}|known-v2`;

/** The rows of `words` whose own mark is in `seen`: a Set of their numbers. */
export function knownRows(words, seen, id) {
  return new Set((words || []).filter((w) => seen.has(rowKey(id, w.n))).map((w) => w.n));
}

/** What a tap on Known saves for `words`: each row's mark, and its dictionary words (`lex`: courseLexemes of `words`;
 * null when they can't be read here) so texts show them as met. Items for markLexemes. */
export function markItems(words, lex, id) {
  const rows = (words || []).map((w) => ({ key: rowKey(id, w.n), lemma: String(w.n), pos: "course", root: "" }));
  return [...rows, ...new Map((lex || []).flat().map((l) => [l.key, l])).values()];
}

/** What a tap on Not known clears for `words`: each row's mark, and its dictionary words (today's and what an earlier
 * version marked: `past`) unless another row of the course that is still known has them (`all`, `lexAll`: the whole
 * course and its courseLexemes; `seen`: the list now). Keys for forgetLexemes. */
export function forgetKeys(words, all, lexAll, past, seen, id) {
  const off = new Set((words || []).map((w) => w.n));
  const keep = new Set();
  (all || []).forEach((w, i) => {
    if (!off.has(w.n) && seen.has(rowKey(id, w.n))) for (const l of (lexAll && lexAll[i]) || []) keep.add(l.key);
  });
  const out = new Set([...off].map((n) => rowKey(id, n)));
  (all || []).forEach((w, i) => {
    if (!off.has(w.n)) return;
    for (const k of [...((lexAll && lexAll[i]) || []).map((l) => l.key), ...((past && past.get(w.n)) || []).flat()]) {
      if (!keep.has(k)) out.add(k);
    }
  });
  return [...out];
}

/** Which words earlier versions showed as known (to v0.82.0 and 457438252: by their dictionary words, `lex` as
 * courseLexemes reads them or `past` as an earlier version marked them); once, these get row marks (migrate), so
 * nothing marked before turns Not known. A Set of their numbers. */
export function knownIn(words, lex, seen, past = null) {
  const out = new Set();
  const all = (ks) => ks.length > 0 && ks.every((k) => seen.has(k));
  (words || []).forEach((w, i) => {
    if (all(((lex && lex[i]) || []).map((l) => l.key)) || ((past && past.get(w.n)) || []).some(all)) out.add(w.n);
  });
  return out;
}

/** Which words the conversion gives a row mark now: shown as known by earlier versions (`old`, knownIn), with no row mark
 * yet (`rows`, knownRows), and whose row mark was never taken off (`removed`: tombstoned row keys). A Set of numbers.
 * It runs every time (not once: a synced "done" written before the old marks had arrived stopped it everywhere). */
export function toConvert(old, rows, removed, id) {
  return new Set([...(old || [])].filter((n) => !(rows && rows.has(n)) && !(removed && removed.has(rowKey(id, n)))));
}

/** Shuffled copy (`rand`: for the tests). */
function shuffled(list, rand) {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [out[i], out[j]] = [out[j], out[i]]; }
  return out;
}
const same = (a, b) => String(a).trim().toLowerCase() === String(b).trim().toLowerCase();

/**
 * A unit's check: up to QUIZ_SIZE of its words not known yet (`known`: their numbers), in a random order, each with its
 * meaning and three others from the course (`pool`: its words), all different. [{w, options, answer}]; words without
 * a meaning, or without three other meanings to set beside it, are left out.
 */
export function quizFor(unitWords, known, pool, rand = Math.random) {
  const meanings = [];
  for (const w of pool || []) { const m = String(w.meaning || "").trim(); if (m && !meanings.some((x) => same(x, m))) meanings.push(m); }
  const out = [];
  for (const w of shuffled((unitWords || []).filter((x) => !known.has(x.n)), rand)) {
    if (out.length >= QUIZ_SIZE) break;
    const own = String(w.meaning || "").trim();
    if (!own) continue;
    const others = shuffled(meanings.filter((m) => !same(m, own)), rand).slice(0, 3);
    if (others.length < 3) continue;
    const answer = Math.floor(rand() * 4);
    const options = [...others];
    options.splice(answer, 0, own);
    out.push({ w, options, answer });
  }
  return out;
}

/** Enough right to mark the unit known: PASS_SHARE of the questions at least. */
export const passed = (right, total) => total > 0 && right / total >= PASS_SHARE - 1e-9;
/** How many right PASS_SHARE of `total` is. */
export const needed = (total) => Math.ceil(total * PASS_SHARE - 1e-9);

