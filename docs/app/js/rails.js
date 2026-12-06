// Conversations v2 "on rails" (Tier 0; prototype conversations_v2): scenarios as scripts written ahead of time, so a
// conversation works on every device, offline, with no AI service and no key. Shared by the desktop app, the phone
// and the web app. No screen code here (components/conversepanel2.js) and no model code (understand.js).
//
// How a turn works:
//   - The script is a scenario's goals plus "intents": the meanings the learner may express (order a drink, ask the
//     price…), each with several example answers, the words that must be there (keys), and the other person's replies.
//     Goals can be reached in any order (the owner: "flexible scripts"); an intent can wait for another goal (`after`).
//   - matchIntent picks the intent the learner's reply means: keywords and fuzzy matching always, plus, when the
//     understanding model is on the device, how close in meaning the reply is to the examples (understand.js). The
//     thresholds were measured with the real model (multilingual-e5-small) on Spanish: right meanings score 0.87-0.94,
//     unrelated sentences at most 0.85.
//   - Grammar: the language's rules (rails/<lang>.js `rules`), each sure of itself and with an explanation written
//     ahead of time. Only a rule may mark the learner's words as wrong; otherwise the closest example is shown as
//     "another way to say it" (never put words in the learner's mouth).
//   - Ordinary talk (greetings, thanks, "could you repeat?") is always understood; a reply that isn't gets a gentle
//     "sorry?" and, after two, a hint.
// What a scenario is on rails, AI-only, or a guided speaking task is RAILS_FIT (the owner: rails "can be an option for
// some of them, but not all").
//
// Nothing here is shown as written except through the scripts, which are in the language being learned (their
// meanings are English for now), so tools/i18n leaves this file and rails/ out.

import { bare, choose, score, twistDue } from "./converse.js";
import { goalsOf, scenario, TWIST_GOAL } from "./conversedata.js";
import es from "./rails/es.js";
import ar from "./rails/ar.js";
import arLev from "./rails/ar-lev.js";

/** Which scenarios suit rails: "talk" (a conversation on rails), "guided" (a guided speaking task: Level 3-4 and the
 * telling tasks), "ai" (needs an AI: open negotiation and argument). */
export const RAILS_FIT = {
  hello: "talk", cafe: "talk", market: "talk", taxi: "talk",
  family: "talk", work: "talk", freetime: "talk", trip: "talk", learning: "talk", hotel: "talk", train: "talk", clinic: "talk",
  describe: "guided", story: "guided", howto: "guided", news: "guided", directions: "talk",
  conference: "talk", flight: "talk", phone: "talk", dinner: "talk", luggage: "talk", nocash: "talk", accident: "talk",
  borrowed: "talk", booking: "talk", faulty: "talk",
  opinion: "guided", suppose: "guided", abstract: "guided", explain: "guided", surprise: "guided",
  partner: "ai", neighbour: "ai", persuade: "ai", condolence: "guided", speech: "guided", proverb: "ai",
};

const SCRIPTS = { es, ar, "ar-lev": arLev };

/**
 * Which pack of scripts a language uses: its code ("es"), or for Arabic the course's own id for the kind chosen
 * ("ar" for Standard Arabic, "ar-lev" for Levantine). A dialect with no pack yet has no scripts: its learners keep
 * their AI or Copy prompt rather than getting Standard Arabic scripts in its place.
 */
export function packKey(lang, variety = "") {
  return lang === "ar" && variety ? `ar-${variety}` : lang;
}

/** The script for scenario `id` in language `lang` (and its kind, `variety`), or null. */
export function railsFor(id, lang, variety = "") {
  const pack = SCRIPTS[packKey(lang, variety)];
  if (!pack) return null;
  // (a topic chat for Free chat: "topic:week")
  if (String(id).startsWith("topic:")) return (pack.topics || {})[String(id).slice(6)] || null;
  return pack.scenarios[id] || (pack.guided || {})[id] || null;
}
/** Does language `lang` (and its kind) have any scripts? */
export const railsLanguage = (lang, variety = "") => !!SCRIPTS[packKey(lang, variety)];
/** A pack's rules, word lists and ordinary talk, by its key (packKey). */
const packOf = (key) => SCRIPTS[key] || { common: {}, say: {}, rules: [], scenarios: {} };

// ------------------------------------------------------------------ matching a reply to a meaning
/** A word as it is compared for keywords: small letters, no accents or vowel marks. Arabic as bare() has it (no vowel
 * marks, one alif, ي for ى, ه for ة), and the hamza on a seat written as the seat alone (سؤال, سوال). */
export function fold(s) {
  return bare(s).normalize("NFD").replace(/\p{M}+/gu, "").replace(/ؤ/g, "و").replace(/ئ/g, "ي");
}
const ARABIC = /[\u0600-\u06FF]/;
/**
 * An Arabic word as written, and without what is often joined to its front: و or ف ("and"), the article in its
 * forms (ال، بال، لل، وال، عال…), and one of ب، ل، ك (a preposition, or Levantine's b- present: بحب). The keys are
 * written bare, so والقهوة, بالقطار and بحب still hold قهوه, قطار and حب. Other words are left as they are.
 */
function forms(t) {
  if (!ARABIC.test(t)) return [t];
  const out = new Set([t]);
  let w = t;
  if (/^[وف]/.test(w) && w.length > 2) { w = w.slice(1); out.add(w); }
  for (const p of ["بال", "كال", "فال", "وال", "عال", "لل", "ال"]) {
    if (w.startsWith(p) && w.length - p.length >= 2) { out.add(w.slice(p.length)); break; }
  }
  if (/^[بلك]/.test(w) && w.length > 3) out.add(w.slice(1));
  return [...out];
}
const words = (s) => fold(s).split(" ").filter(Boolean);

// The language's word lists (`words` in rails/<lang>.js: groups of words that mean the same here, such as Spain's
// and Latin America's: móvil, celular). A key also matches any word of its group. Per language, so a language the
// understanding model knows less well can lean on longer lists (the owner: "different for the different languages").
const SYNONYMS = new Map();
function synonymsOf(lang) {
  if (!SYNONYMS.has(lang)) {
    const map = new Map();
    for (const group of packOf(lang).words || []) {
      const folded = group.map(fold);
      for (const w of folded) map.set(w, folded.filter((x) => x !== w));
    }
    SYNONYMS.set(lang, map);
  }
  return SYNONYMS.get(lang);
}
/** Does a word of the reply count as `key`? The key's start: "reserv" matches "reserva", "reservé"; a key of six
 * letters or more also matches a typing slip (one letter wrong, the first one right). "word=" is that word exactly. */
function hits(tokens, key) {
  const all = tokens.some((t) => ARABIC.test(t)) ? tokens.flatMap(forms) : tokens;
  if (String(key).endsWith("=")) return all.includes(fold(String(key).slice(0, -1)));
  const k = fold(key);
  if (k.includes(" ")) {
    // (a phrase: as written, or with "and" taken off the front of each Arabic word and a preposition off its article:
    // وكم الثمن holds كم الثمن, للاسبوع القادم holds الاسبوع القادم)
    const plain = tokens.map((t) => {
      if (!ARABIC.test(t)) return t;
      let w = /^[وف]/.test(t) && t.length > 2 ? t.slice(1) : t;
      if (w.startsWith("لل") && w.length > 3) w = `ال${w.slice(2)}`;
      else if (/^[بكف]ال/.test(w) && w.length > 4) w = w.slice(1);
      return w;
    });
    return (` ${tokens.join(" ")} `).includes(` ${k}`) || (` ${plain.join(" ")} `).includes(` ${k}`);
  }
  // (an Arabic key ending in ة, folded to ه, is written ت before an ending: قهوة, قهوتي)
  const ks = ARABIC.test(k) && k.endsWith("ه") && k.length > 2 ? [k, `${k.slice(0, -1)}ت`] : [k];
  return all.some((t) => ks.some((x) => t.startsWith(x))
    || (k.length >= 6 && t[0] === k[0] && t.length >= k.length - 1 && near(t.slice(0, k.length), k)));
}
function near(a, b) { // at most one letter different (same length or one missing)
  if (Math.abs(a.length - b.length) > 1) return false;
  let i = 0, j = 0, d = 0;
  while (i < a.length && j < b.length) {
    if (a[i] === b[j]) { i++; j++; continue; }
    if (++d > 1) return false;
    if (a.length > b.length) i++; else if (b.length > a.length) j++; else { i++; j++; }
  }
  return d + (a.length - i) + (b.length - j) <= 1;
}
/** The share of an intent's key groups the reply has (each group: any one of its words, or a word the language's
 * lists give for it). 0 with no keys. */
export function keyScore(text, intent, lang = "") {
  return keyHits(text, intent, lang).score;
}
/** keyScore, and how many of the keys the reply has (more is the more specific meaning, when two match fully). The
 * reply is also read as the language's rules put it right, so a sure mistake ("yo gusto") doesn't hide a key. */
function keyHits(text, intent, lang = "") {
  const groups = intent.keys || [];
  if (!groups.length) return { score: 0, count: 0 };
  const fixed = lang ? applyRules(text, lang).text : text;
  const t = words(fixed === text ? text : `${text} ${fixed}`);
  const syn = lang ? synonymsOf(lang) : null;
  const any = (k) => hits(t, k) || (!!syn && !String(k).endsWith("=") && (syn.get(fold(k)) || []).some((w) => hits(t, w.length <= 3 || (w.length <= 4 && ARABIC.test(w)) ? `${w}=` : w)));
  // (a short word from the lists counts only as itself: "via" is not the start of "viajar", and in Arabic, where
  // forms() has already taken the prefixes off, الان "now" is not the start of الانتظار "the waiting")
  return { score: groups.filter((g) => g.some(any)).length / groups.length, count: groups.flat().filter(any).length };
}

export const ACCEPT = 0.87;   // the model: a meaning this close is accepted
export const NEAR = 0.86;     // …or this close, when it is clearly ahead of the next one
export const MARGIN = 0.012;

/**
 * Which of `intents` ({id, examples, keys}) the reply means: {id, score, how} or null. `similar(text)` (optional,
 * understand.js) gives, for each intent, how close the reply is to its nearest example (0..1). `lang`: whose word
 * lists the keywords may use.
 */
export async function matchIntent(text, intents, similar = null, lang = "") {
  if (!intents.length || !fold(text)) return null;
  const kh = intents.map((it) => keyHits(text, it, lang));
  const kw = kh.map((k) => k.score);
  if (similar) {
    const sims = await similar(text, intents);
    // (an intent marked needKeys, such as "could you repeat?", must also have one of its words: a short, general
    // meaning would otherwise draw in other questions)
    // (and the answer to the complication, while it is open: it is what the conversation is about right now)
    const scored = intents.map((it, i) => ({ id: it.id, score: sims[i] + (kw[i] === 1 ? 0.03 : kw[i] > 0 ? 0.01 : 0) + (it.twist && !it.reached ? 0.02 : 0)
      + (it.goal && !it.reached ? 0.01 : 0) })) // (and a goal still open wins a near tie, as with the keywords)
      .filter((x, i) => !intents[i].needKeys || kw[i] > 0)
      .sort((a, b) => b.score - a.score);
    const [best, next] = scored;
    if (!best) return null;
    const gap = next ? best.score - next.score : 1;
    // (a pack can carry its own thresholds, measured for its language: rails/<pack>.js `thresholds`)
    const th = packOf(lang).thresholds || {};
    const accept = th.accept ?? ACCEPT, nearly = th.near ?? NEAR, margin = th.margin ?? MARGIN;
    // (the keywords pointing at exactly one goal still open, and the model guessing another without being sure: the
    // keywords win)
    const sure = intents.filter((it, i) => kw[i] === 1 && it.goal && !it.reached);
    const overruled = sure.length === 1 && sure[0].id !== best.id && best.score < accept;
    if (!overruled && (best.score >= accept || (best.score >= nearly && gap >= margin))) return { ...best, how: "model" };
    // (the model unsure: a full keyword match still counts)
  }
  const full = intents.map((it, i) => (kw[i] === 1 ? it.id : null)).filter(Boolean);
  if (full.length === 1) return { id: full[0], score: 1, how: "keys" };
  if (full.length > 1) { // a goal still open first (the complication's first of all), then the one with more key groups,
    // then more keys (the more specific)
    const count = new Map(intents.map((it, i) => [it.id, kh[i].count]));
    const rank = (it) => (it.reached ? 2 : it.twist ? 0 : 1);
    const pick = intents.filter((it) => full.includes(it.id))
      .sort((a, b) => rank(a) - rank(b) || (b.keys || []).length - (a.keys || []).length || count.get(b.id) - count.get(a.id))[0];
    return { id: pick.id, score: 1, how: "keys" };
  }
  return null;
}

// ------------------------------------------------------------------ is it in the language?
const ENGLISH = new Set("the a an i you he she it we they is are am was were want would like please can could do does have has what where when how much and or but to of for my your this that yes no thank thanks hello hi sorry".split(" "));
/** Does the reply look like English when another language is being practised? (So the person can ask for it in the
 * language, as the AI conversations do.) Only for a few words or more, and never when English is being learned. */
export function notInLanguage(text, lang) {
  lang = String(lang).split("-")[0];
  if (lang === "en") return false;
  const info = { ar: /[؀-ۿ]/, fa: /[؀-ۿ]/, ru: /[Ѐ-ӿ]/, hi: /[ऀ-ॿ]/, th: /[฀-๿]/,
    ja: /[぀-ヿ一-鿿]/, zh: /[一-鿿]/, ko: /[가-힯]/ }[lang];
  if (info) return !info.test(text);
  const t = String(text).toLowerCase().match(/[a-z']+/g) || [];
  if (t.length < 2) return false;
  return t.filter((w) => ENGLISH.has(w)).length / t.length >= 0.4;
}

// ------------------------------------------------------------------ the language's grammar rules
/**
 * The learner's reply put right by the rules that are sure of themselves: {text, why: [explanations]}. `text` is the
 * reply itself when no rule applies. Each rule: {re (a RegExp, "g" and "i"), to (a replacement string or function),
 * why}.
 */
export function applyRules(text, lang) {
  let out = String(text || "");
  const why = [];
  for (const r of packOf(lang).rules) {
    const re = new RegExp(r.re.source, r.re.flags.includes("g") ? r.re.flags : `${r.re.flags}g`);
    const next = out.replace(re, (...m) => keepCase(m[0], typeof r.to === "function" ? r.to(...m) : r.to.replace(/\$(\d)/g, (_, n) => m[Number(n)] || "")));
    if (next !== out) { out = next; if (!why.includes(r.why)) why.push(r.why); }
  }
  return { text: out, why };
}
const keepCase = (was, now) => (/^\p{Lu}/u.test(was) && now ? now[0].toUpperCase() + now.slice(1) : now);

// ------------------------------------------------------------------ one conversation on rails
/** A string, or one of several picked at random. */
const one = (v, rand) => (Array.isArray(v) ? v[Math.min(v.length - 1, Math.floor(rand() * v.length))] : v);

/**
 * A new conversation on rails for scenario `id` in `lang`, or null when there is no script. The facts are chosen now
 * (`script.facts`: {name: [[text, meaning], …]}).
 */
export function newRails(id, { lang, variety = "", rand = Math.random } = {}) {
  const pack = packKey(lang, variety);
  const written = railsFor(id, lang, variety);
  const script = written && localize(written, (packOf(pack).variants || {})[variety], variety);
  const topic = String(id).startsWith("topic:");
  const s = topic ? { goals: [] } : scenario(id); // (a topic chat has no goals on screen, like Free chat)
  if (!script || !s) return null;
  const facts = {};
  for (const [k, list] of Object.entries(script.facts || {})) facts[k] = one(list, rand);
  if (script.pick) Object.assign(facts, one(script.pick, rand)); // (facts that belong together: a question and its model answers)
  return {
    id, rails: true, lang, variety, pack, explain: "English", script, facts, rand,
    who: script.person || "",
    goals: goalsOf(s), done: [], turns: [],
    twist: script.twist ? "waiting" : "none", twistText: "",
    guided: !!script.steps, free: topic, topic: "", words: [],
    misses: 0, ended: false, warmup: script.warmup || null,
  };
}

/**
 * A script in a variety of the language: `changes` ([[RegExp, replacement], …] from rails/<lang>.js `variants`) applied
 * to every line said or shown in the language (the other person's lines, the examples, the warm-up, the phrases, the
 * facts), never to meanings or keys (the word lists already accept both). Spanish scripts are written in Spain's
 * Spanish; Latin America's comes from these changes.
 */
export function localize(script, changes, variety = "") {
  if (!changes || !changes.length) return script;
  // (facts a variety has its own of, such as prices in pesos rather than euros: `factsBy` in the script)
  const own = (script.factsBy && script.factsBy[variety]) || {};
  const fix = (s) => changes.reduce((out, [re, to]) => out.replace(re, (m) => keepCase(m, typeof to === "function" ? to(m) : to)), String(s));
  const lineOf = (l) => (Array.isArray(l) && typeof l[0] === "string" ? [fix(l[0]), l[1]] : l);
  const lines = (v) => (Array.isArray(v) && Array.isArray(v[0]) ? v.map(lineOf) : lineOf(v));
  const out = { ...script, open: lines(script.open), close: lines(script.close), intents: {}, nudge: {}, facts: {} };
  for (const [k, it] of Object.entries(script.intents || {})) out.intents[k] = { ...it, reply: it.reply && lines(it.reply), examples: (it.examples || []).map(lineOf) };
  for (const [k, v] of Object.entries(script.nudge || {})) out.nudge[k] = lines(v);
  if (script.twist) out.twist = { ...script.twist, line: lines(script.twist.line) };
  if (script.steps) out.steps = script.steps.map((st) => ({ ...st, ask: lines(st.ask), model: lines(st.model) }));
  if (script.pick) out.pick = script.pick.map((set) => Object.fromEntries(Object.entries(set).map(([k, v]) => [k, lineOf(v)])));
  if (script.react) out.react = lines(script.react);
  if (script.more) out.more = lines(script.more);
  for (const [k, v] of Object.entries(script.facts || {})) out.facts[k] = own[k] || v.map(lineOf);
  if (script.warmup) {
    out.warmup = { ...script.warmup, point: fix(script.warmup.point),
      examples: script.warmup.examples.map((e) => ({ ...e, text: fix(e.text) })), practice: script.warmup.practice.map((p) => ({ ...p, answer: fix(p.answer) })) };
  }
  if (script.phrases) out.phrases = script.phrases.map(lineOf);
  return out;
}

/** A line of the script with its facts put in: {text, meaning}. A line is [text, meaning] or a list of those. */
export function line(talk, v) {
  const [text, meaning] = one(v, talk.rand || Math.random);
  const fill = (s, i) => String(s || "").replace(/\{(\w+)\}/g, (all, k) => (talk.facts[k] ? talk.facts[k][i] : all));
  return { text: fill(text, 0), meaning: fill(meaning, 1) };
}

/** The other person's opening line, added to the conversation. */
export function railsOpening(talk) {
  const l = line(talk, talk.script.open);
  if (talk.guided) { // (a guided task says its first prompt with the opening)
    const ask = line(talk, talk.script.steps[0].ask);
    Object.assign(l, { text: `${l.text} ${ask.text}`, meaning: `${l.meaning} ${ask.meaning}` });
  }
  talk.turns.push({ who: "partner", ...l });
  return l;
}

/** The intents the learner can express now: the goals' (once what they wait for is done), the complication's once
 * it is given, and ordinary talk. */
export function intentsNow(talk) {
  if (talk.guided) return []; // (a guided task takes any real answer: guidedTurn)
  const common = packOf(talk.pack).common || {};
  const list = [];
  for (const [id, it] of Object.entries(talk.script.intents)) {
    if (it.after && !it.after.every((g) => talk.done.includes(g))) continue;
    if (it.twist && talk.twist !== "given") continue;
    list.push({ id, ...it, reached: !!it.goal && talk.done.includes(it.goal) });
  }
  for (const [id, it] of Object.entries(common)) list.push({ id: `common:${id}`, ...it });
  return list;
}

/**
 * The learner's reply `text`, matched (`match` from matchIntent, or null): the turn added with its better version,
 * the other person's answer, goals ticked. Returns {ticked, matched, understood}.
 */
export function railsTurn(talk, text, match) {
  const said = String(text).replace(/\s+/g, " ").trim();
  if (talk.guided) return guidedTurn(talk, said);
  const intents = intentsNow(talk);
  const it = match && intents.find((x) => x.id === match.id);
  const say = packOf(talk.pack).say || {};
  const fixed = applyRules(said, talk.pack);
  const mine = { who: "you", text: said, better: "", betterMeaning: "", why: [], natural: true, effort: "ok", off: false, intent: it ? it.id : "" };
  if (fixed.text !== said) Object.assign(mine, { better: fixed.text, why: fixed.why, natural: false });
  else if (it && it.examples) {
    const close = nearestExample(said, it.examples);
    if (close && fold(close[0]) !== fold(said)) Object.assign(mine, { better: close[0], betterMeaning: close[1] || "" });
  }
  let reply;
  const ticked = [];
  if (notInLanguage(said, talk.pack)) {
    mine.effort = "low";
    reply = line(talk, say.other_language || ["…", ""]);
  } else if (!it) {
    talk.misses++;
    reply = line(talk, say.not_understood || ["…", ""]);
  } else {
    talk.misses = 0;
    if (it.goal && !talk.done.includes(it.goal)) { talk.done.push(it.goal); ticked.push(it.goal); }
    if (it.id === "common:repeat") reply = { ...talk.turns.filter((x) => x.who === "partner").slice(-1)[0], slower: true };
    else reply = line(talk, it.reply);
  }
  talk.turns.push(mine);
  // The complication (as in the AI conversations: converse.js twistDue), then a nudge toward an open goal, or the close.
  let extra = null;
  if (talk.twist === "waiting" && twistDue({ ...talk, turns: talk.turns.slice(0, -1) })) {
    talk.twist = "given";
    talk.goals.push({ id: "tw", text: TWIST_GOAL });
    extra = line(talk, talk.script.twist.line);
  } else if (it && it.id !== "common:repeat" && !talk.ended) {
    const left = talk.goals.filter((g) => !talk.done.includes(g.id));
    if (!left.length) { extra = line(talk, talk.script.close); talk.ended = true; }
    else if (!/[?？؟]\s*$/.test(reply.text)) {
      // (only toward the next goal the learner can reach now: one waiting for another goal isn't asked for yet)
      const ready = new Set(intentsNow(talk).map((x) => x.goal).filter(Boolean));
      const next = left.find((g) => ready.has(g.id));
      const nudge = next && talk.script.nudge && talk.script.nudge[next.id];
      if (nudge) extra = line(talk, nudge);
    }
  }
  const theirs = extra && !reply.slower ? { who: "partner", text: `${reply.text} ${extra.text}`.trim(), meaning: `${reply.meaning} ${extra.meaning}`.trim() }
    : { who: "partner", text: reply.text, meaning: reply.meaning, slower: !!reply.slower };
  talk.turns.push(theirs);
  return { ticked, matched: it ? it.id : "", understood: !!it };
}

// ------------------------------------------------------------------ guided speaking tasks
// Level 2 tellings and Level 3-4 (RAILS_FIT "guided"): an opinion, a "what if", a speech can't be scripted as a
// dialogue, so on rails they are a short series of prompts (script.steps, one per goal). Any real answer in the
// language, long enough, moves on; under it Tamkeen lists only what it can check for sure: the length, linking words,
// the task's structure (si + the imperfect subjunctive…), words for the task, and its grammar rules' fixes. Nothing is
// marked wrong for being unexpected; the full back-and-forth stays with an AI.

/** The step being answered now, or null when all are done. */
export const stepNow = (talk) => (talk.script.steps || []).find((st) => !talk.done.includes(st.goal)) || null;
/** How many words a reply has. */
export const wordCount = (text) => String(text || "").trim().split(/\s+/).filter(Boolean).length;

/** What a step's `need` ({re, words, ok, try}) finds in the reply: the words that show it, or "". `re` is tried on
 * the reply as written; `words` (folded, so a missing accent doesn't matter) one by one. */
function found(text, need) {
  const m = need.re ? String(text).match(need.re) : null;
  if (m) return m[0].trim();
  const t = words(text);
  const k = (need.words || []).find((x) => hits(t, x));
  if (!k) return "";
  if (fold(k).includes(" ")) return k;
  // (a one-word key is shown as the learner wrote it: "content" found as "contenta"; in Arabic also with و، ب، ال… in
  // front: كنا found as وكنا)
  const parts = String(text).match(/[\p{L}\p{M}]+/gu) || [];
  const fk = fold(String(k).replace(/=$/, ""));
  return parts.find((p) => forms(fold(p)).some((w) => w.startsWith(fk))) || String(k).replace(/=$/, "");
}

/**
 * What Tamkeen can say for sure about an answer to a guided step: [{ok, text}], in English for now (like the rules'
 * explanations). `script.words`: words for the task, noted when used (never asked for).
 */
export function guidedChecks(text, step, script = {}) {
  const t = words(text);
  const n = wordCount(text);
  const min = step.min || 20;
  const out = [n >= min ? { ok: true, text: `${n} words` } : { ok: false, text: `${n} words: aim for about ${min}` }];
  if (step.links && step.links.length) {
    const used = step.links.filter((k) => hits(t, k));
    out.push(used.length ? { ok: true, text: `Linking words: ${used.slice(0, 4).join(", ")}` }
      : { ok: false, text: `Link your ideas, for example with ${step.links.slice(0, 3).join(", ")}` });
  }
  for (const need of step.need || []) {
    const f = found(text, need);
    out.push(f ? { ok: true, text: `${need.ok}: ${f}` } : { ok: false, text: need.try });
  }
  // (words for the task, unless another check already shows them)
  const shown = fold(out.map((c) => c.text).join(" "));
  const own = (script.words || []).filter((k) => hits(t, k) && !shown.includes(fold(k)));
  if (own.length) out.push({ ok: true, text: `Words for this task: ${own.slice(0, 5).join(", ")}` });
  return out;
}

/** Does the reply ask the other person something back ("¿y tú?")? */
const askedBack = (text) => /[?¿؟]|(?<!\p{L})y\s+(?:t[uú]|usted)(?!\p{L})|(?<!\p{L})و\s?(?:أ|ا|إ)نت[ِيَو]?(?!\p{L})|(?<!\p{L})وحضرتك(?!\p{L})/iu.test(String(text));

/** A reply to a guided task: checked, and the next prompt (or the close). Returns as railsTurn does. A topic chat
 * (Free chat on rails, `talk.free`) runs the same way, as a chat: no checklist, and "¿y tú?" is answered. */
function guidedTurn(talk, said) {
  const step = stepNow(talk);
  const say = packOf(talk.pack).say || {};
  const fixed = applyRules(said, talk.pack);
  const mine = { who: "you", text: said, better: "", betterMeaning: "", why: [], natural: true, effort: "ok", off: false, intent: "", checks: [] };
  if (fixed.text !== said) Object.assign(mine, { better: fixed.text, why: fixed.why, natural: false });
  const ticked = [];
  let reply;
  if (!step) reply = line(talk, talk.script.close);
  else if (notInLanguage(said, talk.pack)) {
    mine.effort = "low";
    reply = line(talk, say.other_language || [["…", ""]]);
  } else if (wordCount(said) < Math.ceil((step.min || 20) / 2) && !(talk.free && askedBack(said) && wordCount(said) >= 2)) {
    // (much too short for the task: ask for more, and don't move on; after two, the hint shows a model answer)
    mine.effort = "low";
    talk.misses++;
    reply = line(talk, talk.script.more || say.more || [["…", ""]]);
  } else {
    talk.misses = 0;
    mine.intent = step.goal;
    if (!talk.free) mine.checks = guidedChecks(said, step, talk.script); // (a topic chat is a chat: no checklist)
    talk.done.push(step.goal);
    ticked.push(step.goal);
    const next = stepNow(talk);
    // (in a topic chat, "¿y tú?" gets the friend's own answer)
    const r = talk.free && step.own && askedBack(said) ? line(talk, step.own) : line(talk, talk.script.react || [["", ""]]);
    const then = next ? line(talk, next.ask) : line(talk, talk.script.close);
    if (!next) talk.ended = true;
    reply = { text: `${r.text} ${then.text}`.trim(), meaning: `${r.meaning} ${then.meaning}`.trim() };
  }
  talk.turns.push(mine);
  talk.turns.push({ who: "partner", text: reply.text, meaning: reply.meaning });
  return { ticked, matched: mine.intent, understood: !!mine.intent };
}

/** The example closest to the reply by shared words: [text, meaning] or null. Only an example that keeps every
 * content word of the reply (four letters or more) counts, so "another way to say it" never swaps what the learner
 * said for something else ("fue la gente" is not "fue la comida"). */
export function nearestExample(text, examples) {
  const a = new Set(words(text));
  const content = [...a].filter((w) => w.length >= 4);
  let best = null, bestScore = 0;
  for (const ex of examples) {
    const [t] = Array.isArray(ex) ? ex : [ex];
    const b = words(t);
    if (!content.every((w) => b.includes(w))) continue;
    const shared = b.filter((w) => a.has(w)).length / Math.max(b.length, a.size, 1);
    if (shared > bestScore) { best = Array.isArray(ex) ? ex : [ex, ""]; bestScore = shared; }
  }
  return bestScore >= 0.3 ? best : null;
}

/** A hint for the next open goal: {clue, starter, full, meaning} (as converse.js cleanHint gives), or null. */
export function railsHint(talk) {
  if (talk.free && talk.guided) { // (a topic chat: a sentence to say, no goal to name)
    const st = stepNow(talk);
    if (!st) return null;
    const { text: full, meaning } = line(talk, st.model);
    return { clue: "", starter: full.split(/\s+/).slice(0, 3).join(" "), full, meaning };
  }
  const open = talk.goals.find((g) => !talk.done.includes(g.id));
  if (!open) return null;
  if (talk.guided) { // (the step's model answer)
    const st = stepNow(talk);
    if (!st) return null;
    const { text: full, meaning } = line(talk, st.model);
    return { clue: open.text, starter: full.split(/\s+/).slice(0, 3).join(" "), full, meaning, goal: true };
  }
  const it = Object.values(talk.script.intents).find((x) => x.goal === open.id && (!x.after || x.after.every((g) => talk.done.includes(g))));
  if (!it || !it.examples || !it.examples.length) return null;
  const [full, meaning] = Array.isArray(it.examples[0]) ? it.examples[0] : [it.examples[0], ""];
  return { clue: open.text, starter: full.split(/\s+/).slice(0, 2).join(" "), full, meaning, goal: true };
}

/** The end: phrases worth keeping (the script's), and a summary made by the app. */
export function railsSummary(talk) {
  const { done, total } = score(talk);
  return { done, total, phrases: (talk.script.phrases || []).map(([text, meaning]) => ({ text, meaning })) };
}

/** Every example of every intent (for the understanding model to prepare): [{intent, text}]. */
export function examplesOf(talk) {
  const out = [];
  for (const it of intentsNow({ ...talk, done: talk.goals.map((g) => g.id), twist: "given" })) {
    for (const ex of it.examples || []) out.push({ intent: it.id, text: Array.isArray(ex) ? ex[0] : ex });
  }
  return out;
}

export { choose };
