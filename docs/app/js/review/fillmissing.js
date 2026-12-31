// "Fill in what's missing" for the cards ticked on the Vocab page (prototype vocab_fill_missing). The owner,
// 2026-12-23: "there should be a button in vocab to generate all the missing elements of selected cards that are
// missing things".
//
// This file is the part without a screen (the sheet is review/fillmissingview.js): what each card lacks, what filling
// it would use, and the run itself. It writes no generator of its own; every part is filled by the one the app
// already has, handed in by the sheet:
//   - Meaning: the built-in dictionary (meanings.js dictionaryDefine, the word as written and then its core, a phrase
//     only as a whole), then the learner's AI for the words it hasn't got, by the lookup setting, as "Add words" does.
//   - Example sentence, with its translation: the learner's AI (addwords.js batchPrompt / readBatch, many cards in one
//     request, the request the Sentence tool makes for one card), or with no AI, or Free chosen in Settings, a real
//     sentence (examples.js freeExample, then the learner's own library: sentencefind.js librarySentence).
//   - Sentence translation, for a card that has a sentence: the learner's AI, in the same request.
//   - Audio: the card voice chosen in Settings (voiceplay.js voiceMaker: Azure with the learner's key, or the
//     computer's own voices). A device's own voice says cards as they are played: nothing is made or kept for it.
//   - Picture: the picture finder "Add pictures" uses (picturebatch.js addPictures), at its own gentle pace.
// Never Memorization notes: those are the learner's own (the owner, 2026-11-30: "it auto filled the mnemonic, that
// should never happen"), nor Grammar notes.
//
// The rules (the owner's, through the main chat):
//   - Only empty parts are filled. Nothing the learner wrote, or the card already has, is ever replaced: each save
//     looks at the card again first, and keeps only what is still empty.
//   - Each card is saved the moment it is filled, through the normal word save (so it reaches the other devices), so
//     Stop, closing the sheet, leaving the page or losing the connection lose nothing that was finished. Nothing here
//     touches a card's schedule or its review record.
//   - The AI is asked one request at a time; a "slow down" waits and tries again a few times, then stops asking.
//   - No key, AI switched off or no internet: the same short lines as the Show translation button
//     (showtranslation.js), and the parts that need no key still run.
// Tested in tests/js/fillmissing.test.mjs. Shared by every version (the phone and the web app take the whole review
// folder).

import { feature } from "../prototype.js";
import { stripMarks } from "../cardtext.js";
import { AI_CHUNK, bareText, batchPrompt, chunks, coreText, entryKind, readBatch } from "../addwords.js";
import { needsVoice, voiceChars } from "../cardvoice.js";
import { pictureOf } from "../cardpicture.js";
import { PROVIDERS } from "../definer.js";
import { sentenceOf } from "./sentencetranslate.js";
import { translationProblem } from "./showtranslation.js";

export const fillMissingOn = () => feature("vocab_fill_missing");

/** The parts of a card this can fill, in the order the sheet lists them. */
export const FILL_PARTS = ["meaning", "sentence", "translation", "audio", "picture"];
/** What the sheet calls each. */
export const PART_NAMES = { meaning: "Meaning", sentence: "Example sentence", translation: "Sentence translation", audio: "Audio", picture: "Picture" };
/** Ticked when the sheet opens: the three parts in words. Audio and pictures are slow (a few a minute) and audio
 * with Azure uses the learner's allowance, so they wait for the learner's own tick. */
export const START_TICKED = { meaning: true, sentence: true, translation: true, audio: false, picture: false };

/** The waits before asking the AI again after it said "slow down" (then it is given up on for this run). */
export const RATE_WAITS = [5000, 15000, 30000];
/** One more try, after this long, when the provider had a problem of its own. */
export const SERVER_WAIT = 4000;

const plain = (s) => stripMarks(String(s ?? "")).replace(/\s+/g, " ").trim();
const NOTHING = { meaning: false, sentence: false, translation: false, audio: false, picture: false };

/**
 * What card `v` (in language `lang`) lacks: {meaning, sentence, translation, audio, picture}. A card that is a
 * sentence already ("¿Cómo estás?") is its own example. `translation` is only for a card that has a sentence: a new
 * sentence comes with its own. `audio`: nothing of its own to play and no kept voice. `picture`: none on the card.
 */
export function missingOf(v, lang) {
  const word = plain(v && v.text);
  if (!word || (v && v.deleted)) return { ...NOTHING };
  const sentence = sentenceOf(v);
  return {
    meaning: !plain(v.meaning),
    sentence: !sentence && entryKind(word, lang) !== "sentence",
    translation: !!sentence && !plain(v.translation),
    audio: needsVoice(v),
    picture: !pictureOf(v),
  };
}

// ---------------------------------------------------------------- what can fill each part, here and now

/**
 * How each part would be filled with these settings (`env`), before anything is asked:
 *   env.mode        the lookup setting: "ai", "dictionary" (No AI) or "dictionary_first"
 *   env.aiReady     the AI can be asked (a key, and AI not switched off)
 *   env.aiProblem   when it can't: the error it would give ("NO_KEY", "AI is turned off …"), for the short line
 *   env.aiSentences the AI writes example sentences (it can be asked, and Free isn't chosen: helpersource.js aiMakes)
 *   env.online      is there a connection
 *   env.voice       "azure" (ready), "azure-setup" (chosen, no key yet), "computer", "elsewhere" (the computer's
 *                   voices, on a phone: made there, they arrive by sync) or "device"
 *   env.pictures    is the picture finder on (prototypes card_pictures + card_pictures_openverse)
 * Returns {meaning, sentence, translation, audio, picture}: each {how, can, problem}. `how`: "dictionary",
 * "dictionary+ai", "ai", "free", "azure", "computer", "device", "elsewhere", "sites" or "" (it can't be done now: `problem` says
 * why, {kind, text, button, href} as the Show translation button's line).
 */
export function waysToFill(env = {}) {
  const online = env.online !== false;
  const aiNow = !!env.aiReady && online;
  const aiWhy = env.aiReady ? offlineProblem() : translationProblem(new Error(env.aiProblem || "NO_KEY"));
  const dictionary = env.mode !== "ai" || !aiNow;
  const out = {};
  out.meaning = { how: dictionary ? (aiNow && env.mode !== "dictionary" ? "dictionary+ai" : "dictionary") : "ai", can: true, problem: null };
  const aiSentences = aiNow && !!env.aiSentences;
  out.sentence = { how: aiSentences ? "ai" : "free", can: true, problem: null };
  out.translation = aiNow ? { how: "ai", can: true, problem: null } : { how: "", can: false, problem: aiWhy };
  out.audio = env.voice === "azure" ? (online ? { how: "azure", can: true, problem: null } : { how: "", can: false, problem: offlineProblem() })
    : env.voice === "computer" ? { how: "computer", can: true, problem: null }
    : env.voice === "elsewhere" ? { how: "elsewhere", can: false, problem: null }
    : env.voice === "azure-setup" ? { how: "", can: false, problem: { kind: "voicekey", text: VOICE_KEY_LINE, button: "Card voices", href: VOICE_SETTINGS } }
    : { how: "device", can: false, problem: null };
  out.picture = !env.pictures ? { how: "", can: false, problem: null }
    : online ? { how: "sites", can: true, problem: null } : { how: "", can: false, problem: offlineProblem() };
  return out;
}

/** No internet, said before anything is asked. */
export const OFFLINE_LINE = "You're offline: this part needs the internet.";
const offlineProblem = () => ({ kind: "offline", text: OFFLINE_LINE, button: "", href: "" });
/** Azure chosen as the card voice, with no key in yet. */
export const VOICE_KEY_LINE = "Azure is chosen as your card voice, but its key isn't in yet.";
/** Where the card voice is chosen (cardvoice.js VOICE_SETTINGS). */
export const VOICE_SETTINGS = "#/settings?s=voices&show=cardvoice";

// ---------------------------------------------------------------- the plan: what the sheet shows before Start

const kindOf = (v, lang) => entryKind(plain(v.text), lang);

/** What the AI would be asked for card `v` now: {meaning, sentence, translation}. `made`: its sentence was found in
 * this run (so its translation belongs to "Example sentence", whatever is ticked). */
function aiWants(v, lang, ticks, ways, made = false) {
  const m = missingOf(v, lang);
  const meaning = !!ticks.meaning && m.meaning && ways.meaning.how !== "dictionary";
  const sentence = !!ticks.sentence && m.sentence && ways.sentence.how === "ai";
  const translation = ways.translation.can && ((!!ticks.translation && m.translation) || (made && m.translation));
  return { meaning, sentence, translation: translation || sentence };
}
const wantsAny = (w) => w.meaning || w.sentence || w.translation;

/**
 * The plan for `cards` with these ticks and settings:
 *   counts     {part: how many of the cards lack it}
 *   todo       the cards that get something done (a ticked part they lack, that can be done here)
 *   requests   how many AI requests at most (AI_CHUNK cards in each); `exact` false when meanings come from the
 *              dictionary first, so fewer may be needed
 *   aiCards    how many cards the AI may be asked about
 *   chars      the characters Azure would be sent for the voices missing (what Azure counts), ticked or not
 * `langOf(v)` gives a card's language.
 */
export function planFill(cards, ticks, env, { langOf = () => "" } = {}) {
  const ways = waysToFill(env);
  const counts = { meaning: 0, sentence: 0, translation: 0, audio: 0, picture: 0 };
  const todo = [];
  let aiCards = 0, maybe = 0, chars = 0;
  const perLang = new Map();
  for (const v of cards || []) {
    const lang = langOf(v);
    const m = missingOf(v, lang);
    for (const part of FILL_PARTS) if (m[part]) counts[part] += 1;
    // (ticked or not: the row says what a tick would use. A sentence written in this run adds a little more.)
    if (m.audio && ways.audio.how === "azure") chars += voiceChars(v);
    if (!FILL_PARTS.some((part) => ticks[part] && m[part] && ways[part].can)) continue;
    todo.push(v);
    const w = aiWants(v, lang, ticks, ways);
    if (!wantsAny(w)) continue;
    aiCards += 1;
    // (a meaning the dictionary is asked for first may never reach the AI)
    if (w.meaning && !w.sentence && !w.translation && ways.meaning.how === "dictionary+ai") maybe += 1;
    perLang.set(lang, (perLang.get(lang) || 0) + 1);
  }
  let requests = 0;
  for (const n of perLang.values()) requests += Math.ceil(n / AI_CHUNK);
  return { ways, counts, todo, total: (cards || []).length, aiCards, requests, exact: maybe === 0, chars };
}

/**
 * About what the plan's AI requests would cost in US cents, from the model's listed prices (definer.js PROVIDERS), or
 * null for a model typed in by hand, whose price the app doesn't know. Rough on purpose, and on the high side: the
 * real question for each group of cards is built and its letters counted (three to a token), and the answer is
 * taken as twice the words it should need (a model may think before it writes).
 */
export function roughCents(cards, ticks, env, { langOf = () => "", study = () => "the language", speaks = "English", provider = "", model = "" } = {}) {
  const price = ((PROVIDERS[provider] || {}).models || []).find((m) => m.id === model);
  if (!price) return null;
  const ways = waysToFill(env);
  const byLang = new Map();
  for (const v of cards || []) {
    const lang = langOf(v);
    const want = aiWants(v, lang, ticks, ways);
    if (!wantsAny(want)) continue;
    if (!byLang.has(lang)) byLang.set(lang, []);
    byLang.get(lang).push(itemOf(v, lang, want));
  }
  let tokensIn = 0, tokensOut = 0;
  for (const [lang, items] of byLang) {
    for (const group of chunks(items, AI_CHUNK)) {
      const p = batchPrompt(group, { study: study(lang), speaks });
      tokensIn += Math.ceil((p.system.length + p.user.length + JSON.stringify(p.schema).length) / 3);
      for (const it of group) {
        tokensOut += 2 * (20 + (it.want.meaning ? 12 : 0) + (it.want.sentence ? 35 : 0)
          + (it.want.translation ? Math.max(35, Math.ceil(it.sentence.length / 3)) : 0));
      }
    }
  }
  return (tokensIn * price.in + tokensOut * price.out) / 1e6;
}

/** Card `v` as one item of the AI's question (addwords.js batchPrompt): what it has, and what is asked for. */
function itemOf(v, lang, want) {
  return { word: plain(v.text), meaning: plain(v.meaning), sentence: sentenceOf(v), phrase: kindOf(v, lang) !== "word", want };
}

// ---------------------------------------------------------------- the run

/** Why a part couldn't be filled, in the app's words. */
export const WHY = {
  notInDictionary: "Not in the built-in dictionary.",
  noDictionary: "The built-in dictionary isn't on this device yet. Download it in Settings → Word definitions.",
  noSentence: "No example sentence was found.",
  nothingBack: "The AI sent nothing back for this card.",
  noVoice: "There's no voice for this card's language.",
  unfinished: "It wasn't reached this time.",
};

/**
 * Fill what is ticked and missing on `cards`. Returns { stop(), finished } at once; `finished` resolves to the report
 * when everything was tried or Stop was pressed (it never rejects).
 *
 *   ticks, env      as for planFill
 *   deps.langOf(v), deps.study(lang), deps.speaks    languages: a card's, its English name, the learner's own
 *   deps.dictionary(ctx)       meanings.js dictionaryDefine(ctx, {quick, language}); throws with `noDictionary` when
 *                              the dictionary isn't on this device
 *   deps.ask(prompt)           define-service.js askAi
 *   deps.freeSentence(word, lang, {meaning})   examples.js freeExample; throws with `code` when its file can't be had
 *   deps.librarySentence(v, lang)              sentencefind.js librarySentence
 *   deps.voice(v)              voiceplay.js voiceMaker(): makes and keeps the card's voice; true when it has one now
 *   deps.pictures(cards)       picturebatch.js addPictures: queues them, returns how many
 *   deps.save(v, change)       the normal word save (PATCH /vocab/<id>); the card itself gets the change. It may
 *                              answer with the part of `change` it kept (a sentence is only put where there is none)
 *   deps.online()              is there a connection
 *   deps.wait(ms)              a pause (the tests pass their own)
 *   deps.breathe()             lets the screen draw between cards (hundreds of cards never freeze a phone)
 *   deps.onProgress(state)     {phase, done, total, note, filled}: `done` of `total` cards have had everything tried
 *
 * The report: {total, done, filled: {meaning, sentence, translation, audio}, pictures (queued), requests (AI requests
 * made), failed: [{part, why, problem, words: [...]}], stopped: "" | "stopped", left (cards not reached)}.
 */
export function startFill(cards, ticks, env, deps) {
  const { langOf = () => "", study = () => "the language being learned", speaks = "English", online = () => true,
    wait = (ms) => new Promise((r) => setTimeout(r, ms)), breathe = () => Promise.resolve(), onProgress = () => {} } = deps;
  const ways = waysToFill(env);
  const plan = planFill(cards, ticks, env, { langOf });
  const todo = plan.todo;
  const filled = { meaning: 0, sentence: 0, translation: 0, audio: 0 };
  const fails = new Map();    // part + why -> {part, why, problem, words}
  const open = new Map();     // card -> the parts still to be tried
  const made = new Set();     // cards whose sentence was found in this run
  let done = 0, requests = 0, pictures = 0, stopped = false, wake = null;
  let phase = "start", note = "";
  let aiBroken = null;        // the AI can't be asked any more in this run: {text, problem}

  // (pictures are apart: the picture finder goes at its own pace, and says how it is going itself)
  const TEXT = ["meaning", "sentence", "translation", "audio"];
  for (const v of todo) {
    const m = missingOf(v, langOf(v));
    const parts = new Set(TEXT.filter((part) => ticks[part] && m[part] && ways[part].can));
    if (parts.size) open.set(v, parts);
  }
  const total = open.size;

  const tell = () => { try { onProgress({ phase, done, total, note, filled: { ...filled }, requests, pictures }); } catch { /* a closed sheet */ } };
  const settle = (v, part) => {
    const parts = open.get(v);
    if (!parts || !parts.delete(part)) return;
    if (!parts.size) { open.delete(v); done += 1; }
  };
  const fail = (v, part, why, problem = null) => {
    if (!open.has(v) || !open.get(v).has(part)) return;
    const key = `${part}|${why}`;
    if (!fails.has(key)) fails.set(key, { part, why, problem, words: [] });
    fails.get(key).words.push(plain(v.text));
    settle(v, part);
  };
  /** Keep `change` on the card: only the parts still empty on it now. True when something was kept. */
  const keep = async (v, change) => {
    const m = missingOf(v, langOf(v));
    const out = {};
    if (change.meaning && m.meaning) out.meaning = change.meaning;
    if (change.sentence && m.sentence) out.sentence = change.sentence;
    // (a translation only beside the sentence it translates: the card's own, or the one kept with it now)
    if (change.translation && !plain(v.translation) && (out.sentence || (m.translation && !change.sentence))) out.translation = change.translation;
    if (!Object.keys(out).length) return {};
    // (the save answers with what it really kept: a sentence that reached the card meanwhile, from another device, stays)
    const kept = (await deps.save(v, out)) || out;
    for (const key of Object.keys(out)) if (!kept[key]) delete out[key];
    if (out.sentence) made.add(v);
    for (const part of Object.keys(out)) {
      // (a translation that came with its new sentence is part of "Example sentence", not counted twice)
      if (!(part === "translation" && out.sentence)) filled[part] += 1;
      settle(v, part);
    }
    return out;
  };
  const pause = (ms) => Promise.race([wait(ms), new Promise((r) => { wake = r; })]).then(() => { wake = null; });
  const wants = (v, part) => open.has(v) && open.get(v).has(part);

  // ----- 1. meanings from the built-in dictionary -----
  async function fromDictionary() {
    if (ways.meaning.how === "ai") return;
    const list = todo.filter((v) => wants(v, "meaning"));
    if (!list.length) return;
    phase = "dictionary"; note = ""; tell();
    const last = ways.meaning.how === "dictionary";  // (no AI after it: what the dictionary lacks stays empty)
    let missingFile = false;
    for (let i = 0; i < list.length && !stopped; i++) {
      const v = list[i];
      if (missingFile) { if (last) fail(v, "meaning", WHY.noDictionary); continue; }
      const lang = langOf(v);
      const word = plain(v.text), phrase = kindOf(v, lang) !== "word";
      const core = coreText(word, lang);
      const tries = phrase ? [[bareText(word) || word, true]] : [[word, false], ...(core && core !== word ? [[core, false]] : [])];
      let meaning = "";
      for (const [text, several] of tries) {
        try {
          const d = await deps.dictionary({ word: text, lang, marked: "", ...(several ? { phrase: true } : {}) });
          if (d && d.meaning) { meaning = String(d.meaning).trim().slice(0, 500); break; }
        } catch (e) {
          if (e && e.noDictionary) { missingFile = true; break; }
        }
      }
      if (missingFile) { if (last) fail(v, "meaning", WHY.noDictionary); continue; }
      if (meaning) { try { await keep(v, { meaning }); } catch (e) { fail(v, "meaning", messageOf(e)); } }
      else if (last) fail(v, "meaning", WHY.notInDictionary);
      if (i % 8 === 7) { tell(); await breathe(); }
    }
    tell();
  }

  // ----- 2. real sentences, with no AI -----
  async function freeSentences() {
    const list = todo.filter((v) => wants(v, "sentence"));
    if (!list.length) return;
    phase = "sentences"; note = ""; tell();
    let noFile = null;  // the examples file couldn't be had (no connection the first time): not asked again
    for (let i = 0; i < list.length && !stopped; i++) {
      const v = list[i];
      const lang = langOf(v), word = plain(v.text), meaning = plain(v.meaning);
      let found = null;
      if (!noFile) {
        try { found = await deps.freeSentence(word, lang, { meaning }); } catch (e) { if (e && e.code) noFile = e; }
      }
      if (!found) {
        try { const own = await deps.librarySentence({ text: word, meaning }, lang); if (own && own.sentence) found = { sentence: own.sentence, translation: "" }; } catch { /* no library search here */ }
      }
      if (found && found.sentence) {
        try { await keep(v, { sentence: String(found.sentence).slice(0, 1000), translation: String(found.translation || "").slice(0, 1000) }); }
        catch (e) { fail(v, "sentence", messageOf(e)); }
      } else if (aiBroken) fail(v, "sentence", aiBroken.text, aiBroken.problem);  // (the AI was to write it: that is why it is missing)
      else fail(v, "sentence", noFile ? messageOf(noFile) : WHY.noSentence);
      tell();
      await breathe();
    }
  }

  // ----- 3. the learner's AI: many cards in one request, one request at a time -----
  async function askGently(prompt) {
    for (let tries = 0; ; tries++) {
      try { requests += 1; return await deps.ask(prompt); }
      catch (e) {
        const kind = e && e.kind;
        const waits = kind === "rate" ? RATE_WAITS : kind === "server" || (kind === "network" && online()) ? [SERVER_WAIT] : [];
        if (stopped || tries >= waits.length) throw e;
        note = kind === "rate" ? "The AI asked to slow down: waiting a little, then trying again." : "The AI had a problem: trying once more.";
        tell();
        await pause(waits[tries]);
        if (stopped) throw e;
        note = ""; tell();
      }
    }
  }

  async function fromAi() {
    if (!ways.translation.can) return;  // (the AI can't be asked here: no key, switched off, or no internet)
    const byLang = new Map();
    for (const v of todo) {
      const lang = langOf(v);
      const want = wantsNow(v, lang);
      if (!wantsAny(want)) continue;
      if (!byLang.has(lang)) byLang.set(lang, []);
      byLang.get(lang).push(v);
    }
    let failedRuns = 0;
    for (const [lang, list] of byLang) {
      for (const group of chunks(list, AI_CHUNK)) {
        if (stopped || aiBroken) return;
        phase = "ai"; note = ""; tell();
        const cardsNow = group.filter((v) => wantsAny(wantsNow(v, lang)));
        if (!cardsNow.length) continue;
        const items = cardsNow.map((v) => itemOf(v, lang, wantsNow(v, lang)));
        let answers;
        try {
          answers = readBatch(await askGently(batchPrompt(items, { study: study(lang), speaks })), items);
        } catch (e) {
          if (stopped) return;  // (Stop came during a wait: nothing failed, the cards are as they were)
          const problem = !online() ? offlineProblem() : translationProblem(e, { online: true });
          const final = problem.kind !== "failed" || ["rate", "credit", "key", "model", "region"].includes(e && e.kind);
          failedRuns += 1;
          if (final || failedRuns >= 2) {
            // (`noKey`: the key itself is the trouble, so sentences go on without it, as Add words does: key_fallback)
            aiBroken = { text: problem.text, problem: problem.kind === "failed" ? null : problem, noKey: ["aikey", "aikeyrefused"].includes(problem.kind) };
            return;
          }
          for (let i = 0; i < cardsNow.length; i++) failItem(cardsNow[i], items[i].want, problem.text, null);
          tell();
          continue;
        }
        failedRuns = 0;
        for (let i = 0; i < cardsNow.length; i++) {
          const v = cardsNow[i], a = answers[i], want = items[i].want;
          if (!a) { failItem(v, want, WHY.nothingBack, null); continue; }
          try {
            await keep(v, { meaning: want.meaning ? a.meaning : "", sentence: want.sentence ? a.sentence : "", translation: want.translation ? a.translation : "" });
          } catch (e) { failItem(v, want, messageOf(e), null); continue; }
          failItem(v, want, WHY.nothingBack, null);  // (whatever of it is still open: the AI left that part out)
        }
        tell();
        await breathe();
      }
    }
  }
  /** What the AI is asked for a card at this moment (the dictionary and the free sentences have had their turn). */
  function wantsNow(v, lang) {
    const m = missingOf(v, lang);
    const meaning = wants(v, "meaning") && m.meaning && ways.meaning.how !== "dictionary";
    const sentence = wants(v, "sentence") && m.sentence && ways.sentence.how === "ai";
    const translation = ways.translation.can && m.translation && (wants(v, "translation") || made.has(v));
    return { meaning, sentence, translation: translation || sentence };
  }
  function failItem(v, want, why, problem) {
    if (want.meaning) fail(v, "meaning", why, problem);
    if (want.sentence) fail(v, "sentence", why, problem);
    if (want.translation) fail(v, "translation", why, problem);
  }

  // ----- 4. voices -----
  async function voices() {
    const list = todo.filter((v) => wants(v, "audio"));
    if (!list.length) return;
    if (!deps.voice) { for (const v of list) fail(v, "audio", WHY.noVoice); return; }
    phase = "audio"; note = ""; tell();
    let broken = null;
    for (let i = 0; i < list.length && !stopped; i++) {
      const v = list[i];
      if (broken) { fail(v, "audio", broken); continue; }
      if (!needsVoice(v)) { settle(v, "audio"); continue; }
      for (let tries = 0; ; tries++) {
        try {
          const ok = await deps.voice(v);
          if (ok) { filled.audio += 1; settle(v, "audio"); } else fail(v, "audio", WHY.noVoice);
          break;
        } catch (e) {
          const slow = e && e.status === 429;
          if (slow && tries < RATE_WAITS.length && !stopped) {
            note = "The voice service asked to slow down: waiting a little, then trying again."; tell();
            await pause(RATE_WAITS[tries]);
            note = "";
            if (!stopped) continue;
          }
          const why = !online() ? OFFLINE_LINE : messageOf(e);
          // (a key refused, the allowance used up, no connection: the same for every card after it)
          if (slow || (e && e.keyRejected) || !online()) broken = why;
          fail(v, "audio", why);
          break;
        }
      }
      tell();
      await breathe();
    }
  }

  const finished = (async () => {
    tell();
    try {
      await fromDictionary();
      // Sentences: found without the AI first when it doesn't write them, so the AI can still translate them.
      if (!stopped && ways.sentence.how === "free") await freeSentences();
      if (!stopped) await fromAi();
      // The AI gave up part way. A refused key: sentences go on without it (real ones), as in Add words. A slow-down,
      // no credit or no connection: the cards wait, with the reason, for another go.
      if (!stopped && aiBroken && aiBroken.noKey && ways.sentence.how === "ai" && online()) await freeSentences();
      if (aiBroken) {
        for (const v of [...open.keys()]) for (const part of ["meaning", "sentence", "translation"]) fail(v, part, aiBroken.text, aiBroken.problem);
      }
      if (!stopped) await voices();
      if (!stopped && ticks.picture && ways.picture.can && deps.pictures) {
        phase = "pictures"; note = ""; tell();
        try { pictures = deps.pictures(todo.filter((v) => !pictureOf(v))) || 0; } catch { pictures = 0; }
      }
    } catch (e) {
      note = messageOf(e);  // (nothing above should throw: whatever did, the cards kept so far are kept)
    }
    // Cards Stop came before are as they were: counted (`left`), not listed one by one among what couldn't be filled in.
    const left = open.size;
    if (stopped) open.clear();
    else { for (const [v, parts] of [...open]) for (const part of [...parts]) fail(v, part, note || WHY.unfinished); done -= left; }
    phase = "done";
    const report = { total, done, filled: { ...filled }, pictures, requests, failed: [...fails.values()], stopped: stopped ? "stopped" : "", left };
    tell();
    return report;
  })();

  return {
    stop() { stopped = true; if (wake) wake(); },
    finished,
    plan,
  };
}

const messageOf = (e) => String((e && e.message) || e || "").trim() || "It didn't work this time.";
