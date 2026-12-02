// Content → Conversation as a prompt builder (prototype "converse_prompts"; the page is components/convpromptpanel.js).
// The owner, 2026-12-01: "rely on larger models so that way the students get accuracy ... the copying prompts into
// another larger provider is the best course of action ... each decision the student makes changes a prompt, which
// the student can then copy from the top and then paste into their AI of choice". Shared by the desktop app, the
// phones and the web app; pure (no page), so tests/js/convprompt.test.mjs can check every prompt it makes.
//
// Two ways to practise, kept apart as the owner asked ("these should be different things"):
//   - "free": a free conversation, about a topic or anything, that works in the words of a folder the learner picks;
//   - "opi": OPI practice: the whole practice interview (the DLI mock OPI's structure, converse.js mockPastePrompt),
//     or one of the interview's tasks at the chosen level (conversedata.js SCENARIOS: talk about yourself, describe,
//     tell a story, a role-play that goes wrong, defend a view, what if, ...).
// The prompts themselves are written in English for the AI, name the language and dialect, keep to the learner's
// level, correct kindly after each message (✎ lines), give hints on "?", and end with feedback in the learner's own
// language when they write "end".

import { ARABIC_VARIETIES } from "./coursedata.js";
import { LEVELS, levelInfo, scenario, scenariosOf } from "./conversedata.js";
import { languageName, mockPastePrompt } from "./converse.js";
import { promptV3 } from "./converse2.js";
import { savingRules } from "./chatwords.js";

export const MODES = ["free", "opi"];
/** Free conversation's topics (the prompt names them in English; the page shows them translated). */
export const TOPICS = ["Just chat", "My week", "Films and series", "Work", "Travel plans", "Food", "Hobbies", "Family"];
/** OPI practice: the whole interview, in place of a task's id. */
export const INTERVIEW = "interview";
/** The Arabic a learner can pick (as in Courses: Standard Arabic first). */
export { ARABIC_VARIETIES };
/** The Spanish a learner can pick (Latin America first, as in Conversations v2). */
export const SPANISH_VARIETIES = [{ id: "es-419", name: "Latin America" }, { id: "es-ES", name: "Spain" }];
/** How many of a folder's words go into one prompt (picked at random). */
export const MAX_WORDS = 15;
/**
 * Where "Open in" goes: each provider's own new-chat page, nothing more (no prompt in the address: none of the three
 * documents one for its web page, so the prompt is copied first and pasted there). Checked 2026-12-01.
 */
export const AI_SITES = [
  { id: "chatgpt", name: "ChatGPT", url: "https://chatgpt.com/" },
  { id: "claude", name: "Claude", url: "https://claude.ai/new" },
  { id: "gemini", name: "Gemini", url: "https://gemini.google.com/app" },
];

/** The practice interview for a level: "2" (up to ILR 2) for Starter to Level 2, "3" (up to ILR 3) above. */
export const opiForm = (level) => (Number(level) >= 3 ? "3" : "2");
/** OPI practice's choices at a level: the whole interview first, then that level's tasks (ids). */
export const opiItems = (level) => [INTERVIEW, ...scenariosOf(levelInfo(level).id).map((s) => s.id)];

/** The choices as they are kept, made safe: unknown values fall back to the defaults (a student can copy straight away). */
export function settle(c = {}, lang = "") {
  const level = LEVELS.some((l) => l.id === c.level) ? c.level : "2";
  const items = opiItems(level);
  const variety = lang === "es" ? (SPANISH_VARIETIES.some((v) => v.id === c.variety) ? c.variety : SPANISH_VARIETIES[0].id)
    : lang === "ar" ? (ARABIC_VARIETIES.some((v) => v.id === c.variety) ? c.variety : "") : "";
  return {
    mode: MODES.includes(c.mode) ? c.mode : "free",
    level,
    variety: variety || "",
    topic: typeof c.topic === "string" ? c.topic.trim().slice(0, 120) : "",
    item: items.includes(c.item) ? c.item : INTERVIEW,
  };
}

/** Up to MAX_WORDS of `list` ([{text, meaning}] or strings), in a random order, each once. */
export function pickWords(list, rand = Math.random) {
  const seen = new Set(), out = [];
  for (const w of list || []) {
    const text = String(typeof w === "string" ? w : (w && w.text) || "").replace(/[⟦⟧]/g, "").trim();
    if (!text || seen.has(text)) continue;
    seen.add(text);
    out.push({ text, meaning: typeof w === "string" ? "" : String((w && w.meaning) || "").split(/[;\n]/)[0].trim().slice(0, 60) });
  }
  for (let i = out.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [out[i], out[j]] = [out[j], out[i]]; }
  return out.slice(0, MAX_WORDS);
}

/**
 * The prompt for these choices. `c`: settle()'s choices; `lang`: the language being learned; `explain`: the learner's
 * own language, for hints and the feedback; `words`: the folder's words (free conversation only). "" if nothing fits.
 */
export function buildPrompt(c, { lang, explain = "English", words = [], rand = Math.random } = {}) {
  const ch = settle(c, lang);
  if (!lang) return "";
  const topic = ch.topic === "Just chat" ? "" : ch.topic;
  const p = ch.mode === "opi"
    ? ch.item === INTERVIEW ? mockPastePrompt(opiForm(ch.level), { lang, variety: ch.variety, explain, rand })
      : promptV3({ id: ch.item, lang, variety: ch.variety, explain, level: ch.level, end: "debrief" })
    : promptV3({ lang, variety: ch.variety, explain, topic, words: pickWords(words, rand), level: ch.level, end: "debrief" });
  // Saving words to bring back into Tamkeen (chatwords.js), just before "Begin now".
  const at = p.lastIndexOf("\n\nBegin now");
  if (!p || at < 0) return p;
  return [p.slice(0, at), "", ...savingRules(languageName(lang, ch.variety), explain)].join("\n") + p.slice(at);
}

/** What a prompt is for, in English pieces the page translates: [mode, the topic or task, the level]. */
export function summaryOf(c, lang = "") {
  const ch = settle(c, lang);
  const level = levelInfo(ch.level).name;
  if (ch.mode === "opi") return ["OPI practice", ch.item === INTERVIEW ? "The whole interview" : scenario(ch.item).title, level];
  return ["Free conversation", ch.topic || "Just chat", level];
}
