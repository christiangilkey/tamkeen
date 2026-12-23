// A published word list's words as the learner's own cards: the list fetched, the folder its cards go in, the cards made,
// and their audio kept. Shared by Content's "Words" (components/coursepanel.js) and "Start with the 50 most common
// words" (review/startwords.js), so a card is the same wherever it was added.

import { api, platform, saveVoice } from "./app.js";
import { courseIdOf, courseTitles, courseUrl } from "./coursedata.js";
import { packStore } from "./coursepacks.js";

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
