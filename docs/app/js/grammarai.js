// Grammar notes filled in by the learner's AI (prototype "grammar_notes"): what it is asked, and which of its answers are
// kept. It is asked only for what Wiktionary doesn't say (grammarwiki.js goes first): the facts the table marks for it
// (../grammarfields.js), and for a word the dictionary lacks the main ones. Several cards go in one request, each with its
// meaning and sentence, so that it takes the right word (pan, como, fue). An answer is kept only when it is about that
// very word, sure of itself, in the right letters, and not against what the dictionary has; anything else is thrown away.
// No screen or network code here (tests/js/grammarai.test.mjs). Shared by every version.

import TABLE from "./grammarfields.js";
import { stripMarks } from "./cardtext.js";
import { matchKey } from "./lexicon/meaningdata.js";
import { MAX_VALUE, cleanNotes, factOf, notesOf, rowsFor } from "./lexicon/grammarrecord.js";

/** How many cards go in one request. */
export const GRAMMAR_CHUNK = 8;
const KINDS = Object.keys(TABLE.kinds);

// Facts said in the learner's language or in both (the rest are forms: words of the language being learned).
const EXPLAINED = new Set(["type", "exception", "ser_estar", "position", "mood", "usage", "register", "case", "transitive", "countable", "ne", "aspect", "agrees", "focus", "reflexive", "gender", "splits", "double", "degree", "complement"]);

/** The facts to ask the AI for: [field, ...]. `rec` what the dictionary gave (null: nothing), `kind` the kind of word. */
export function wantedFields(rec, lang, kind) {
  const rows = rowsFor(lang, kind);
  if (rec) return rec.d ? [] : rows.filter(([f, , source]) => (source === "ai" || source === "page") && !factOf(rec, f)).map((r) => r[0]);
  return rows.filter(([f, place]) => place === "must" && f !== "exception").map((r) => r[0]);
}

/** One card as it is asked about: {card, rec, kinds: {verb: [fields]}, choices}, or null when there is nothing to ask. */
export function askItem(card, { choices = null, lang = card.language } = {}) {
  const rec = choices ? null : notesOf(card);
  const list = choices ? [...new Set(choices.map((c) => c.k))] : rec ? [rec.k] : KINDS;
  const kinds = {};
  for (const k of list) kinds[k] = wantedFields(rec || (choices ? { v: 1, w: "x", k } : null), lang, k);
  if (rec && !kinds[rec.k].length) return null;
  return { card, rec, kinds, choices };
}

export const GRAMMAR_SCHEMA = {
  type: "object",
  properties: {
    items: {
      type: "array",
      items: {
        type: "object",
        properties: {
          n: { type: "integer", description: "The card's number." },
          word: { type: "string", description: "The dictionary form of the card's word." },
          kind: { type: "string", enum: KINDS, description: "What kind of word it is here." },
          sure: { type: "boolean", description: "false when you aren't certain which word it is, or of any fact." },
          facts: {
            type: "array",
            items: {
              type: "object",
              properties: { field: { type: "string", description: "One of the fields asked for." }, value: { type: "string", description: "The fact, short; empty when there is none." } },
              required: ["field", "value"], additionalProperties: false,
            },
          },
        },
        required: ["n", "word", "kind", "sure", "facts"], additionalProperties: false,
      },
    },
  },
  required: ["items"], additionalProperties: false,
};

/** What the AI is asked ({system, user, schema}, as definer.js askJson takes it). `items` from askItem. */
export function grammarPrompt(items, { lang, study = "Spanish", speaks = "English" }) {
  const used = {};
  for (const it of items) for (const [k, fields] of Object.entries(it.kinds)) for (const f of fields) (used[k] ||= new Set()).add(f);
  const explain = Object.entries(used).filter(([, s]) => s.size).map(([k, s]) => `${TABLE.kinds[k]} (${k}):\n${rowsFor(lang, k).filter(([f]) => s.has(f))
    .map(([f, , , why]) => `- ${f}: ${TABLE.labels[f]}. ${why}${EXPLAINED.has(f) ? "" : ` (give the ${study} form or forms only)`}`).join("\n")}`).join("\n");
  const system = `You fill in short grammar facts on a language learner's flashcards. The language being learned is ${study}; the learner reads ${speaks}.
For each card decide which word it is from its meaning and its sentence, give its dictionary form and kind, and then only the facts asked for:
${explain}
Rules:
- A fact is at most 12 words, plain, with no grammar jargon. Write ${study} words in their usual spelling${lang === "ar" ? ", with their vowels" : ""}; explain in ${speaks}.
- "preposition" is what the word is commonly followed by, with one or two words on when ("con someone"). "reflexive" only when it changes the meaning.
- Give "type" as "regular" or "irregular" and nothing else.
- Use an empty value when a fact doesn't apply to this word. Never guess: when you aren't certain of the word or of a fact, set sure to false.
Return only the JSON object, one item per card, with the card's number.`;
  const user = items.map((it, i) => {
    const c = it.card, lines = [`Card ${i + 1}: ${String(c.text || "").trim()}`];
    const meaning = stripMarks(String(c.meaning || "")).replace(/\s+/g, " ").trim().slice(0, 200), sentence = stripMarks(String(c.sentence || "")).replace(/\s+/g, " ").trim().slice(0, 240);
    if (meaning) lines.push(`Meaning: ${meaning}`);
    if (sentence) lines.push(`Sentence: ${sentence}`);
    if (it.rec) lines.push(`It is: ${it.rec.w} (${it.rec.k})`);
    if (it.choices) lines.push(`It is one of: ${it.choices.map((x) => `${x.w} (${x.k}: ${x.meaning.slice(0, 60)})`).join("; ")}`);
    lines.push(`Facts: ${Object.entries(it.kinds).filter(([, f]) => f.length).map(([k, f]) => (Object.keys(it.kinds).length > 1 ? `if ${k}: ${f.join(", ")}` : f.join(", "))).join("; ") || "none, only which word it is"}`);
    return lines.join("\n");
  }).join("\n\n");
  return { system, user, schema: GRAMMAR_SCHEMA, maxTokens: 6000 };
}

// The small words each language joins a verb or an adjective with: a "Goes with" that has none of them isn't one.
const SMALL = {
  es: "a al ante bajo con contra de del desde en entre hacia hasta para por según sin sobre tras que se", fr: "à au aux avec chez contre dans de du d' des en entre par pour sans sous sur vers que qu'",
  it: "a al alla ad con contro da di in per su tra fra che", pt: "a à ao com contra de do da em no na para por sobre que", ca: "a al amb de del d' en per contra sobre que",
  de: "an auf aus bei durch für gegen in mit nach über um unter von vor zu zwischen dass", en: "about after against at by down for from in into of off on out over to up with that doing do without",
  hi: "से को का की के में पर", fa: "از به با در برای بر را", ar: "عن على في من إلى ب ل مع أن بِ لِ إِلَى عَلَى عَنْ فِي مِنْ أَنْ",
};
const SCRIPT = { ar: /\p{Script=Arabic}/u, fa: /\p{Script=Arabic}/u, ru: /\p{Script=Cyrillic}/u, ja: /[\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Han}]/u,
  zh: /\p{Script=Han}/u, ko: /\p{Script=Hangul}/u, hi: /\p{Script=Devanagari}/u, th: /\p{Script=Thai}/u };
const NOTHING = /^(none|no|n\/?a|not applicable|unknown|unsure|not sure|nothing|[-–—.?]+)$/i;
const bare = (s) => String(s || "").normalize("NFD").replace(/[\u0300-\u036f\u064b-\u0652]/g, "").toLowerCase().trim();

/** One value of the AI's as it may be kept, or "": tidied, checked. */
export function checkValue(field, value, lang) {
  let s = String(value ?? "").replace(/[*{}<>⟦⟧]/g, "").replace(/\s+/g, " ").trim().replace(/^["“”'‘’]+|["“”]+$/g, "").trim();
  if (!s || NOTHING.test(s) || s.length > Math.min(120, MAX_VALUE)) return "";
  if (field === "type") return /^regular$/i.test(s) ? "reg" : /^irregular$/i.test(s) ? "irr" : "";
  if (field === "gender") return { masculine: "m", feminine: "f", neuter: "n" }[s.toLowerCase()] || "";
  if (!EXPLAINED.has(field)) {
    if (SCRIPT[lang] && !SCRIPT[lang].test(s)) return "";
    if (!SCRIPT[lang] && !/\p{Script=Latin}/u.test(s)) return "";
  }
  if (field === "preposition" && SMALL[lang]) {
    const small = new Set(SMALL[lang].split(" "));
    if (!s.toLowerCase().split(/[\s,;:()/+…]+/).some((w) => small.has(w) || small.has(w.replace(/^(d'|qu').*$/, "$1")))) return "";
  }
  return s;
}

/**
 * What of the AI's answer is kept, for `items` in the order asked: [{ok, grammar?, pick?}] (ok false: thrown away, `why`).
 * `known(form, word)` says what the dictionary thinks of a form for that word: false when it belongs to other words only.
 */
export function readGrammar(answer, items, lang, { known = () => null } = {}) {
  const list = answer && Array.isArray(answer.items) ? answer.items : [];
  return items.map((it, i) => {
    const got = list.filter((x) => x && x.n === i + 1);
    if (got.length !== 1) return { ok: false, why: "missing" };
    const [a] = got;
    const word = String(a.word || "").replace(/\s+/g, " ").trim();
    if (!word || word.length > 80 || !KINDS.includes(a.kind) || !Array.isArray(a.facts)) return { ok: false, why: "shape" };
    if (a.sure !== true) return { ok: false, why: "unsure" };
    if (SCRIPT[lang] && !SCRIPT[lang].test(word)) return { ok: false, why: "letters" };
    if (it.choices) {
      const pick = it.choices.find((c) => c.k === a.kind && bare(c.w) === bare(word)) || it.choices.find((c) => c.k === a.kind && matchKey(c.w, lang) === matchKey(word, lang));
      return pick ? { ok: true, pick } : { ok: false, why: "word" };
    }
    if (it.rec && (a.kind !== it.rec.k || (bare(word) !== bare(it.rec.w) && bare(word) !== bare(it.rec.w).replace(/se$/, "") && matchKey(word, lang) !== matchKey(it.rec.w, lang)))) return { ok: false, why: "word" };
    const asked = new Set(it.kinds[a.kind] || []), facts = {};
    for (const f of a.facts) {
      if (!f || typeof f.field !== "string" || !asked.has(f.field) || typeof f.value !== "string" || f.field in facts) continue;
      const v = checkValue(f.field, f.value, lang);
      if (!v) continue;
      if (!EXPLAINED.has(f.field) && f.field !== "preposition") {
        // (the word itself, its article and pronoun off: tengo in "yo tengo", Häuser in "die Häuser")
        const last = v.split(/[,;/]/)[0].trim().split(/\s+/).pop();
        if (known(last, word) === false) return { ok: false, why: "against" };
      }
      facts[f.field] = v;
    }
    const base = it.rec || { v: 1, w: word, k: a.kind, p: a.kind === "other" ? "" : a.kind };
    if (!it.rec && !Object.keys(facts).length) return { ok: false, why: "empty" };
    return { ok: true, grammar: cleanNotes({ ...base, a: { ...(base.a || {}), ...facts }, d: 1 }) };
  });
}

/** Does the dictionary (`files`) have `form` for `word`? true; false when it has it for other words only; null when it doesn't know it. */
export function dictionarySays(files, lang) {
  return (form, word) => {
    const f = matchKey(String(form || "").replace(/[.,!?]+$/, ""), lang), w = matchKey(word, lang);
    if (!f || f === w) return f ? true : null;
    let seen = false;
    for (const d of files || []) {
      const rows = (d && d.forms && d.forms[f]) || [];
      if (rows.some(([l]) => l === w || l === w.replace(/se$/, "") || `${l}se` === w)) return true;
      const mine = ((d && d.words && d.words[w]) || []).some((g) => ((g[4] && g[4][1]) || []).some((r) => matchKey(r[1], lang) === f));
      if (mine) return true;
      if (rows.length) seen = true;
    }
    return seen ? false : null;
  };
}

// ---------------------------------------------------------------- what it costs

const tokens = (s) => Math.ceil([...String(s)].reduce((n, ch) => n + (ch.charCodeAt(0) < 0x250 ? 0.29 : 0.8), 0));
/** The tokens a run would read and write, about: from the very requests it would send ({in, out, requests}). */
export function estimateTokens(items, ctx) {
  const out = { in: 0, out: 0, requests: 0 };
  const schema = tokens(JSON.stringify(GRAMMAR_SCHEMA));
  for (let i = 0; i < items.length; i += GRAMMAR_CHUNK) {
    const part = items.slice(i, i + GRAMMAR_CHUNK), p = grammarPrompt(part, ctx);
    out.in += tokens(p.system) + tokens(p.user) + schema + 40;
    // (its answer: the outline and about 20 a fact; then half as much again, for the thinking a small model does)
    out.out += Math.ceil(1.5 * part.reduce((n, it) => n + 40 + 20 * Math.max(...Object.values(it.kinds).map((f) => f.length), 0), 20));
    out.requests++;
  }
  return out;
}
