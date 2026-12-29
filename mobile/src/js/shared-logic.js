// JavaScript ports of desktop logic that must give identical results on both platforms:
// global ids (app/ids.py), Arabic search normalization (app/arabic.py), feed URL cleanup
// (app/feeds.py) and transcript/vocab exports (app/exporters.py).

// ---------- grammar notes ----------
// How a card's `grammar` reads in the exports (web/js/lexicon/grammarrecord.js, given here by backend.js when the app
// starts: this file is also read on its own by the tests and tools, where that one lies in another folder).
export const grammarNotes = { exportPieces: () => [], exportNotes: (v) => v.notes, ownNotes: (v) => v.notes || "", withoutFacts: (v, notes) => notes };

// ---------- ids ----------
async function sha1Hex(text) {
  const buf = await crypto.subtle.digest("SHA-1", new TextEncoder().encode(text));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
}
export async function feedUid(url) {
  return "f" + (await sha1Hex(url.trim().toLowerCase())).slice(0, 20);
}
/** Same id the desktop gives an episode (app/ids.py): two devices importing the same page agree. */
export async function episodeUid(feedUidValue, guid) {
  return "e" + (await sha1Hex(`${feedUidValue}\0${guid}`)).slice(0, 20);
}
export function newUid() {
  const bytes = crypto.getRandomValues(new Uint8Array(10));
  return "v" + [...bytes].map((b) => b.toString(16).padStart(2, "0")).join("");
}

export function normalizeUrl(url) {
  url = url.trim();
  if (url.startsWith("feed://")) return "https://" + url.slice(7);
  if (/^(itpc|pcast):\/\//i.test(url)) return "https://" + url.split("://")[1];
  if (!/^https?:\/\//i.test(url)) return "https://" + url;
  return url;
}

// ---------- Arabic normalization ----------
const DIACRITICS = /[ؐ-ًؚ-ٰٟۖ-ۜ۟-۪ۨ-ۭ࣓-ࣿ]/g;
const MAP = {
  "آ": "ا", "أ": "ا", "إ": "ا", "ٱ": "ا", "ٲ": "ا", "ٳ": "ا",
  "ة": "ه", "ى": "ي", "ؤ": "و", "ئ": "ي", "ـ": "",
  // Persian (as app/arabic.py): ی ک match ي ك, ۀ matches ه, and the half space inside a word (ZWNJ) is ignored.
  "ی": "ي", "ک": "ك", "ۀ": "ه", "‌": "",
};
// Latin: a vowel with a macron matches it without (amō / amo), as in app/arabic.py.
[..."āēīōūȳĀĒĪŌŪȲ"].forEach((c, i) => { MAP[c] = "aeiouyAEIOUY"[i]; });
const mapChars = (s) => s.replace(/[آأإٱٲٳةىؤئـیکۀ‌āēīōūȳĀĒĪŌŪȲ]/g, (c) => MAP[c]).replace(/\u{901}/gu, "\u{902}"); // (Hindi हूँ / हूं)
// Hindi: the nukta (ज़ / ज) is left off too, as people often write without it (app/arabic.py does the same).
// (Latin's macron written as a mark of its own is left off as well.)
const SEARCH_MARKS = new RegExp(`${DIACRITICS.source.slice(0, -1)}\u{93C}\u{304}]`, "g");

export function normalize(text) {
  return mapChars(String(text || "").replace(SEARCH_MARKS, "")).replace(/\s+/g, " ").trim().toLowerCase();
}

/** [start, end] offsets of `query` in the original (diacritized) text, using normalized matching. */
export function findSpans(original, query) {
  const q = normalize(query);
  if (!q) return [];
  const chars = [];
  const index = [];
  let prevSpace = true;
  for (let i = 0; i < original.length; i++) {
    const ch = original[i];
    if (/\s/.test(ch)) {
      if (!prevSpace) { chars.push(" "); index.push(i); }
      prevSpace = true;
      continue;
    }
    const mapped = mapChars(ch.replace(SEARCH_MARKS, "")).toLowerCase();
    for (const m of mapped) { chars.push(m); index.push(i); }
    if (mapped) prevSpace = false;
  }
  const norm = chars.join("");
  const spans = [];
  let pos = norm.indexOf(q);
  while (pos !== -1) {
    const start = index[pos];
    let end = index[pos + q.length - 1] + 1;
    while (end < original.length && !original[end].replace(SEARCH_MARKS, "") && !/\s/.test(original[end])) end++;
    spans.push([start, end]);
    pos = norm.indexOf(q, pos + q.length);
  }
  return spans;
}

// ---------- exports ----------
const RLM = "‏";
function ts(sec, sep) {
  let ms = Math.max(0, Math.round(sec * 1000));
  const h = Math.floor(ms / 3_600_000); ms -= h * 3_600_000;
  const m = Math.floor(ms / 60_000); ms -= m * 60_000;
  const s = Math.floor(ms / 1000); ms -= s * 1000;
  const p = (n, w = 2) => String(n).padStart(w, "0");
  return `${p(h)}:${p(m)}:${p(s)}${sep}${p(ms, 3)}`;
}
export const toTxt = (segs, title) => [...(title ? [title, ""] : []), ...segs.map((s) => s.text)].join("\n") + "\n";
export const toSrt = (segs) =>
  segs.map((s, i) => `${i + 1}\n${ts(s.start, ",")} --> ${ts(s.end, ",")}\n${RLM}${s.text}\n`).join("\n");
export const toVtt = (segs) =>
  ["WEBVTT", "", ...segs.map((s) => `${ts(s.start, ".")} --> ${ts(s.end, ".")}\n${RLM}${s.text}\n`)].join("\n");

const csvCell = (v) => {
  const s = v == null ? "" : String(v);
  return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};
export function vocabCsv(items) {
  const rows = [["Word/Phrase", "Meaning", "Notes", "Sentence", "Episode", "Start (s)", "End (s)"]];
  for (const v of items) {
    rows.push([v.text, v.meaning, grammarNotes.exportNotes(v), String(v.sentence || "").replace(/[⟦⟧]/g, ""), v.episode_title,
      v.start != null ? v.start.toFixed(2) : "", v.end != null ? v.end.toFixed(2) : ""]);
  }
  return "﻿" + rows.map((r) => r.map(csvCell).join(",")).join("\r\n") + "\r\n";
}

const escHtml = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#x27;" }[c]));
// ----- Anki (the same cards as app/exporters.py makes; the format is explained there) -----
const LABELLED = /^[^:]{1,30}:\s*\S/;
const MARKED = /^[^⟦⟧]*(?:⟦[^⟦⟧]+⟧[^⟦⟧]*)+$/u;
const ankiField = (t) => t.replace(/\t/g, " ").replace(/\r/g, "").replace(/\n/g, "<br>");

/** Split a word's notes into the grammar line and the free notes: [grammar, [note, ...]]. */
export function ankiGrammar(notes) {
  const pieces = String(notes || "").replace(/\r/g, "").split("\n").flatMap((line) => line.split(" · "))
    .map((p) => p.trim()).filter(Boolean);
  const rows = pieces.filter((p) => LABELLED.test(p));
  let kind = "";
  if (rows.length) {
    kind = pieces.find((p) => !rows.includes(p) && p.length <= 30 && p.split(/\s+/).length <= 3 && !/[.!?]/.test(p)) || "";
  }
  const free = pieces.filter((p) => !rows.includes(p) && p !== kind);
  return [[...(kind ? [kind] : []), ...rows].join(" • "), free];
}

/** {text, spans}: a sentence without its ⟦ ⟧ marks and where its word is in that text: the marked
 * parts (a basics course word, or one marked in a review card), else where it is found (the same as
 * sentence_spans in app/exporters.py). */
export function sentenceSpans(sentence, word) {
  sentence = String(sentence || "");
  // An empty pair in front: the learner put out every lit word on the review card (cardtext.js NO_MARKS).
  if (sentence.startsWith("⟦⟧") && !/[⟦⟧]/u.test(sentence.slice(2))) return { text: sentence.slice(2), spans: [] };
  if (MARKED.test(sentence)) {
    const spans = [];
    let text = "";
    for (const part of sentence.split(/(⟦[^⟦⟧]+⟧)/u)) {
      if (part.startsWith("⟦")) { spans.push([text.length, text.length + part.length - 2]); text += part.slice(1, -1); } else text += part;
    }
    return { text, spans };
  }
  const text = sentence.replace(/[⟦⟧]/g, "");
  return { text, spans: word ? findSpans(text, word) : [] };
}

/** `text` with each of `spans` wrapped as open…close, the rest escaped (spans in order, not overlapping). */
const wrapSpans = (text, spans, open, close) => {
  let out = "", last = 0;
  for (const [a, b] of spans) { out += escHtml(text.slice(last, a)) + open + escHtml(text.slice(a, b)) + close; last = b; }
  return out + escHtml(text.slice(last));
};

/** The prompt side of a word's card: its translated sentence with the word's part in [brackets],
 * or the meaning (or the word itself) when no translation with usable ⟦ ⟧ marks was saved. */
export function ankiFront(v) {
  const translation = v.translation || "";
  if (MARKED.test(translation)) {
    return escHtml(translation.replace(/\[/g, "(").replace(/\]/g, ")")).replace(/⟦/g, "[").replace(/⟧/g, "]");
  }
  const text = v.text || "";
  const meaning = hideAnswer(v.meaning || "", text);
  if (meaning) return escHtml(meaning);
  const said = translation.replace(/[⟦⟧]/g, "").trim();
  if (said && !givesAway(said, text)) return escHtml(said);
  const { text: plain, spans } = sentenceSpans(v.sentence, text);
  if (spans.length) { // the sentence with "…" where the word is, so the front doesn't give it away
    let out = "", last = 0;
    for (const [a, b] of spans) { out += plain.slice(last, a) + "…"; last = b; }
    return escHtml((out + plain.slice(last)).trim());
  }
  return "…";
}

// ----- keeping the word off the front (hide_answer in app/exporters.py: the same letter ranges) -----
const SCRIPT_LETTERS = {
  Arabic: "؀-؋؍-ؚ؜-؞ؠ-ۿݐ-ݿࢠ-ࣿﭐ-﷿ﹰ-﻿",
  Han: "々㐀-䶿一-鿿豈-﫿",
  Hiragana: "぀-ゟ",
  Katakana: "゠-ヿㇰ-ㇿ",
  Cyrillic: "Ѐ-ԯ",
  Hebrew: "֐-׿",
  Greek: "Ͱ-Ͽἀ-῿",
  Hangul: "ᄀ-ᇿ㄰-㆏가-힯",
  Thai: "฀-๿",
  Devanagari: "ऀ-ॿ",
};
const JAPANESE = ["Han", "Hiragana", "Katakana"];
const MARKS = "̀-ͯ҃-҉֑-ׇؐ-ًؚ-ٰٟۖ-ۜ۟-ۤۧۨ"
  + "۪-ۭ࣓-ࣿऀ-ःऺ-ॏ॑-ॗॢॣัิ-ฺ็-๎゙゚";
const QUOTES = `"'‘’“”«»「」『』`;

function answerPattern(word) {
  let used = Object.keys(SCRIPT_LETTERS).filter((name) => new RegExp(`[${SCRIPT_LETTERS[name]}]`, "u").test(word));
  if (used.some((name) => JAPANESE.includes(name))) used = Object.keys(SCRIPT_LETTERS).filter((name) => used.includes(name) || JAPANESE.includes(name));
  if (used.length) {
    const letter = `[${used.map((name) => SCRIPT_LETTERS[name]).join("")}]`;
    return { script: true, re: new RegExp(`${letter}(?:[${MARKS}ـ‌-‏\\s'’-]*${letter})*[${MARKS}]*`, "gu") };
  }
  const exact = word.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return exact ? { script: false, re: new RegExp(`(?<![\\p{L}\\p{N}_])${exact}(?![\\p{L}\\p{N}_])`, "giu") } : null;
}

// The word's other forms give it away as well (the owner, 2026-12-12: "despedir" shown as "(despedirse) to say
// goodbye"). For a word in Latin letters, a form is told by its spelling with accents and capitals set aside
// (formOf): despedirse, despidió and despedía are despedir; nossa is nosso; dela is dele. Only where the meaning
// names the language's own words: in brackets, in quote marks, before a ":" or "=" that explains it ("dihang: when"),
// and after "form of", "plural of", "see" and the like. A word in its own script also loses a romanization in
// brackets at the start of the meaning ("(zhōng) middle", "[kā] of") or one with accents at its end.
// The same as splitAnswer in web/js/review/deck.js and split_answer in app/exporters.py (the Anki fronts):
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
  const original = String(text || "").trim();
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

/** Whether `text` shows `word` (as hideAnswer would find it). */
export function givesAway(text, word) {
  const found = answerPattern(String(word || ""));
  if (!found) return false;
  found.re.lastIndex = 0;
  return found.re.test(String(text || ""));
}

/** [Front, Back] for one saved word. */
export function ankiFields(v) {
  const word = escHtml(v.text);
  // The word in [brackets], in the sentence's own spelling: where its ⟦ ⟧ marks say, else where found.
  const { text: plain, spans } = sentenceSpans(v.sentence, v.text);
  const sentence = spans.length ? wrapSpans(plain, spans, "[", "]") : escHtml(plain);
  const [line, free] = ankiGrammar(grammarNotes.ownNotes(v));
  const grammar = [...grammarNotes.exportPieces(v), ...(line ? [line] : [])].join(" • ");  // (the grammar notes first: app/exporters.py)
  const lines = [`<b>${word}</b>`];
  if (sentence) lines.push(sentence);
  if (grammar) lines.push(`<i>(${escHtml(grammar)})</i>`);
  free.forEach((note, n) => lines.push((n === 0 ? "Note: " : "") + escHtml(note)));
  // The learner's own notes (a mnemonic, say) follow as a note of their own, line for line.
  String(v.memo || "").replace(/\r/g, "").split("\n").map((m) => m.trim()).filter(Boolean)
    .forEach((m, n) => lines.push((n === 0 ? "Note: " : "") + escHtml(m)));
  return [ankiField(ankiFront(v)), ankiField(lines.join("<br>"))];
}

export function vocabAnki(items) {
  const lines = ["#separator:tab", "#html:true", "#if matches:keep current", "#notetype:Tamkeen", "#deck:Tamkeen",
    "#guid column:1", "#tags column:4", "#columns:GUID\tFront\tBack\tTags"];
  for (const v of items) {
    const [front, back] = ankiFields(v);
    lines.push([`tk-${v.uid || ""}`, front, back, "tamkeen"].join("\t"));
  }
  return lines.join("\n") + "\n";
}
