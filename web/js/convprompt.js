// Content → Conversation as a prompt builder (prototype "converse_prompts"; the page is components/convpromptpanel.js).
// The owner, 2026-12-01: "rely on larger models so that way the students get accuracy ... the copying prompts into
// another larger provider is the best course of action ... each decision the student makes changes a prompt, which
// the student can then copy from the top and then paste into their AI of choice". Shared by the desktop app, the
// phones and the web app; pure (no page), so tests/js/convprompt.test.mjs can check every prompt it makes.
//
// Two ways to practise, kept apart as the owner asked ("these should be different things"):
//   - "free": a free conversation about a topic, a question to debate ("Should …?", the owner, 2026-12-02: "freedom to
//     study an opinion topic"), or anything, that works in the words of a folder: all of them, or the ones ticked;
//   - "opi": OPI practice: the whole practice interview (the DLI mock OPI's structure, converse.js mockPastePrompt),
//     or one of the interview's tasks at the chosen level (conversedata.js SCENARIOS);
//   - "grammar" (prototype "grammar_ladder", the owner, 2026-12-16): a 5 to 10 minute drill of one point of the
//     language's grammar ladder (grammarladder.js), or of one of the fluent speaking skills.
// In free conversation and OPI practice the student may also tick up to three ladder points to focus on that time
// (`focus`): the AI steers so that they need them and corrects them first.
// Written for VOICE MODE (the owner, 2026-12-02: "these conversations will happen in the speaking mode of the ai
// providers"): ChatGPT, Claude and Gemini read every reply aloud and show it as the chat's transcript, and none can
// write text it does not also speak. So the prompts ask for plain spoken sentences (no lists, symbols or ✎ lines),
// short turns, corrections said in passing, "save" + a word said back as "Saved: …", and a short spoken summary when
// the student says "finish"; the written word list (chatwords.js, pasted back into Add words) comes when the student
// types "export" in the same chat afterwards, where all three keep the call's transcript.

import { ARABIC_VARIETIES } from "./coursedata.js";
import { CHAT_TOPICS, DEBATE_TOPICS, LEVELS, levelInfo, scenario, scenariosOf } from "./conversedata.js";
import { languageName, mockPastePrompt } from "./converse.js";
import { promptV3 } from "./converse2.js";
import { exportRules } from "./chatwords.js";
import { MAX_FOCUS, drillLines, focusLines, nextPoint, pointOf, pointsOf } from "./grammarladder.js";

export const MODES = ["free", "opi", "grammar"];
/** Free conversation's everyday topics and questions to debate (conversedata.js, translated for the page; the prompt
 * names them in English). */
export const TOPICS = CHAT_TOPICS;
export const OPINIONS = DEBATE_TOPICS;
/** OPI practice: the whole interview, in place of a task's id. */
export const INTERVIEW = "interview";
/** The Arabic a learner can pick (as in Courses: Standard Arabic first). */
export { ARABIC_VARIETIES };
/** The Spanish a learner can pick (Latin America first, as in Conversations v2). */
export const SPANISH_VARIETIES = [{ id: "es-419", name: "Latin America" }, { id: "es-ES", name: "Spain" }];
/** How many of a folder's words go into one prompt: picked at random from the whole folder, or the first ticked. */
export const MAX_WORDS = 20;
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
/** Is this topic a question to debate (one of OPINIONS, or anything typed as a question)? */
export const isOpinion = (topic) => OPINIONS.includes(topic) || /[?？؟]\s*$/.test(String(topic || ""));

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
    // The grammar ladder (prototype grammar_ladder): the point to drill ("" = the first one at this level) and the
    // points ticked to focus on in any conversation; ids the ladder doesn't have are dropped.
    ...ladderChoices(c, lang, variety || ""),
  };
}

function ladderChoices(c, lang, variety) {
  const ids = new Set(pointsOf(lang, variety).map((p) => p.id));
  const focus = [...new Set(Array.isArray(c.focus) ? c.focus : [])].filter((id) => ids.has(id)).slice(0, MAX_FOCUS);
  return { point: ids.has(c.point) ? c.point : "", focus };
}

/** The ladder point a grammar drill is on: the one picked, else the first at the learner's level not yet ticked off
 * (`done`: {point id: the day it was ticked off}, kept on the device by the page). */
export function drillPoint(ch, lang, done = {}) {
  return pointOf(lang, ch.variety, ch.point) || nextPoint(lang, ch.variety, ch.level, done || {});
}

/** A folder's words tidied: [{text, meaning}], each once, the meaning's first sense only. */
function tidyWords(list) {
  const seen = new Set(), out = [];
  for (const w of list || []) {
    const text = String(typeof w === "string" ? w : (w && w.text) || "").replace(/[⟦⟧]/g, "").trim();
    if (!text || seen.has(text)) continue;
    seen.add(text);
    out.push({ text, meaning: typeof w === "string" ? "" : String((w && w.meaning) || "").split(/[;\n]/)[0].trim().slice(0, 60) });
  }
  return out;
}

/**
 * The words that go into one prompt. `picked`: the words the student ticked (their texts), or null for the whole
 * folder. Up to MAX_WORDS of them: all, in the folder's order, when they fit; else that many at random.
 */
export function pickWords(list, rand = Math.random, picked = null) {
  const want = Array.isArray(picked) ? new Set(picked) : null;
  const pool = tidyWords(list).filter((w) => !want || want.has(w.text));
  if (pool.length <= MAX_WORDS) return pool;
  for (let i = pool.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [pool[i], pool[j]] = [pool[j], pool[i]]; }
  return pool.slice(0, MAX_WORDS);
}

/** The debate a question topic asks for: the student's view, the other side argued politely, reasons asked for. */
const DEBATE = () => [
  "THIS TOPIC IS A QUESTION TO DEBATE. Ask for my opinion first. Then disagree politely: give one good argument for the other side and ask me to answer it. Do this two or three times, each time from a new angle (what it costs, who it affects, a real example), and ask me for reasons and examples. Never simply agree with me and never lecture: keep your turns short so that I do most of the talking.",
];

/**
 * What the AI is told for a conversation in voice mode, in place of the typed chat's ✎ lines, "?" hints and written
 * feedback (converse2.js promptV3 and converse.js mockPastePrompt take it as `spoken`). `notes.interview`: the mock
 * OPI, where nothing is corrected before the end and `notes.rule` works out the level. `notes.call`: a call inside
 * Tamkeen (voicecall.js), where the words on screen are tapped to be kept: no "save", no saved words, no export.
 * `notes.quiet` (prototype call_script): the call's screen marks the mistakes, so the AI never speaks of them (the owner,
 * 2026-12-25: "don't have the AI mention it while you're talking to it"). The interview keeps its own rule.
 */
export function voiceRules(L, explain, notes = {}) {
  const out = [
    `WE ARE TALKING, NOT TYPING. ${notes.call ? "This is a voice call, so everything you say is heard." : "I use your voice mode, so everything you say is read aloud."} Speak in plain spoken sentences only: no lists, numbering, headings, symbols, emoji or formatting, and never read any out. Keep each turn short, one to three sentences, ask one thing at a time, then stop and let me talk. My words reach you through speech recognition: if something sounds odd, take the most likely meaning or ask me to say it again, and never comment on spelling or punctuation.`,
  ];
  if (!notes.interview) {
    out.push("", notes.quiet ? `NO CORRECTIONS. Never correct me or comment on my mistakes, my level or how I speak, not even kindly or in passing, and never ask me to say something again because it was wrong; just answer naturally. The app shows me my mistakes on the screen. This comes before anything else in these instructions.`
      : `CORRECTIONS, SPOKEN. When I make a real mistake (grammar, a wrong word, or something a native speaker wouldn't say), answer me first, then add one short correction the way a friend would, for example "By the way, you'd say: …" with the right sentence in ${L}, and at most a few words in ${explain} on why. At most one correction a turn; let small slips go${notes.dialect ? `, and never "correct" the normal forms of ${L} into Standard Arabic` : ""}; then carry on. When I said it well, say nothing about it.`,
      "", `HELP. If I say "help", step out for a moment: one idea in ${explain} of what I could say, then one short example sentence in ${L}, and carry on.`);
  }
  if (!notes.call) out.push("", `SAVING WORDS. If I say "save" and a word or phrase, say only "Saved:" and the word, then carry on where we were${notes.interview ? " (this is allowed during the interview)" : ""}. If I just say "save", save the new words from your last turn and say them back the same way.`);
  out.push("", notes.interview
    ? `THE END. After the wind-down, or as soon as I say "stop", "finish" or "done", step out of the interview and give me my result, spoken in ${explain}, in about a minute: the level you estimate, worked out by this rule and not by impression: ${notes.rule} Say plainly that it is a practice estimate from one interview, not an official rating. Then what held up and what broke down, my two or three most important corrections (what I said, then the better way, in ${L}), ${notes.call ? "and " : ""}one or two things to practise next${notes.call ? ". Then say goodbye." : `, and the words I saved, each with its meaning. Finish with: "Type export in this chat to get your word list."`}`
    : `THE END. When I say "stop", "finish" or "done", or the conversation reaches its natural end, step out and give me a short spoken summary in ${explain}, under a minute: one or two things I did well${notes.goals ? ", which of my goals I reached" : ""}${notes.quiet ? ", and nothing about my mistakes" : `, my two or three most useful corrections (what I said, then the better way, in ${L})`}${notes.secrets ? `, ${notes.call ? "and " : ""}what you had decided in secret` : ""}${notes.call ? ". Then say goodbye." : `, and the words I saved, each with its meaning. Finish with: "Type export in this chat to get your word list."`}`);
  if (!notes.call) out.push("", ...exportRules(L, explain));
  return out;
}

/**
 * The prompt for these choices. `c`: settle()'s choices plus `picked` (the ticked words' texts, or null for the whole
 * folder); `lang`: the language being learned; `call`: for a call inside Tamkeen (voicecall.js), not to be pasted; `quiet`
 * (a call only): the AI never speaks of the learner's mistakes, as the screen marks them; `explain`: the learner's own language, for help and the summary;
 * `words`: the folder's words (free conversation only). "" if nothing fits.
 */
export function buildPrompt(c, { lang, explain = "English", words = [], done = {}, rand = Math.random, call = false, quiet = false } = {}) {
  quiet = quiet && call;
  const spoken = call ? (L, ex, notes) => voiceRules(L, ex, { ...notes, call: true, quiet }) : voiceRules;
  const ch = settle(c, lang);
  if (!lang) return "";
  const topic = ch.topic === "Just chat" ? "" : ch.topic;
  const focus = ch.focus.map((id) => pointOf(lang, ch.variety, id));
  if (ch.mode === "grammar") return drillPrompt(ch, { lang, explain, done, spoken, quiet });
  if (ch.mode === "opi") {
    if (ch.item === INTERVIEW) {
      return beforeBegin(mockPastePrompt(opiForm(ch.level), { lang, variety: ch.variety, explain, rand, spoken }),
        focusLines(focus, { interview: true }));
    }
    return promptV3({ id: ch.item, lang, variety: ch.variety, explain, level: ch.level, extra: focusLines(focus, { quiet }), spoken });
  }
  const picked = Array.isArray(c && c.picked) ? c.picked : null;
  return promptV3({ lang, variety: ch.variety, explain, topic, words: pickWords(words, rand, picked), level: ch.level,
    extra: [...(topic && isOpinion(topic) ? DEBATE() : []), ...focusLines(focus, { quiet })], spoken });
}

/** Lines put in just before a prompt's last paragraph ("Begin now ..."). */
function beforeBegin(text, lines) {
  if (!text || !lines.length) return text;
  const at = text.lastIndexOf("\n\nBegin now");
  return at < 0 ? `${text}\n\n${lines.join("\n")}` : `${text.slice(0, at)}\n\n${lines.join("\n")}${text.slice(at)}`;
}

/**
 * A grammar drill (prototype grammar_ladder): the free conversation's prompt (level, voice-mode rules, saving words,
 * the summary, export) turned into a 5-10 minute drill of one ladder point: its opening line and topic replaced, the
 * drill's steps added, and a first turn that explains the point before the first question.
 */
function drillPrompt(ch, { lang, explain, done, spoken, quiet = false }) {
  const point = drillPoint(ch, lang, done);
  if (!point) return "";
  const L = languageName(lang, ch.variety);
  const text = promptV3({ lang, variety: ch.variety, explain, topic: `my own life and everyday situations, chosen so that I must use ${point.title}`,
    level: ch.level, extra: drillLines(point, L, explain, { quiet }), spoken });
  if (!text) return "";
  const at = text.lastIndexOf("\n\nBegin now");
  const open = `Begin now: in ${explain}, tell me in one or two sentences what we will practise, with one short example in ${L}; then ask me your first easy question, in ${L}, and nothing else.`;
  return (at < 0 ? text : text.slice(0, at)).replace(/^Let's have a relaxed conversation in /, "Let's do a short speaking drill in ")
    .replace(/You are a friendly native speaker\./, "You are a friendly native speaker and a patient teacher.") + `\n\n${open}`;
}

/** What a prompt is for, in English pieces the page translates: [mode, the topic or task, the level]. The OPI is the
 *  DLI's test, so only a DLI student (`dli`) sees that name; everyone else sees "Scenario based" (the owner, 2026-12-18). */
export function summaryOf(c, lang = "", done = {}, dli = false) {
  const ch = settle(c, lang);
  const level = levelInfo(ch.level).name;
  if (ch.mode === "opi") return [dli ? "OPI practice" : "Scenario based", ch.item === INTERVIEW ? "The whole interview" : scenario(ch.item).title, level];
  if (ch.mode === "grammar") { const p = drillPoint(ch, lang, done); return ["Grammar practice", p ? p.title : "", level]; }
  return ["Free conversation", ch.topic || "Just chat", level];
}
