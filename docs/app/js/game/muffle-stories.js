// The elder's stories at the Story Circle (the Wellspring Glyph's chapter at 1,500 known words; glyphrewards.js, drawn
// by glyphrewards-ui.js): six short lines each, told one at a time in his speech bubble. As with every Muffle line
// (muffles.js), the words the learner knows are written out and the rest show in the Muffles' forgotten script, so the
// more words they know, the more of each story they can read. In every language Tamkeen teaches; all machine-made (by
// Claude, 2026-11-28), the same meanings in each, kept simple for a learner of a few months. Never translated into the
// app's language: the elder speaks the language being learned (tools/i18n/extract.mjs leaves this file out).
//
// The lines themselves live in the Muffle script (muffle-script.js, place "story", who "elder", ids story1-1 to
// story3-6, 2026-11-28), with every other Muffle line, so the owner's "Muffle Script" spreadsheet shows them too and a
// "sync the Muffle script" can change them. This file only gathers them into the shape glyphrewards.js reads.

import { SCRIPT, SCRIPT_LANGS } from "./muffle-script.js";

/** The stories by language: {lang: [[6 lines] x 3]}, in the order of their ids (story1-1 ... story3-6). */
export const STORIES = {};
for (const e of SCRIPT) {
  const m = e.place === "story" && /^story(\d+)-(\d+)$/.exec(e.id);
  if (!m) continue;
  for (const lang of SCRIPT_LANGS) {
    if (typeof e[lang] !== "string" || (e.langs && !e.langs.includes(lang))) continue;
    ((STORIES[lang] ||= [])[m[1] - 1] ||= [])[m[2] - 1] = e[lang];
  }
}
