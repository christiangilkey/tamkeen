// "Already know some?" on Content's Words page (prototype "quick_start"; the owner's pick "B", 2026-12-01: the first run
// asks only the language being learned, and beginner-or-not moves here). One quiet line under the course's heading, for
// someone who hasn't answered yet: "Count them" counts the language's most common words as already known (what the old
// first-run answer "I've already started" did: commonwords.js), "Not now" hides it. Either answer is kept.

import { esc, h, saveSettings, state } from "../app.js";
import { LANGUAGES } from "../languages.js";
import { COMMON_WORDS, addCommonWords } from "../commonwords.js";
import { feature } from "../prototype.js";
import { t } from "../i18n.js";

/** The line for this language's Words page, or null when it isn't wanted. */
export function knowSome(lang) {
  const s = (state.status && state.status.settings) || {};
  if (!feature("quick_start") || s.study_level || !LANGUAGES[lang]) return null;
  const name = LANGUAGES[lang].name;
  const el = h(`<p class="know-some"><span></span>
    <button type="button" class="link" data-act="yes"></button>
    <button type="button" class="link quiet" data-act="no"></button></p>`);
  el.querySelector("span").textContent = t("Already know some {0}? Count the {1} most common words as ones you know, so they don't show as new.",
    t(name), COMMON_WORDS.toLocaleString());
  el.querySelector("[data-act=yes]").textContent = t("Count them");
  el.querySelector("[data-act=no]").textContent = t("Not now");
  el.querySelector("[data-act=no]").onclick = () => { el.remove(); saveSettings({ study_level: "beginner" }).catch(() => {}); };
  el.querySelector("[data-act=yes]").onclick = async (e) => {
    e.target.disabled = true;
    const dicts = await import("../lexicon/seen.js").then((m) => m.dictionaries(lang)).catch(() => null);
    const r = await addCommonWords(lang, dicts); // (Arabic waits for its dictionaries: counted once they're here)
    if (r.failed) { e.target.disabled = false; return; }
    await saveSettings({ study_level: "started" }).catch(() => {});
    el.innerHTML = `<span>${esc(t("Done: the most common words count as ones you know."))}</span>`;
  };
  return el;
}
