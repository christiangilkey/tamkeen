// A published word list's words as the learner's own cards: the list fetched, the folder its cards go in, the cards made,
// and their audio kept. Shared by Content's "Words" (components/coursepanel.js) and "Start with the 50 most common
// words" (review/startwords.js), so a card is the same wherever it was added.

import { api, platform, saveVoice } from "./app.js";
import { cardOf, courseIdOf, courseTitles, courseUrl } from "./coursedata.js";
import { clipOf, packStore } from "./coursepacks.js";

/** The address of a course's file ("index.json", "es/course.json", "es/audio/u01-….pack"). */
export const courseFileUrl = (name) => courseUrl(name, { platform, host: typeof location !== "undefined" ? location.hostname : "" });

// The units' audio packs, downloaded once (the computer's server keeps them itself: app/course.py). Made on
// first use: this file is loaded while app.js (and its `platform`) is still loading.
let store = null;
export const coursePacks = () => (store ||= packStore({ keep: platform !== "desktop" }));

/** The courses there are ({courses: {"ar": {...}, "ar-lev": {...}}}), or null when they can't be reached. */
export async function courseIndex() {
  try {
    const r = await fetch(courseFileUrl("index.json"), { cache: "no-cache" });
    return r.ok ? await r.json() : null;
  } catch { return null; }
}

/** The folder a course's words go in (made the first time; one made under the course's old title is still it); "" when
 * it can't be had: the cards are then in no folder. */
export async function courseFolder(course) {
  try {
    const folders = await api("/vocab/folders");
    const have = courseTitles(course).map((name) => folders.find((f) => f.name === name)).find(Boolean);
    if (have) return have.uid;
    return (await api("/vocab/folders", { method: "POST", body: { name: course.title } })).uid;
  } catch { return ""; }
}

/** Put `words` in the learner's cards, each as `toCard(word)` says. Resolves to [[card, word], …]. */
export async function makeCards(words, toCard) {
  const made = [];
  for (let i = 0; i < words.length; i += 100) {
    const part = words.slice(i, i + 100);
    const answer = await api("/vocab/batch", { method: "POST", body: { cards: part.map(toCard) } });
    (answer.cards || []).forEach((c, k) => made.push([c, part[k]]));
  }
  return made;
}

/** Keep the audio of cards just made (`pairs`, from makeCards), a few at a time, with `keepOne(card, word)`. A word whose
 * audio couldn't be kept is still a card (the card voice reads it). Resolves to how many couldn't be. */
export async function keepVoices(pairs, keepOne) {
  let failed = 0;
  for (let i = 0; i < pairs.length; i += 4) {
    await Promise.all(pairs.slice(i, i + 4).map(async ([card, w]) => {
      try { await keepOne(card, w); } catch { failed++; }
    }));
  }
  return failed;
}

/** Keep a course word's own audio as its card's voice; resolves to the card as it is now. */
export const keepCourseVoice = async (card, w, course) =>
  saveVoice(card.id, await coursePacks().clip(w, (file) => courseFileUrl(`${courseIdOf(course)}/${file}`)), w.times);

/** The folder named `name` among the language's folders (made the first time, in the language: dlicontent.js addDeck).
 *  When it can't be had, that is an error and nothing is added: never words with no folder. */
export async function namedFolder(name, lang) {
  const folders = await api(`/vocab/folders?language=${encodeURIComponent(lang)}`);
  const have = folders.find((f) => f.name === name);
  return have ? have.uid : (await api("/vocab/folders", { method: "POST", body: { name, language: lang } })).uid;
}

/**
 * Put `words` of a word list in the learner's cards: Content's Add and the games' "Find new cards", so a card is the same
 * from either. They go in the course's folder, or (`source`, a DLI deck: dliwords.js) in the folder of the chapter `unit`
 * they were added from. Resolves to {made: [[card, word], …], saving}; `saving` resolves, once their audio is kept, to how many
 * couldn't get it. `voiced(card, now)` hears each card that has its audio.
 */
export async function addListWords(words, { course, source = null, unit = null, lang, voiced = () => {} }) {
  const folder = source ? await namedFolder(source.folderName(unit), lang) : await courseFolder(course);
  const made = await makeCards(words, (w) => (source ? source.cardOf(w, folder) : cardOf(w, course, folder)));
  const save = async () => {
    // (a DLI deck's words: their chapters' recordings opened first, which tells which of them have audio: dliwords.js)
    if (source) await Promise.all(made.map(([, w]) => (w.voiced && !w.times ? source.clip(w).catch(() => null) : null)));
    return keepVoices(made.filter(([, w]) => clipOf(w)), async (card, w) => {
      if (!source) { voiced(card, await keepCourseVoice(card, w, course)); return; }
      const clip = await source.clip(w);
      if (clip) voiced(card, await saveVoice(card.id, clip, w.times));
    });
  };
  return { made, saving: save() };
}
