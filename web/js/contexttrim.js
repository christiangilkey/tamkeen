// The example sentence a saved word keeps: one complete idea, not too long (the owner, 2026-12-14: "sometimes when a
// word is saved it can pull more than just a sentence, or sometimes it's a really long run-on sentence, or it would
// make sense to just add a clause of it as context as long as it includes the full idea"). Prototype context_trim.
//
// How the part kept is picked, around the saved word:
//   1. One sentence only: the text is split where a sentence ends (. ! ? ؟ … । ॥ 。 ！ ？ and new lines). A full
//      stop after a short form ("Dr.", "etc.", "Sra.", an initial "J.") or before a small letter ends no sentence,
//      and a decimal ("3.5") has no space after its point, so it never does either.
//   2. A sentence that is still too long (see the cap below) is cut down to the clause the word is in: clauses end
//      at , ، ; ؛ : and a spaced — or –, and in Chinese and Japanese at ， ； ：. A clause that is itself too
//      long is cut again before words like "and", "but", "because", "y", "pero", "لكن", "لأن" (spaced languages).
//   3. A clause too short to say much alone (under CONTEXT_MIN_WORDS: often one without its verb, "tired and
//      hungry") takes in the clauses next to it, the one after first, while the whole still fits the cap.
//   4. Only when even that is too long: whole words either side of the word, up to the cap.
// The cap: CONTEXT_MAX_WORDS words or CONTEXT_MAX_CHARS characters, whichever comes first; Chinese, Japanese and
// Thai, written without spaces, CONTEXT_MAX_CHARS_UNSPACED characters (about the same number of words).
// Pure text work, no screen code: the tests run it (tests/js/contexttrim.test.mjs).

import { gap, joinWords } from "./languages.js";
import { feature } from "./prototype.js";

/** A sentence longer than this many words (or CONTEXT_MAX_CHARS characters) is cut down to its clause. */
export const CONTEXT_MAX_WORDS = 22;
export const CONTEXT_MAX_CHARS = 140;
/** The same cap for text written without spaces (Chinese, Japanese, Thai): characters. */
export const CONTEXT_MAX_CHARS_UNSPACED = 45;
/** A clause shorter than this takes in its neighbours (while they fit the cap), so it still makes sense alone. */
export const CONTEXT_MIN_WORDS = 6;
export const CONTEXT_MIN_CHARS_UNSPACED = 12;

const UNSPACED_CH = /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Thai}\p{Script=Lao}\p{Script=Khmer}\p{Script=Myanmar}]/u;
const LETTER = /[\p{L}\p{N}]/u;

/** True when most of the letters are of a script written without spaces. */
function unspaced(s) {
  let u = 0, l = 0;
  for (const ch of s) {
    if (UNSPACED_CH.test(ch)) u++;
    else if (LETTER.test(ch)) l++;
  }
  return u > l;
}
const wordCount = (s) => s.split(/\s+/u).filter((w) => LETTER.test(w)).length;
const charCount = (s) => s.replace(/\s+/gu, "").length;
function tooLong(s) {
  s = s.trim();
  if (unspaced(s)) return charCount(s) > CONTEXT_MAX_CHARS_UNSPACED;
  return wordCount(s) > CONTEXT_MAX_WORDS || s.length > CONTEXT_MAX_CHARS;
}
function thin(s) {
  s = s.trim();
  return unspaced(s) ? charCount(s) < CONTEXT_MIN_CHARS_UNSPACED : wordCount(s) < CONTEXT_MIN_WORDS;
}

// ---------- 1. sentences ----------
const ENDER = /[.!?؟…।॥。！？‼⁇⁈⁉]/u;
const FULL_WIDTH_ENDER = /[。！？]/u;          // end a sentence with no space after them
const CLOSER = /["'»”’)\]」』）】]/u;          // stay with the sentence they close
// Short forms whose full stop ends no sentence (lower case, without the stop). One letter ("J.", "a.") never does.
const ABBREVIATIONS = new Set([
  "mr", "mrs", "ms", "dr", "prof", "sr", "jr", "st", "mt", "vs", "etc", "e.g", "i.e", "approx", "no", "nos", "inc", "ltd", "co",
  "jan", "feb", "mar", "apr", "jun", "jul", "aug", "sep", "sept", "oct", "nov", "dec", "fig", "vol", "p", "pp", "ca", "cf",
  "sra", "srta", "dra", "ud", "uds", "vd", "vds", "pág", "núm", "av", "avda", "c", "dña", "d", "lic", "ing", "arq",
  "mme", "mlle", "env", "bzw", "usw", "z.b", "ca", "nr", "str", "dott", "sig", "sig.ra", "eng", "т", "г", "др", "см", "им",
]);

/** Whether the full stop at `i` (the last of the enders ending there) closes a short form. */
function shortFormStop(text, i) {
  if (text[i] !== ".") return false;
  const before = text.slice(0, i).match(/(\S+)$/u);
  if (!before) return false;
  const w = before[1].replace(/^["'«“‘(\[¿¡]+/u, "").toLowerCase();
  if (ABBREVIATIONS.has(w)) return true;
  if (/^\p{L}$/u.test(w) && /\p{Lu}/u.test(before[1].slice(-1))) return true;  // an initial: "J. K. Rowling"
  if (/^(\p{L}\.)+\p{L}$/u.test(w)) return true;                              // "U.S." "e.g."
  const next = text.slice(i + 1).match(/^\s+(\S)/u);
  return Boolean(next && /\p{Ll}/u.test(next[1]));                           // "… etc. and so on"
}

/** [start, end) of each sentence of `text`, together covering it. */
export function sentenceSpans(text) {
  const out = [];
  let start = 0;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (ch === "\n") { out.push([start, i + 1]); start = i + 1; continue; }
    if (!ENDER.test(ch)) continue;
    let j = i + 1;
    while (j < text.length && (ENDER.test(text[j]) || CLOSER.test(text[j]))) j++;
    const atEnd = j >= text.length;
    const spaceAfter = atEnd || /\s/u.test(text[j]);
    const fullWidth = FULL_WIDTH_ENDER.test(text.slice(i, j));
    if ((spaceAfter || fullWidth) && !shortFormStop(text, j - 1 >= i && text[j - 1] === "." ? j - 1 : i)) {
      out.push([start, j]);
      start = j;
    }
    i = j - 1;
  }
  if (start < text.length) out.push([start, text.length]);
  return out.filter(([a, b]) => text.slice(a, b).trim());
}

// ---------- 2. clauses ----------
const CLAUSE_MARK = /[,،;؛:]/u;                 // a clause ends after one of these when a space follows
const CLAUSE_MARK_FULL = /[，；：]/u;             // Chinese and Japanese: no space needed
const DASH = /[—–]/u;                            // a dash with a space before or after it

/** [start, end) of each clause in text[lo, hi), together covering it. */
function clauseSpans(text, lo, hi) {
  const out = [];
  let start = lo;
  for (let i = lo; i < hi; i++) {
    const ch = text[i];
    const next = i + 1 < hi ? text[i + 1] : " ";
    let end = false;
    if (CLAUSE_MARK.test(ch)) end = /\s/u.test(next);
    else if (CLAUSE_MARK_FULL.test(ch)) end = true;
    else if (DASH.test(ch)) end = /\s/u.test(next) || /\s/u.test(text[i - 1] || "");
    if (end && i + 1 < hi) { out.push([start, i + 1]); start = i + 1; }
  }
  if (start < hi) out.push([start, hi]);
  return out;
}

// Words that start a new clause, cut before only when the clause is too long (spaced languages; lower case).
const CONJUNCTIONS = new Set([
  "and", "but", "because", "although", "though", "whereas", "while", "so",             // English
  "y", "e", "pero", "porque", "aunque", "mientras", "sino", "pues",                     // Spanish (and Portuguese/Italian e)
  "mas", "embora", "enquanto",                                                          // Portuguese
  "et", "mais", "car", "puisque", "alors", "tandis",                                    // French
  "und", "aber", "weil", "denn", "obwohl", "während",                                   // German
  "ma", "perché", "mentre", "però",                                                     // Italian
  "и", "но", "а", "потому", "хотя",                                                     // Russian
  "و", "لكن", "ولكن", "لأن", "بينما", "حيث", "ثم", "إذ", "لكنّ", "فإن",                  // Arabic
  "اما", "ولی", "چون", "زیرا", "ولي",                                                   // Persian
  "और", "लेकिन", "क्योंकि", "पर", "मगर",                                                 // Hindi
  "at", "pero", "dahil", "kasi", "ug", "apan", "kay",                                   // Tagalog, Cebuano
  "그리고", "하지만", "그러나", "왜냐하면",                                               // Korean
]);
const bare = (w) => w.replace(/^[\p{P}]+|[\p{P}]+$/gu, "").replace(/[ً-ْ]/gu, "").toLowerCase();

/** [start, end) pieces of text[lo, hi), cut before each conjunction (never as its first word). */
function conjunctionSpans(text, lo, hi) {
  const out = [];
  let start = lo;
  const re = /\s+(\S+)/gu;
  re.lastIndex = lo;
  for (let m; (m = re.exec(text)) && m.index < hi;) {
    const at = m.index + m[0].length - m[1].length;
    if (at >= hi) break;
    if (CONJUNCTIONS.has(bare(m[1])) && text.slice(start, at).trim()) { out.push([start, at]); start = at; }
  }
  if (start < hi) out.push([start, hi]);
  return out;
}

// ---------- 3. the part kept ----------
/** Within `spans` (in order, touching), the run around [from, to): the spans holding the word, then their
 * neighbours while the run is thin and still fits. Null when the word's own spans are too long. */
function pickRun(text, spans, from, to) {
  const holds = (pos) => spans.findIndex(([s, e]) => pos >= s && pos < e);
  let a = holds(from);
  let b = holds(Math.max(from, to - 1));
  if (a < 0) a = Math.max(0, spans.findIndex(([, e]) => e > from));
  if (b < a) b = a;
  const run = () => text.slice(spans[a][0], spans[b][1]);
  if (tooLong(run())) return null;
  for (let grew = true; grew && thin(run());) {
    grew = false;
    if (b + 1 < spans.length) { b++; if (tooLong(run())) b--; else grew = true; }
    if (!thin(run())) break;
    if (a > 0) { a--; if (tooLong(run())) a++; else grew = true; }
  }
  return [spans[a][0], spans[b][1]];
}

/** Whole words (characters, unspaced) either side of [from, to) inside [lo, hi), while they fit the cap. */
function wordWindow(text, lo, hi, from, to) {
  let a = Math.max(lo, from), b = Math.min(hi, Math.max(to, from));
  const flat = unspaced(text.slice(lo, hi));
  const step = flat ? /^\s*\S/u : /^\s*\S+/u;
  const stepBack = flat ? /\S\s*$/u : /\S+\s*$/u;
  for (let grew = true; grew;) {
    grew = false;
    const next = text.slice(b, hi).match(step);
    if (next && !tooLong(text.slice(a, b + next[0].length))) { b += next[0].length; grew = true; }
    const prev = text.slice(lo, a).match(stepBack);
    if (prev && !tooLong(text.slice(a - prev[0].length, b))) { a -= prev[0].length; grew = true; }
  }
  return [a, b];
}

const LEAD = /^[\s—–,،;؛:，；：]+/u;
const TRAIL = /[\s—–,،;؛:，；：]+$/u;

/**
 * The part of `text` to keep as the example sentence of the word at [from, to): {lo, hi, cut}, the part being
 * text.slice(lo, hi) (no spaces or clause marks left at a cut edge); cut = false when it is the whole text.
 */
export function contextSpan(text, from, to = from) {
  text = String(text ?? "");
  const whole = { lo: 0, hi: text.length, cut: false };
  if (!text.trim()) return whole;
  from = Math.max(0, Math.min(from, text.length));
  to = Math.max(from, Math.min(to, text.length));
  // 1. The sentence (or sentences, for a phrase that crosses an end) the word is in.
  const sents = sentenceSpans(text);
  if (!sents.length) return whole;
  const of = (pos) => { const k = sents.findIndex(([, e]) => pos < e); return k < 0 ? sents.length - 1 : k; };
  const s0 = sents[of(from)][0];
  const s1 = sents[of(Math.max(from, to - 1))][1];
  let lo = s0, hi = s1;
  // 2-4. Too long: its clause, cut again at conjunctions, else a window of words.
  if (tooLong(text.slice(lo, hi))) {
    const clauses = clauseSpans(text, lo, hi);
    let run = pickRun(text, clauses, from, to);
    if (!run) {
      const k = clauses.findIndex(([s, e]) => from >= s && from < e);
      const [c0, c1] = clauses[Math.max(0, k)];
      const kEnd = clauses.findIndex(([s, e]) => Math.max(from, to - 1) >= s && Math.max(from, to - 1) < e);
      const cEnd = kEnd >= 0 ? clauses[kEnd][1] : c1;
      const pieces = unspaced(text.slice(c0, cEnd)) ? [[c0, cEnd]] : conjunctionSpans(text, c0, cEnd);
      run = pickRun(text, pieces, from, to) || wordWindow(text, c0, cEnd, from, to);
    }
    [lo, hi] = run;
  }
  // Tidy the edges: no spaces, and no clause marks where the text was cut.
  while (lo < hi && /\s/u.test(text[lo])) lo++;
  while (hi > lo && /\s/u.test(text[hi - 1])) hi--;
  if (lo > 0) { const m = text.slice(lo, hi).match(LEAD); if (m && lo + m[0].length <= from) lo += m[0].length; }
  if (hi < text.trimEnd().length) { const m = text.slice(lo, hi).match(TRAIL); if (m && hi - m[0].length >= to) hi -= m[0].length; }
  const cut = lo > text.length - text.trimStart().length || hi < text.trimEnd().length;
  return cut ? { lo, hi, cut } : whole;
}

/** The part of a whole text kept for the word at [from, to) (see contextSpan). */
export function trimContext(text, from, to = from) {
  const { lo, hi } = contextSpan(text, from, to);
  return String(text ?? "").slice(lo, hi);
}

/**
 * The same for a sentence made of words (a transcript, a page): words si..sj are the sentence found for the saved
 * words i..j. Returns {si, sj, text}: the words kept (so a clip's times can follow them) and the text they make.
 */
export function trimWordRange(texts, si, sj, i, j, lang) {
  let text = "";
  const at = [];
  for (let k = si; k <= sj; k++) {
    if (k > si) text += gap(texts[k - 1], texts[k], lang);
    const a = text.length;
    text += texts[k];
    at.push([a, text.length]);
  }
  if (!(i >= si && j <= sj && i <= j)) return { si, sj, text };
  const { lo, hi, cut } = contextSpan(text, at[i - si][0], at[j - si][1]);
  if (!cut) return { si, sj, text };
  let a = si, b = sj;
  while (a < i && at[a - si][1] <= lo) a++;
  while (b > j && at[b - si][0] >= hi) b--;
  return { si: a, sj: b, text: text.slice(Math.max(lo, at[a - si][0]), Math.min(hi, at[b - si][1])) };
}

// ---------- where words are saved ----------
/**
 * The sentence to save with words i..j, found as words si..sj: {si, sj, text}. With prototype context_trim on, cut
 * down as above (si and sj follow, so the sentence's clip plays only the part kept); off, the whole sentence.
 */
export function savedContext(texts, si, sj, i, j, lang) {
  if (!feature("context_trim")) return { si, sj, text: joinWords(texts.slice(si, sj + 1), lang) };
  return trimWordRange(texts, si, sj, i, j, lang);
}

/** The same for a sentence that is only text (a line of a conversation): the part kept around `word`. */
export function savedSentence(sentence, word) {
  sentence = String(sentence ?? "");
  if (!feature("context_trim") || !word) return sentence;
  const at = sentence.indexOf(word);
  return at < 0 ? sentence : trimContext(sentence, at, at + word.length);
}
