// Reading checks (prototype reading_checks; the owner, 2026-12-17): can the learner still RECOGNISE a word they know
// when it turns up inside a real sentence? Students said they could now say their words but didn't know them on sight
// in running text: in Arabic above all, a word in a sentence has no vowel marks, has little words stuck to it (و ب ال,
// the pronoun endings) and is conjugated, so it doesn't look like its card.
//
// Now and then the reviewer slips in a "reading check": a card in swapped colours with a sentence in which the word is
// underlined (always: "that way they know which word they need to know"). The learner says what it means and turns
// it. The answer goes into a small reading score of its own and NEVER into the card's schedule (FSRS is left alone).
//
// Which words, in this order:
//   1. words that need reading practice (missed NEED_RUN times in a row; cleared after CLEAR_RUN right in a row);
//   2. words the learner tapped in the player, a reader, a book or a class item while already having a card for them
//      (they didn't know it there), the oldest tap first;
//   3. words remembered for a long time (a wait of LONG_KNOWN_DAYS days or more), the longest unchecked first;
//   4. every other word they know (remembered last time, first answered before today), the longest wait first: a learner
//      whose cards are all young gets their share too (Chris, 2026-12-29: "I haven't gotten the 30%" in an entire run).
// The sentence, in this order: where they met the word (the line they tapped it in, kept from the first tap), the
// card's own sentence, then a real one found on this device or one the learner's AI writes (both ahead of time and kept:
// sentencehunt.js, readcheckview.js).
//
// How often: the reviewer's settings, Off / A few (one after every 15 cards) / More (one after every 6); A few unless
// changed. (Prototype reading_share: a percentage the learner chooses instead; reading_schedule: a memory record of
// reading's own. Both: review/readsched.js.) "Reading practice" on Vocab runs a round of just the words that need it, about two minutes.
//
// Kept on this device (localStorage), like the speed streak's record. Pure apart from that store; tested in
// tests/js/readcheck.test.mjs.

import { litParts, cardSentence, stripMarks } from "../cardtext.js";
import { uidOf } from "./deck.js";

export const STORE_KEY = "tamkeenReadingChecks";
export const LEVEL_KEY = "reviewReadingChecks";
/** Cards between two checks for each setting (0: none). */
export const LEVELS = { off: 0, few: 15, more: 6 };
export const DEFAULT_LEVEL = "few";
export const NEED_RUN = 2;          // missed this many times in a row: "needs reading practice"
export const CLEAR_RUN = 2;         // right this many times in a row: the mark goes
export const LONG_KNOWN_DAYS = 21;  // a card waiting this long is "known for a long time"
export const RECHECK_DAYS = 14;     // a long-known word is checked again after this many days at the soonest
export const MAX_WORDS = 2000;      // words kept in the store (the least recently touched go first)
export const SIDE_WORDS = 12;       // a tapped word's sentence: at most this many words on each side
export const PRACTICE_MS = 120000;  // "Reading practice": about two minutes
export const PRACTICE_MAX = 15;     // ...and at most this many cards
const DAY_MS = 86400000;

const UNSPACED = new Set(["ja", "zh", "th"]);
const ARABIC_SCRIPT = new Set(["ar", "fa", "ur"]);
const MARKS = /[\u0610-\u061a\u064b-\u065f\u0670\u06d6-\u06ed\u0640]/g;  // Arabic vowel marks and the stretching line
const END = /[.!?؟…。！？।॥]["'»”’)\]]*$/u;  // a word that ends a sentence

/** The setting as it is kept: "off", "few" or "more" (anything else: the default). */
export const level = (raw) => (Object.prototype.hasOwnProperty.call(LEVELS, raw) ? raw : DEFAULT_LEVEL);
/** Cards answered between two checks at `raw`'s setting; 0 when they are off. */
export const every = (raw) => LEVELS[level(raw)];
/** Is a check due after `answered` real answers since the last one? */
export const checkDue = (answered, raw) => every(raw) > 0 && answered >= every(raw);

/** Text as it is read in running text: in Arabic, Persian and Urdu without vowel marks. */
export const bare = (text, lang) => (ARABIC_SCRIPT.has(lang) ? String(text || "").replace(MARKS, "") : String(text || ""));

// ---------- the store ----------
/** {words: {uid: rec}}. rec: s (sentence with ⟦ ⟧ round the word), src ("tap", "ai", or "found": sentencehunt.js), tap (time of a tap not yet
 * checked), taps, n (checks), ok (right), run (right in a row, or minus missed in a row), need, at (last check),
 * touched (last change), r (its reading record, prototype reading_schedule: every answer, readsched.js). */
export const emptyStore = () => ({ words: {} });

/** A store read back from text, anything malformed dropped. */
export function readStore(raw) {
  let data = null;
  try { data = typeof raw === "string" ? JSON.parse(raw) : raw; } catch { data = null; }
  const out = emptyStore();
  const words = data && typeof data === "object" && data.words && typeof data.words === "object" ? data.words : {};
  for (const [uid, r] of Object.entries(words)) {
    if (!r || typeof r !== "object") continue;
    const num = (x) => (Number.isFinite(x) ? x : 0);
    const rec = { taps: num(r.taps), n: num(r.n), ok: num(r.ok), run: num(r.run), need: r.need === true, at: num(r.at), touched: num(r.touched) };
    if (typeof r.s === "string" && r.s && r.s.length <= 600) { rec.s = r.s; rec.src = ["ai", "found"].includes(r.src) ? r.src : "tap"; }
    if (Number.isFinite(r.tap) && r.tap > 0) rec.tap = r.tap;
    if (typeof r.tr === "string" && r.tr.length <= 600) rec.tr = r.tr;
    const answers = (Array.isArray(r.r) ? r.r : []).filter((e) => Array.isArray(e) && e.length === 3 && e.every(Number.isFinite));
    if (answers.length) rec.r = answers;
    out.words[uid] = rec;
  }
  return out;
}

/** The store cut to MAX_WORDS, the least recently touched dropped (never one that needs practice, or has a reading
 * record, while there is room). */
export function trimStore(store, max = MAX_WORDS) {
  const ids = Object.keys(store.words);
  if (ids.length <= max) return store;
  const has = (id) => (store.words[id].r ? 1 : 0);
  ids.sort((a, b) => (store.words[a].need - store.words[b].need) || (has(a) - has(b)) || (store.words[a].touched - store.words[b].touched));
  for (const id of ids.slice(0, ids.length - max)) delete store.words[id];
  return store;
}

const recOf = (store, uid) => store.words[uid] || (store.words[uid] = { taps: 0, n: 0, ok: 0, run: 0, need: false, at: 0, touched: 0 });

/**
 * The learner tapped (looked up) word `uid`, already one of their cards, in `sentence` (⟦ ⟧ round the word, as
 * tapSentence makes it): it is to be checked. The first sentence it was met in is kept (an AI one gives way to it).
 */
export function noteTap(store, uid, sentence, now = Date.now()) {
  const rec = recOf(store, String(uid));
  rec.taps++;
  rec.tap = now;
  rec.touched = now;
  if (sentence && (!rec.s || rec.src !== "tap")) { rec.s = String(sentence).slice(0, 600); rec.src = "tap"; delete rec.tr; }
  return store;
}

/** An AI sentence for `uid` (⟦ ⟧ round the word, `translation` may be ""), kept unless a real one is there. */
export function noteAiSentence(store, uid, sentence, translation = "", now = Date.now()) {
  const rec = recOf(store, String(uid));
  if (rec.s && rec.src === "tap") return store;
  rec.s = String(sentence).slice(0, 600);
  rec.src = "ai";
  rec.tr = String(translation || "").slice(0, 600);
  rec.touched = now;
  return store;
}

/** A real sentence found on this device for a word that has none (sentencehunt.js); one it has already stays. */
export function noteFound(store, uid, sentence, translation = "", now = Date.now()) {
  const rec = recOf(store, String(uid));
  if (rec.s) return store;
  rec.s = String(sentence).slice(0, 600);
  rec.src = "found";
  rec.tr = String(translation || "").slice(0, 600);
  rec.touched = now;
  return store;
}

/** A reading check of `uid` answered: right or missed. Only its reading score changes. */
export function noteAnswer(store, uid, right, now = Date.now()) {
  const rec = recOf(store, String(uid));
  rec.n++;
  if (right) rec.ok++;
  rec.run = right ? Math.max(0, rec.run) + 1 : Math.min(0, rec.run) - 1;
  if (rec.run <= -NEED_RUN) rec.need = true;
  else if (rec.run >= CLEAR_RUN) rec.need = false;
  rec.at = now;
  rec.touched = now;
  delete rec.tap;  // (a tap waiting to be checked has been)
  return store;
}

/** Does word `uid` need reading practice? */
export const needsPractice = (store, uid) => Boolean(store && store.words[String(uid)] && store.words[String(uid)].need);

// ---------- sentences ----------
/**
 * The sentence round words i..j of a text (`tokens`, its words in order, as the player and readers cut them), with
 * ⟦ ⟧ round those words: from the word after the last sentence end before them to the next sentence end, at most
 * SIDE_WORDS words on each side ("…" where it was cut). "" when there is nothing.
 */
export function tapSentence(tokens, i, j = i, lang = "") {
  const words = (tokens || []).map((x) => String(x ?? "").trim());
  if (!(i >= 0 && j >= i && j < words.length) || !words.slice(i, j + 1).join("")) return "";
  let a = i, b = j;
  while (a > 0 && i - a < SIDE_WORDS && !END.test(words[a - 1])) a--;
  while (b < words.length - 1 && b - j < SIDE_WORDS && !END.test(words[b])) b++;
  const glue = UNSPACED.has(lang) ? "" : " ";
  const part = (x, y) => words.slice(x, y).filter(Boolean).join(glue);
  // The word without the punctuation stuck to it inside the marks ("كتابه،" lights كتابه).
  const hit = part(i, j + 1);
  const m = hit.match(/^([^\p{L}\p{N}]*)(.*?)([^\p{L}\p{N}\p{M}]*)$/u);
  const [lead, core, tail] = m && m[2] ? [m[1], m[2], m[3]] : ["", hit, ""];
  const before = part(a, i), after = part(j + 1, b + 1);
  const cutBefore = a > 0 && !END.test(words[a - 1]), cutAfter = b < words.length - 1 && !END.test(words[b]);
  return [(cutBefore ? "…" : "") + before, `${lead}⟦${core}⟧${tail}`, after + (cutAfter ? "…" : "")]
    .filter(Boolean).join(glue);
}

/**
 * What a check of card `v` shows: {text, marks: [[from, to)], translation, src} with the word lit, or null when
 * there is no sentence with the word found in it. Where they met it (`rec.s`) first, then the card's own sentence.
 */
export function sentenceFor(v, rec) {
  if (rec && rec.s) {
    const p = litParts(rec.s, v.text);
    if (p.marks.length) return { text: p.text, marks: p.marks, translation: rec.src !== "tap" ? rec.tr || "" : "", src: rec.src };
  }
  const own = String((v && v.sentence) || "");
  if (stripMarks(own).trim()) {
    const p = litParts(cardSentence(own, v.text), v.text);
    if (p.marks.length) return { text: p.text.replace(/^⟦⟧/u, ""), marks: p.marks, translation: stripMarks(v.translation || ""), src: "card" };
  }
  return null;
}

// ---------- which word ----------
const longKnown = (c) => Boolean(c && c.known && !c.learning && c.ivl >= LONG_KNOWN_DAYS);
/** Known, though not for long: never a word still being learned, nor one first seen today. */
const youngKnown = (c, today) => Boolean(c && c.known && !c.learning && !(c.first >= today));

/**
 * The words that could be checked now, best first: [{word, reason}] with reason "need", "tap", "known" or "young". `words`:
 * the cards to choose from; `cards`: their memory states (deck.js states); `skip`: uids not to take (checked this
 * session). Only words with a sentence (sentenceFor) unless `withoutSentence` (the AI is asked for one ahead).
 * `plan` (prototype reading_schedule: readsched.js readingPlan): words with a reading record come first, reason "due",
 * the most overdue for reading first, and only when they are due, or were looked up again since; the rest as above.
 * `today`: the learner's day (readsched.js readingDay); without it the last group, "young", is left out.
 */
export function candidates({ words, cards, store, now = Date.now(), skip = new Set(), withoutSentence = false, plan = null, today = null }) {
  const due = [], need = [], tap = [], known = [], young = [];
  for (const v of words || []) {
    if (!v || v.deleted || !String(v.text || "").trim()) continue;
    const uid = uidOf(v);
    if (skip.has(uid)) continue;
    const rec = store.words[uid];
    const reading = plan ? plan(rec) : null;
    if (reading && !reading.due && !rec.tap) continue;
    if (!withoutSentence && !sentenceFor(v, rec)) continue;
    const c = cards && cards.get ? cards.get(uid) : null;
    if (reading && reading.due) due.push({ word: v, reason: "due", key: reading.at, s: rec.at });
    else if (reading) { if (c && c.known) tap.push({ word: v, reason: "tap", key: rec.tap }); }
    else if (rec && rec.need) need.push({ word: v, reason: "need", key: rec.at });
    else if (rec && rec.tap && c && c.known) tap.push({ word: v, reason: "tap", key: rec.tap });
    else if (rec && now - rec.at < RECHECK_DAYS * DAY_MS) continue; // (checked lately: it rests)
    else if (longKnown(c)) known.push({ word: v, reason: "known", key: rec ? rec.at : 0, s: c.ivl });
    else if (today !== null && youngKnown(c, today)) young.push({ word: v, reason: "young", key: rec ? rec.at : 0, s: c.ivl });
  }
  due.sort((a, b) => (a.key - b.key) || (a.s - b.s));
  need.sort((a, b) => a.key - b.key);
  tap.sort((a, b) => a.key - b.key);
  known.sort((a, b) => (a.key - b.key) || (b.s - a.s));
  young.sort((a, b) => (b.s - a.s) || (a.key - b.key));
  return [...due, ...need, ...tap, ...known, ...young].map(({ word, reason }) => ({ word, reason }));
}

/** The next word to check, or null. */
export function pickCheck(opts) {
  // (its sentence looked for one word at a time, best first: finding it for thousands would hold a fight up)
  return candidates({ ...opts, withoutSentence: true }).find(({ word }) => opts.withoutSentence || sentenceFor(word, opts.store.words[uidOf(word)])) || null;
}

/** "Reading practice": the words that need it (with a sentence), the most missed first, at most PRACTICE_MAX. */
export function practiceWords(words, store) {
  return (words || [])
    .filter((v) => v && !v.deleted && needsPractice(store, uidOf(v)) && sentenceFor(v, store.words[uidOf(v)]))
    .sort((a, b) => store.words[uidOf(a)].run - store.words[uidOf(b)].run || store.words[uidOf(a)].at - store.words[uidOf(b)].at)
    .slice(0, PRACTICE_MAX);
}

// ---------- kept on this device ----------
export function loadStore() {
  try { return readStore(localStorage.getItem(STORE_KEY)); } catch { return emptyStore(); }
}
export function saveStore(store) {
  try { localStorage.setItem(STORE_KEY, JSON.stringify(trimStore(store))); } catch { /* storage unavailable */ }
}
/** The reviewer's setting on this device. */
export function readingLevel() {
  try { const v = localStorage.getItem(LEVEL_KEY); return level(v === null ? DEFAULT_LEVEL : JSON.parse(v)); } catch { return DEFAULT_LEVEL; }
}
/** The same as the learner set it themselves, or null when they never did. */
export function chosenLevel() {
  try { const v = JSON.parse(localStorage.getItem(LEVEL_KEY)); return level(v) === v ? v : null; } catch { return null; }
}
export function setReadingLevel(raw) {
  try { localStorage.setItem(LEVEL_KEY, JSON.stringify(level(raw))); } catch { /* storage unavailable */ }
}
