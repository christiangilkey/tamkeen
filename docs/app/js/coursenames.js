// The Basics word courses' titles and varieties (docs/course/<id>/course.json "title", "variety"), as shown at the top of
// Content → Words, in the app's language. They are data, so the i18n extractor (tools/i18n/extract.mjs, which reads
// the code's strings) would never find them; listing them here makes them translatable (the main chat, 2026-11-30:
// "Arabic words · Modern Standard Arabic" stayed English in the Arabic app). tests/js/courseknown.test.mjs fails
// when a course.json says something not listed here.
//
// A title is also the name of the Vocab folder its words go in and starts its cards' source ("Arabic words · word 2"),
// which stay as they are (tools/i18n/ignore.txt keeps "Arabic words" and the dialects' out of the dictionaries so a
// folder of that name is never shown translated). So a title is looked up by a key of its own, "Basics course title:
// Arabic words", which no folder or card can be called, and shown in English when it has no translation.

import { t } from "./i18n.js";

const TITLE = "Basics course title: ";
export const COURSE_TITLE_KEYS = [
  "Basics course title: Arabic words",
  "Basics course title: Egyptian words",
  "Basics course title: Levantine words",
  "Basics course title: Gulf Arabic words",
  "Basics course title: Iraqi words",
  "Basics course title: Moroccan words",
  "Basics course title: Spanish words",
  "Basics course title: English words",
  "Basics course title: German words",
  "Basics course title: French words",
  "Basics course title: Italian words",
  "Basics course title: Portuguese words",
  "Basics course title: Russian words",
  "Basics course title: Chinese words",
  "Basics course title: Japanese words",
  "Basics course title: Korean words",
  "Basics course title: Thai words",
  "Basics course title: Tagalog words",
  "Basics course title: Bisaya words",
  "Basics course title: Catalan words",
  "Basics course title: Persian words",
  "Basics course title: Hindi words",
];

// A variety is never a name anything is saved under, so its own words are its key.
export const COURSE_VARIETIES = [
  "Modern Standard Arabic", "Egyptian Arabic (Cairo)",
  "Levantine Arabic (Damascus and Beirut; a few common Palestinian and Jordanian words are marked)",
  "Saudi Arabic, Riyadh (Najdi) style", "Iraqi Arabic (Baghdad)", "Moroccan Arabic (Darija), as spoken in Casablanca and Rabat",
  "Latin American Spanish (Mexico)", "American English", "Standard German (Germany)", "French (France)",
  "Standard Italian (Italy)", "Brazilian Portuguese", "Standard Russian",
  "Mandarin Chinese (mainland standard, simplified characters)", "Standard Japanese, polite です/ます style",
  "Standard Korean (Seoul), polite 요 style", "Central Thai (standard Thai, as spoken in Bangkok)",
  "Tagalog (Filipino) as spoken in Manila", "Bisaya (Cebuano) as spoken in Cebu",
  "Central Catalan (Barcelona), in the current spelling (2017 rules: soc, dona)", "Iranian Persian (standard written)",
  "Everyday Hindi (India), in Devanagari",
];
// Content → Grammar's courses explained in English (docs/grammar/en-*/course.json; the ones for speakers of another
// language, "ar-en", are written in it already): their titles by keys of their own too, and the varieties only they have.
const GRAMMAR = "Grammar course title: ";
export const GRAMMAR_TITLE_KEYS = [
  "Grammar course title: Arabic grammar",
  "Grammar course title: Egyptian grammar",
  "Grammar course title: Levantine grammar",
  "Grammar course title: Gulf Arabic grammar",
  "Grammar course title: Iraqi Arabic grammar",
  "Grammar course title: Moroccan grammar",
  "Grammar course title: Spanish grammar",
  "Grammar course title: German grammar",
  "Grammar course title: French grammar",
  "Grammar course title: Italian grammar",
  "Grammar course title: Portuguese grammar",
  "Grammar course title: Russian grammar",
  "Grammar course title: Chinese grammar",
  "Grammar course title: Japanese grammar",
  "Grammar course title: Korean grammar",
  "Grammar course title: Thai grammar",
  "Grammar course title: Tagalog grammar",
  "Grammar course title: Bisaya grammar",
  "Grammar course title: Catalan grammar",
  "Grammar course title: Persian grammar",
  "Grammar course title: Hindi grammar",
];
export const GRAMMAR_VARIETIES = [
  "Levantine Arabic (Damascus and Beirut)", "Iraqi Arabic, Baghdad style", "Mexican Spanish", "Italian (Italy)",
  "Brazilian Portuguese (você)", "Standard Japanese", "Standard Korean (Seoul), polite 해요 style", "Central Catalan",
];

const VARIETIES = new Set([...COURSE_VARIETIES, ...GRAMMAR_VARIETIES]), TITLE_KEYS = new Set(COURSE_TITLE_KEYS);
const GRAMMAR_KEYS = new Set(GRAMMAR_TITLE_KEYS);

/** A grammar course's title in the app's language (as it is when it has no translation or isn't listed above: the
 * courses written in another language already). */
export function grammarTitle(title) {
  if (!GRAMMAR_KEYS.has(GRAMMAR + title)) return title;
  const out = t(GRAMMAR + title);
  return out.startsWith(GRAMMAR) ? title : out;
}

/** A course's title in the app's language (as it is when it has no translation or isn't listed above). */
export function courseTitle(title) {
  if (!TITLE_KEYS.has(TITLE + title)) return title;
  const out = t(TITLE + title);
  return out.startsWith(TITLE) ? title : out;
}

/** A course's variety (a word course's or a grammar course's) in the app's language (as it is, if it isn't listed
 * above). */
export const courseVariety = (v) => (VARIETIES.has(v) ? t(v) : v);
