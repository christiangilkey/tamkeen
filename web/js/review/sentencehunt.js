// A real sentence for a word that has none, so that it can come as a reading check too (Chris's test player had no sentence
// on any word and never got one, 2026-12-29). Only from what is on this device: the learner's own transcripts, books and
// pages first, then the examples file if it is here. Nothing is downloaded and no AI is asked. A sentence counts only when
// the word itself is in it, whole, as written or (with the word tables here) in another form of it.
//
// Done ahead, a while after the app opens, a few thousandths of a second at a time, and only on an ordinary screen
// (components/ordinary.js): never in a fight or a review. What is found is kept with the word's reading data (readcheck.js
// noteFound), never on its card; a word nothing was found for rests LOOK_AGAIN days.
//
// The first half has no screen: tests/js/sentencehunt.test.mjs. Started by lexicon/seen.js (warmSoon).

import { keysOf, sentencesOf, unmarked } from "./librarysentence.js";
import { DIALECT_CODES, markTranslation } from "../lexicon/exampledata.js";
import { SIDE_WORDS, candidates, loadStore, noteFound, saveStore, sentenceFor, tapSentence } from "./readcheck.js";
import { states, uidOf } from "./deck.js";
import { stripMarks } from "../cardtext.js";

/** What a sentence of the examples file costs by where it is from (tools/build_examples.py): the word course's own first
 * ("b"), then Tatoeba's everyday ones; Wiktionary's are often old verse or slogans, Wikipedia's encyclopedic. */
export const sourceCost = (source) => ({ b: -3, w: 1.5, p: 1.5 })[String(source || "")[0]] || 0;
/** Nobody chose these sentences for the learner, so none about violence or sex comes up by itself (Tatoeba has many: "Sami shot
 * Layla in the head"), unless the card's own word is about it. Told by the translation. */
const HARSH = /\b(kill|murder|shot|shoot|stab|rape|suicid|corpse|dead bod|behead|bomb|terroris|tortur|sex|naked|porn|whore|drunk|cocaine|heroin|genocid|massacre|slaughter)/i;
export const harsh = (translation, meaning = "") => HARSH.test(translation) && !HARSH.test(meaning);
export const WORDS_AT_ONCE = 40;  // words looked for each time the app is opened
export const TEXTS_AT_ONCE = 40;  // ...in at most this many texts of the library
export const ENOUGH = 6;          // sentences seen with a word before the best of them is taken
export const LOOK_AGAIN = 14;     // days
/** The day kept with a word nothing was found for: without the examples file it is looked for again the next day, as the file
 * may have come by then ("Add words" brings it). */
export const triedDay = (today, hadExamples) => (hadExamples ? today : today - LOOK_AGAIN + 1);
export const TRIED_KEY = "tamkeenSentenceHunt";
const SLICE_MS = 6;
const UNSPACED = new Set(["ja", "zh", "th"]);
const DAY_MS = 86400000;

/**
 * Looks for `words` (cards) in the lines it is given. `lexeme(token)`: the key of the dictionary word a token is a form of,
 * or "" (no tables: words count as written only); `enough`: sentences seen with a word before it is let go. `take(line, {cost, translation, whole, own})` reads one line of text
 * (`whole`: it is one sentence with its translation, never cut; `own`: the text it is from); `left()`: how
 * many words still want sentences; `best()`: uid -> {s (⟦ ⟧ round the word), tr}.
 */
export function seeker(words, lang, { lexeme = null, enough = ENOUGH } = {}) {
  const wanted = new Map();  // uid -> {v, want, n, best}
  const starts = new Map();  // a first word's key -> the uids that begin with it
  const forms = new Map();   // a dictionary word's key -> uids (words of one part only)
  const put = (map, k, uid) => { if (k) map.has(k) ? map.get(k).add(uid) : map.set(k, new Set([uid])); };
  for (const v of words) {
    const uid = uidOf(v), text = unmarked(v.text).trim();
    if (UNSPACED.has(lang)) {
      const want = text.replace(/[\s\p{P}\p{S}]+/gu, "");
      if (want.length > 1) wanted.set(uid, { v, want, n: 0, best: null });  // (one character alone is mostly part of another word)
      continue;
    }
    const want = text.split(/\s+/).map((w) => keysOf(w, lang)).filter((w) => w.k);
    if (!want.length) continue;
    wanted.set(uid, { v, want, n: 0, best: null });
    put(starts, want[0].k, uid);
    put(starts, want[0].b, uid);
    if (lexeme && want.length === 1 && want[0].k.length >= 3) put(forms, lexeme(text), uid);
  }
  /** Does a translation say what the card says the word means? */
  const means = (uid, tr) => { const m = stripMarks(wanted.get(uid).v.meaning || "").trim(); return !!m && !!tr && markTranslation(tr, m).includes("⟦"); };
  /** Arabic and Persian: a token that is the word only once a letter in front is taken off may be another word (لقطة "scene"
   * is not ل + قطة "cat"). ال alone, with or without و, is safe; the others need the translation or the tables to agree. */
  const sure = (uid, token, key, want, tr) => key.k === want.k || /^[وف]?ال/u.test(key.k) && key.k.replace(/^[وف]?ال/u, "") === want.k.replace(/^ال/u, "")
    || means(uid, tr) || (!!lexeme && !!lexeme(token) && lexeme(token) === lexeme(unmarked(wanted.get(uid).v.text).trim().split(/\s+/)[0]));
  const same = (a, b) => !!a.k && (a.k === b.k || a.b === b.b || a.b === b.k || a.k === b.b);
  function offer(uid, s, cost, tr) {
    const it = wanted.get(uid);
    if (!it || !s || !sentenceFor({ text: it.v.text }, { s, src: "found" })) return;
    it.n++;
    if (!it.best || cost < it.best.cost) it.best = { s, tr, cost };
  }
  const open = (uid) => wanted.has(uid) && wanted.get(uid).n < enough;
  function take(line, { cost = 0, translation = "", whole = false, own = "" } = {}) {
    for (const s of whole ? [String(line)] : sentencesOf(line)) {
      if (/[⟦⟧]/u.test(s)) continue;
      const price = (uid, n) => cost + (whole && !means(uid, translation) ? 1.5 : 0) + Math.abs(n - 10) * 0.04 + (own && String(wanted.get(uid).v.episode_id ?? "") === own ? -1 : 0);
      if (UNSPACED.has(lang)) {
        if (s.length < 6 || s.length > 60) continue;
        for (const [uid, it] of wanted) {
          const at = open(uid) && !harsh(translation, it.v.meaning) ? s.indexOf(it.want) : -1;
          if (at >= 0) offer(uid, `${s.slice(0, at)}⟦${it.want}⟧${s.slice(at + it.want.length)}`, price(uid, s.length / 2.5), translation);
        }
        continue;
      }
      const raw = s.split(/\s+/).filter(Boolean);
      if (raw.length < 3 || (whole && raw.length > SIDE_WORDS + 1)) continue;  // (a word by itself shows nothing about reading it in a text)
      const keys = raw.map((w) => keysOf(w, lang)), n = Math.min(raw.length, 2 * SIDE_WORDS + 1);
      for (let i = 0; i < raw.length; i++) {
        const { k, b } = keys[i], hit = new Set();
        if (!k) continue;
        for (const uid of [...(starts.get(k) || []), ...(starts.get(b) || [])]) {
          const it = wanted.get(uid);
          if (hit.has(uid) || !open(uid) || harsh(translation, it.v.meaning) || !it.want.every((w, j) => keys[i + j] && same(keys[i + j], w))
            || !sure(uid, raw[i], keys[i], it.want[0], translation)) continue;
          hit.add(uid);
          offer(uid, tapSentence(raw, i, i + it.want.length - 1, lang), price(uid, n), translation);
        }
        if (!forms.size || k.length < 3) continue;
        for (const uid of forms.get(lexeme(raw[i])) || []) {
          if (!hit.has(uid) && open(uid) && !harsh(translation, wanted.get(uid).v.meaning)) offer(uid, tapSentence(raw, i, i, lang), price(uid, n) + 2, translation);
        }
      }
    }
  }
  return {
    take,
    left: () => [...wanted.keys()].filter(open).length,
    missing: () => [...wanted].filter(([, it]) => !it.best).map(([, it]) => it.v),
    best: () => new Map([...wanted].filter(([, it]) => it.best).map(([uid, it]) => [uid, { s: it.best.s, tr: it.best.tr }])),
  };
}

/** The words to look for now: those a check would take first, then the rest that were ever answered; never one that has a
 * sentence, or one looked for in the last LOOK_AGAIN days (`tried`: uid -> day). */
export function wordsWanted({ words, cards, store, today, tried = {}, langOf, lang }) {
  const mine = (words || []).filter((v) => v && !v.deleted && String(v.text || "").trim() && cards.has(uidOf(v)) && langOf(v) === lang
    && !(today - tried[uidOf(v)] < LOOK_AGAIN) && !sentenceFor(v, store.words[uidOf(v)]));
  const first = candidates({ words: mine, cards, store, now: today * DAY_MS, withoutSentence: true, today }).map((c) => c.word);
  return [...new Set([...first, ...mine])].slice(0, WORDS_AT_ONCE);
}

// ---------- on this device ----------
const readTried = () => { try { const t = JSON.parse(localStorage.getItem(TRIED_KEY)); return t && typeof t === "object" ? t : {}; } catch { return {}; } };
const running = new Set();

/** One hunt for `lang`, each time the app is opened. Quiet: whatever goes wrong, those words simply have no check yet. */
export async function huntSentences(lang) {
  if (running.has(lang)) return;
  running.add(lang);
  try { await hunt(lang); } finally { running.delete(lang); }
}

async function hunt(lang) {
  const [{ api, state }, { feature }, { readingDay, readingShare }, { detectLanguage }, { ordinaryScreen }, { lexemeOf }, { dictionaries }] = await Promise.all([
    import("../app.js"), import("../prototype.js"), import("./readsched.js"), import("../languages.js"), import("../components/ordinary.js"),
    import("../lexicon/words.js"), import("../lexicon/seen.js")]);
  if (!feature("reading_checks") || (feature("reading_share") && !readingShare())) return;
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  const idle = () => new Promise((r) => (typeof requestIdleCallback === "function" ? requestIdleCallback(() => r(), { timeout: 1000 }) : setTimeout(r, 30)));
  const free = async () => { await idle(); while (!ordinaryScreen()) await wait(3000); };
  const studying = () => ((state.status && state.status.settings) || {}).study_language === lang;
  let since = 0;
  const rest = async () => { if (performance.now() - since > SLICE_MS) { await free(); since = performance.now(); } return studying(); };

  await free();
  const [rows, r] = await Promise.all([api("/vocab"), api("/reviews")]);
  const words = Array.isArray(rows) ? rows : (rows && rows.vocab) || [], today = readingDay(), tried = readTried();
  const want = wordsWanted({ words, cards: states((r && r.reviews) || {}), store: loadStore(), today, tried, lang,
    langOf: (v) => v.language || detectLanguage(v.text, lang) });
  if (!want.length) return;
  const dicts = await dictionaries(lang), known = new Map();
  const lexeme = dicts && dicts.length ? (w) => {
    if (!known.has(w)) { const x = lexemeOf(w, lang, dicts); known.set(w, (x && x.key) || ""); }
    return known.get(w);
  } : null;
  await free();
  const look = seeker(want, lang, { lexeme });

  // 1. The learner's own library: the words' own sources first, then the newest. (`quiet`: only what is here, no download)
  const own = new Set(want.map((v) => String(v.episode_id ?? "")).filter(Boolean));
  const all = await api("/episodes?status=done&limit=1000").catch(() => null), texts = ((all && all.items) || []).sort((a, b) => own.has(String(b.id)) - own.has(String(a.id)));
  for (const ep of texts.slice(0, TEXTS_AT_ONCE)) {
    if (!look.left()) break;
    if (!(await rest())) return;
    const text = await api(`/episodes/${ep.id}/transcript?quiet=1`).catch(() => null);
    for (const seg of (text && text.segments) || []) { look.take(seg.text, { own: String(ep.id) }); if (!(await rest())) return; }
  }
  // 2. The examples file, for the words the library doesn't have; asked for by its name, which never downloads it.
  let more = null, readAll = false;
  const missing = look.missing();
  if (missing.length) {
    await free();
    const [data, { courseDialect }] = await Promise.all([api(`/lexicon/data/${lang}-examples`).catch(() => null),
      import("../examples.js")]);
    if (data && Array.isArray(data.sentences)) {
      const mine = DIALECT_CODES[courseDialect(lang)] || [];
      readAll = true;
      more = seeker(missing, lang, { lexeme, enough: Infinity }); // (all of it is read: the best may be the last)
      for (const [line, english, source] of data.sentences) {
        const dialect = String(source || "").split(":")[1] || "";
        if (!dialect || mine.includes(dialect)) more.take(line, { translation: String(english || ""), whole: true, cost: sourceCost(source) });
        if (!(await rest())) return;
      }
    }
  }
  // Kept at once, on the newest store: nothing else has it open on an ordinary screen.
  await free();
  const store = loadStore(), found = new Map([...(more ? more.best() : []), ...look.best()]);
  for (const v of want) {
    const got = found.get(uidOf(v));
    if (got) noteFound(store, uidOf(v), got.s, got.tr); else tried[uidOf(v)] = triedDay(today, readAll);
  }
  if (found.size) saveStore(store);
  try { localStorage.setItem(TRIED_KEY, JSON.stringify(Object.fromEntries(Object.entries(tried).filter(([, d]) => today - d < LOOK_AGAIN).slice(-500)))); } catch { /* storage unavailable */ }
}
