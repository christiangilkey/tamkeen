// The learner's own words in "You could say" on a voice call (prototype "call_folder_words"; the owner, 2026-12-26: "I want
// there to be a toggle for it to select from a folder or folders and try to use words from those in the responses").
// Pure (no page, no network; tests/js/callwords.test.mjs): which words of the chosen folders go with a request, what the AI
// is told about them, and which words of its answer are really theirs. The screen is components/callfolders.js.
//
// Nothing here answers a card: a word used in a suggestion or said in the call keeps its review date.

import { bare, languageName } from "./converse.js";
import { places } from "./callscript.js";
import { langInfo } from "./languages.js";
import { NONE, inPicks, pickList } from "./review/folderpicks.js";
import { recall } from "./review/fsrs.js";

export const BATCH = 15;       // words sent with one request, however big the folders are
const LONG = 40;               // characters of a word, and of its meaning, that are sent
const A_WORD = 4;              // a card of more words than this is a sentence or a saying, not a word to work in
const WEAK_DAYS = 7;           // a memory that lasts less than this is still weak
const PER_IDEA = 2;            // words of theirs marked in one suggestion

const tidy = (v) => String(v ?? "").replace(/[⟦⟧]/gu, "").replace(/\s+/g, " ").trim();
const loose = (lang) => !!langInfo(lang).unspaced || lang === "th";

/** Can this card be worked into a sentence as a word? A whole sentence can't, nor a card whose meaning isn't known. */
function usable(text, meaning, lang) {
  if (!/\p{L}/u.test(text) || !/[\p{L}\p{N}]/u.test(meaning) || text.length > LONG) return false;
  if (/[.!?。！？؟…]$/u.test(text)) return false;
  return loose(lang) ? [...text].length <= 8 : text.split(" ").length <= A_WORD;
}

/** The words in the chosen folders (`picks`: folderpicks.js; `only`: just these words, when the learner ticked some). */
export function folderWords(words, picks, lang, only = null) {
  const list = pickList(picks), seen = new Set(), out = [];
  if (!list.length) return out;
  const want = Array.isArray(only) ? new Set(only.map(bare)) : null;
  for (const v of words || []) {
    if (!v || v.deleted || (v.language && v.language !== lang) || !inPicks(v, list)) continue;
    const text = tidy(v.text), meaning = tidy(String(v.meaning || "").split(/[;\n]/)[0]).slice(0, LONG), key = bare(text);
    if (!key || seen.has(key) || (want && !want.has(key)) || !usable(text, meaning, lang)) continue;
    seen.add(key);
    out.push({ uid: String(v.uid || v.id || ""), text, meaning });
  }
  return out;
}

/** Is the word, exactly as it is on its card, in this line? */
export function holds(line, word, lang) {
  return places(bare(line), bare(word), lang).length > 0;
}

/**
 * Which words go with each request. `words`: folderWords(); `cards`: review/deck.js states() of them; `today`: fsrs.js
 * dayNumber(). First the ones that need it: due, then the weakest, then new ones, then the well-known. A word that was
 * sent waits until the others have been, and one the learner has just said is left out.
 */
export function wordPicker(words, cards = new Map(), today = 0, lang = "", rand = Math.random) {
  const sent = new Map();
  const need = (w) => {
    const c = cards.get(w.uid);
    if (!c) return 2;                                          // never reviewed
    const chance = recall(Math.max(0, today - c.day), Math.max(0.01, c.s));
    if (c.learning || c.due <= today) return chance;           // due: the lowest chance of remembering it first
    return c.s < WEAK_DAYS ? 1 + c.s / 100 : 3 + chance;       // weak; and last, the ones that sit well
  };
  const list = words.map((w) => ({ w, need: need(w), by: rand() })).sort((a, b) => a.need - b.need || a.by - b.by).map((x) => x.w);
  return {
    size: list.length,
    next(said = [], n = BATCH) {
      const free = list.filter((w) => !said.some((line) => holds(line, w.text, lang)));
      const out = free.map((w, i) => ({ w, i, times: sent.get(w.text) || 0 })).sort((a, b) => a.times - b.times || a.i - b.i).slice(0, n).map((x) => x.w);
      for (const w of out) sent.set(w.text, (sent.get(w.text) || 0) + 1);
      return out;
    },
  };
}

/** What the AI is told about them, as a line for livehelp.js helpPrompt ("" with no words). */
export function wordsRule(batch, { lang, variety = "" } = {}) {
  if (!batch.length) return "";
  return `WORDS THE LEARNER IS STUDYING: ${batch.map((w) => `${w.text} = ${w.meaning}`).join("; ")}. Try to use one of them, two at most, in an idea, but only where it fits what is being said and in the sense given; put it in whatever form the sentence needs. A natural, fitting idea always comes before using a word: never force one in, never change the subject for it, never break the rules on formality or the learner's level for it. An idea without any is fine. In "used", name each one you used: "word" copied exactly from this list, "as" exactly as it stands in "text" (that word only, in ${languageName(lang, variety)}); an empty list when there is none.`;
}

/**
 * Where an idea really has words of the batch: [{from, to, word}], in order, none on top of another. Only what the AI named
 * counts, and only when the word is in the batch and the form it gave stands in the text as whole words. A form that takes
 * in much more than the word isn't believed.
 */
export function wordsUsed(idea, batch, lang) {
  const text = String((idea && idea.text) || ""), out = [];
  for (const u of Array.isArray(idea && idea.used) ? idea.used : []) {
    const key = bare(u && u.word), as = tidy(u && u.as).replace(/^[\p{P}\s]+|[\p{P}\s]+$/gu, "");
    const word = key && batch.find((w) => bare(w.text) === key);
    if (!word || !as) continue;
    const size = (s) => (loose(lang) ? [...s].length : s.split(" ").length);
    if (size(as) > size(word.text) + (loose(lang) ? 4 : 2)) continue;
    const at = places(text, as, lang).find(([a, b]) => !out.some((o) => a < o.to && b > o.from));
    if (at && !out.some((o) => o.word === word.text)) out.push({ from: at[0], to: at[1], word: word.text });
    if (out.length >= PER_IDEA) break;
  }
  return out.sort((a, b) => a.from - b.from);
}

/** The built-in ideas know nothing of the words, but some may hold one just as it is on its card: named the same way. */
export const asWritten = (idea, words, lang) => ({ ...idea, used: words.filter((w) => places(idea.text, w.text, lang).length).slice(0, PER_IDEA).map((w) => ({ word: w.text, as: w.text })) });

// ------------------------------------------------------------------ the choice, kept for each language on this device
/** {on, folders} for `lang` out of what is kept (`all`), whatever is in there; `on` null: never chosen. */
export function choiceOf(all, lang) {
  const c = all && typeof all === "object" && all[lang];
  return c && typeof c === "object" ? { on: typeof c.on === "boolean" ? c.on : null, folders: pickList(typeof c.folders === "string" ? c.folders : "") } : { on: null, folders: [] };
}

/**
 * What a call begins with. `setup`: {folder, picked}, the folder chosen for this conversation on the page before it, which
 * comes first; the switch is then on unless the learner had turned it off.
 */
export function startWith(kept, setup) {
  const folder = setup && typeof setup.folder === "string" ? setup.folder : "";
  if (!folder) return { on: kept.on === true, folders: kept.folders, only: null };
  return { on: kept.on !== false, folders: [folder], only: Array.isArray(setup.picked) ? setup.picked : null };
}

/** The folders still there, and whether any is gone. `folders`: this language's. */
export function stillThere(picks, folders) {
  const have = new Set((folders || []).map((f) => f.uid));
  const list = pickList(picks), live = list.filter((p) => p === NONE || have.has(p));
  return { live, gone: live.length < list.length };
}
