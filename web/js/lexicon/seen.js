// Seen words on screen: which words of a transcript or page are new to the learner.
//
// A word the learner has never tapped is drawn in purple; once tapped (looked up) it is "seen"
// and drawn like ordinary text, together with every other form of the same word. What is kept
// is the word's dictionary form (its lexeme, see ./words.js), never the spelling that was tapped.
// The list lives with the rest of the library (/api/lexemes: known_lexemes on the computer,
// lib.lexemes on the phone) and travels between devices with it.
//
// Arabic needs dictionaries to find a word's dictionary form, and Spanish, French and Italian get
// a table of word forms. Each is a small one-time download offered only to someone learning that
// language (offerDictionaries below). Until it is there, Arabic text is simply not coloured, and
// in the other three each spelling of a word counts as a different word.
//
// Unknown words (retired 2026-11-21): the popup's ? used to mark a word "I don't know this yet", drawn amber. The
// popup's ! (Important, a mark on the saved card) replaced it; see UNKNOWN below for what became of the marks.
//
// Shared by the desktop app and the phone.

import { api, h, saveSettings, state, toast } from "../app.js";
import { t } from "../i18n.js";
import { LANGUAGES, detectLanguage, langAttrs, onStudyLanguage, studyLanguage, wordRanges } from "../languages.js";
import { Dictionary, arabicCore, matchForm } from "./arabic.js";
import { LemmaTable } from "./romance.js";
import { JapaneseDictionary } from "./kuromoji.js";
import { ChineseDictionary } from "./chinese.js";
import { KoreanWords, romanize } from "./korean.js";
import { stressed } from "./russian.js";
import { lexemeOf, lexemesFor, markedTokens, needsDictionaries, pieceRanges, usesDictionaries, wholeTextOptions } from "./words.js";
import { feature } from "../prototype.js";
import { cardShades } from "./cardshade.js";
import { uidOf } from "../review/deck.js";
import { fold } from "../cardtext.js";
import { loadStore, noteTap, saveStore, tapSentence } from "../review/readcheck.js";
import { ordinaryScreen } from "../components/ordinary.js";
import { answeredIn, gameAnswers, offerHold } from "./offertime.js";

const settings = () => (state.status && state.status.settings) || {};

// ---------- the list ----------
const known = new Set();   // keys of every seen lexeme
// "Not known yet" (the popup's ?, drawn amber) was retired on 2026-11-21: the ! (Important, on the card) took its place.
// The marks already made stay in the list, as rows "unknown|" + key, and are left alone: nothing reads them, so those
// words show as new (purple) again, as they were before they were marked (marking one made it new as well).
const UNKNOWN = "unknown|";
// Words only looked up, not said to be known (prototype know_about, "You know about 85% of this"): rows "looked|" + key
// next to the word's own row. The texts show such a word as seen, as ever; only how much of a text is known leaves it
// out (knownWords below). Made from the day the prototype is on: earlier lookups can't be told from words marked known.
const LOOKED = "looked|";
const looked = new Set();  // keys of the words only looked up
const changed = new Set(); // called when the list or the cards change (onSeenChange)
const views = new Set();   // texts on screen that show it
let knownLoad = null;

const gone = new Set();    // course words' Known marks taken off (tombstones: courseknown.js)
const later = new Set();   // words first seen after the first Known conversion: never old ticks (courseknown.js)
async function fetchKnown() {
  const r = await api("/lexemes");
  known.clear();
  looked.clear();
  gone.clear();
  later.clear();
  for (const key of (r && r.keys) || []) if (!key.startsWith(UNKNOWN)) known.add(key);
  for (const key of [...known]) if (key.startsWith(LOOKED)) { known.delete(key); looked.add(key.slice(LOOKED.length)); }
  for (const key of (r && r.gone) || []) gone.add(key);
  for (const key of (r && r.after) || []) later.add(key);
}
/** The list, loaded once. `fresh` asks again (another device may have added to it). */
function loadKnown(fresh = false) {
  if (!knownLoad || fresh) knownLoad = fetchKnown().catch(() => { knownLoad = null; });
  return knownLoad;
}
function repaint() {
  for (const v of views) { v.paint(); if (v.onPaint) { try { v.onPaint(); } catch { /* a screen's own repaint */ } } }
  tellChanged();
}
function tellChanged(cards = false) { for (const fn of changed) { try { fn(cards); } catch { /* a listener's own trouble */ } } }
/** Call `fn(cards)` whenever the seen words change, or (`cards` true) a card is saved, changed or answered. Returns what
 * stops it. */
export function onSeenChange(fn) {
  changed.add(fn);
  return () => changed.delete(fn);
}
/** The words in the list, and which of them were only looked up: {known, looked}, two sets of keys (not to be changed). */
export async function knownWords() {
  await loadKnown();
  return { known, looked };
}

// ---------- words in your cards (prototype card_shade: lexicon/cardshade.js) ----------
// The saved words and their review log: asked again whenever a text opens (as the seen list is), and when the
// word popup saves a card (cardsChanged, components/wordbubble.js).
let cardRows = null, cardLog = null, cardsLoad = null, cardsAgain = null;
const shadeMaps = new Map(); // language -> {dicts, map}: key -> step
async function fetchCards() {
  const [rows, r] = await Promise.all([api("/vocab"), api("/reviews")]);
  cardRows = Array.isArray(rows) ? rows : [];
  cardLog = (r && r.reviews) || {};
  shadeMaps.clear();
}
function loadCards(fresh = false) {
  if (!cardsLoad || fresh) cardsLoad = fetchCards().catch(() => { cardsLoad = null; });
  return cardsLoad;
}
/** The steps of the card words in `lang`, keyed as the texts are keyed with `dicts`; null until the cards are loaded. */
function shadesFor(lang, dicts) {
  if (!cardRows || !dicts) return null;
  const had = shadeMaps.get(lang);
  if (had && had.dicts === dicts) return had.map;
  const map = cardShades(cardRows, {
    lang,
    keyOf: (text) => (lexemeOf(text, lang, dicts) || {}).key || "",
    logOf: (c) => cardLog[uidOf(c)],
    langOf: (c) => c.language || detectLanguage(c.text, lang),
  });
  shadeMaps.set(lang, { dicts, map });
  return map;
}
/** Read the cards again and paint every text on screen with them (a card saved or answered meanwhile). */
function refreshShades() {
  if (!feature("card_shade")) return;
  clearTimeout(cardsAgain);
  cardsAgain = setTimeout(() => loadCards(true).then(() => {
    for (const v of views) v.shades = shadesFor(v.lang, v.dicts);
    repaint();
  }), 800);
}
/** A card was saved, changed or answered: the words on screen take its shade (prototype card_shade). */
export const cardsChanged = () => { refreshShades(); tellChanged(true); };

// ---------- a card's word looked up in a text (prototype reading_checks: review/readcheck.js) ----------
// Tapping a word that is already one of your cards means it wasn't recognised there: it is kept, with the sentence it
// was met in, for a reading check in the reviewer. Matched by its spelling (no vowel marks) or by its dictionary form.
const tapMaps = new Map(); // language -> {rows, dicts, byText, byKey}
async function tappedCard(view, tokens, i, j) {
  const dicts = (await dictionaries(view.lang).catch(() => null)) || [];
  let m = tapMaps.get(view.lang);
  if (!m || m.rows !== cardRows || m.dicts !== dicts) {
    m = { rows: cardRows, dicts, byText: new Map(), byKey: new Map() };
    const keyed = dicts.length > 0 || !needsDictionaries(view.lang);
    for (const c of cardRows || []) {
      if (!c || c.deleted || !c.text) continue;
      if ((c.language || detectLanguage(c.text, view.lang)) !== view.lang) continue;
      const uid = uidOf(c), f = fold(c.text);
      if (f && !m.byText.has(f)) m.byText.set(f, uid);
      const key = keyed ? (lexemeOf(c.text, view.lang, dicts) || {}).key : "";
      if (key && !m.byKey.has(key)) m.byKey.set(key, uid);
    }
    tapMaps.set(view.lang, m);
  }
  const text = fold(tokens.slice(i, j + 1).join(" "));
  if (text && m.byText.has(text)) return m.byText.get(text);
  const lex = i === j && view.lexemes ? view.lexemes[i] : null;
  return lex && lex.key && m.byKey.has(lex.key) ? m.byKey.get(lex.key) : null;
}
function noteTapped(view, tokens, i, j) {
  // (Looked up before the language's dictionaries are here: the moment to offer them, once the word's popup closes.)
  if (view.missing && !declined(view.lang)) offers.need(view.lang);
  if (!feature("reading_checks")) return;
  const fresh = !view.tapCards;  // (the cards read again once per text: one saved since is found too)
  view.tapCards = true;
  loadCards(fresh).then(() => tappedCard(view, tokens, i, j)).then((uid) => {
    if (!uid) return;
    const store = loadStore();
    noteTap(store, uid, tapSentence(tokens, i, j, view.lang));
    saveStore(store);
  }).catch(() => { /* a reading check is never worth an error */ });
}

/** Mark lexemes (what lexemesFor / lexemeOf return) as seen. */
/**
 * Which of `words` (one line's words, in `lang`, as languages.wordRanges cuts them) the reader has seen: a Set of their
 * indexes. A word counts when its lexeme is in the seen list (drawn white, not purple, in the player, reader, books
 * and reels), matched as the texts match it (words.lexemesFor), so another form counts too (vendo when vender was
 * seen) where the language's form table is downloaded. Waits for the list and the dictionaries; an empty Set when
 * they can't be had (the Muffles' first line then waits for this instead of showing only their script).
 */
export async function seenOf(words, lang) {
  const out = new Set();
  try {
    await loadKnown();
    const dicts = (await dictionaries(lang)) || [];
    const found = lexemesFor(words, lang, dicts) || [];
    found.forEach((l, i) => { if (l && l.key && known.has(l.key)) out.add(i); });
  } catch { /* nothing known to have been seen */ }
  return out;
}

/** Which of these lexeme keys are in the seen list: a Set of them (empty when the list can't be had). */
export async function seenKeys(keys) {
  try { await loadKnown(); } catch { return new Set(); }
  return new Set((keys || []).filter((k) => known.has(k)));
}

/** Which of these keys were seen before the first Known conversion (course words' old ticks are read from these). */
export async function seenBeforeKeys(keys) {
  try { await loadKnown(); } catch { return new Set(); }
  return new Set((keys || []).filter((k) => known.has(k) && !later.has(k)));
}

/** Which of these keys were in the list and were taken off (only course words' Known marks are told: `course|…`). */
export async function removedKeys(keys) {
  try { await loadKnown(); } catch { return new Set(); }
  return new Set((keys || []).filter((k) => gone.has(k) && !known.has(k)));
}

export async function markLexemes(items, { lookup = false } = {}) {
  items = (items || []).filter((it) => it && it.key);
  const fresh = [];
  for (const it of items) if (!known.has(it.key)) { known.add(it.key); fresh.push(it); }
  if (!lookup) saidKnown(items);
  if (!fresh.length) return 0;
  // (a word new until this lookup: noted as only looked up)
  const only = lookup && feature("know_about") ? fresh : [];
  for (const it of only) looked.add(it.key);
  repaint();
  try {
    await api("/lexemes", { method: "POST", body: { items: [
      ...fresh.map(({ key, lemma, pos, root }) => ({ key, lemma, pos, root })),
      ...only.map(({ key, lemma }) => ({ key: LOOKED + key, lemma, pos: "looked", root: "" })),
    ] } });
  } catch (e) {
    for (const it of fresh) known.delete(it.key);
    for (const it of only) looked.delete(it.key);
    repaint();
    toast(`Couldn't save that word as seen: ${e.message}`, { error: true });
    return 0;
  }
  return fresh.length;
}

/** Make lexemes count as new again. Takes keys or lexemes. */
export async function forgetLexemes(items) {
  const keys = (items || []).map((it) => (typeof it === "string" ? it : it && it.key)).filter((k) => k && known.has(k));
  if (!keys.length) return 0;
  const only = keys.filter((k) => looked.has(k));
  for (const k of keys) known.delete(k);
  for (const k of only) looked.delete(k);
  repaint();
  try { await api("/lexemes/forget", { method: "POST", body: { keys: [...keys, ...only.map((k) => LOOKED + k)] } }); }
  catch (e) {
    for (const k of keys) known.add(k);
    for (const k of only) looked.add(k);
    repaint();
    toast(e.message, { error: true });
    return 0;
  }
  return keys.length;
}
/** Words the learner says they know: no longer "only looked up" (their own rows stay as they are). */
function saidKnown(items) {
  const keys = items.map((it) => it.key).filter((k) => looked.has(k));
  if (!keys.length) return;
  for (const k of keys) looked.delete(k);
  tellChanged();
  api("/lexemes/forget", { method: "POST", body: { keys: keys.map((k) => LOOKED + k) } })
    .catch(() => { for (const k of keys) looked.add(k); tellChanged(); });
}


// Something else changed the list (the first-run common words, a sync): read it again.
if (typeof window !== "undefined") {
  window.addEventListener("tamkeen:lexemes", () => loadKnown(true).then(repaint));
}

// ---------- dictionaries ----------
const loaded = new Map(); // language -> promise of its dictionaries

/**
 * The dictionaries for a language: [] when it has none, null when it has some to download and
 * they haven't been downloaded.
 */
export function dictionaries(lang) {
  if (!usesDictionaries(lang)) return Promise.resolve([]);
  if (!loaded.has(lang)) {
    loaded.set(lang, readDictionaries(lang).catch((e) => { console.warn("Dictionaries failed to load", e); return null; })
      .then((d) => { if (!d) loaded.delete(lang); return d; }));
  }
  return loaded.get(lang);
}

async function readDictionaries(lang) {
  const st = await api(`/lexicon/status?lang=${lang}`);
  if (!st.installed) return null;
  const dicts = [];
  for (const name of st.names) {
    if (name === "ja") { dicts.push(new JapaneseDictionary(await api("/lexicon/data/ja", { bytes: true }))); continue; } // binary
    const data = await api(`/lexicon/data/${name}`);
    dicts.push(data && data.kind === "lemmas" ? new LemmaTable(data) : data && data.kind === "zh" ? new ChineseDictionary(data)
      : data && data.kind === "ko" ? new KoreanWords(data) : new Dictionary(data));
  }
  return dicts;
}

export const lexiconStatus = (lang) => api(`/lexicon/status?lang=${lang}`);

/**
 * For choosing an example sentence the learner can read (examples.js, "Add words"): a function that says how
 * many words of a sentence are still new to the learner (never seen), every form of a word
 * counting as that word, and `word` itself (the card's) not counted. Null when that can't be told: the
 * language's word tables aren't on the device, or nothing has been seen yet. Never downloads anything.
 */
export async function newWordCounter(lang, word) {
  const [dicts] = await Promise.all([dictionaries(lang).catch(() => null), loadKnown()]);
  const usable = dicts === null && !needsDictionaries(lang) ? [] : dicts;
  if (usable === null || !known.size) return null;
  const target = lexemeOf(word, lang, usable);
  return (text) => {
    const s = String(text || "");
    const lex = lexemesFor(wordRanges(s, lang).map(([a, b]) => s.slice(a, b)), lang, usable) || [];
    let n = 0;
    for (const l of lex) {
      if (!l || (target && l.key === target.key)) continue;
      if (!known.has(l.key)) n++;
    }
    return n;
  };
}

/** A word's pronunciation from the language's downloaded table (English: US IPA from the CMU
 * Pronouncing Dictionary; Thai: Paiboon romanization, ./readings.js), or "" when there is none.
 * Korean needs no table: its Revised Romanization is worked out from the letters (./korean.js).
 * Never asks to download anything. */
export async function pronounceWord(word, lang) {
  if (lang === "th") return import("./readings.js").then((m) => m.thaiReading(word));
  if (lang === "hi") return import("./readings.js").then((m) => m.hindiReading(word)); // (by rule, or the table's)
  if (lang === "ko") { const w = String(word ?? "").trim().replace(/^[\s\p{P}]+|[\s\p{P}]+$/gu, ""); return /[가-힣]/.test(w) ? romanize(w) : ""; }
  if (lang !== "en") return "";
  const dicts = await dictionaries(lang);
  const table = (dicts || []).find((d) => d instanceof LemmaTable);
  if (!table) return "";
  const { pronunciation } = await import("./english.js");
  return pronunciation(word, table);
}

/** Download a language's dictionaries, then colour whatever is on screen. */
export async function downloadDictionaries(lang) {
  const st = await api("/lexicon/download", { method: "POST", body: { lang } });
  loaded.delete(lang);
  if (declined(lang)) setDeclined(lang, false).catch(() => {});
  if (offerShown && offerShown.lang === lang) offerShown.close(); // downloaded another way (Settings) meanwhile
  for (const v of views) if (v.lang === lang) v.analyze();
  window.dispatchEvent(new CustomEvent("tamkeen:dictionaries", { detail: { lang, installed: true } })); // (lexicon/readings.js)
  return st;
}

export async function removeDictionaries(lang) {
  const st = await api("/lexicon/remove", { method: "POST", body: { lang } });
  loaded.delete(lang);
  window.dispatchEvent(new CustomEvent("tamkeen:dictionaries", { detail: { lang, installed: false } }));
  for (const v of views) if (v.lang === lang) v.analyze();
  return st;
}

/** Settings' line about a language's dictionaries: whether they are here, with a button to
 * download or remove them. Stays empty for languages that need none. */
export function dictionariesRow(lang) {
  const el = h(`<div class="lex-row small" hidden></div>`);
  if (!usesDictionaries(lang)) return el;
  const name = (LANGUAGES[lang] || {}).name || "";
  const paint = async () => {
    let st;
    try { st = await lexiconStatus(lang); } catch { return; }
    const mb = Math.max(1, Math.round(st.bytes / 1e6));
    el.hidden = false;
    el.innerHTML = st.installed
      ? `<span>✓ ${name} word dictionaries are on this device (${mb} MB). Words you have never tapped show in <span class="lex-new-sample">purple</span>.</span>
         <button type="button" class="ghost" data-act="remove">Remove</button>
         ${lang === "ru" ? `<label class="lex-stress"><input type="checkbox" data-act="stress" ${settings().ru_stress !== false ? "checked" : ""}> Show stress marks (ла́дно)</label>` : ""}`
      : needsDictionaries(lang)
        ? `<span>${name} word dictionaries aren't on this device, so new words can't be shown in <span class="lex-new-sample">purple</span>.</span>`
        : `<span>${name} word dictionaries aren't on this device, so each spelling of a word counts as a different word.</span>`;
    el.innerHTML += st.installed ? "" : `
         <button type="button" data-act="get">Download (about ${mb} MB)</button>`;
  };
  el.addEventListener("click", async (e) => {
    const b = e.target.closest("button[data-act]");
    if (!b) return;
    b.disabled = true;
    try {
      if (b.dataset.act === "get") { b.textContent = "Downloading…"; await downloadDictionaries(lang); toast(`${name} dictionaries are ready.`); }
      else await removeDictionaries(lang);
    } catch (err) { toast(err.message, { error: true }); }
    paint();
  });
  el.addEventListener("change", async (e) => {
    if (e.target.dataset.act !== "stress") return;
    await saveSettings({ ru_stress: e.target.checked }).catch((err) => toast(err.message, { error: true }));
    repaint();
  });
  paint();
  return el;
}

/** Has the learner said "not now" to this language's download? (An older answer of plain
 * `true` was about Arabic, the only language that had one.) */
const declined = (lang) => {
  const v = settings().lexicon_declined;
  return v === true ? lang === "ar" : Array.isArray(v) && v.includes(lang);
};
function setDeclined(lang, on) {
  const v = settings().lexicon_declined;
  const list = new Set(v === true ? ["ar"] : Array.isArray(v) ? v : []);
  if (on) list.add(lang); else list.delete(lang);
  return saveSettings({ lexicon_declined: [...list] });
}

// What the offer shows for each language: forms of one word, and who made the files.
const EXAMPLES = { ar: "كتب، يكتبون، سأكتبها", es: "hablo, hablaste, háblame", fr: "parle, parlons, parlez-moi", it: "parlo, parliamo, parlami",
  ru: "говорю, сказала, скажи", en: "run, ran, running", tl: "kumain, kakain, kinain", ja: "食べる、食べました、食べている", zh: "学习、學習",
  pt: "falo, falamos, fale-me", ca: "parlo, parlem, digues-m'ho", ceb: "mokaon, mikaon, gikaon",
  de: "spreche, sprach, fängt … an",
  fa: "می‌خواهم، خواستم، نمی‌خواهید",
  hi: "करता, किया, करूँगा",
  ko: "먹어요, 먹었어요, 먹고 싶어요",
  la: "amō, amāvit, amātus" };
// Japanese and Chinese: a dictionary that does more than the other languages' tables.
const READERS = {
  ja: "For Japanese that needs a dictionary: it splits Japanese text into real words, so a tap lands on the whole word, gives each word's dictionary form, and shows furigana (small kana over kanji). It is IPADIC, from the Nara Institute of Science and Technology",
  zh: "For Chinese that needs a dictionary: it splits Chinese text into real words, so a tap lands on the whole word, shows pinyin over the characters coloured by tone, and treats simplified and traditional characters as the same word. It is CC-CEDICT with word counts from wordfreq",
};
const SOURCES = {
  tl: "the wordfreq word list for Filipino, which the app checks the roots it finds against (kumain, kakain, kinain: kain)",
  ceb: "a list of the commonest Bisaya words, counted from Bisaya web text in the OPUS NLLB collection, which the app checks the roots it finds against (mokaon, mikaon, gikaon: kaon)",
  en: "open word lists (Michal Měchura's lemmatization list and the wordfreq word counts) and the CMU Pronouncing Dictionary, which gives the US pronunciation shown in the word popup",
  ru: "the OpenRussian.org dictionary, which also gives each word's stress, so Russian text can show it (ла́дно)",
  fa: "Wiktionary's Persian words and verb tables, with the wordfreq word counts",
  hi: "the inflection tables of English Wiktionary's Hindi words and the wordfreq word counts (करता, किया, करूँगा: करना), with Wiktionary's reading of the words the app's own reading rule gets wrong",
  ko: "the Korean words of Wiktionary with their verb stems, counted in Korean film and TV subtitles, which the app checks the dictionary forms it finds against (먹었어요: 먹다, 학교에서: 학교)",
  la: "the inflection tables of English Wiktionary's Latin words (puellārum: puella, amāvit: amō), with words counted in Project Gutenberg's Latin books to choose between two words that share a form; macrons are ignored",
};
const WORD_LISTS = "open word lists (Michal Měchura's lemmatization lists and the wordfreq word counts)";

let offering = false;
let offerShown = null; // {lang, close} while the offer is on screen
/**
 * Ask someone learning Arabic whether to download its dictionaries, unless they are already here or the
 * answer was "not now" (Settings keeps the offer). `force` shows it regardless of an earlier "not now".
 * Nothing but a tap that asks for them calls this straight away: the rest is held (offers, below).
 * `ok`: asked just before the box is drawn; resolves to false when it says no (try again later).
 */
export async function offerDictionaries(lang, force = false, ok = null) {
  if (!usesDictionaries(lang) || (!force && declined(lang))) return true;
  if (document.documentElement.classList.contains("embed")) return true; // the player shown inside another app
  if (offering) return false;

  let st;
  try { st = await lexiconStatus(lang); } catch { return true; } // (no connection: the next start asks again)
  if (st.installed) return true;
  if (offering || (ok && !ok())) return false;
  offering = true;
  const name = (LANGUAGES[lang] || {}).name || "This language's";
  const mb = Math.max(1, Math.round(st.bytes / 1e6));
  const el = h(`<div class="lex-offer-back"><div class="lex-offer" role="dialog" aria-modal="true" aria-labelledby="lex-offer-title">
      <h2 id="lex-offer-title">${name} word dictionaries</h2>
      <p>Tamkeen can show which words are <span class="lex-new-sample">new to you</span>: a word you have
        never tapped is drawn in purple, and once you tap one, every form of that word counts as seen
        (<span class="ar" ${langAttrs(lang)}>${EXAMPLES[lang] || ""}</span>).</p>
      ${READERS[lang] ? `<p>${READERS[lang]}: a <strong>one-time download of about ${mb} MB</strong>. It stays on this
        device and nothing about you is sent anywhere.</p>` : needsDictionaries(lang)
    ? `<p>For ${name} that needs dictionaries: a <strong>one-time download of about ${mb} MB</strong>, made by the
        CAMeL Lab at New York University Abu Dhabi (Standard, Egyptian, Levantine and Gulf Arabic).
        They stay on this device and nothing about you is sent anywhere.</p>`
    : `<p>For ${name} that needs a table of word forms: a <strong>one-time download of about ${mb} MB</strong>, made from
        ${SOURCES[lang] || WORD_LISTS}. It stays on this
        device and nothing about you is sent anywhere. Without it, each spelling of a word counts as a different word.</p>`}
      <p class="small muted" id="lex-offer-note">You can do this later from Settings.</p>
      <div class="row lex-offer-actions">
        <button type="button" class="primary" data-act="get">Download</button>
        <button type="button" data-act="later">Not now</button>
      </div>
    </div></div>`);
  const close = () => { offering = false; offerShown = null; el.remove(); };
  offerShown = { lang, close };
  el.querySelector("[data-act=later]").onclick = () => {
    setDeclined(lang, true).catch(() => {});
    close();
  };
  el.querySelector("[data-act=get]").onclick = async (e) => {
    const note = el.querySelector("#lex-offer-note");
    e.target.disabled = true;
    e.target.textContent = "Downloading…";
    note.textContent = "This takes a few seconds.";
    try {
      await downloadDictionaries(lang);
      close();
      toast(`${name} dictionaries are ready. New words now show in purple.`);
    } catch (err) {
      e.target.disabled = false;
      e.target.textContent = "Try again";
      note.textContent = err.message;
      note.classList.add("lex-offer-error");
    }
  };
  document.body.append(el);
  return true;
}

// Choosing a language with dictionaries as the one to learn (first run, Settings, or an install that was already
// learning it when this arrived) brings up the offer, but not at once: it is held until they have answered something in
// the language and are back on an ordinary screen, so it is never over a first card or a first battle (offertime.js).
// The first-run questions (components/onboarding.js) come before all of it.
const firstRunShowing = () => !settings().onboarded && !settings().welcome_seen;
const offers = offerHold({
  ordinary: (needed) => (needed || !firstRunShowing()) && !offering && ordinaryScreen({ reading: needed }),
  async answered(lang) {
    const [words, r] = await Promise.all([api("/vocab"), api("/reviews")]);
    return answeredIn(lang, { words, log: (r && r.reviews) || {}, game: gameAnswers() || (settings().game_state || {}).review || {}, langOf: (c) => c.language || detectLanguage(c.text, lang) });
  },
  offer: (lang, ok) => offerDictionaries(lang, false, ok),
});
onStudyLanguage((code) => {
  if (typeof document === "undefined") return;
  warmSoon(code);
  offers.drop(); // (the offer held for the language learned before)
  if (!quietly(code) && usesDictionaries(code) && !declined(code)) offers.hold(code);
});

// ---------- the quick first run: the dictionaries come by themselves ----------
// Prototype "quick_start" (the owner's pick, 2026-12-01: "B, unless this is auto blocked by the users computer maybe it
// will need a permissions prompt"): no box. Once the language is chosen, its word forms and its free meanings dictionary
// (meanings.js: a few MB, from Tamkeen's own site) download in the background. Nothing here asks the device for
// permission on any version: the computer app fetches them itself, the phones and the web app with an ordinary web
// request, and they are stored in the app's own storage, well under any limit. If a download fails anyway (offline, a
// firewall, the browser refusing storage in a private window), nothing is said: it is tried again the next time the app
// starts, and the word popup's own "Download the dictionary" button still works meanwhile. A phone saving data is left
// alone (the button is there). Arabic's dictionaries (CAMeL, their own licence) still ask, as before.
const quietTried = new Set();
const savingData = () => {
  const c = typeof navigator !== "undefined" ? navigator.connection : null;
  return !!c && (c.saveData === true || /(^|-)2g$/.test(String(c.effectiveType || "")));
};
/** True when the quick first run takes care of this language's dictionaries (then there is no offer box). */
function quietly(lang) {
  if (!feature("quick_start") || needsDictionaries(lang) || lang === "ar") return false;
  if (firstRunShowing() || quietTried.has(lang) || savingData()) return true;
  quietTried.add(lang);
  setTimeout(async () => {
    try {
      const { downloadMeanings, meaningsStatus } = await import("../meanings.js");
      if (!(await meaningsStatus(lang)).installed) await downloadMeanings(lang); // (its word forms come with it)
      else if (usesDictionaries(lang)) {
        const st = await lexiconStatus(lang);
        if (!st.installed) await downloadDictionaries(lang);
      }
    } catch (e) { console.warn("The dictionaries will be tried again at the next start", e); }
  }, 1500);
  return true;
}
// The list of seen words and the language's dictionaries (Arabic's four are 15 MB, about a second to read on a
// phone) are read once the app has started and is idle, so the first thing opened is coloured at once instead
// of after them. Nothing is downloaded here: dictionaries() reads only those already on the device.
function warmSoon(code) {
  const go = () => { if (studyLanguage() === code) { loadKnown(); dictionaries(code).catch(() => {}); } };
  const idle = typeof requestIdleCallback === "function" ? (fn) => requestIdleCallback(fn, { timeout: 4000 }) : (fn) => setTimeout(fn, 1500);
  setTimeout(() => idle(go), 1500);
  // (then, well after the start: real sentences on this device for words that have none, for the reading checks)
  setTimeout(() => { if (studyLanguage() === code) import("../review/sentencehunt.js").then((m) => m.huntSentences(code)).catch((e) => console.warn("No sentences looked for", e)); }, 20000);
}
if (typeof window !== "undefined") {
  window.addEventListener("tamkeen:onboarded", (e) => {
    const lang = (e.detail && e.detail.lang) || settings().study_language;
    if (!quietly(lang) && usesDictionaries(lang)) offers.hold(lang);
  });
  window.addEventListener("tamkeen:dictionaries", (e) => { if (e.detail.installed) offers.drop(e.detail.lang); });
}

// ---------- things to do once per language, when its words can first be worked out ----------
const started = new Set();
function onceReady(lang, dicts) {
  if (dicts.length || lang === "ru") upgradeKeys(lang, dicts).catch((e) => console.warn("Converting seen words failed", e));
  if (started.has(lang)) return;
  started.add(lang);
  // The first-run "I've already started" answer: that language's commonest words count as seen
  // (web/js/commonwords.js, the onboarding's own file; it clears the setting when it is done).
  if ((settings().common_words_pending || []).includes(lang)) {
    import("../commonwords.js").then((m) => m.addCommonWords(lang, dicts)).catch((e) => { started.delete(lang); console.warn(e); });
  }
  backfill(lang, dicts).catch((e) => { started.delete(lang); console.warn("Counting earlier words failed", e); });
}

// Russian is converted twice: once for е/ё and stress marks (no table needed), once for its table.
const UPGRADES = { es: "es:lemmas1", fr: "fr:lemmas1", it: "it:lemmas1", ru: "ru:lemmas1", en: "en:lemmas1", tl: "tl:lemmas1", ja: "ja:lemmas1", zh: "zh:lemmas1",
  pt: "pt:lemmas1", ca: "ca:lemmas1", ceb: "ceb:lemmas1", de: "de:lemmas1", fa: "fa:lemmas1", hi: "hi:lemmas1", ko: "ko:lemmas1",
  la: "la:lemmas1" };
const upgradeMark = (lang, dicts) => (lang === "ru" && !dicts.length ? "ru:yo1" : dicts.length ? UPGRADES[lang] : null);
const upgrading = new Set();
/** Seen words kept before a language had its word table were kept by spelling (es|hablas|x).
 * Once the table is here, each of those also counts for its dictionary form (es|hablar|x), so
 * nothing seen turns new again. The old entries stay: they are harmless. Once per device per
 * table version (remembered in `lexemes_backfilled`, next to the other once-only jobs). */
async function upgradeKeys(lang, dicts) {
  const mark = upgradeMark(lang, dicts);
  if (!mark || upgrading.has(lang) || (settings().lexemes_backfilled || []).includes(mark)) return;
  upgrading.add(lang);
  try {
    await loadKnown();
    const items = [];
    for (const key of known) {
      const [code, word] = key.split("|");
      if (code !== lang || !word) continue;
      const x = lexemeOf(word, lang, dicts);
      if (x && x.key !== key) items.push(x);
    }
    await markLexemes(items);
    await saveSettings({ lexemes_backfilled: [...new Set([...(settings().lexemes_backfilled || []), mark])] });
  } finally {
    upgrading.delete(lang);
  }
}

/** Tokens of `sentence` that are the word `text` (compared the way lexemes are, not letter for letter). */
function findIn(tokens, text, lang) {
  const same = lang === "ar" ? (t) => matchForm(arabicCore(t)) : (t) => (lexemeOf(t, lang) || {}).key || "";
  const wanted = new Set(String(text || "").split(/\s+/).map(same).filter(Boolean));
  return tokens.map((t, i) => (wanted.has(same(t)) ? i : -1)).filter((i) => i >= 0);
}

/** Words tapped or saved before seen words were kept are seen too. Done once per language on each device. */
async function backfill(lang, dicts) {
  const done = settings().lexemes_backfilled || [];
  if (done.includes(lang)) return;
  const [lookups, vocab] = await Promise.all([api("/lexemes/lookups").catch(() => []), api("/vocab").catch(() => [])]);
  const found = [];
  const take = (tokens, picked, word) => {
    const all = lexemesFor(tokens, lang, dicts) || [];
    const hits = picked.map((i) => all[i]).filter(Boolean);
    if (hits.length) found.push(...hits);
    else for (const piece of String(word || "").split(/\s+/)) found.push(lexemeOf(piece, lang, dicts)); // no usable sentence
  };
  for (const d of lookups || []) {
    if (detectLanguage(d.word, lang) !== lang) continue;
    const { tokens, marked } = markedTokens(d.sentence);
    take(tokens, marked, d.word);
  }
  for (const v of vocab || []) {
    if (detectLanguage(v.text, lang) !== lang) continue;
    const tokens = String(v.sentence || "").replace(/[⟦⟧]/g, "").split(/\s+/).filter(Boolean);
    take(tokens, findIn(tokens, v.text, lang), v.text);
  }
  await markLexemes(found.filter(Boolean));
  await saveSettings({ lexemes_backfilled: [...new Set([...(settings().lexemes_backfilled || []), lang])] });
}

// ---------- a text on screen ----------
/**
 * Colour the words of a text by whether they have been seen. `tokens` are its words, `els` the
 * elements showing them (same order). Returns at once; the colours appear when the list (and,
 * for Arabic, the dictionaries) have loaded.
 *
 *   .isNew(i)            has word i never been seen? (false while loading, and for non-words)
 *   .markSeen(i, j)      words i..j were tapped: they and every form of them are now seen
 *   .markNew(i, j)       make them new again
 *   .toggleKnown(i)      word i held: known if new, new if known (with Undo); false if it can't be
 *   .menuItems(i, j)     entries for the right-click menu ("Mark as seen" / "Mark as new")
 *   .paint(list, first)  colour other elements showing words first, first+1, ... (video captions)
 *   .onPaint             set to a function to be told whenever colours change
 *   .close()             the screen is going away
 * `start`: the word on screen first (a player opened part way through): its piece is coloured first.
 * `wait`: a promise (a YouTube player loading: player.js) the words off screen wait for, up to 1.5 s.
 */
export function seenWords({ tokens, lang, els, wait = null, start = 0 }) {
  const view = {
    lang, lexemes: null, onPaint: null, shades: null, dicts: null,
    isNew: (i) => !!(view.lexemes && view.lexemes[i] && !known.has(view.lexemes[i].key)),
    /** Word i's card step (lexicon/cardshade.js), or undefined when it is not one of your cards (or card_shade is off). */
    shadeOf: (i) => (view.shades && view.lexemes && view.lexemes[i] ? view.shades.get(view.lexemes[i].key) : undefined),
    canMark: (i) => !!(view.lexemes && view.lexemes[i]),
    /** Element `el` coloured as word i is: new (purple), one of your cards (its step), or plain. Only the colour, the
     *  text is left as it is: also for the words shown somewhere else ("Type what you hear" shows what was said). */
    mark(el, i) {
      // A card word shows its card's step instead of new or seen (prototype card_shade; app.css .w[data-cs]).
      const step = view.shadeOf(i);
      el.classList.toggle("new", step === undefined && view.isNew(i));
      if (step === undefined) { if (el.dataset.cs !== undefined) delete el.dataset.cs; }
      else if (el.dataset.cs !== String(step)) el.dataset.cs = String(step);
    },
    paint(list = els, first = 0) {
      // Russian with its table: the words show their stress (ла́дно), unless switched off in Settings.
      const stress = lang === "ru" && view.table && settings().ru_stress !== false;
      for (let k = 0; k < list.length; k++) {
        const el = list[k];
        view.mark(el, first + k);
        if (stress || el.dataset.stressed) {
          const text = stress ? stressed(tokens[first + k], view.table) : tokens[first + k];
          if (el.textContent !== text) el.textContent = text;
          if (stress) el.dataset.stressed = "1"; else delete el.dataset.stressed;
        }
      }
    },
    range: (i, j = i) => (view.lexemes ? view.lexemes.slice(i, j + 1).filter(Boolean) : []),
    // (Looked up: seen. One of your cards looked up: kept for a reading check, prototype reading_checks.)
    markSeen: (i, j = i) => { noteTapped(view, tokens, i, j); return markLexemes(view.range(i, j), { lookup: true }); },
    markNew: (i, j = i) => forgetLexemes(view.range(i, j)),
    /**
     * Word i was held (pressed and let go, components/phrasepick.js onHold): a new word
     * becomes known without the popup opening, and a known one new again, with Undo. False when it
     * can't be marked (not a word, or the language's dictionaries aren't ready), for the screen to do
     * something else.
     */
    toggleKnown(i) {
      const words = view.range(i, i);
      if (!words.length) return false;
      const name = String(tokens[i] || "").trim();
      if (words.some((w) => !known.has(w.key))) {
        markLexemes(words);
        toast(t("“{0}” marked as known", name), { timeout: 3500, action: { label: t("Undo"), run: () => forgetLexemes(words) } });
      } else {
        forgetLexemes(words);
        toast(t("“{0}” is new again", name), { timeout: 3500, action: { label: t("Undo"), run: () => markLexemes(words) } });
      }
      return true;
    },
    /** The right-click menu's entry for words i..j: mark as seen without looking them up, or as new again. */
    menuItems(i, j = i) {
      const words = view.range(i, j);
      if (!words.length) return [];
      return [words.some((w) => !known.has(w.key))
        ? { label: "✓ Mark as seen", run: () => markLexemes(words) }
        : { label: "↺ Mark as new", run: () => forgetLexemes(words) }];
    },
    async analyze() {
      // The owner, 2026-11-21: "it takes a long time for the purple words ... to show up". The dictionaries
      // are usually in memory already (warmed after the app starts, below), and the list of seen words is
      // asked for again only to catch another device's taps: with a copy here the colours don't wait for it.
      const shown = performance.now();
      const shade = feature("card_shade");
      const hadCards = !!cardsLoad;
      const cardsNow = shade ? loadCards(true) : null; // (asked again each time, as the seen list is)
      const hadList = !!knownLoad;
      const fresh = loadKnown(true);
      if (hadList) fresh.then(() => { if (views.has(view) && view.lexemes) { view.paint(); if (view.onPaint) view.onPaint(); } });
      const [dicts] = await Promise.all([dictionaries(lang), hadList ? null : fresh, hadCards ? null : cardsNow]);
      if (!views.has(view)) return;
      // No dictionaries yet: Arabic isn't coloured; Spanish, French and Italian go by spelling.
      const usable = dicts === null && !needsDictionaries(lang) ? [] : dicts;
      view.table = (usable || []).find((d) => d instanceof LemmaTable) || null;
      view.missing = dicts === null; // (the first word tapped offers them: markSeen)
      if (usable === null) { view.lexemes = null; return; }
      onceReady(lang, usable);
      if (shade) {
        view.dicts = usable;
        view.shades = shadesFor(lang, usable);
        // (a copy of the cards was here already: the colours didn't wait; the fresh copy paints again)
        if (hadCards) cardsNow.then(() => { if (!views.has(view) || !view.lexemes) return; view.shades = shadesFor(lang, view.dicts); view.paint(); if (view.onPaint) view.onPaint(); });
      }
      // A piece at a time, the words on screen first (`start`): an hour's transcript is 7,000-12,000 words,
      // about a quarter of a second's work on a computer, and more on a phone, in one go.
      view.lexemes = new Array(tokens.length);
      const whole = wholeTextOptions(tokens, lang, usable);
      const pieces = pieceRanges(tokens, start);
      for (let p = 0; p < pieces.length; p++) {
        const [a, b] = pieces[p];
        const found = lexemesFor(tokens.slice(a, b), lang, usable, whole) || [];
        for (let k = 0; k < found.length; k++) view.lexemes[a + k] = found[k];
        view.paint(Array.prototype.slice.call(els, a, b), a);
        if (p === 0) {
          view.firstPaintMs = Math.round(performance.now() - shown);
          if (view.onPaint) view.onPaint();
          // (a YouTube video has its player to start, ce080f83: the rest waits for it a little, never long)
          if (wait) { await Promise.race([wait, new Promise((r) => setTimeout(r, 1500))]); wait = null; }
        } else await new Promise((r) => setTimeout(r, 0)); // (the page stays free between pieces)
        if (!views.has(view)) return;
      }
      view.allPaintMs = Math.round(performance.now() - shown);
      if (pieces.length > 1 && view.onPaint) view.onPaint();
    },
    close: () => views.delete(view),
  };
  views.add(view);
  view.analyze().catch((e) => console.warn("Seen words unavailable", e));
  return view;
}
