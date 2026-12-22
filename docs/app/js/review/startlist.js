// What a learner with no words starts with, and what the button says when it can't be (the button: startwords.js). Kept
// apart from the page, so it can be tested without one (tests/js/startwords.test.mjs).

import { basicsId, unitsOf } from "../coursedata.js";
import { dliState } from "../dli.js";
import { t } from "../i18n.js";
import { langInfo } from "../languages.js";

/** The list a new learner starts with ("es"; "ar-lev" when Levantine was the Arabic chosen last on this device), or "". */
export function startCourseId(lang, courses, dialect = "") {
  const own = dialect ? basicsId(lang, dialect) : "";
  if (own && courses && courses[own]) return own;
  return courses && courses[lang] ? lang : "";
}

/** The list's first words: its first unit, when that is ready. */
export function firstWords(course) {
  const unit = unitsOf(course)[0];
  return unit && unit.ready !== false ? unit.words : [];
}

/** The line under the button when the words couldn't be added ("offline", "failed"), or there is no list ("none"). */
export function startNote(state, lang = "en") {
  if (state === "offline") return t("You're offline. Connect to the internet, then try again.");
  if (state === "failed") return t("The word list couldn't be loaded. Check your connection and try again.");
  if (state === "none") return t("There's no ready-made list for {0} yet. On Vocab, “Add words” takes your own.", t(langInfo(lang).name));
  return "";
}

/** Is this a DLI student learning their DLI language (their content is unlocked)? Their start is their course. */
export function dliStart(lang, settings) {
  const st = dliState(settings);
  return !!st.ready && st.language === lang;
}
