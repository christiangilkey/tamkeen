// How the web app and the Tamkeen browser extension ("Tamkeen for Netflix & Prime Video", extension/) talk.
//
// The extension can't simply read the web app's library: its own pages inside Netflix are another
// website, and browsers keep each website's storage apart. So it has a small part on the web app's
// own pages (extension/src/content/webapp.js) and the two pass messages with window.postMessage on
// that page:
//   extension -> web app  "hello" {nonce}            I'm here (once, when the page opens)
//   web app -> extension  "hello" {nonce}            the same nonce back: from now on every message carries it
//   web app -> extension  "settings" {settings, device}   what the extension needs to look words up
//   web app -> extension  "seen" {lang, keys}        the words the learner has seen or marked Known in the
//                                                    language being learned (lexicon/seen.js), so the bar
//                                                    draws new words in purple as the web app does
//   extension -> web app  "pending" {words, titles, seen, unseen}  words saved and titles watched in Netflix
//                                                    (and words saved in Prime Video: words only, no titles);
//                                                    words looked up or marked known (seen) or new again (unseen)
//                                                    and `videos`: YouTube videos the learner added on YouTube's own page,
//                                                    with their captions (prototype extension_youtube)
//   web app -> extension  "ack" {words, titles, seen, unseen, videos}  those are in the library now: forget them
//   web app -> extension  "want" {id}                the learner is about to open this YouTube video to get its captions
//                                                    (the web app couldn't): the extension adds it without another click
//   extension -> web app  "gone" {}                  the extension was updated or turned off since this
//                                                    page opened: its part here can't pass anything on
//                                                    until the page is loaded again
// Both sides accept a message only from their own window (event.source) and the web app's own address
// (event.origin), with the nonce; anything else is ignored. Everything that arrives is treated as data,
// cleaned to plain short values (cleanSettings, cleanWord, cleanTitle) before it is used.
//
// Pure (no page), shared by the web app (mobile/src/js/web-extension.js) and the extension, and tested
// on its own (tests/js/extbridge.test.mjs).
import { cleanInfo, cleanTitleId } from "./netflix-ttml.js";
import { vocabFromDefinition } from "./languages.js";

export const EXT = "tamkeenExtension"; // the tag on the extension's messages
export const APP = "tamkeenApp";       // the tag on the web app's messages
export const PROTOCOL = 1;
export const TYPES = { [EXT]: ["hello", "pending", "gone"], [APP]: ["hello", "settings", "seen", "ack", "want"] };

const PROVIDERS = ["claude", "gemini", "openai", "grok"];
const MODES = ["ai", "dictionary", "dictionary_first"];
const MAX_WORDS = 60000;   // words in one title's subtitles (as the library keeps YouTube captions)
const MAX_LINES = 8000;
const MAX_PENDING = 500;   // saved words in one message
const MAX_SEEN = 100000;   // seen words' keys in one message (a heavy learner has some thousands)
const MAX_VIDEOS = 10;      // YouTube videos in one message (the rest follow once these are kept)
const MAX_SEEN_PENDING = 2000; // words looked up or marked in the extension, in one message

const text = (v, n) => String(v ?? "").replace(/\s+/g, " ").trim().slice(0, n);
const code = (v) => (/^[a-z]{2,3}$/.test(String(v ?? "")) ? String(v) : "");
const num = (v) => { const n = Number(v); return Number.isFinite(n) && n >= 0 && n < 1e7 ? Math.round(n * 1000) / 1000 : null; };
const stamp = (v) => { const n = Math.floor(Number(v)); return Number.isFinite(n) && n > 0 && n < 1e14 ? n : 0; }; // a time in ms
const plain = (v) => !!v && typeof v === "object" && !Array.isArray(v);

/** A random token for one page's conversation. */
export function newNonce(cryptoObj = globalThis.crypto) {
  const b = new Uint8Array(16);
  cryptoObj.getRandomValues(b);
  return [...b].map((x) => x.toString(16).padStart(2, "0")).join("");
}

/**
 * The message in `event`, if it is one the other side may send: from this very window and the web
 * app's own address, tagged `tag` (EXT or APP) with a known type, and (after "hello") carrying
 * `nonce`. Else null.
 */
export function checkMessage(event, { win, tag, nonce = "" }) {
  if (!event || !win || event.source !== win) return null;
  if (!win.location || event.origin !== win.location.origin) return null;
  const d = event.data;
  if (!plain(d) || d[tag] !== PROTOCOL || !(TYPES[tag] || []).includes(d.type)) return null;
  if (typeof d.nonce !== "string" || !/^[0-9a-f]{32}$/.test(d.nonce)) return null;
  if (d.type !== "hello" && d.nonce !== nonce) return null;
  return d;
}

/** A message to post: {[tag]: PROTOCOL, type, nonce, ...fields}. */
export const message = (tag, type, nonce, fields = {}) => ({ ...fields, [tag]: PROTOCOL, type, nonce });

/** The settings the extension needs (no others ever leave the web app): the languages, how words are
 * explained (provider, key, model, mode, the language of the explanations) and the text size. */
export function cleanSettings(s) {
  if (!plain(s)) return {};
  const out = {
    study_language: code(s.study_language), ui_language: code(s.ui_language),
    definer_provider: PROVIDERS.includes(s.definer_provider) ? s.definer_provider : "claude",
    definer_mode: MODES.includes(s.definer_mode) ? s.definer_mode : "dictionary_first",
    definer_language: text(s.definer_language, 40) || "English",
    font_size: Math.min(60, Math.max(12, Number(s.font_size) || 26)),
    // Do saved words get their voice by themselves (cardvoice.js voicesOnSave)? Only that: without it the
    // popup offers "Add audio". The voice settings themselves never leave the web app.
    card_voices: s.card_voices === true,
    // Offer "Copy details" when the subtitles don't come (prototype "extension_details")?
    copy_details: s.copy_details === true,
    // Add videos from YouTube's own page (prototype "extension_youtube")?
    youtube_captions: s.youtube_captions === true,
  };
  for (const p of PROVIDERS) {
    out[`llm_key_${p}`] = String(s[`llm_key_${p}`] ?? "").replace(/\s+/g, "").slice(0, 400);
    out[`definer_model_${p}`] = text(s[`definer_model_${p}`], 80);
  }
  return out;
}

/** This device's own choices that the popup follows: quick or detailed lookups, pause on a tapped word. */
export function cleanDevice(d) {
  const x = plain(d) ? d : {};
  return { lookup_mode: x.lookup_mode === "quick" ? "quick" : "detailed", word_pause: x.word_pause !== false };
}

/** A word saved in Netflix, in Prime Video (`service: "prime"`) or in Disney+ (`service: "disney"`), as it waits
 * for the web app. A Prime Video or Disney+ word has no title in the library (the light way: their titles aren't
 * kept): it carries where it came from (`source`, "Prime Video · The Show · S1:E3") and goes to the Vocab with that. */
export function cleanWord(w) {
  if (!plain(w)) return null;
  const uid = /^[\w-]{8,64}$/.test(String(w.uid ?? "")) ? String(w.uid) : "";
  const word = text(w.text, 200);
  if (w.service === "disney") {
    if (!uid || !word) return null;
    const did = String(w.title_id ?? "").trim();
    return {
      uid, service: "disney", title_id: /^[A-Za-z0-9-]{8,64}$/.test(did) ? did : "", text: word, sentence: text(w.sentence, 2000),
      meaning: text(w.meaning, 1000), notes: text(w.notes, 2000), translation: text(w.translation, 2000),
      language: code(w.language), source: text(w.source, 300) || "Disney+", created_at: stamp(w.created_at),
    };
  }
  if (w.service === "prime") {
    if (!uid || !word) return null;
    const pid = String(w.prime_id ?? "").trim();
    return {
      uid, service: "prime", prime_id: /^[A-Za-z0-9]{8,40}$/.test(pid) ? pid : "", text: word, sentence: text(w.sentence, 2000),
      meaning: text(w.meaning, 1000), notes: text(w.notes, 2000), translation: text(w.translation, 2000),
      language: code(w.language), source: text(w.source, 300) || "Prime Video", created_at: stamp(w.created_at),
    };
  }
  const netflix_id = cleanTitleId(w.netflix_id);
  if (!uid || !netflix_id || !word) return null;
  return {
    uid, netflix_id, text: word, sentence: text(w.sentence, 2000),
    start: num(w.start), end: num(w.end), sent_start: num(w.sent_start), sent_end: num(w.sent_end),
    meaning: text(w.meaning, 1000), notes: text(w.notes, 2000), translation: text(w.translation, 2000),
    language: code(w.language), title: text(w.title, 300), created_at: stamp(w.created_at),
  };
}

/** Subtitle lines [{start, end, text, words: [[start, end, word]]}], cleaned and limited, or []. */
export function cleanLines(lines) {
  const out = [];
  let total = 0;
  for (const l of Array.isArray(lines) ? lines.slice(0, MAX_LINES) : []) {
    if (!plain(l) || !Array.isArray(l.words)) continue;
    const words = [];
    for (const w of l.words) {
      if (!Array.isArray(w) || w.length < 3) continue;
      const s = num(w[0]);
      const e = num(w[1]);
      const t = String(w[2] ?? "").replace(/\s+/g, "").slice(0, 120);
      if (s === null || e === null || !t) continue;
      words.push([s, Math.max(s, e), t]);
    }
    if (!words.length || total + words.length > MAX_WORDS) continue;
    total += words.length;
    out.push({ start: num(l.start) ?? words[0][0], end: Math.max(num(l.end) ?? 0, words.at(-1)[1]), text: text(l.text, 2000) || words.map((w) => w[2]).join(" "), words });
  }
  return out;
}

/** A title watched in Netflix, as it waits for the web app: {id, info, language, lines, at, finished?}, or null.
 * `finished`: watched to near its end without skipping (playcover.js), for the creature game's Broadcast colouring. */
export function cleanTitle(t) {
  if (!plain(t)) return null;
  const id = cleanTitleId(t.id);
  if (!id) return null;
  return { id, info: cleanInfo(t.info), language: code(t.language), lines: cleanLines(t.lines), at: stamp(t.at),
    ...(t.finished === true ? { finished: true } : {}) };
}

/** A YouTube video's id, or "". */
export const cleanVideoId = (v) => (/^[\w-]{11}$/.test(String(v ?? "")) ? String(v) : "");

/** A YouTube video the learner added on YouTube's own page, with the captions that page showed, as it waits for the
 * web app (prototype extension_youtube): {id, title, channel, duration, language, auto, lines, at}, or null. `auto`:
 * YouTube's automatic captions, not a person's. */
export function cleanVideo(v) {
  if (!plain(v)) return null;
  const id = cleanVideoId(v.id);
  const language = code(v.language);
  const lines = id && language ? cleanLines(v.lines) : [];
  if (!lines.length) return null;
  return { id, title: text(v.title, 300), channel: text(v.channel, 200), duration: num(v.duration) || 0, language,
    auto: v.auto === true, lines, at: stamp(v.at) };
}

/** What the extension sends: at most MAX_PENDING words and the titles, all cleaned; bad ones dropped. */
export function cleanPending(d) {
  const x = plain(d) ? d : {};
  return {
    words: (Array.isArray(x.words) ? x.words.slice(0, MAX_PENDING) : []).map(cleanWord).filter(Boolean),
    titles: (Array.isArray(x.titles) ? x.titles.slice(0, 50) : []).map(cleanTitle).filter(Boolean),
    seen: (Array.isArray(x.seen) ? x.seen.slice(0, MAX_SEEN_PENDING) : []).map(cleanSeenItem).filter(Boolean),
    unseen: cleanSeenKeys(x.unseen, "", MAX_SEEN_PENDING),
    videos: (Array.isArray(x.videos) ? x.videos.slice(0, MAX_VIDEOS) : []).map(cleanVideo).filter(Boolean),
  };
}

/** The web app's answer: which words (by uid), titles and videos (by id and the time they were sent) it kept, and which
 * seen words (by key) it took in. */
export function cleanAck(d) {
  const x = plain(d) ? d : {};
  return {
    words: (Array.isArray(x.words) ? x.words : []).map(String).filter((u) => /^[\w-]{8,64}$/.test(u)),
    titles: (Array.isArray(x.titles) ? x.titles : []).filter(plain).map((t) => ({ id: cleanTitleId(t.id), at: stamp(t.at) })).filter((t) => t.id),
    seen: cleanSeenKeys(x.seen, "", MAX_SEEN_PENDING), unseen: cleanSeenKeys(x.unseen, "", MAX_SEEN_PENDING),
    videos: (Array.isArray(x.videos) ? x.videos : []).filter(plain).map((v) => ({ id: cleanVideoId(v.id), at: stamp(v.at) })).filter((v) => v.id),
  };
}

// ---------- seen words (lexicon/seen.js): the learner's own list, as keys "ar|<core>|x" ----------

/** A seen word's key ("es|vender|v"), or "": its language first, plain text, no control marks. */
export function seenKey(k, lang = "") {
  const key = String(k ?? "");
  if (key.length > 200 || !/^[a-z]{2,3}\|/.test(key) || /[\u0000-\u001f\u007f]/.test(key)) return "";
  return !lang || key.startsWith(`${lang}|`) ? key : "";
}
/** Keys, cleaned (in `lang` only, when given), at most `max`, each once. */
export function cleanSeenKeys(keys, lang = "", max = MAX_SEEN) {
  const out = new Set();
  for (const k of Array.isArray(keys) ? keys : []) {
    const key = seenKey(k, lang);
    if (key) out.add(key);
    if (out.size >= max) break;
  }
  return [...out];
}
/** What the web app sends: {lang, keys}. */
export function cleanSeen(d) {
  const x = plain(d) ? d : {};
  const lang = code(x.lang);
  return { lang, keys: lang ? cleanSeenKeys(x.keys, lang) : [] };
}
/** A word looked up or marked known in the extension, as lexicon/seen.js keeps it: {key, lemma, pos, root}. */
export function cleanSeenItem(it) {
  if (!plain(it)) return null;
  const key = seenKey(it.key);
  return key ? { key, lemma: text(it.lemma, 120), pos: text(it.pos, 20), root: text(it.root, 40) } : null;
}

// ---------- what waits in the extension until the web app takes it ----------
// Kept in the extension's own storage (chrome.storage.local), one entry each, so the subtitle bar
// adding a word and the web app's page taking words never overwrite each other:
//   "w:<uid>"  a saved word (cleanWord)        "t:<netflix id>"  a watched title (cleanTitle)
//   "s:<key>"  a word looked up or marked known (cleanSeenItem)   "u:<key>"  a word made new again
//   "y:<video id>"  a YouTube video with its captions (cleanVideo)
// and, from the web app, "seen_keys" {lang, keys}: the learner's seen words (cleanSeen).
export const WORD_KEY = "w:";
export const TITLE_KEY = "t:";
export const SEEN_KEY = "s:";
export const UNSEEN_KEY = "u:";
export const VIDEO_KEY = "y:";
export const SEEN_LIST = "seen_keys";

/** The seen words the extension's pages go by: the web app's list, with what was looked up or marked here
 * since (not yet taken by the web app). `items`: everything the extension keeps. */
export function seenHere(items, lang) {
  const all = plain(items) ? items : {};
  const list = cleanSeen(all[SEEN_LIST]);
  const keys = new Set(list.lang === lang ? list.keys : []);
  for (const k of Object.keys(all)) {
    if (k.startsWith(SEEN_KEY)) { const key = seenKey(k.slice(SEEN_KEY.length), lang); if (key) keys.add(key); }
    else if (k.startsWith(UNSEEN_KEY)) keys.delete(k.slice(UNSEEN_KEY.length));
  }
  return [...keys];
}

/** A new word's own id. */
export const wordUid = (now = Date.now(), rand = Math.random) =>
  `nfw${now.toString(36)}${Math.floor(rand() * 2 ** 40).toString(36).padStart(8, "0")}`;

/** A word saved from a Netflix title's subtitles (def: the popup's answer, or null). */
export function savedWord({ netflixId, def = null, word, lang, sentence, start, end, sentStart, sentEnd, title }, now = Date.now(), uid = wordUid(now)) {
  return cleanWord({ uid, netflix_id: netflixId, ...vocabFromDefinition(def, word, lang), sentence, start, end,
    sent_start: sentStart, sent_end: sentEnd, language: lang, title, created_at: now });
}

/** A word saved from the subtitle line Prime Video showed (def: the popup's answer, or null); `source`: the
 * title's name for the Vocab (primevideo.js primeSource). */
export function savedPrimeWord({ primeId = "", def = null, word, lang, sentence, source }, now = Date.now(), uid = wordUid(now)) {
  return cleanWord({ uid, service: "prime", prime_id: primeId, ...vocabFromDefinition(def, word, lang), sentence,
    language: lang, source, created_at: now });
}

/** A word saved from the subtitle line Disney+ showed (prototype disney_plus); `source`: disneyplus.js disneySource. */
export function savedDisneyWord({ titleId = "", def = null, word, lang, sentence, source }, now = Date.now(), uid = wordUid(now)) {
  return cleanWord({ uid, service: "disney", title_id: titleId, ...vocabFromDefinition(def, word, lang), sentence,
    language: lang, source, created_at: now });
}

/** A title watched, with its subtitles as lines, for the web app's library. */
export const watchedTitle = ({ id, info, language, lines, finished = false }, now = Date.now()) => cleanTitle({ id, info, language, lines, at: now, finished });

/** What waits, from everything the extension keeps (chrome.storage.local.get(null)): {words, titles, seen,
 * unseen, videos}, oldest word first. */
export function pendingFrom(items) {
  const words = [];
  const titles = [];
  const seen = [];
  const unseen = [];
  const videos = [];
  for (const [key, value] of Object.entries(plain(items) ? items : {})) {
    if (key.startsWith(WORD_KEY)) { const w = cleanWord(value); if (w) words.push(w); }
    else if (key.startsWith(TITLE_KEY)) { const t = cleanTitle(value); if (t) titles.push(t); }
    else if (key.startsWith(SEEN_KEY)) { const it = cleanSeenItem(value); if (it && it.key === key.slice(SEEN_KEY.length)) seen.push(it); }
    else if (key.startsWith(UNSEEN_KEY)) { const k = seenKey(key.slice(UNSEEN_KEY.length)); if (k) unseen.push(k); }
    else if (key.startsWith(VIDEO_KEY)) { const v = cleanVideo(value); if (v) videos.push(v); }
  }
  words.sort((a, b) => a.created_at - b.created_at);
  videos.sort((a, b) => a.at - b.at);
  return { words: words.slice(0, MAX_PENDING), titles, seen: seen.slice(0, MAX_SEEN_PENDING), unseen: unseen.slice(0, MAX_SEEN_PENDING), videos: videos.slice(0, MAX_VIDEOS) };
}

/** The entries to forget once the web app has said what it kept: those words, and those titles and videos
 * unless they changed after they were sent (watched again, better subtitles). */
export function keysToForget(items, ack) {
  const { words, titles, seen, unseen, videos } = cleanAck(ack);
  const keys = [...words.map((u) => WORD_KEY + u), ...seen.map((k) => SEEN_KEY + k), ...unseen.map((k) => UNSEEN_KEY + k)]
    .filter((k) => plain(items) && k in items);
  for (const t of titles) {
    const kept = plain(items) ? cleanTitle(items[TITLE_KEY + t.id]) : null;
    if (kept && kept.at <= t.at) keys.push(TITLE_KEY + t.id);
  }
  for (const v of videos) {
    const kept = plain(items) ? cleanVideo(items[VIDEO_KEY + v.id]) : null;
    if (kept && kept.at <= v.at) keys.push(VIDEO_KEY + v.id);
  }
  return keys;
}
