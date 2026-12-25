// Saying a card on the Vocab page and in the reviewer: its own recording when it can be played here,
// else its kept voice, else the voice the learner chose (cardvoice.js), made once and kept for Azure
// and "My computer", or the device's own voice, live. Shared by every version; each app shell
// (app.js) supplies saveVoice, makeComputerVoice and speechPlugin.
//
// Pressing Word or Sentence never ends in an error message per press: when nothing at all can say
// the card, one calm message is shown, and the same one is never stacked on top of itself.

import { makeComputerVoice, saveVoice, speechPlugin, state, toast } from "./app.js";
import { AZURE_VOICES, LOCAL_VOICE_LANGUAGES, azureReady, azureVoiceFor, azureVoices, ensureVoice, makeAzureVoice, needsVoice,
         pickedVoices, sayCard, voiceMode, voiceOff, voicesForLanguage, voicesOnSave, voiceLocale } from "./cardvoice.js";
import { deviceHasVoice, speakDevice, stopDevice } from "./devicevoice.js";
import { DIALECT_VOICES, dialectOfCard, standardGch } from "./dialectvoice.js";
import { ARABIC_VARIETIES, VARIETY_KEY } from "./coursedata.js";
import { detectLanguage } from "./languages.js";
import { otherSound } from "./micturn.js";

const settings = () => (state.status && state.status.settings) || {};

/** The language a card is in. */
export const cardLanguage = (v) => v.language || detectLanguage(v.sentence || v.text);

/** The country chosen for a language (YouTube's "Popular in", this device), for Arabic's dialect voice.
 * `picked`: only one the learner chose themselves ("" if they never did), not the usual one. */
async function countryFor(lang, picked = false) {
  try {
    const { chosenCountry, pickedCountry } = await import("./youtube-home.js");
    return picked ? pickedCountry(lang) : chosenCountry(lang);
  } catch { return ""; }
}

/** The Arabic dialect chosen in Library → Courses on this device ("irq"), "" for Standard Arabic. */
export function chosenDialect() {
  let id = "";
  try { id = localStorage.getItem(VARIETY_KEY) || ""; } catch { /* storage off */ }
  return ARABIC_VARIETIES.some((x) => x.id && x.id === id) ? id : "";
}

/** The Arabic dialect card `v` is said in: the one of the course it came from (dialectvoice.js
 * dialectOfCard; "" for the Standard Arabic course or a DLI deck), else, for a word whose kind of Arabic
 * isn't known, the dialect chosen in Library → Courses. "" for Standard Arabic and other languages. */
export function cardDialect(v) {
  if (cardLanguage(v) !== "ar") return "";
  const known = dialectOfCard({ ...v, language: "ar" });
  return known === null ? chosenDialect() : known;
}

const replaced = new Map(); // voice name Azure refused -> the region's own voice used instead (this run)

/** The Azure voice for a card's language, or null when Azure has none for it (or it is switched off:
 * the Italian voice reading Latin, cardvoice.js voiceOff). `dialect`: an Arabic dialect's ("lev"), whose
 * words are said by that dialect's voice (dialectvoice.js DIALECT_VOICES); within it, a country the
 * learner picked for YouTube's "Popular in" (Lebanon, say) chooses that country's voice. */
export async function azureVoiceOf(lang, s = settings(), dialect = "") {
  if (voiceOff(lang, s)) return null;
  const d = lang === "ar" && DIALECT_VOICES[dialect] ? dialect : "";
  const voice = azureVoiceFor(lang, { picked: pickedVoices(s), country: await countryFor(lang, !!d), dialect: d });
  return voice && (replaced.get(voice) || voice);
}

/** Make card `v`'s voice with Azure: if the usual voice isn't offered in the learner's region, the
 * region's first voice for the language (same country if it has one) is used instead. Null when
 * Azure has no voice for the card's language (Bisaya). An Arabic dialect word is said by its dialect's
 * voice (cardDialect). */
async function azureMaker(v, s) {
  const lang = cardLanguage(v);
  const dialect = cardDialect(v);
  const voice = await azureVoiceOf(lang, s, dialect);
  if (!voice) return null;
  const opts = { key: s.tts_key_azure, region: s.tts_region_azure, voice, lang };
  try {
    return await makeAzureVoice(v, opts);
  } catch (e) {
    if (!e || !e.badVoice || pickedVoices(s)[lang] === voice) throw e;
    const offered = voicesForLanguage(await azureVoices(opts), lang);
    const other = offered.find((x) => x.locale === voiceLocale(voice)) || offered[0];
    if (!other) throw e;
    replaced.set(voice, other.name);
    return makeAzureVoice(v, { ...opts, voice: other.name });
  }
}

/** What gives a card its kept voice on this device now, or null (the device's voice says it live). */
export function voiceMaker(s = settings()) {
  const mode = voiceMode(s);
  if (mode === "azure" && azureReady(s)) {
    return (v) => ensureVoice(v, (w) => azureMaker(w, s),
      (w, made) => saveVoice(w.id, new Blob([made.bytes], { type: "audio/ogg" }), made.times));
  }
  if (mode === "computer" && makeComputerVoice) {
    return (v) => ensureVoice(v, async (w) => {
      if (voiceOff(cardLanguage(w), s)) return null;
      const row = await makeComputerVoice(w);
      let times = row && row.voice;
      try { times = typeof times === "string" ? JSON.parse(times) : times; } catch { times = null; }
      return times ? { times } : null;
    }, () => null);
  }
  return null;
}

/**
 * A word has just been saved from something with no sound of its own (`kind`: its episode's kind,
 * "video/youtube", "video/netflix", "video/instagram", "text/html", "text/book"; "missing" for a word
 * with no episode). With Azure and "Add the voice when a word is saved" on (cardvoice.js voicesOnSave),
 * its voice is made now, in the background: Azure says the word, then the card's sentence, and both
 * are kept in one file with the card ({start, end, sent_start, sent_end}), so it plays, syncs and goes
 * into Anki exactly like a card cut from a podcast's own sound. (The computer's voices are made by the
 * computer itself, app/voices.py.) `row` is the card as the save answered; it gets `voice` once made.
 * Never rejects; a voice that couldn't be made is said once, calmly (it is tried again when played).
 * Voices are made one at a time, in the order the words were saved: Azure's free tier allows only a
 * few requests a minute, and words saved in Netflix can arrive many at once.
 */
let voicing = Promise.resolve();
export function voiceNewCard(row, kind = "missing", s = settings()) {
  const job = voicing.then(() => voiceOne(row, kind, s));
  voicing = job.catch(() => {});
  return job;
}

async function voiceOne(row, kind, s) {
  if (!row || row.id == null || voiceMode(s) !== "azure" || !voicesOnSave(s)) return false;
  const card = { ...row, audio_type: kind || "missing" };
  if (!needsVoice(card)) return false;
  const make = voiceMaker(s);
  if (!make) return false;
  try {
    const ok = await make(card);
    if (ok && card.voice) row.voice = card.voice;
    return !!ok;
  } catch (e) {
    const message = e && e.message ? e.message : String(e);
    if (!told.has(message)) {
      told.add(message);
      calm(`The word is saved, but its voice couldn't be made now: ${message} It's tried again when you play the card.`);
    }
    return false;
  }
}

// ----- one calm message, never stacked -----
let shown = null; // {text, el} of the message on screen
function calm(text, popup = true) {
  if (shown && shown.text === text && shown.el && shown.el.isConnected) return;
  const el = toast(text, { timeout: 9000, fix: popup }); // (popup false: a message only, never the fix popup over the page)
  shown = { text, el };
}

const told = new Set(); // a voice that couldn't be made: said once per run, not on every card of a review

/**
 * A function that says part ("word" or "sentence") of a card: (v, part) => Promise<{ended}>. It never
 * rejects. `playSnippet` is the page's player for cards with audio of their own (and their kept voices).
 * `popup: false` (the games): a voice that can't be had is said in a message, never in the fix popup, which would
 * cover the play (v0.83.2, a student on Safari on a Mac: "the 'review' button fully freezes the application"; with no
 * voice for the study language the popup came up over the game, dimmed it, stopped the practice clock and took the
 * keys, so the game looked frozen).
 */
export function cardSayer(playSnippet, { popup = true } = {}) {
  return async (v, part) => {
    otherSound();  // (voice typing in a notes box stops before a card is read out: micturn.js)
    try {
      return await sayCard(v, part, {
        playSnippet,
        makeVoice: voiceMaker(settings()),
        speakDevice: (text, lang) => speakDevice(standardGch(text, lang), lang),  // (a device voice skips گ / چ: dialectvoice.js)
        lang: cardLanguage(v),
        onNote: (message) => {
          if (told.has(message)) return;
          told.add(message);
          calm(`${message} This device's own voice is used meanwhile.`, popup);
        },
      });
    } catch (e) {
      if (e && e.nothing) return { ended: Promise.resolve() };  // no text behind a failed recording: nothing to say about it
      const message = e && e.message ? e.message : "This card can't be said on this device.";
      // A device without a voice for the language: said once, not again on every card of a review.
      if (!(e && e.noVoice && told.has(message))) calm(message, popup);
      if (e && e.noVoice) told.add(message);
      return { ended: Promise.resolve() };
    }
  };
}

// ----- is there a voice for a language here? (the Vocab page's Word and Sentence buttons) -----
const voiceKnown = new Map(); // lang -> true / false, once this device has said

/** Can a text in language `lang` be said on this device: true (a voice is made for the card, or the
 * device has one), false (no voice at all: a card with nothing it can play gets no buttons), or null
 * while that isn't known yet (the buttons are shown). Synchronous; learnVoices finds it out. */
export function voiceHere(lang, s = settings()) {
  if (voiceOff(lang, s)) return false;  // (the Italian voice reading Latin, switched off)
  const mode = voiceMode(s);
  if (mode === "azure" && azureReady(s) && AZURE_VOICES[lang]) return true;
  if (mode === "computer" && makeComputerVoice && LOCAL_VOICE_LANGUAGES.includes(lang)) return true;
  return voiceKnown.has(lang) ? voiceKnown.get(lang) : null;
}

/** Find out whether the device has a voice for each of `langs`. Resolves true when that changed what
 * voiceHere says. A browser that lists no voices at all (or not yet) is taken as unknown, not as none. */
export async function learnVoices(langs) {
  let changed = false;
  await Promise.all([...new Set(langs)].filter(Boolean).map(async (lang) => {
    let has = await deviceHasVoice(lang);
    if (has === false && !speechPlugin && window.speechSynthesis && !window.speechSynthesis.getVoices().length) has = null;
    if (has === null || voiceKnown.get(lang) === has) return;
    voiceKnown.set(lang, has);
    changed = true;
  }));
  return changed;
}

export { stopDevice };
