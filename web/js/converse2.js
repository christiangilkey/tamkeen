// Conversations v2 (prototype "conversations_v2"): what the AI is told, and the rules the app keeps for itself.
// Shared by the desktop app, the phone and the web app. No screen code here (components/conversepanel2.js).
//
// On top of converse.js (the scenarios, their facts, goals and complication, which are unchanged):
//   - A warm-up before a scenario: one phrase or grammar point to use in it, two examples, and three short
//     "say it in <language>" prompts (warmupPrompt).
//   - After EVERY reply, a better version of it (the owner, 2026-11-29: "B"): the reply as a native speaker would
//     say it, or, when it was already natural, another natural way to say it, with up to two short reasons.
//     WHICH words changed is worked out here, by the app (wordDiff), never by the AI: only the reasons come
//     from it, and the screen says so.
//   - Free chat: no script, a topic the learner picks (or "just chat"), and words from the learner's folders
//     that the AI tries to work in naturally (the owner: folder words in Free chat only). Which of them came up,
//     and which the learner used, is the app's own count (spotWords). Words used never count as flashcard
//     reviews (the owner: "No, not as flashcard reviews").
//   - Copy prompt v2 for any AI chat, and pasting the finished conversation back: the prompt asks the AI to end
//     with a block in a fixed shape (TAMKEEN … END) that parsePasted reads, so the feedback page works with no key.
//
// Nothing in this file is shown to the learner as it is written (it is all instructions and rules), so tools/i18n
// leaves the file out.

import { langInfo, wordRanges } from "./languages.js";
import { LEVELS, goalsOf, scenario } from "./conversedata.js";
import { LEVEL_TALK, LONG_TALK, applyOpening, applyTurn, bare, languageName, languageNote, pastePrompt, playOf, said, system, transcript } from "./converse.js";

const str = { type: "string" };
const text = (v) => (typeof v === "string" ? v.replace(/\s+/g, " ").trim() : "");
const levelInfo = (id) => LEVELS.find((l) => l.id === String(id)) || LEVELS[2];

// ------------------------------------------------------------------ which words changed (no AI)
/**
 * The two sentences lined up word by word: {mine: [{t, del}], better: [{t, ins}]}. Each piece is a word or the
 * spaces and punctuation between words, so joining the `t`s gives the sentence back exactly. A word of `mine`
 * that is not in `better` is `del`; a word of `better` not in `mine` is `ins`. Words are compared without capitals,
 * vowel marks or punctuation (bare). Languages written without spaces (Japanese, Chinese, Thai) are compared
 * character by character.
 */
export function wordDiff(mine, better, lang) {
  const a = pieces(mine, lang), b = pieces(better, lang);
  const ka = a.filter((p) => p.k).map((p) => p.k), kb = b.filter((p) => p.k).map((p) => p.k);
  // longest common run of words, in order (lines are short: a small table)
  const table = Array.from({ length: ka.length + 1 }, () => new Uint16Array(kb.length + 1));
  for (let i = ka.length - 1; i >= 0; i--) {
    for (let j = kb.length - 1; j >= 0; j--) table[i][j] = ka[i] === kb[j] ? table[i + 1][j + 1] + 1 : Math.max(table[i + 1][j], table[i][j + 1]);
  }
  const keepA = new Set(), keepB = new Set();
  let i = 0, j = 0;
  while (i < ka.length && j < kb.length) {
    if (ka[i] === kb[j]) { keepA.add(i++); keepB.add(j++); }
    else if (table[i + 1][j] >= table[i][j + 1]) i++;
    else j++;
  }
  let n = 0;
  const outA = a.map((p) => (p.k ? { t: p.t, del: !keepA.has(n++) } : { t: p.t, del: false }));
  n = 0;
  const outB = b.map((p) => (p.k ? { t: p.t, ins: !keepB.has(n++) } : { t: p.t, ins: false }));
  return { mine: outA, better: outB };
}
/** A sentence cut into words and what lies between them: [{t, k}] (`k`: the word's comparable form, "" between words). */
function pieces(s, lang) {
  const line = String(s || "");
  const unspaced = !!langInfo(lang).unspaced || lang === "th";
  const out = [];
  if (unspaced) {
    for (const ch of line) out.push({ t: ch, k: /[\p{L}\p{N}]/u.test(ch) ? bare(ch) : "" });
    return out;
  }
  let at = 0;
  for (const [x, y] of wordRanges(line, lang)) {
    if (x > at) out.push({ t: line.slice(at, x), k: "" });
    const w = line.slice(x, y);
    out.push({ t: w, k: bare(w) || "" });
    at = y;
  }
  if (at < line.length) out.push({ t: line.slice(at), k: "" });
  return out;
}

// ------------------------------------------------------------------ which folder words came up (no AI)
const PREFIXES = { ar: /^[وف]?[بلك]?(?:ال)?/, fa: /^(?:می|نمی)/ };
/** A word as it is compared: bare, and for Arabic without "and/with/to/like" and "the" in front. */
function stem(w, lang) {
  let b = bare(w);
  if (PREFIXES[lang]) b = b.replace(PREFIXES[lang], "") || b;
  return b;
}
/**
 * Which of `words` (the folder words: strings) appear in `line`: their indexes. A word of several words must
 * appear whole and in order. A single word matches a word of the line that is the same, or, for longer words in
 * languages written with spaces, one that starts with it and adds at most two letters ("reserva" in "reservas", not
 * in "reservé"); for Arabic, "the" and the little words written onto the front are left out first. Languages
 * written without spaces look for the word inside the line. It errs on the side of not counting.
 */
export function spotWords(line, words, lang) {
  const found = [];
  const unspaced = !!langInfo(lang).unspaced || lang === "th";
  const lineBare = bare(line);
  const tokens = unspaced ? [] : wordRanges(String(line || ""), lang).map(([x, y]) => stem(String(line).slice(x, y), lang)).filter(Boolean);
  (words || []).forEach((w, i) => {
    const target = String(w || "").replace(/^(?:el|la|los|las|le|les|l'|il|lo|gli|der|die|das|o|a|os|as|un|una|une)\s+/i, "");
    if (!bare(target)) return;
    if (unspaced) { if (lineBare.replace(/\s+/g, "").includes(bare(target).replace(/\s+/g, ""))) found.push(i); return; }
    const parts = wordRanges(target, lang).map(([x, y]) => stem(target.slice(x, y), lang)).filter(Boolean);
    if (!parts.length) return;
    const near = (tok, p) => tok === p || (p.length >= 4 && tok.length <= p.length + 2 && tok.startsWith(p));
    for (let k = 0; k + parts.length <= tokens.length; k++) {
      if (parts.every((p, n) => (parts.length > 1 ? tokens[k + n] === p : near(tokens[k + n], p)))) { found.push(i); return; }
    }
  });
  return found;
}

/** The folder words over a whole conversation: {used, heard, missed} (each a list of the words), where `used`
 * are the ones the learner said themselves, `heard` the ones only the other person said. */
export function wordsSummary(talk) {
  const words = talk.words || [];
  const mine = new Set(), theirs = new Set();
  for (const t of talk.turns) for (const i of spotWords(t.text, words, talk.lang)) (t.who === "you" ? mine : theirs).add(i);
  return {
    used: words.filter((_, i) => mine.has(i)),
    heard: words.filter((_, i) => theirs.has(i) && !mine.has(i)),
    missed: words.filter((_, i) => !mine.has(i) && !theirs.has(i)),
  };
}

// ------------------------------------------------------------------ the better version, after every reply
export const TURN2_SCHEMA = {
  type: "object",
  properties: {
    reply: { type: "string", description: "Your next line, in role, in the language being practised. Nothing else: no translation, no notes." },
    reply_meaning: { type: "string", description: "What your reply means, in the learner's own language." },
    better: { type: "string", description: "The learner's last message as a native speaker would naturally say it, in the language being practised, changing as little as possible. When it was already correct and natural: one other natural way to say the same thing. Empty on the opening line." },
    better_meaning: { type: "string", description: "What \"better\" means, in the learner's own language." },
    why: { type: "array", items: str, description: "Up to two very short reasons in the learner's own language, one for each change that matters. Empty when the message was already natural." },
    natural: { type: "boolean", description: "True when the learner's message was already correct and natural." },
    done: { type: "array", items: str, description: "The ids of the goals the learner has achieved so far, including ones achieved earlier." },
    effort: { type: "string", description: "\"low\" when the last message was not a real attempt for this level; otherwise \"ok\"." },
    off: { type: "boolean", description: "True when the last message left the subject of the conversation." },
    end: { type: "boolean", description: "True when the conversation has reached its natural end." },
  },
  required: ["reply", "reply_meaning", "better", "better_meaning", "why", "natural", "done", "effort", "off", "end"],
  additionalProperties: false,
};

const betterRule = (explain) => `Write "reply_meaning", "better_meaning" and every "why" in ${explain}. In "better", give the learner's last message as a native speaker would naturally say it at this level, changing as little as possible: put right wrong grammar, a wrong word, or something a native speaker would not say. If it was already correct and natural, set "natural" to true, give one other natural way to say the same thing in "better", and leave "why" empty. Leave punctuation, capital letters, the spelling of names and missing vowel marks alone. Return only the JSON object.`;

/** What the AI is told for a conversation: a scenario (converse.js) or a free chat. */
function system2(talk) {
  const bg = backgroundNote(talk.lang, talk.variety);
  return talk.free ? chatSystem(talk) : system(talk, { last: `${bg ? `ABOUT THE LANGUAGE: ${bg}

` : ""}${betterRule(talk.explain)}` });
}

/** The request for the other person's opening line. */
export function openingPrompt2(talk) {
  const user = talk.free
    ? "Begin: greet the learner warmly and open the topic with one easy question. There is no learner message yet, so leave \"better\", \"better_meaning\" and \"why\" empty, \"natural\" true, \"done\" an empty list, \"effort\" \"ok\", and \"off\" and \"end\" false."
    : "Begin: say your opening line, in role. There is no learner message yet, so leave \"better\", \"better_meaning\" and \"why\" empty, \"natural\" true, \"done\" an empty list, \"effort\" \"ok\", and \"off\" and \"end\" false.";
  return { system: system2(talk), schema: TURN2_SCHEMA, maxTokens: 1200, user };
}

/** The request for the learner's message `said`. `twist`: bring the complication in now (scenarios: twistDue). */
export function turnPrompt2(talk, words, { twist = false } = {}) {
  const user = ["THE CONVERSATION SO FAR:", transcript(talk), "", `THE LEARNER NOW SAYS: ${String(words).trim()}`, ""];
  if (!talk.free) user.push(`Goals ticked already: ${talk.done.length ? talk.done.join(", ") : "none"}.`);
  if (twist) user.push(`NOW: after answering what they said, bring this in with your reply, naturally and in role: ${talk.twistText}`);
  if (talk.free && talk.words.length) {
    const left = wordsSummary(talk);
    const notYet = talk.words.filter((w) => !left.used.includes(w) && !left.heard.includes(w));
    if (notYet.length) user.push(`Words from the learner's list not used yet (work one in only if it fits naturally): ${notYet.join(", ")}.`);
  }
  if (said(talk) + 1 >= LONG_TALK + (talk.free ? 6 : 0)) user.push("The conversation has run long: bring it to a friendly close in this reply.");
  return { system: system2(talk), user: user.join("\n"), schema: TURN2_SCHEMA, maxTokens: 1600 };
}

/** The AI's answer, tidied. Throws when there is no reply. `better` is "" when it is the learner's own words
 * again; `natural` is then true. */
export function cleanTurn2(answer, talk, learnerText = "") {
  const a = answer && typeof answer === "object" ? answer : {};
  const reply = text(a.reply);
  if (!reply) throw new Error("The AI sent back no reply.");
  let better = learnerText ? text(a.better).replace(/^["“«]+|["”»]+$/g, "") : "";
  const same = !better || bare(better) === bare(learnerText);
  if (same) better = "";
  const natural = !learnerText || same || a.natural === true;
  const ids = new Set(talk.goals.map((g) => g.id));
  return {
    reply, meaning: text(a.reply_meaning),
    better, betterMeaning: better ? text(a.better_meaning) : "",
    why: natural ? [] : (Array.isArray(a.why) ? a.why : []).map(text).filter(Boolean).slice(0, 2),
    natural,
    done: (Array.isArray(a.done) ? a.done : []).map((x) => String(x).trim()).filter((x) => ids.has(x)),
    effort: learnerText && text(a.effort).toLowerCase() === "low" ? "low" : "ok",
    off: !!learnerText && a.off === true,
    end: a.end === true,
  };
}

/** Add the opening line. */
export function applyOpening2(talk, answer) {
  const a = cleanTurn2(answer, talk);
  return applyOpening(talk, { reply: a.reply, reply_meaning: a.meaning });
}

/**
 * Add the learner's message and the answer to it (the goals and the complication as converse.js applyTurn: ticks
 * only added, nothing for a low-effort message). The learner's turn also gets {better, betterMeaning, why,
 * natural}. Returns the tidied answer with `ticked`.
 */
export function applyTurn2(talk, learnerText, answer, { twist = false } = {}) {
  const a = cleanTurn2(answer, talk, learnerText);
  const r = applyTurn(talk, learnerText, { reply: a.reply, reply_meaning: a.meaning, correction: a.natural ? "" : a.better,
    note: a.why.join(" "), done: a.done, effort: a.effort, off: a.off, end: a.end }, { twist });
  const mine = talk.turns[talk.turns.length - 2];
  Object.assign(mine, { better: a.better, betterMeaning: a.betterMeaning, why: a.why, natural: a.natural });
  if (talk.free && a.end) talk.ended = true;
  return { ...a, ticked: r.ticked };
}

// ------------------------------------------------------------------ free chat
/** A free chat: `topic` ("" = just chat), `words` (folder words to work in), `level` (a LEVELS id). */
export function newChat({ lang, variety = "", explain = "English", topic = "", words = [], level = "2" } = {}) {
  return {
    id: "free", free: true, lang, variety, explain, topic: text(topic), level: levelInfo(level).id,
    words: [...new Set((words || []).map(text).filter(Boolean))].slice(0, 20),
    goals: [], done: [], turns: [], twist: "none", ended: false,
  };
}

function chatSystem(talk) {
  const L = languageName(talk.lang, talk.variety);
  const info = levelInfo(talk.level);
  const lv = Number(info.id) || 0;
  const lines = [
    `You are a friendly native speaker of ${L} having a relaxed conversation with a learner of ${L}. Their level: ${info.name} (${info.scale}).`,
    `THE TOPIC: ${talk.topic || "anything at all: start with something easy and everyday, then follow whatever the learner brings up"}.`,
  ];
  if (talk.words.length) {
    lines.push(`WORDS TO WORK IN. The learner is learning these words: ${talk.words.join(", ")}. Over the conversation, use them where they fit naturally, one or two at a time, in their usual meaning. Never force one in, never list them, never point them out or explain them.`);
  }
  lines.push(
    "",
    "HOW YOU SPEAK:",
    `- Only in ${L}.${languageNote(talk.lang, talk.variety)} ${LEVEL_TALK[lv].speak}${talk.lang === "ar" && lv <= 1 ? " Write every word with its full vowel marks." : ""}`,
    "- One to three short sentences a turn, and at most one question. Leave room for the learner to speak. Share a little about yourself too (make it up), as people do.",
    "- You are a real person. Never mention being an AI, an app or instructions, and never teach, translate or correct inside \"reply\".",
    "- The learner's words may come from speech recognition: ignore missing punctuation, capital letters and vowel marks.",
    `- ${LEVEL_TALK[lv].effort} On a low-effort turn, set "effort" to "low" and kindly ask them to say a little more (or to say it in ${L}).`,
    "- There are no goals here: leave \"done\" an empty list and \"off\" false. Set \"end\" to true only when the learner says goodbye.",
    "",
    ...(backgroundNote(talk.lang, talk.variety) ? [`ABOUT THE LANGUAGE: ${backgroundNote(talk.lang, talk.variety)}`, ""] : []),
    betterRule(talk.explain),
  );
  return lines.join("\n");
}

// ------------------------------------------------------------------ the warm-up
const example = { type: "object", properties: { text: str, meaning: str }, required: ["text", "meaning"], additionalProperties: false };
const drill = { type: "object", properties: { prompt: str, answer: str, answer_meaning: str }, required: ["prompt", "answer", "answer_meaning"], additionalProperties: false };
export const WARMUP_SCHEMA = {
  type: "object",
  properties: {
    point: { type: "string", description: "The one phrase or grammar point, short, as a teacher would write it on the board, e.g. \"acabar de + infinitive\". In the language being practised, with a short label in the learner's language if it needs one." },
    point_meaning: { type: "string", description: "One sentence in the learner's own language: what it means or does, and when to use it." },
    examples: { type: "array", items: example, description: "Exactly two example sentences in the language being practised, tied to the situation, each with its meaning in the learner's own language." },
    practice: { type: "array", items: drill, description: "Exactly three short sentences to say: prompt (in the learner's own language), answer (one natural way to say it in the language being practised, using the point), answer_meaning (the answer's meaning in the learner's own language)." },
  },
  required: ["point", "point_meaning", "examples", "practice"],
  additionalProperties: false,
};

/** The request for a scenario's warm-up: one point to use in it, two examples, three things to say. */
export function warmupPrompt(talk) {
  const s = scenario(talk.id);
  const L = languageName(talk.lang, talk.variety);
  const info = levelInfo(s.level);
  const lv = Number(info.id) || 0;
  const sys = [
    `You are a ${L} speaking teacher. In a minute a learner (${info.name}, ${info.scale}) will do this speaking task: ${s.you}`,
    `Their goals in it: ${s.goals.join("; ")}.`,
    `Choose ONE phrase or grammar point they will really need in it, right for their level (not something a beginner already knows if they are past that level). Give two example sentences tied to the situation, and three short sentences for them to say that use it.${languageNote(talk.lang, talk.variety)} ${LEVEL_TALK[lv].speak}${talk.lang === "ar" && lv <= 1 ? " Write the examples and answers with full vowel marks." : ""}`,
    `Write "point_meaning", every "meaning", every "prompt" and every "answer_meaning" in ${talk.explain}; the examples' "text" and every "answer" in ${L}. Return only the JSON object.`,
  ].join("\n");
  return { system: sys, user: "Make the warm-up.", schema: WARMUP_SCHEMA, maxTokens: 1500 };
}

/** The warm-up, tidied; null when there is nothing usable. */
export function cleanWarmup(answer) {
  const a = answer && typeof answer === "object" ? answer : {};
  const point = text(a.point);
  const examples = (Array.isArray(a.examples) ? a.examples : []).map((e) => ({ text: text(e && e.text), meaning: text(e && e.meaning) })).filter((e) => e.text).slice(0, 2);
  const practice = (Array.isArray(a.practice) ? a.practice : [])
    .map((p) => ({ prompt: text(p && p.prompt), answer: text(p && p.answer), meaning: text(p && p.answer_meaning) })).filter((p) => p.prompt && p.answer).slice(0, 3);
  if (!point || (!examples.length && !practice.length)) return null;
  return { point, meaning: text(a.point_meaning), examples, practice };
}

// ------------------------------------------------------------------ the end: a summary and phrases to keep
const phrase = { type: "object", properties: { text: str, meaning: str }, required: ["text", "meaning"], additionalProperties: false };
export const SUMMARY_SCHEMA = {
  type: "object",
  properties: {
    summary: { type: "string", description: "Two sentences in the learner's own language: how it went, and the single most useful thing to work on next." },
    phrases: { type: "array", items: phrase, description: "Up to three ready-made phrases for this conversation that the learner did not use: text (in the language practised), meaning (in the learner's own language)." },
  },
  required: ["summary", "phrases"],
  additionalProperties: false,
};

/** The request for the end: a short summary and phrases worth keeping. */
export function summaryPrompt(talk) {
  const L = languageName(talk.lang, talk.variety);
  const what = talk.free ? `a free conversation${talk.topic ? ` about: ${talk.topic}` : ""}` : `a practice conversation: ${scenario(talk.id).you}`;
  const sys = [
    `You are an experienced, encouraging ${L} speaking teacher. A learner has just finished ${what}`,
    "Judge ONLY the lines marked LEARNER. Be specific and kind, and never invent a mistake.",
    `Write "summary" and every "meaning" in ${talk.explain}; every phrase's "text" in ${L}.${languageNote(talk.lang, talk.variety)} Return only the JSON object.`,
  ].join("\n");
  return { system: sys, user: `THE CONVERSATION:\n${transcript(talk).replace(/^YOU:/gm, "OTHER:")}`, schema: SUMMARY_SCHEMA, maxTokens: 1200 };
}

export function cleanSummary(answer) {
  const a = answer && typeof answer === "object" ? answer : {};
  return {
    summary: text(a.summary),
    phrases: (Array.isArray(a.phrases) ? a.phrases : []).map((p) => ({ text: text(p && p.text), meaning: text(p && p.meaning) })).filter((p) => p.text).slice(0, 3),
  };
}

/** The learner's replies for the feedback page: [{said, better, why, natural, rejected}]. */
export function replies(talk) {
  return talk.turns.filter((t) => t.who === "you").map((t) => ({
    said: t.text, better: t.better || "", why: t.why || [], natural: t.natural !== false, rejected: !!t.rejected,
  }));
}

// ------------------------------------------------------------------ Copy prompt v2, and pasting it back
const BLOCK_HELP = (L, explain) => [
  "",
  "WHEN WE FINISH. After your debrief, add this block exactly as shown (the capital words too), so I can paste it into my learning app. One ME / BETTER / WHY group for each of my messages, in order; up to three PHRASE lines:",
  "TAMKEEN",
  "ME: (my message, copied exactly)",
  `BETTER: (my message as a native speaker would say it in ${L}, or another natural way if it was already natural)`,
  `WHY: (one short reason in ${explain}, or the single word "natural")`,
  `PHRASE: (a useful phrase in ${L}) = (its meaning in ${explain})`,
  "GOALS: (goals reached)/(goals in all), or leave this line out if there were no goals",
  "END",
].join("\n");

const EVERY_REPLY = (explain) => `BETTER VERSIONS. After your reply, on a new line starting with "✎", give my last message as a native speaker would naturally say it, changing as little as possible; if it was already natural, another natural way to say it. Then one short line starting with "Why:" in ${explain}. Never correct inside your reply itself.`;

/** Copy prompt v2 for scenario `id`: today's (converse.js pastePrompt) with a better version after every message
 * and the TAMKEEN block at the end. "" for an unknown id. */
export function pastePrompt2(id, opts) {
  const base = pastePrompt(id, opts);
  if (!base) return "";
  const L = languageName(opts.lang, opts.variety || "");
  const explain = opts.explain || "English";
  return base
    .replace(/^CORRECTIONS\..*$/m, EVERY_REPLY(explain))
    .replace(/\nBegin now:/, `${BLOCK_HELP(L, explain)}\n\nBegin now:`);
}

/** Copy prompt v2 for a free chat. */
export function chatPastePrompt({ lang, variety = "", explain = "English", topic = "", words = [], level = "2" } = {}) {
  const talk = newChat({ lang, variety, explain, topic, words, level });
  const L = languageName(lang, variety);
  const info = levelInfo(talk.level);
  const lv = Number(info.id) || 0;
  const out = [
    `Let's have a relaxed conversation in ${L}. I am learning ${L} (my level: ${info.name}, ${info.scale}). You are a friendly native speaker. Please keep to these instructions for the whole conversation.`,
    "",
    `THE TOPIC: ${talk.topic || "anything at all: start with something easy and everyday, then follow whatever I bring up"}.`,
  ];
  if (talk.words.length) out.push(`WORDS TO WORK IN: I am learning these words: ${talk.words.join(", ")}. Use them where they fit naturally, one or two at a time. Never force one in, list them or point them out.`);
  out.push(
    "",
    "HOW YOU SPEAK:",
    `- Only in ${L}.${languageNote(lang, variety)} ${LEVEL_TALK[lv].speak}${lang === "ar" && lv <= 1 ? " Write every word with its full vowel marks." : ""}`,
    "- One turn at a time: one to three short sentences, at most one question, then stop and wait for my reply. Never write my lines for me.",
    "- My messages may come from speech recognition: ignore missing punctuation, capital letters and vowel marks.",
    "",
    EVERY_REPLY(explain),
    `HINTS. If I send only "?", give me one short idea in ${explain} of what I could say next, then a whole sentence I could send in ${L}.`,
    "",
    `THE END. When I write "end" or "finish" (in any language), step out of the conversation and give me two sentences in ${explain}: how it went, and the most useful thing to work on next.`,
    BLOCK_HELP(L, explain),
    "",
    `Begin now: greet me and open the topic with one easy question, in ${L}, and nothing else.`,
  );
  return out.join("\n");
}

/**
 * What was pasted back from an AI chat: the TAMKEEN block (the last one, if there are several), read leniently
 * (bold marks, bullets, numbering and quotes are ignored). {replies: [{said, better, why, natural}], phrases:
 * [{text, meaning}], goals: {done, total} | null}; null when there is no block.
 */
export function parsePasted(pasted) {
  const lines = String(pasted || "").split(/\r?\n/).map((l) => l.replace(/[*_`>#]+/g, "").replace(/^\s*(?:[-•]|\d+[.)])\s*/, "").trim());
  let start = -1;
  lines.forEach((l, i) => { if (/^TAMKEEN\b/i.test(l)) start = i; });
  if (start < 0) return null;
  const out = { replies: [], phrases: [], goals: null };
  let cur = null;
  const unquote = (s) => text(s).replace(/^["“«(]+|["”»)]+$/g, "");
  for (const l of lines.slice(start + 1)) {
    if (/^END\b/i.test(l)) break;
    const m = /^(ME|BETTER|WHY|PHRASE|GOALS)\s*:\s*(.*)$/i.exec(l);
    if (!m) continue;
    const key = m[1].toUpperCase(), val = unquote(m[2]);
    if (key === "ME") { cur = { said: val, better: "", why: [], natural: true }; if (val) out.replies.push(cur); }
    else if (key === "BETTER" && cur) cur.better = val;
    else if (key === "WHY" && cur) cur.why = /^natural\.?$/i.test(val) || !val ? [] : [val];
    else if (key === "PHRASE") {
      const [p, ...rest] = val.split(/\s+=\s+/);
      if (unquote(p)) out.phrases.push({ text: unquote(p), meaning: unquote(rest.join(" = ")) });
    } else if (key === "GOALS") {
      const g = /(\d+)\s*\/\s*(\d+)/.exec(val);
      if (g && Number(g[2]) > 0) out.goals = { done: Math.min(Number(g[1]), Number(g[2])), total: Number(g[2]) };
    }
  }
  for (const r of out.replies) {
    if (!r.better || bare(r.better) === bare(r.said)) { r.better = ""; r.natural = true; r.why = []; }
    else r.natural = !r.why.length;
    // ("natural" with another way of saying it: the AI said WHY: natural; a real fix has a reason)
  }
  out.phrases = out.phrases.slice(0, 3);
  return out.replies.length || out.phrases.length ? out : null;
}

// ------------------------------------------------------------------ a hint in Free chat
/** Free chat has no goals: its hint is a next message that keeps the chat going (cleaned by converse.js cleanHint). */
export function chatHintPrompt(talk) {
  const L = languageName(talk.lang, talk.variety);
  const info = levelInfo(talk.level);
  return {
    system: [
      `You are a kind ${L} teacher sitting beside a learner (${info.scale}) in a relaxed chat. They are stuck and asked what they could say NEXT.`,
      `Suggest one next message for the LEARNER (not for their partner) that answers the last line and keeps the chat going.${languageNote(talk.lang, talk.variety)} ${LEVEL_TALK[Number(info.id) || 0].speak}`,
      `Write "clue" and "full_meaning" in ${talk.explain}; "starter" and "full" in ${L}. "starter" must be exactly how "full" begins. Return only the JSON object.`,
    ].join("\n"),
    user: `THE CONVERSATION SO FAR:\n${transcript(talk)}`,
    schema: { type: "object", properties: { clue: str, starter: str, full: str, full_meaning: str }, required: ["clue", "starter", "full", "full_meaning"], additionalProperties: false },
    maxTokens: 800,
  };
}

// ================================================================== Copy prompt v3 (the owner, 2026-11-29)
// "custom prompts should be able to be generated from custom word lists as well. Give it instructions on how to correct
// the student, on maybe keeping its own secret so that the secrets aren't obvious in the prompt... Give it some
// background knowledge, like if it's in a dialect... a summary that shows their difficult words... after-action notes."
//
// Secrets: the prompt never holds a scenario's secret in plain text. Where the app would choose a fact ("{14:20|15:05}"),
// the prompt says "[your secret choice]": the AI decides it before starting, keeps it, and reveals it only in the
// SECRET line of the final block. The complication is described only by its kind, and the AI invents the details.
// Nothing is encoded: anything an AI can decode, a learner can too.

/** What the AI is told about the language and its varieties: which forms to use, which to accept, register. */
const BACKGROUND = {
  ar: {
    "": "Speak Modern Standard Arabic (fuṣḥā). If I use a dialect word, understand it; you may mention the Standard equivalent once in a correction, kindly.",
    lev: "Speak Levantine Arabic (Damascus, Beirut, Amman, Jerusalem): بدي not أريد, شو not ماذا, هلق/هلأ not الآن, كتير for very, ما or مش for negation, the b- prefix for the present (بحكي), رح for the future. Write it in Arabic letters as people text it, not in Standard spelling. Never correct my Levantine forms into Standard Arabic; correct only what a Levantine speaker would find wrong. Syrian, Lebanese, Palestinian and Jordanian differences are all fine.",
    egy: "Speak Egyptian Arabic (Cairo): عايز/عايزة for I want, إيه for what, دلوقتي for now, أوي for very, مش for negation, the b- prefix for the present (بتكلم), هـ/حـ for the future. Write it in Arabic letters as Egyptians text it. Never correct my Egyptian forms into Standard Arabic.",
    glf: "Speak Gulf Arabic (Saudi Arabia, the Emirates, Kuwait, Qatar): أبي/أبغى for I want, وش/شنو for what, الحين for now, وايد for very, ما for negation. Write it in Arabic letters as people in the Gulf text it. Never correct my Gulf forms into Standard Arabic.",
    mor: "Speak Moroccan Arabic (Darija, Casablanca and Rabat): بغيت for I want, شنو/آش for what, دابا for now, بزاف for very, ما...ش for negation, كا/تا before present verbs, and the French words Moroccans really use. Write it in Arabic letters. Never correct my Darija into Standard Arabic.",
    irq: "Speak Iraqi Arabic (Baghdad): اريد for I want, شنو for what, هسه for now, كلش for very, ما for negation, دا before present verbs. Write it in Arabic letters. Never correct my Iraqi forms into Standard Arabic.",
  },
  es: {
    "es-419": "Speak Latin American Spanish (Mexico and the countries around it as the base): ustedes for 'you all', no vosotros, seseo, and Latin American words (celular, jugo, carro, computadora, boleto, departamento, manejar, tomar). Accept the Spanish of Spain and of every other region without correcting it: vosotros, distinción, coger, zumo, móvil, and voseo from Argentina and Central America are all right. Use usted with strangers in service situations and tú with friends, and point out a wrong choice of tú or usted only when it would really sound rude.",
    "es-ES": "Speak the Spanish of Spain (Madrid as the base): vosotros for 'you all' among friends, and Spain's words (móvil, zumo, coche, ordenador, billete, piso, conducir, coger, vale). Accept Latin American Spanish without correcting it: ustedes for everyone, seseo, celular, jugo, carro, computadora and voseo are all right. Use usted with strangers in service situations and tú with friends, and point out a wrong choice of tú or usted only when it would really sound rude.",
    "": "Speak a neutral, widely understood Spanish (Latin American by default, with ustedes for 'you all'). Accept the normal forms of every region without correcting them: vosotros and the Spanish of Spain, voseo from Argentina and Central America, and regional words (coche/carro/auto, móvil/celular, zumo/jugo). Use usted with strangers in service situations and tú with friends, and point out a wrong choice of tú or usted only when it would really sound rude." },
  fr: { "": "Speak standard French as in France; accept Belgian, Swiss and Canadian forms. Use vous with strangers and tu with friends; spoken French may drop the ne of ne...pas." },
  de: { "": "Speak standard German; accept Austrian and Swiss words. Use Sie with strangers and du with friends." },
  it: { "": "Speak standard Italian. Use Lei with strangers and tu with friends." },
  pt: { "": "Speak Brazilian Portuguese (você, a gente). Accept European Portuguese forms without correcting them." },
  ca: { "": "Speak standard Catalan (central). Accept Valencian and Balearic forms. Use vostè with strangers and tu with friends." },
  ru: { "": "Speak standard Russian. Use вы with strangers and ты with friends." },
  ja: { "": "Speak standard Japanese in polite です/ます forms with strangers, plain forms with friends. Write with kanji and kana as a native would at my level." },
  zh: { "": "Speak Mandarin Chinese in simplified characters. Don't add pinyin unless I ask." },
  ko: { "": "Speak standard Korean (Seoul). Use 해요체 with strangers and 반말 only with close friends." },
  th: { "": "Speak standard Central Thai, with ครับ/ค่ะ politeness particles as fits the speaker." },
  hi: { "": "Speak everyday standard Hindi in Devanagari, with the English words people really use. Use आप with strangers and तुम with friends." },
  fa: { "": "Speak everyday Iranian Persian (Tehran), with its spoken forms (میخوام, نمیدونم). Use شما with strangers. Write in Persian letters." },
  tl: { "": "Speak everyday Tagalog (Filipino) as people in Manila do, with the English words they really use (Taglish is normal). Use po and opo with older people and strangers." },
  ceb: { "": "Speak everyday Cebuano (Bisaya) as people in Cebu do, with the English and Tagalog words they really use. Don't correct my Bisaya into Tagalog." },
  la: { "": "Use Classical Latin. This is practice, so keep sentences simple and clear." },
  en: { "": "Speak natural everyday English; accept British and American forms." },
};
/** The background the AI gets for language `lang` and kind `variety` ("" for none). */
export function backgroundNote(lang, variety = "") {
  const b = BACKGROUND[lang];
  if (!b) return "";
  return b[variety] || b[""] || "";
}

const CORRECTING = (L, explain, dialect) => [
  "HOW TO CORRECT ME. After each of my messages:",
  `1. Reply in your role, in ${L}: one to three sentences, at most one question. Never correct or teach inside this reply, and never stop the conversation to teach.`,
  `2. Then, on a new line, write "✎ " and my message as a native speaker would say it, changing as little as possible. If it was already correct and natural, write "✎ ✓ " and one other natural way to say it.`,
  `3. Then one line "Why: " with one short reason in ${explain} (15 words at most), or "Why: natural".`,
  `Correct only real mistakes: grammar, a wrong word, or something a native speaker wouldn't say. Leave punctuation, capital letters, missing accents or vowel marks (I may be using speech recognition) and the spelling of names alone${dialect ? `, and never "correct" the normal forms of ${L} into Standard Arabic` : ""}. Never lecture or list rules.`,
];

const BLOCK_V3 = (L, explain, { secrets, goals, words }) => [
  "",
  `THE END. When the conversation reaches its natural end, or when I write "end" (in any language), step out of the role and give me two or three sentences in ${explain} on how it went. Then add this block exactly as shown, keeping the words in capitals, so I can paste it into my learning app:`,
  "TAMKEEN",
  "ME: (my message, copied exactly)",
  `BETTER: (it as a native speaker would say it in ${L}, or another natural way if it was already natural)`,
  `WHY: (one short reason in ${explain}, or "natural")`,
  "(one ME / BETTER / WHY group for each of my messages, in order)",
  `DIFFICULT: (a word or phrase in ${L} I didn't know, misused, asked about or avoided) = (its meaning in ${explain})${words ? " (include any of my words I got wrong or never managed to use)" : ""}`,
  `MISTAKE: (the kind of mistake, in ${explain}) | (my example, copied exactly) | (the right form)`,
  `FOCUS: (one thing to work on next, in ${explain})`,
  secrets ? `SECRET: (everything you decided in secret, in ${explain}: each secret choice and the complication)` : "",
  `PHRASE: (a useful phrase in ${L} I didn't use) = (its meaning in ${explain})`,
  goals ? "GOALS: (goals I reached)/(goals in all)" : "",
  "END",
  "Up to 8 DIFFICULT lines, 3 MISTAKE lines (the ones that came back most), 3 FOCUS lines and 3 PHRASE lines. Quote me exactly and never invent a mistake.",
].filter((x) => x !== "");

/** The end of a prompt that is only read, never pasted back (the Conversation prompt builder, prototype
 * "converse_prompts"): feedback in the learner's language, kind and short, from the same notes as BLOCK_V3. */
const DEBRIEF = (L, explain, { secrets, goals, words }) => [
  "",
  `THE END. When the conversation reaches its natural end, or when I write "end" (in any language), step out of the role and give me my feedback, written in ${explain}, kindly and briefly:`,
  `1. How it went, in two or three sentences: what I did well first, then what held me back.${goals ? " Say which of my goals I reached." : ""}`,
  `2. Up to five of my messages that most needed work: what I said (copied exactly), how a native speaker would say it in ${L}, and why, in a few words.`,
  `3. Words and phrases to learn: up to eight, in ${L} with their meaning${words ? ", starting with any of my words I got wrong or never managed to use" : ""}.`,
  "4. The one thing to work on next.",
  secrets ? "5. What you decided in secret: each secret choice and the complication." : "",
  "Quote me exactly and never invent a mistake. If I made almost none, say so.",
].filter((x) => x !== "");

/** Facts whose secret, said generally, would be too vague for the AI: what kind of choice to make, never the options
 * themselves (scenario id -> fact number -> the line the AI gets). */
const SECRET_FACTS = {
  cafe: { 0: "What there is to eat (two or three things a small café would have): [your secret choice]." },
  market: { 0: "The fruit you have today (three kinds in season): [your secret choice]." },
  hotel: { 1: "When breakfast is served, and where: [your secret choice]." },
  flight: { 2: "What happens to the learner's checked bag now: [your secret choice, realistic for a missed flight]." },
  conference: { 2: "A discount, only if asked: [your secret choice, which may be none on the room itself]." },
  phone: { 1: "The colours in stock: [your secret choice]." },
  dinner: { 0: "You recommend two places, each with its own character, price level and one drawback: [your secret choices]." },
  luggage: { 0: "When bags like this usually arrive: [your secret choice]." },
  nocash: { 0: "Where the nearest cash machine is: [your secret choice]." },
  accident: { 1: "What the learner should do next, as the police would really say: [your secret choice]." },
  booking: { 2: "If the learner stays polite and firm, or has a confirmation to show, you can offer one way out: [your secret choice, a realistic one for a full hotel at night]." },
};

/** "{a|b|c}" made into the AI's own secret choice. */
const secretly = (fact) => String(fact).replace(/\{[^{}]*\|[^{}]*\}/g, "[your secret choice]");

/**
 * Copy prompt v3: one prompt for any AI chat. `id`: a scenario, or "" for a chat (`topic`, or, with `words` and no
 * topic, the AI invents an everyday situation where they fit). `words`: [{text, meaning}] from the learner's folders,
 * worked in naturally. `level`: a LEVELS id for a chat (a scenario has its own). Secrets are the AI's own (see above).
 */
export function promptV3({ id = "", lang, variety = "", explain = "English", topic = "", words = [], level = "2", end = "paste", extra = [], spoken = null } = {}) {
  // `extra`: lines after the topic and words (the prompt builder's opinion question); `spoken`: (L, explain, notes) =>
  // lines in place of the typed chat's corrections, hints and ending, for a conversation in an AI's voice mode
  // (prototype converse_prompts, convprompt.js voiceRules).
  const s = id ? scenario(id) : null;
  const play = id ? playOf(id) : null;
  if (id && (!s || !play)) return "";
  const L = languageName(lang, variety);
  const info = levelInfo(s ? s.level : level);
  const lv = Number(info.id) || 0;
  const list = (words || []).map((w) => (typeof w === "string" ? { text: w, meaning: "" } : w)).filter((w) => text(w.text)).slice(0, 20);
  const out = [];
  let secrets = false;
  if (s) {
    out.push(`Let's do a speaking-practice role-play in ${L}. I am learning ${L}, and you play the other person. Keep to these instructions for the whole conversation.`, "",
      `MY LEVEL: ${info.name} (${info.scale}). ${info.about}`, "", `WHO YOU ARE: ${secretly(play.who)}.`, `THE SITUATION, as I was told it: ${s.you}`);
    if (/\[your secret choice\]/.test(secretly(play.who))) secrets = true;
    if (play.ask) out.push(`WHAT YOU DO: ${play.ask}`);
    if (play.pool && play.pool.length) out.push(s.task === "speech" ? "THE OCCASION: choose one fitting occasion yourself." : "THE QUESTION: choose one fitting question yourself, in the spirit of what you do, and put it to me in your own words.");
    const facts = play.facts || [];
    if (facts.length) {
      if (facts.some((f) => /\{[^{}]*\|/.test(f))) secrets = true;
      out.push("WHAT ONLY YOU KNOW. Before you begin, decide every [your secret choice] below, realistically for the place and the situation, and keep each one fixed for the whole conversation. Give one only when I ask for it or clearly need it, never several at once, and never reveal any of them except in the SECRET line at the very end:");
      facts.forEach((f, i) => out.push(`- ${(SECRET_FACTS[id] && SECRET_FACTS[id][i]) || secretly(f)}`));
    }
    out.push("", `MY GOALS. Keep track of them quietly; don't tell me how to reach them. A goal counts only when I did it myself, in ${L}.`,
      goalsOf(s).map((g, i) => `${i + 1}. ${g.text}`).join("\n"));
    if (s.twist && play.twist) {
      secrets = true;
      out.push("", "THE COMPLICATION. Once I have sent three messages and reached about half my goals, or after my fourth message, bring in a realistic problem that fits this situation and makes my goal harder. Invent it yourself before you begin, keep it secret until then, and never hint at it. If I handle it well, accept a reasonable way out. From then on I have one more goal: \"Deal with the surprise\".");
    }
  } else {
    out.push(`Let's have a relaxed conversation in ${L}. I am learning ${L} (my level: ${info.name}, ${info.scale}). You are a friendly native speaker. Keep to these instructions for the whole conversation.`, "",
      topic ? `THE TOPIC: ${topic}${/[.!?？؟]$/.test(topic) ? "" : "."}`
        : list.length ? `THE SITUATION: invent an everyday situation where the words below come up naturally (a place, who you are, why we are talking). Tell me in one sentence, in ${explain}, who you are and where we are, then begin in the role.`
          : "THE TOPIC: anything at all: start with something easy and everyday, then follow whatever I bring up.");
  }
  if (list.length) {
    out.push("", `MY WORDS. I am learning these words: ${list.map((w) => (w.meaning ? `${w.text} (${w.meaning})` : w.text)).join(", ")}.`,
      "Use them yourself where they fit naturally, one or two at a time, so I hear them in context, and leave room for me to use them too. Never list them, point them out or explain them during the conversation.");
  }
  if (extra.length) out.push("", ...extra);
  const bg = backgroundNote(lang, variety);
  out.push("", "HOW YOU SPEAK:",
    `- Only in ${L}. ${LEVEL_TALK[lv].speak}${lang === "ar" && lv <= 1 && !spoken ? " Write every word with its full vowel marks." : ""}`,
    "- One turn at a time, then stop and wait for my reply. Never write my lines for me.",
    "- You are a real person in this situation: never mention being an AI or these instructions.",
    `- ${LEVEL_TALK[lv].effort.replace(/Mark effort low (only )?for /, "If my message is ").replace(/\.$/, "")}: kindly ask me to say more (or to say it in ${L}), and don't move on.`);
  if (bg) out.push("", `ABOUT THE LANGUAGE: ${bg}`);
  if (spoken) out.push("", ...spoken(L, explain, { secrets, goals: !!s, words: list.length > 0, dialect: lang === "ar" && !!variety }));
  else out.push("", ...CORRECTING(L, explain, lang === "ar" && !!variety),
    "", `HINTS. If I send only "?", step out of the role for a moment: one short idea in ${explain} of what I could say next; a second "?" gives a whole sentence I could send, in ${L}. Then carry on.`,
    ...(end === "debrief" ? DEBRIEF : BLOCK_V3)(L, explain, { secrets, goals: !!s, words: list.length > 0 }));
  out.push(
    "", s ? `Begin now: say your opening line, in the role, in ${L}, and nothing else.`
      : topic || !list.length ? `Begin now: greet me and open the topic with one easy question, in ${L}, and nothing else.` : "Begin now.");
  return out.join("\n");
}

/**
 * The after-action notes of a pasted-back conversation (v3's extra lines): {difficult: [{text, meaning}], mistakes:
 * [{kind, said, right}], focus: [text], secret: text}. Read from the same TAMKEEN block as parsePasted.
 */
export function parseNotes(pasted) {
  const lines = String(pasted || "").split(/\r?\n/).map((l) => l.replace(/[*_`>#]+/g, "").replace(/^\s*(?:[-•]|\d+[.)])\s*/, "").trim());
  let start = -1;
  lines.forEach((l, i) => { if (/^TAMKEEN\b/i.test(l)) start = i; });
  const out = { difficult: [], mistakes: [], focus: [], secret: "" };
  if (start < 0) return out;
  const unq = (x) => text(x).replace(/^["“«(]+|["”»)]+$/g, "");
  for (const l of lines.slice(start + 1)) {
    if (/^END\b/i.test(l)) break;
    const m = /^(DIFFICULT|MISTAKE|FOCUS|SECRET)\s*:\s*(.*)$/i.exec(l);
    if (!m) continue;
    const key = m[1].toUpperCase(), val = m[2];
    if (key === "DIFFICULT") { const [w, ...rest] = val.split(/\s+=\s+/); if (unq(w)) out.difficult.push({ text: unq(w), meaning: unq(rest.join(" = ")) }); }
    else if (key === "MISTAKE") { const [kind, said, right] = val.split("|").map(unq); if (kind || said) out.mistakes.push({ kind: kind || "", said: said || "", right: right || "" }); }
    else if (key === "FOCUS") { if (unq(val)) out.focus.push(unq(val)); }
    else if (key === "SECRET") out.secret = [out.secret, unq(val)].filter(Boolean).join(" ");
  }
  out.difficult = out.difficult.slice(0, 8);
  out.mistakes = out.mistakes.slice(0, 3);
  out.focus = out.focus.slice(0, 3);
  return out;
}
