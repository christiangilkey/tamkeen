// What the reviewer asks and in which order. Pure functions (no screen, no storage), shared with
// the phone and tested in tests/js/review.test.mjs. The memory model itself is fsrs.js.

import { RETENTION, nextWait, recall, replay } from "./fsrs.js";
import { cardTranslation } from "../cardtext.js";

export const NEW_CHOICES = [0, 5, 10, 20, 50];
export const NEW_PER_DAY = 20;   // new words a day unless the learner chooses otherwise
export const NEW_MAX = 500;      // the most new words a day that can be typed in (review/customchip.js)
/** A new-words-a-day setting as it may be kept: a whole number 0 … NEW_MAX (a chip's, or one typed in), else null. */
export const cleanNewPerDay = (n) => (Number.isInteger(n) && n >= 0 && n <= NEW_MAX ? n : null);
export const REQUEUE_GAP = 4;    // a missed word comes back after about this many other cards

const MARKED = /^[^⟦⟧]*(?:⟦[^⟦⟧]+⟧[^⟦⟧]*)+$/u;
const clean = (s) => String(s || "").trim();
export const uidOf = (v) => String(v.uid || v.id);

// ----- keeping the answer off the front -----
// A saved meaning is whatever the AI (or the learner) wrote, and it sometimes names the word
// itself: "to raise your voice (Egyptian dialect: 'تعلّي' = to make a fuss)". Shown as it is, the
// front of the card would give the answer away, so the front is cleaned of it first.

// Scripts a word being learned may be written in. (A word in Latin letters is told apart from an
// explanation in Latin letters only by being the same word, so it is treated more carefully.)
const SCRIPTS = ["Arabic", "Han", "Hiragana", "Katakana", "Cyrillic", "Hebrew", "Greek", "Hangul", "Thai", "Devanagari"];
const JAPANESE = ["Han", "Hiragana", "Katakana"];
const QUOTES = `"'‘’“”«»「」『』`;

/** What gives `word` away inside other text: for a word in its own script, any run of that
 * script (with its vowel marks); for a word in Latin letters, that very word. */
function answerPattern(word) {
  let used = SCRIPTS.filter((s) => new RegExp(`\\p{Script=${s}}`, "u").test(word));
  if (used.some((s) => JAPANESE.includes(s))) used = [...new Set([...used, ...JAPANESE])];  // a kanji word's reading is in kana
  if (used.length) {
    const letter = `[${used.map((s) => `\\p{Script=${s}}`).join("")}]`;
    return { script: true, re: new RegExp(`${letter}(?:[\\p{M}\\u0640\\u200c-\\u200f\\s'’-]*${letter})*\\p{M}*`, "gu") };
  }
  const exact = word.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return exact ? { script: false, re: new RegExp(`(?<![\\p{L}\\p{N}])${exact}(?![\\p{L}\\p{N}])`, "giu") } : null;
}

// The word's other forms give it away as well (the owner, 2026-12-12: "despedir" shown as "(despedirse) to say
// goodbye"). For a word in Latin letters, a form is told by its spelling with accents and capitals set aside
// (formOf): despedirse, despidió and despedía are despedir; nossa is nosso; dela is dele. Only where the meaning
// names the language's own words: in brackets, in quote marks, before a ":" or "=" that explains it ("dihang: when"),
// and after "form of", "plural of", "see" and the like. A word in its own script also loses a romanization in
// brackets at the start of the meaning ("(zhōng) middle", "[kā] of") or one with accents at its end.
// app/exporters.py hide_answer and mobile/src/js/shared-logic.js hideAnswer are the same rule (the Anki fronts):
// tests/test_anki_sync.py writes the cases all three must agree on.

const fold = (s) => String(s).normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
const tokensOf = (s) => fold(s).match(/[\p{L}\p{N}]+/gu) || [];
/** Whether `t` is a form of `w` (both folded, one word each). */
function formOf(t, w) {
  if (t === w) return true;
  if (w.length < 3) return false;
  if (t.startsWith(w) && t.length <= w.length + 5) return true;
  if (w.length < 4 || t.length < w.length - 1 || t.length > w.length + 4) return false;
  let p = 0;
  while (p < w.length && t[p] === w[p]) p++;
  return p >= 3 && p >= w.length - 2;
}
/** Whether `s` has the word `word` (Latin letters) or one of its forms in it. */
function mentionsForm(s, word) {
  const ws = tokensOf(word), ts = tokensOf(s);
  if (!ws.length || !ts.length) return false;
  if (ws.length === 1) return ts.some((t) => formOf(t, ws[0]));
  if (` ${ts.join(" ")} `.includes(` ${ws.join(" ")} `)) return true;
  return ts.some((t) => ws.some((w) => w.length >= 4 && formOf(t, w)));
}
// English words that a bracket at the start of a meaning holds when it is a label, not a romanization.
const LABELS = new Set(("a an the of to in on at by for from with as or and not no one ones someone something somebody "
  + "person people thing things place time formal informal polite plain colloquial casual familiar literary written "
  + "spoken slang dated rare archaic old vulgar rude humble honorific respectful figurative literal lit fig plural pl "
  + "singular sg masculine masc feminine fem neuter noun verb adj adjective adv adverb prep preposition pronoun "
  + "particle conj conjunction interjection intransitive transitive reflexive auxiliary modal measure counter "
  + "classifier suffix prefix abbr abbreviation emphatic negative question approx esp especially also usually often "
  + "mostly etc eg ie general generic regional dialect dialectal egyptian levantine gulf iraqi moroccan msa standard "
  + "classical modern british american us uk math law medicine biology religion islam islamic quran computing sports "
  + "music grammar it its my your his her our their this that these those he she we they you me him us them please "
  + "very much more less so too").split(" "));
const ROMAN_PART = /^[\p{Script=Latin}\p{M}'’ʼʻʿʾ·-]+$/u;
/** Whether a bracket's inside is a romanization: one to three words in Latin letters, none of them a label (an
 * accented word is never one: "(hé)" is Chinese, "(he)" may be English). */
function romanization(inner) {
  const parts = inner.trim().split(/\s+/u);
  return !!parts[0] && parts.length <= 3 && parts.every((p) => ROMAN_PART.test(p) && /\p{L}/u.test(p)
    && (/[^\x00-\x7f]/u.test(p) || !LABELS.has(p.toLowerCase().replace(/[^a-z]/g, ""))));
}
// The Latin letters a romanization may start with, by the word's first letter (Arabic and Persian, Thai, Hindi):
// a romanization in plain letters ("(budan) to be", "(bpai) to go") is told from an English label ("(political)
// party") by starting as the word does. A Chinese word's may be one syllable of toneless pinyin ("(de) of").
const VOWELS = "aeiouâāīūêôʉɛɔ'’ʼʻʿʾ";
const INITIALS = [
  ["اأإآٱعئؤء", VOWELS], ["ب", "b"], ["پ", "p"], ["ت", "t"], ["ث", "st"], ["ج", "jg"], ["چ", "c"], ["ح", "h"], ["خ", "kx"],
  ["د", "d"], ["ذ", "zdt"], ["ر", "r"], ["ز", "z"], ["ژ", "zj"], ["سشص", "s"], ["ض", "zd"], ["ط", "t"], ["ظ", "zd"], ["غ", "g"],
  ["ف", "f"], ["ق", "gqk"], ["کك", "k"], ["گ", "g"], ["ل", "l"], ["م", "m"], ["ن", "n"], ["و", "vwuo"], ["هة", "hea"], ["یيى", "yie"],
  ["ก", "gk"], ["ขฃคฅฆ", "k"], ["ง", "n"], ["จ", "jc"], ["ฉชฌ", "c"], ["ซศษส", "s"], ["ญย", "y"], ["ฎด", "d"], ["ฏต", "dt"],
  ["ฐฑฒถทธ", "t"], ["ณน", "n"], ["บ", "b"], ["ป", "bp"], ["ผพภ", "p"], ["ฝฟ", "f"], ["ม", "m"], ["ร", "r"], ["ลฬ", "l"], ["ว", "w"],
  ["หฮ", "h"], ["อ", VOWELS], ["अआइईउऊएऐओऔऋ", VOWELS], ["क", "kq"], ["ख", "k"], ["गघ", "g"], ["ङञणन", "n"], ["चछ", "c"],
  ["ज", "jz"], ["झ", "j"], ["टठतथ", "t"], ["डढ", "dr"], ["दध", "d"], ["प", "p"], ["फ", "pf"], ["बभ", "b"], ["म", "m"], ["य", "y"],
  ["र", "r"], ["ल", "l"], ["व", "vw"], ["शषस", "s"], ["ह", "h"],
];
const PINYIN = /^(?:[bpmfdtnlgkhjqxrzcsyw]|zh|ch|sh)?(?:a|o|e|i|u|v|ai|ei|ao|ou|an|en|ang|eng|ong|er|ia|ie|iao|iu|ian|in|iang|ing|iong|ua|uo|uai|ui|uan|un|uang|ue|ve)$/;
/** Whether a romanization in plain letters (`inner`) starts as `word` does. */
function startsAsWord(word, inner) {
  const first = [...String(word)].find((c) => /\p{L}/u.test(c) && !"เแโใไ".includes(c));
  const latin = fold(inner).trim();
  if (!first || !latin) return false;
  const row = INITIALS.find(([letters]) => letters.includes(first));
  if (row) return row[1].includes(latin[0]);
  return /\p{Script=Han}/u.test(first) && PINYIN.test(latin);
}
const FRAGMENT = /(^|[;,]\s*)((?:see(?:\s+also)?|cf\.?|compare|short\s+for|same\s+as|[^,;:()]{0,50}?\b(?:form|plural|singular|feminine|masculine|neuter|diminutive|augmentative|participle|gerund|infinitive|abbreviation|contraction|variant|spelling|tense|reflexive|imperative|subjunctive|indicative|conditional|inflection|conjugation|comparative|superlative)s?\s+of)\s+)([^;,()]+)/giu;
/** `text` cut at its semicolons outside brackets. */
function segments(text) {
  const out = [];
  let depth = 0, start = 0;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if ("([（".includes(c)) depth++;
    else if (")]）".includes(c)) depth = Math.max(0, depth - 1);
    else if (c === ";" && depth === 0) { out.push(text.slice(start, i)); start = i + 1; }
  }
  out.push(text.slice(start));
  return out;
}
const tidy = (out) => out
  .replace(/[(\[（]\s*[)\]）]/gu, "")                      // brackets left empty
  .replace(/([,;/(（]|^)\s*[=:→]\s*/gu, "$1 ")              // "= ..." with nothing before the sign
  .replace(/\s*[=:→]\s*(?=[,;/)）]|$)/gu, "")               // "... =" with nothing after it
  .replace(/\s*([,;/])(?:\s*[,;/])+/gu, "$1")               // separators left side by side
  .replace(/\s+([,;.)）])/gu, "$1").replace(/\s{2,}/gu, " ")
  .replace(/^[\s,;/=:–-]+|[\s,;/=:–-]+$/gu, "");

/** The rule before forms and romanizations were looked for: what is shown when the new one leaves nothing. */
function exactHide(original, found, has) {
  if (!has(original)) return original;
  let out = original;
  for (let i = 0; i < 2; i++) out = out.replace(/\s*[(\[（][^()\[\]（）]*[)\]）]/gu, (aside) => (has(aside) ? "" : aside));
  const quoted = new RegExp(`\\s*[${QUOTES}]([^${QUOTES}]{1,60})[${QUOTES}]`, "gu");
  out = out.replace(quoted, (all, inner) => (has(inner) && !/[\p{L}\p{N}]/u.test(inner.replace(found.re, "")) ? "" : all));
  if (found.script) out = out.replace(found.re, "");
  return tidy(out);
}

/**
 * `text` (a meaning) without anything that gives `word` away, and what was taken out of it: {meaning, removed}
 * (`removed`: the asides, quotes and notes taken out whole, as they were written, for a card's notes).
 *   - an aside in brackets that mentions it (or a form of it) is dropped whole: "(Egyptian dialect: 'تعلّي' = ...)",
 *     "(despedirse)"; so is a romanization in brackets at its start ("(zhōng) middle");
 *   - the word in quote marks is dropped;
 *   - a part between semicolons that explains another phrase with the word ("sake; مِنْ أَجْلِ: for",
 *     "there; dihang: when") is dropped; "despedir: to say goodbye" keeps only "to say goodbye";
 *   - "form of …", "plural of …", "see …" naming it are dropped;
 *   - for a word in its own script, any of that script left over is dropped too.
 * A word in Latin letters is never removed bare: "animal" really does mean "animal". What is left is tidied of the
 * punctuation that hung on the removed part. If nothing would be left, the older rule (the word itself only) decides.
 */
export function splitAnswer(text, word) {
  const original = clean(text);
  const w = String(word || "");
  const found = answerPattern(w);
  if (!found) return { meaning: original, removed: [] };
  const exact = (s) => { found.re.lastIndex = 0; return found.re.test(s); };
  const has = found.script ? exact : (s) => exact(s) || mentionsForm(s, w);
  const removed = [];
  let out = original;
  for (let i = 0; i < 2; i++) {
    out = out.replace(/\s*[(\[（]([^()\[\]（）]*)[)\]）]/gu, (aside, inner, at, all) => {
      const edge = !all.slice(0, at).trim() ? "start" : !all.slice(at + aside.length).trim() ? "end" : "";
      const accented = /[^\x00-\x7f]/u.test(inner);
      const roman = found.script && edge && romanization(inner) && (accented || (edge === "start" && startsAsWord(w, inner)));
      if (!has(aside) && !roman) return aside;
      removed.push(aside.trim());
      return "";
    });
  }
  const quoted = new RegExp(`\\s*[${QUOTES}]([^${QUOTES}]{1,60})[${QUOTES}]`, "gu");
  out = out.replace(quoted, (all, inner) => {
    const only = found.script ? has(inner) && !/[\p{L}\p{N}]/u.test(inner.replace(found.re, ""))
      : tokensOf(inner).length > 0 && tokensOf(inner).every((t) => tokensOf(w).some((x) => formOf(t, x)));
    if (!only) return all;
    removed.push(all.trim());
    return "";
  });
  const key = tokensOf(w).join(" ");
  out = segments(out).map((seg) => {
    const m = /^\s*([^:=()（）[\]]{1,40}?)\s*[:=]\s*(?=\S)/u.exec(seg);
    if (!m || !has(m[1])) return seg;
    const head = m[1];
    if (found.script) {
      if (/[\p{L}\p{N}]/u.test(head.replace(found.re, ""))) return seg;     // English round it: only the word goes
      if (tokensOf(head).join(" ") === key) return seg;                       // "привет: hello": the word as a label
    } else {
      if (tokensOf(head).length > 4) return seg;
      if (tokensOf(head).join(" ") === key) return /^\s*/u.exec(seg)[0] + seg.slice(m[0].length); // "casa: house"
    }
    removed.push(seg.trim());
    return "";
  }).join(";");
  out = out.replace(FRAGMENT, (all, before, lead, named) => {
    if (!has(named)) return all;
    removed.push(`${lead}${named}`.trim());
    return before;
  });
  if (found.script) out = out.replace(found.re, "");
  if (out === original) return { meaning: original, removed: [] };
  const meaning = tidy(out);
  if (/[\p{L}\p{N}]/u.test(meaning)) return { meaning, removed };
  return { meaning: exactHide(original, found, exact), removed: [] };
}

/** `text` (a meaning) without anything that gives `word` away (splitAnswer). */
export const hideAnswer = (text, word) => splitAnswer(text, word).meaning;

/** `text` (a translated sentence) with anything in the word's own script replaced by "…". */
function maskAnswer(text, word) {
  const found = answerPattern(String(word || ""));
  return found && found.script ? text.replace(found.re, "…") : text;
}

/**
 * The front of a word's card, in the learner's own language: the word's meaning, and the
 * sentence it was saved from, translated. `sentence` is a list of [text, isTheWord] pieces so
 * the part that renders the word can be lit up (a translation saved without ⟦ ⟧ marks is one
 * plain piece). A word with a marked translation but no meaning shows the marked part as its
 * meaning. Nothing on the front gives the word away (`hideAnswer`). Null when there is nothing
 * to ask with.
 */
export function prompt(v) {
  // Only the part around the word, so a card from a long web-page sentence is no bigger than one
  // saved from a player (see cardtext.js).
  const translation = cardTranslation(clean(v.translation));
  const marked = MARKED.test(translation);
  const pieces = (marked
    ? translation.split(/⟦([^⟦⟧]+)⟧/u).map((text, i) => [text, i % 2 === 1]).filter(([text]) => text)
    : translation.replace(/[⟦⟧]/gu, "") ? [[translation.replace(/[⟦⟧]/gu, ""), false]] : []
  ).map(([text, hit]) => [maskAnswer(text, v.text), hit]);
  const meaning = hideAnswer(v.meaning, v.text) || (marked ? pieces.filter(([, hit]) => hit).map(([text]) => text.trim()).join(" … ") : "");
  if (!clean(v.text) || !/[\p{L}\p{N}]/u.test(meaning)) return null;
  return { meaning, sentence: pieces };
}

/** Whether a word can be asked at all (prompt). Kept for each word until its text, meaning or translation changes: the
 * cards of a fight open anew for every attack, and working it out for a list of 2,500 words took 60 ms each time at a phone's
 * speed, twice (2026-12-29). */
const askable = new Map(); // uid -> [text, meaning, translation, the answer]
export function reviewable(v) {
  if (!v || v.deleted) return false;
  const id = uidOf(v), had = id && askable.get(id);
  if (had && had[0] === v.text && had[1] === v.meaning && had[2] === v.translation) return had[3];
  const yes = Boolean(prompt(v));
  if (id) { if (askable.size > 50000) askable.clear(); askable.set(id, [v.text, v.meaning, v.translation, yes]); }
  return yes;
}

/** Every word's state now: Map of uid -> state (see fsrs.js `answer`), only for words answered. */
export function states(log) {
  const out = new Map();
  for (const [uid, entries] of Object.entries(log || {})) {
    const card = replay(entries);
    if (card) out.set(uid, card);
  }
  return out;
}

/**
 * What there is to do today among `words`:
 *   due    words whose wait is over, most overdue first (ones still to be remembered today lead)
 *   fresh  words never answered, newest saved first, cut to what is left of the day's allowance
 *   waiting  how many never-answered words there are in all
 * `cards` is `states(log)` for the WHOLE log, so new words started today in another folder
 * count against the allowance too.
 */
export function plan(words, cards, today, newPerDay = NEW_PER_DAY) {
  const list = (words || []).filter(reviewable);
  // Words marked important (the owner, 2026-11-16) come first: the first reviews of a session, and the first
  // new words the day lets in.
  const imp = (v) => (v && v.important ? 1 : 0);
  const due = list.filter((v) => { const c = cards.get(uidOf(v)); return c && (c.learning || c.due <= today); })
    .sort((a, b) => {
      const x = cards.get(uidOf(a)), y = cards.get(uidOf(b));
      return (imp(b) - imp(a)) || (y.learning - x.learning) || (x.due - y.due) || (uidOf(a) < uidOf(b) ? -1 : 1);
    });
  const unseen = list.filter((v) => !cards.has(uidOf(v)))
    .sort((a, b) => (imp(b) - imp(a)) || (b.created_at || 0) - (a.created_at || 0) || (uidOf(a) < uidOf(b) ? -1 : 1));
  let startedToday = 0;
  for (const c of cards.values()) if (c.first === today) startedToday++;
  const allowance = Math.max(0, newPerDay - startedToday);
  return { due, fresh: unseen.slice(0, allowance), waiting: unseen.length, startedToday };
}

/** The day's cards for a first egg (prototype first_egg: `need`, game/firstegg.js cardsLeft): the first `need` there are, and how
 * many new words that takes past the day's allowance (`extra`), so the number the box on Games promises is always there. */
export function eggCards(words, log, need, { today, perDay = NEW_PER_DAY } = {}) {
  const cards = states(log);
  const p = plan(words, cards, today, perDay);
  const extra = Math.max(0, Math.min(p.waiting - p.fresh.length, need - p.due.length - p.fresh.length));
  // (`over`: the words already started today may be past the allowance: what must be added for `extra` to come)
  const over = extra ? Math.max(0, p.startedToday - perDay) : 0;
  const all = extra ? plan(words, cards, today, perDay + over + extra) : p;
  return { cards: [...all.due, ...all.fresh].slice(0, need), extra: extra + over };
}

/** One session's order: the due words with the new ones spread evenly among them; important ones first. */
export function queue(due, fresh) {
  const imp = (v) => Boolean(v && v.important);
  if (!fresh.some(imp)) return spread(due, fresh);
  // (the important new words go in among the important reviews at the front, the rest after)
  return [...spread(due.filter(imp), fresh.filter(imp)), ...spread(due.filter((v) => !imp(v)), fresh.filter((v) => !imp(v)))];
}
/** The due words with the new ones spread evenly among them. */
function spread(due, fresh) {
  const out = [...due];
  fresh.forEach((v, i) => {
    const at = Math.round(((i + 1) * (due.length + fresh.length)) / (fresh.length + 1));
    out.splice(Math.min(out.length, at), 0, v);
  });
  return out;
}

/** Put a missed word back into what is left of the session, a few cards on. */
export function requeue(rest, word, gap = REQUEUE_GAP) {
  const out = rest.filter((v) => v !== word);
  out.splice(Math.min(out.length, gap), 0, word);
  return out;
}

/** How many of `words` come due on each of the next `days` days after today: [n tomorrow, ...].
 * A word answered today that is still to be remembered is not counted (it is today's work). */
export function forecast(words, cards, today, days = 7) {
  const out = new Array(days).fill(0);
  for (const v of (words || []).filter(reviewable)) {
    const c = cards.get(uidOf(v));
    if (!c || c.learning) continue;
    const ahead = c.due - today;
    if (ahead >= 1 && ahead <= days) out[ahead - 1]++;
  }
  return out;
}

/** A wait in days the way the buttons and summaries say it: "tomorrow", "4 days", "3 weeks"… */
export function waitText(days) {
  if (days <= 0) return "today";
  if (days === 1) return "tomorrow";
  if (days < 21) return `${days} days`;
  if (days < 70) return `${Math.round(days / 7)} weeks`;
  if (days < 365) return `${Math.round(days / 30.4)} months`;
  const years = Math.round(days / 36.5) / 10;
  return `${years} year${years === 1 ? "" : "s"}`;
}

/** What the "Remembered" button would do for this word today, in words. */
export const waitIfRemembered = (card, today) => waitText(nextWait(card, today));

/** How firmly `words` sit in memory right now: {learned, strong, memory}. `learned` = remembered
 * at least once; `strong` = waiting three weeks or more; `memory` = the average chance (0..1) of
 * recalling a learned word today, or null when none is learned yet. */
export function strength(words, cards, today) {
  let learned = 0, strong = 0, sum = 0;
  for (const v of (words || []).filter(reviewable)) {
    const c = cards.get(uidOf(v));
    if (!c || !c.known) continue;
    learned++;
    if (c.ivl >= 21) strong++;
    sum += c.learning ? 0 : recall(Math.max(0, today - c.day), c.s);
  }
  return { learned, strong, memory: learned ? sum / learned : null, target: RETENTION };
}
