// "You know about 85% of this" (prototype "know_about"; the owner, 2026-12-22): how much of a text a learner knows.
//
// What is counted: every word of the text as it comes, a word said ten times ten times, because that is how much of the
// listening or reading it is (and how the studies behind the idea counted). A word stands for all its forms: whoever
// knows "tener" knows "tuvieron". Left out of both sides: numbers, punctuation, names (nobody looks up "Pedro"), and
// words in another script than the language's (an English word on a Korean page).
//
// What counts as known (`cardsSay`, `knownTest`): a word the learner has marked as known, or whose card they have
// remembered. A word only looked up isn't, nor one whose card is still being learned.
//
// Two steps, because only the second changes as the learner learns:
//   countText  reads the text once and keeps its words and how often each comes ("bag", a short string);
//   share      goes through the bag and adds up what is known.
// A very long text (a book, a two-hour podcast) is read in evenly spaced pieces: 8,000 of its words say what all of
// them would, give or take a point or two.
//
// No screen, storage or network code here.

import { lexemeOf, lexemesFor, pieceRanges, wholeTextOptions } from "./words.js";
import { matchForm } from "./arabic.js";
import { JapaneseDictionary, tokenize } from "./kuromoji.js";
import { langInfo, regroupWords } from "../languages.js";
import { EDGE_PUNCT } from "../wordlookup.js";

/** Raised whenever the same text would be counted differently: kept counts from before are thrown away. */
export const COUNT_VERSION = 1;
/** A text longer than this many words is read in WINDOWS pieces of about WINDOW words. */
export const FULL = 8000;
export const WINDOWS = 14;
export const WINDOW = 600;
/** A text with fewer words than this gets no number: one word more or less would change it too much. */
export const FEWEST = 12;

// The languages written with capitals for names (German writes every noun with one: its names can't be told apart).
const CASED = new Set(["es", "fr", "it", "pt", "ca", "en", "tl", "ceb", "la", "ru"]);
const SCRIPT = {
  ar: /\p{Script=Arabic}/u, fa: /\p{Script=Arabic}/u, ru: /\p{Script=Cyrillic}/u, ko: /\p{Script=Hangul}/u,
  ja: /[\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Han}]/u, zh: /\p{Script=Han}/u, th: /\p{Script=Thai}/u,
  hi: /\p{Script=Devanagari}/u,
};
const SENTENCE_END = /[.!?؟。！？…:]["'»”’)\]]*$/;
const OPENS = /^["'«“‘¿¡([—–-]/;
const coreOf = (token) => String(token ?? "").normalize("NFC").replace(EDGE_PUNCT, "");

/** The commonest words as they are compared here: {spelling: place in the list}, the commonest 0. */
export function commonMap(words, lang) {
  const map = new Map();
  (words || []).forEach((w, i) => {
    const s = plain(w, lang);
    if (s && !map.has(s)) map.set(s, i);
  });
  return map;
}
/** A word as commonMap spells it. */
export const plain = (word, lang) => (lang === "ar" ? matchForm(coreOf(word)) : coreOf(word).toLowerCase());

/** About how many words a stored piece holds (Japanese, Chinese and Thai come in pieces of any length). */
const weightOf = (text, unspaced) => (unspaced ? Math.max(1, Math.round(String(text).length / 2)) : 1);

/**
 * Which parts of the text to read: [[a, b], ...] over the stored words, and about how many words it has in all.
 * Everything, or evenly spaced pieces each starting where a line or paragraph does.
 */
export function readRanges(W, lang, { full = FULL, windows = WINDOWS, size = WINDOW } = {}) {
  const n = W.text.length;
  const unspaced = !!langInfo(lang).unspaced;
  const upTo = new Array(n + 1);
  upTo[0] = 0;
  for (let i = 0; i < n; i++) upTo[i + 1] = upTo[i] + weightOf(W.text[i], unspaced);
  const total = upTo[n];
  if (total <= full) return { ranges: n ? [[0, n]] : [], total };
  const ranges = [];
  let i = 0;
  for (let k = 0; k < windows; k++) {
    const from = Math.floor((k * (total - size)) / (windows - 1));
    while (i < n && upTo[i] < from) i++;
    while (i > 0 && i < n && W.seg[i] === W.seg[i - 1] && upTo[i] < from + size) i++; // to the start of a line
    if (i >= n) break;
    let b = i;
    while (b < n && upTo[b] - upTo[i] < size) b++;
    ranges.push([i, b]);
    i = b;
  }
  return { ranges, total };
}

/** Words read at a time between two rests: about 20 thousandths of a second on a computer, a tenth on a weak phone. */
const STEP = 150;

// Chinese after a number or Latin letters ("5分钟就到") comes from the splitter as one word: its Chinese part is split again.
const STUCK = /^([^\p{Script=Han}]*\p{N})(\p{Script=Han}.*)$|^([^\p{Script=Han}]*[^\P{L}\p{Script=Han}])(\p{Script=Han}{2}.*)$/u;
function unstick(part) {
  if (!part.text.some((w) => STUCK.test(w))) return part;
  const out = { start: [], end: [], seg: [], text: [] };
  part.text.forEach((word, i) => {
    const m = STUCK.exec(word);
    const words = m ? [m[1] || m[3], ...regroupWords({ start: [0], end: [0], seg: [0], text: [m[2] || m[4]] }, "zh", false).text] : [word];
    for (const w of words) { out.text.push(w); for (const k of ["start", "end", "seg"]) out[k].push(part[k][i]); }
  });
  return out;
}

/** The words of these ranges, split as the player splits them ({start, end, seg, text}), a few lines at a time. */
async function wordsOf(W, ranges, lang, across, segText, rest) {
  const unspaced = !!langInfo(lang).unspaced;
  const out = { start: [], end: [], seg: [], text: [] };
  for (const [from, to] of ranges) {
    for (let a = from; a < to;) {
      let b = a;
      let size = 0;
      while (b < to && (size < STEP || W.seg[b] === W.seg[b - 1])) size += weightOf(W.text[b++], unspaced);
      const some = (k) => (W[k] ? W[k].slice(a, b) : new Array(b - a).fill(0));
      let part = regroupWords({ start: some("start"), end: some("end"), seg: some("seg"), text: some("text") }, lang, across, segText);
      if (lang === "zh") part = unstick(part);
      for (const k in out) for (let i = 0; i < part.text.length; i++) out[k].push(part[k][i]);
      a = b;
      if (unspaced && await rest() === false) return null; // (elsewhere the words are taken as they are: no work)
    }
  }
  return out;
}

/**
 * Which words are names: a list of true and false, one for each token. Only what the writing shows: a word that is
 * always written with a capital in the middle of a sentence, and isn't one of the language's common words ("I",
 * "Monday"). At the start of a sentence every word has a capital, so one seen only there is taken as an ordinary word.
 * A text in capitals throughout, or a title like "The Man Who Knew", says nothing about names.
 */
export function capitalNames(tokens, segs, lang, common = new Map(), lemmaOf = null) {
  const names = new Array(tokens.length).fill(false);
  if (!CASED.has(lang)) return names;
  const n = tokens.length;
  const cores = tokens.map(coreOf);
  const capital = cores.map((c) => /^\p{Lu}/u.test(c));
  const letter = cores.map((c) => /^\p{L}/u.test(c));
  const unsure = new Array(n).fill(false);
  for (let a = 0; a < n;) {
    let b = a;
    while (b < n && segs[b] === segs[a]) b++;
    let up = 0;
    let all = 0;
    for (let i = a; i < b; i++) { if (letter[i]) { all++; if (capital[i]) up++; } }
    const loud = all >= 3 && up > all / 2;
    for (let i = a; i < b; i++) {
      unsure[i] = loud || i === a || SENTENCE_END.test(String(tokens[i - 1])) || OPENS.test(String(tokens[i]))
        || !letter[i - 1] && !coreOf(tokens[i - 1]); // ("- Pedro": after a dash on its own)
    }
    a = b;
  }
  let mid = 0;
  let midUp = 0;
  const seen = new Map(); // spelling -> [with a capital mid-sentence, without one]
  for (let i = 0; i < n; i++) {
    if (!letter[i]) continue;
    const s = cores[i].toLowerCase();
    let row = seen.get(s);
    if (!row) seen.set(s, row = [0, 0]);
    if (!capital[i]) row[1]++;
    else if (!unsure[i]) row[0]++;
    if (!unsure[i]) { mid++; if (capital[i]) midUp++; }
  }
  if (mid >= 30 && midUp / mid > 0.4) return names;
  for (let i = 0; i < n; i++) {
    if (!capital[i]) continue;
    const s = cores[i].toLowerCase();
    const [up, low] = seen.get(s);
    if (!up || low || common.has(s)) continue;
    const lemma = lemmaOf && lemmaOf(i);
    if (lemma && common.has(plain(lemma, lang))) continue; // "I'm", "Mondays"
    names[i] = true;
  }
  return names;
}

/** Japanese: every piece of the word is a name to the dictionary (田中さん: a name and さん). */
function japaneseName(token, dict) {
  const parts = tokenize(dict, coreOf(token)).filter((t) => t.pos !== "記号");
  return parts.length > 0 && parts[0].pos === "名詞" && parts[0].pos1 === "固有名詞"
    && parts.every((t) => t.pos1 === "固有名詞" || t.pos1 === "接尾");
}

const pause = () => new Promise((r) => setTimeout(r, 0));

/**
 * Read a text and count its words.
 *   W        the stored words: {text: [], seg: [], start: [], end: []} (seg: the line or paragraph each is in)
 *   lang     the language it is in
 *   across   true for audio and video, false for pages and books (as the players split Japanese, Chinese, Thai)
 *   segText  a line's text as written, by its seg
 *   dicts    the language's dictionaries on this device, or null
 *   common   commonMap(...) of the language's commonest words
 *   words    also give each word with where it first comes, and the words read (for the useful words)
 *   rest     awaited between pieces of work, so a long text never holds up the screen; false → given up, null comes back
 * Returns null when it can't be counted (Arabic without its word lists, or no words), else
 *   {v, total, counted, names, bag, words?, read?}: `total` about how many words the text has, `counted` how many the bag
 *   holds, `names` how many names were left out.
 */
export async function countText({ W, lang, across = true, segText = null, dicts = null, common = new Map(), words = false, rest = pause }) {
  if (!W || !W.text || !W.text.length) return null;
  const { ranges, total } = readRanges(W, lang);
  const part = await wordsOf(W, ranges, lang, across, segText, rest);
  if (!part) return null;
  const tokens = part.text;
  const whole = wholeTextOptions(tokens, lang, dicts);
  const lexemes = [];
  for (const [a, b] of pieceRanges(tokens, 0, STEP)) {
    const found = lexemesFor(tokens.slice(a, b), lang, dicts, whole);
    if (!found) return null;
    for (const lx of found) lexemes.push(lx);
    if (await rest() === false) return null;
  }
  const caps = capitalNames(tokens, part.seg, lang, common, (i) => lexemes[i] && lexemes[i].lemma);
  const script = SCRIPT[lang];
  const japanese = lang === "ja" ? (dicts || []).find((d) => d instanceof JapaneseDictionary) : null;
  const named = new Map(); // (Japanese: each spelling asked about once)
  const counts = new Map();
  let counted = 0;
  let names = 0;
  for (let i = 0; i < tokens.length; i++) {
    const lx = lexemes[i];
    if (!lx) continue;
    const token = tokens[i];
    if (script && !script.test(token)) continue;
    let name = caps[i] || (lang === "ar" && lx.key.endsWith("|pn"));
    if (japanese) {
      if (!named.has(token)) named.set(token, japaneseName(token, japanese));
      name = named.get(token);
    }
    if (name && !common.has(plain(token, lang)) && !common.has(plain(lx.lemma, lang))) { names++; continue; }
    counted++;
    const row = counts.get(lx.key);
    if (row) row.n++;
    else counts.set(lx.key, { ...lx, n: 1, form: coreOf(token), at: i });
  }
  if (!counted) return null;
  const list = [...counts.values()];
  const cut = lang.length + 1; // (every key starts "es|": said once)
  const out = { v: COUNT_VERSION, total, counted, names, bag: list.map((w) => `${w.key.slice(cut)}\t${w.n}`).join("\n") };
  if (words) { out.words = list; out.read = part; }
  return out;
}

/**
 * The keys a card's word goes by in a text. One, but for Arabic, where a word on its own can be read two ways (بنت: "she
 * built", or "girl" as in البنت) and the text settles which: its reading as a noun, after ال, counts as well.
 */
export function cardKeys(text, lang, dicts) {
  const keys = [(lexemeOf(text, lang, dicts) || {}).key];
  if (lang === "ar" && !/^ال/.test(plain(text, lang))) {
    const noun = (lexemeOf(`ال${plain(text, lang)}`, lang, dicts) || {}).key;
    if (noun && noun.endsWith("|n") && !keys.includes(noun)) keys.push(noun);
  }
  return keys.filter(Boolean);
}

/**
 * What the learner's cards say about each word: a map from a word's key to true (a card of it is known), false (its
 * card is still being learned) or null (a card is there but says nothing: a course's word never practised yet, which
 * doesn't take back a word marked as known).
 *   keysOf(text)  the word's keys (cardKeys)   langOf(card)  the language it is in
 *   isKnown(card)                              answered(card)  whether it has been answered at all
 * A phrase's card says nothing about its words. `rest` as in countText; null when given up.
 */
export async function cardsSay(cards, { lang, keysOf, langOf, isKnown, answered, rest = pause }) {
  const says = new Map();
  let since = 0;
  for (const c of cards || []) {
    const text = String((c && c.text) || "").trim();
    if (!text || c.deleted || /\s/.test(text) || langOf(c) !== lang) continue;
    const now = isKnown(c) ? true : answered(c) || c.episode_id ? false : null;
    for (const key of keysOf(text)) {
      const was = says.get(key);
      says.set(key, was === true || now === true ? true : was === false || now === false ? false : null);
    }
    if (++since >= STEP) { since = 0; if (await rest() === false) return null; }
  }
  return says;
}

/** Whether a word is known, by its key: its card says so (`says`, cardsSay), else it is in the list of seen words
 * (`known`) and wasn't only looked up (`looked`: seen.js knownWords). */
export const knownTest = ({ known, looked, says }) => (key) => says.get(key) ?? (known.has(key) && !looked.has(key));

/** About how many words of `lang` the learner knows, counting no further than `enough`. */
export function knownCount({ known, looked, says }, lang, enough = 50) {
  const isKnown = knownTest({ known, looked, says });
  const start = `${lang}|`;
  let n = 0;
  for (const keys of [known, says.keys()]) {
    for (const key of keys) {
      if (keys !== known && known.has(key)) continue;
      if (key.startsWith(start) && isKnown(key) && ++n >= enough) return n;
    }
  }
  return n;
}

/** How much of a counted text is known: {known, counted, share: 0 to 1}, or null with too few words to say. */
export function share(count, lang, isKnown) {
  if (!count || !count.bag || count.counted < FEWEST) return null;
  let known = 0;
  let counted = 0;
  for (const line of count.bag.split("\n")) {
    const tab = line.lastIndexOf("\t");
    const n = Number(line.slice(tab + 1)) || 0;
    counted += n;
    if (isKnown(`${lang}|${line.slice(0, tab)}`)) known += n;
  }
  return counted ? { known, counted, share: known / counted } : null;
}

/** Below this share the app says "Mostly new words", not a number (a low number helps nobody choose, and stings). */
export const LOW = 0.2;
/** From here "almost all" (the last few words in a hundred are names, slips of the transcript, and the odd rare word). */
export const HIGH = 0.975;
/** A share as it is said: {kind: "most" | "about" | "new", percent}. To the nearest 5: it is no more exact than that. */
export function saying(value) {
  if (value >= HIGH) return { kind: "most", percent: 100 };
  const percent = Math.min(95, Math.round(value * 20) * 5);
  return value < LOW ? { kind: "new", percent } : { kind: "about", percent };
}

/**
 * The words worth learning for this text: the ones not known, those that come most often in it first, and among equals
 * the ones commonest in the language. `skip(key)` leaves a word out (one already in the learner's cards).
 */
export function usefulWords(words, lang, { isKnown, skip = () => false, common = new Map(), max = 8 }) {
  const far = common.size + 1;
  const place = (w) => Math.min(common.get(plain(w.lemma, lang)) ?? far, common.get(plain(w.form, lang)) ?? far);
  return words.filter((w) => !isKnown(w.key) && !skip(w.key) && coreOf(w.form).length > (langInfo(lang).unspaced || lang === "ko" ? 0 : 1))
    .map((w) => ({ w, at: place(w) }))
    .sort((a, b) => b.w.n - a.w.n || a.at - b.at)
    .slice(0, max).map(({ w }) => w);
}
