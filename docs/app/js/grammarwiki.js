// Grammar notes from Wiktionary (prototype "grammar_notes"): the record for each of some cards, read from the meanings
// file the app downloads for its built-in dictionary (meanings.js). Nothing is asked of Wikimedia, or of any site: the
// file is the Wiktionary text (CC BY-SA, named under the facts), on this device already, so it works with no internet
// and no key. Shared by every version.
//
// Which word a card is about: the entries a lookup finds for it, the one whose meaning the card has (como "I eat" is
// comer, como "as" is como). When two different words fit and the card's meaning doesn't say which, nothing is filled in:
// the caller is given the choices.

import { germanLookUp, lookUp, matchKey, respellings } from "./lexicon/meaningdata.js";
import { LemmaTable } from "./lexicon/romance.js";
import { factsOf, kindOf } from "./lexicon/grammarfacts.js";
import { fingerprint, notesOf, refill, storeNotes } from "./lexicon/grammarrecord.js";
import { takeAutoNotes, vocabFromDefinition } from "./languages.js";

const SKIP = new Set(["the", "and", "for", "with", "from", "into", "something", "someone", "one", "that", "this", "used", "sth", "to", "of", "a", "an", "be", "in", "on", "or", "i", "he", "she", "it", "you", "they", "we", "my"]);
const PAST = { went: "go", was: "be", were: "be", is: "be", are: "be", am: "be", been: "be", had: "have", has: "have", did: "do", does: "do", said: "say", saw: "see", ate: "eat", came: "come", gave: "give", took: "take",
  made: "make", knew: "know", thought: "think", told: "tell", left: "leave", felt: "feel", brought: "bring", spoke: "speak", wrote: "write", got: "get", put: "put", heard: "hear", slept: "sleep", died: "die", could: "can" };
const root = (w) => (Object.hasOwn(PAST, w) ? PAST[w] : "") || (w.length > 4 ? w.replace(/(ied|ies)$/, "y").replace(/(ing|ed|es|s)$/, "") : w.replace(/s$/, ""));
const wordsOf = (s) => new Set((String(s || "").toLowerCase().replace(/[⟦⟧]/g, "").match(/[a-z]+/g) || [])
  .flatMap((w) => (w === "be" || (Object.hasOwn(PAST, w) && PAST[w] === "be") ? ["be"] : SKIP.has(w) ? [] : [root(w)])).map((w) => w.replace(/(.)\1$/, "$1").replace(/e$/, "")));

/** How well an entry's meanings fit the card's: 0 not at all; 100 and up, its very words. */
function fit(meaning, entry) {
  const glosses = Array.isArray(entry[2]) ? entry[2] : [];
  const m = String(meaning || "").trim();
  if (!m) return 0;
  const at = glosses.findIndex((g) => g === m || g.startsWith(m) || m.startsWith(g));
  if (at >= 0) return 100 - at;
  const mine = wordsOf(m);
  if (!mine.size) return 0;
  // A part of the meaning that is the whole of a part of the entry's ("was", "to be (somewhere)"): surer than a shared word.
  const parts = (s) => String(s || "").replace(/\([^)]*\)/g, "").split(/[;,/.:]/).map((p) => [...wordsOf(p)].sort().join(" ")).filter(Boolean);
  const my = new Set(parts(m));
  let best = 0;
  glosses.forEach((g, i) => { if (parts(g).some((p) => my.has(p))) best = Math.max(best, 50 - 2 * i); });
  glosses.forEach((g, i) => { const n = [...wordsOf(g)].filter((w) => mine.has(w)).length; if (n) best = Math.max(best, 10 * Math.min(n, 3) + Math.max(0, 6 - i)); });
  return best;
}

/** What it needs of the app, loaded when first used (the tests give their own): {candidates, files, tables}. */
const appParts = async () => {
  const [m, seen] = await Promise.all([import("./meanings.js"), import("./lexicon/seen.js")]);
  return { candidates: m.candidates, files: m.grammarFiles, extra: m.grammarExtra, tables: seen.dictionaries };
};

/** The entry with what the language's small second file adds to it (tools/build_grammar.py), or as it is. */
function withMore(extra, file, key, entry) {
  const list = extra && (extra.words || {})[key];
  if (!list) return entry;
  const alike = (((file.words || {})[key]) || []).filter((x) => x[0] === entry[0] && x[1] === entry[1]), nth = Math.max(0, alike.findIndex((x) => x === entry));
  const more = list.find((x) => x[0] === entry[0] && x[1] === entry[1] && x[2] === nth);
  if (!more) return entry;
  const [words = [], rows = []] = entry[4] || [];
  return [entry[0], entry[1], entry[2], entry[3] || "", [[...words, ...more[3]], [...rows, ...more[4]]]];
}

/** Arabic verbs by their present, يَجِبُ, which the file lists with the verb and not among its forms: [[entry, key], ...]. */
const presents = new WeakMap();
function presentsOf(file, key) {
  if (!presents.has(file)) {
    const all = new Map();
    for (const k in file.words) for (const g of file.words[k]) {
      if (g[1] !== "verb" || String(g[3] || "").split("|")[2]) continue; // (the standard language's)
      for (const r of (g[4] && g[4][1]) || []) if (r[0] === "non-past") { const p = matchKey(r[1], "ar"); if (!all.has(p)) all.set(p, []); all.get(p).push([g, k]); }
    }
    presents.set(file, all);
  }
  return presents.get(file).get(key) || [];
}

/** Everything the dictionary has for the card's word: [{entry, key, line, file}], best guess first. */
async function entriesFor(files, card, lang, table, candidates, extra) {
  let word = String(card.text || "").trim();
  if (lang === "fr") word = word.replace(/^(se\s+|s['’])(?=\S+(er|ir|re)$)/i, ""); // (se souvenir, sich freuen: under the plain verb)
  if (lang === "de") word = word.replace(/^sich\s+(?=\S+n$)/i, "");
  const phrase = /\s/.test(word) && !/^(el|la|los|las|un|una|le|les|l'|der|die|das|il|lo|i|gli|o|a|os|as|els|to|the|an?)\s+\S+$/i.test(word);
  const bare = phrase ? word : word.replace(/^(el|la|los|las|un|una|le|les|der|die|das|il|lo|gli|els|to|the|an?)\s+(?=\S+$)/i, "").replace(/^l['’]/i, "");
  const find = async (w) => {
    if (lang === "de" && !phrase) return germanLookUp(files, w, "", { table });
    const { keys, rank } = phrase ? { keys: [matchKey(w, lang)], rank: () => Infinity } : await candidates(w, lang);
    return lookUp(lang === "ceb" ? [...files].reverse() : files, keys, w, lang, { rank });
  };
  let found = await find(bare);
  let used = bare;
  if ((!found || !found.groups.length || found.parts) && !phrase) {
    for (const alt of respellings(files, bare, lang)) { const hit = await find(alt); if (hit && hit.groups.length && !hit.parts) { found = hit; used = alt; break; } }
  }
  const byPresent = () => presentsOf(files[0], matchKey(bare, lang)).map(([g, k]) => ({ entry: withMore(extra, files[0], k, g), key: k, line: `third-person masculine singular present of ${g[0]}`, file: files[0] }));
  if (!found || found.parts || !found.groups.length) return lang === "ar" && !phrase ? byPresent() : [];
  const key = found.key || matchKey(used, lang), mine = matchKey(used, lang);
  const file = files.find((d) => d && d.source === found.source) || files[0];
  const out = [], seen = new Set();
  const add = (plain, k, line) => {
    const had = withMore(extra, file, k, plain);
    // (a single Chinese character counted with a measure word is a noun: 書, 本)
    const entry = had[1] === "character" && had[4] && (had[4][1] || []).some((r) => r[0] === "classifier") ? [had[0], "noun", ...had.slice(2)] : had;
    // (a person's or a tense's form is of the verb, never of a noun spelled the same: come is not el comer)
    if (line && entry[1] !== "verb" && /person|gerund|participle of|infinitive|imperative|\bpast\b/.test(line)) return;
    if (line && entry[1] === "verb" && /^(feminine|masculine)?[ /]*(feminine )?(plural|singular)\b/.test(line)) return;
    const id = `${entry[0]}|${entry[1]}|${JSON.stringify(entry[4] || "")}|${k}`;
    if (seen.has(id) || !kindOf(entry[1])) return;
    seen.add(id);
    out.push({ entry, key: k, line, file });
  };
  const formRows = [...((file.forms || {})[mine] || []), ...(key !== mine ? (file.forms || {})[key] || [] : [])];
  // (the dictionary's own entries, as they are in the file: a lookup may have moved or cut their meanings)
  for (const g of found.groups) {
    const k = matchKey(String(g[0]), lang);
    const real = (((file.words || {})[k]) || []).find((x) => x[0] === g[0] && x[1] === g[1] && String(x[2] && x[2][0]) === String(g[2] && g[2][0])) || g;
    const r = formRows.find(([l]) => l === k);
    add(real, k, k === mine ? "" : r ? r[1] : "");
  }
  for (const [l, line] of formRows) for (const g of (file.words || {})[l] || []) if (g[1] !== "name") add(g, l, l === mine ? "" : line);
  if (lang === "ar" && !phrase && !out.some((x) => x.entry[4])) out.push(...byPresent()); // (يقول has an entry that says nothing: قال's facts)
  // An entry that is only a form's (habla "speech" keeps its own; comiendo "eating") gives way to the word it is a form of.
  return out;
}

/** The forms the files list for each of `keys`: Map(key -> [[form, line], ...]), in one pass over the list. */
export function linesOf(files, keys) {
  const out = new Map([...keys].map((k) => [k, []]));
  if (!out.size) return out;
  for (const data of files) {
    const forms = data && data.forms;
    if (!forms) continue;
    for (const form in forms) for (const r of forms[form]) { const list = out.get(r[0]); if (list) list.push([form, r[1]]); }
  }
  return out;
}

const spellingOnly = (line) => /alternative|misspelling|obsolete|archaic|dated|superseded|eye dialect|pronunciation spelling|initialism|abbreviation|rare/i.test(line || "");

/** Which entry the card is about: {pick} or {choices: [...]} (different words that fit equally), or {}. */
export function choose(list, card) {
  // (大 "big" is listed as short for 大學 too: a longer word is only meant when the card's meaning is that word's)
  list = list.filter((x) => !/^short for /.test(x.line || "") || fit(card.meaning, x.entry) > 0);
  const real = list.filter((x) => !spellingOnly(x.line));
  let all = real.length ? real : list;
  // Arabic written with its vowels is that very word (كِتَاب, not كُتَّاب); a dialect's twin gives way to the standard word,
  // unless the card says which dialect it is.
  const text = String(card.text || "").trim().normalize("NFC");
  if (/[\u064b-\u0652]/.test(text)) { const exact = all.filter((x) => String(x.entry[0]).normalize("NFC") === text); if (exact.length) all = exact; }
  const dialect = (x) => String(x.entry[3] || "").split("|")[2] || "";
  if (all.some((x) => / Arabic$/.test(dialect(x)))) {
    const said = all.filter((x) => dialect(x) && String(card.notes || "").includes(dialect(x)));
    const standard = all.filter((x) => !dialect(x));
    if (said.length) all = said; else if (standard.some((x) => !card.meaning || fit(card.meaning, x.entry) > 0)) all = standard;
  }
  if (!all.length) return {};
  const same = (a, b) => a.key === b.key && a.entry[0] === b.entry[0] && kindOf(a.entry[1]) === kindOf(b.entry[1]);
  // gut isn't das Gut: written small or with a capital, the card says which.
  const cased = text.replace(/^(der|die|das) (?=\p{Lu})/u, ""), low = (s) => String(s).toLowerCase();
  if (all.some((x) => x.entry[0] === cased)) all = all.filter((x) => x.entry[0] === cased || low(x.entry[0]) !== low(cased));
  // (a word that is only part of a longer entry, aire of "aire acondicionado", isn't that one)
  const short = all.filter((x) => String(x.entry[0]).split(/\s+/).length <= text.split(/\s+/).length);
  if (short.length) all = short;
  // "form, shape" isn't said of forma, "he forms": a verb's form has a meaning said as a verb's ("to form", "he forms", "came").
  const said = String(card.meaning || "").trim().toLowerCase(), asVerb = /^(to|i|you|he|she|it|we|they|let's|let|don't)\b/.test(said) || Object.hasOwn(PAST, said) || /^\w+ed$/.test(said);
  const lean = (x) => (said && x.line && x.entry[1] === "verb" && !asVerb ? -15 : 0) + (said && !x.line ? 4 : 0);
  const scored = all.map((x, i) => ({ ...x, i, score: fit(card.meaning, x.entry) + (x.entry[1] === "verb" && /^to \w/.test(String(card.meaning || "").trim()) ? 45 : 0) }))
    .map((x) => ({ ...x, score: x.score > 0 ? Math.max(1, x.score + lean(x)) : 0 })).sort((a, b) => b.score - a.score || a.i - b.i);
  const top = scored[0];
  // (one word that is a noun and an adjective, both meaning what the card says: the dictionary's first)
  const twin = (x) => top.score > 0 && x.key === top.key && x.entry[0] === top.entry[0];
  const rivals = scored.filter((x) => x.score >= top.score - (top.score >= 90 ? 0 : 2) && !same(x, top) && !twin(x));
  // Nothing of the card's meaning is in the dictionary (or it has none): sure only when there is one word it can be.
  if (!rivals.length) return { pick: top };
  const kinds = [];
  for (const x of [top, ...rivals]) if (!kinds.some((y) => same(x, y))) kinds.push(x);
  return { choices: kinds.slice(0, 6) };
}

// ---------------------------------------------------------------- the old automatic text

/**
 * Is `notes` text the app itself wrote for this word? Every piece must be, letter for letter, one the app writes (the
 * reading, the dictionary form, which form it is, the root, the kind of word, a meaning of the entry). Returns {n, x}
 * for the record (x: the pieces the facts don't say, a fuller meaning), or null: then they are the learner's own.
 */
export function autoNotes(card, list, lang) {
  const notes = String(card.notes || "");
  if (!notes.trim()) return null;
  const now = takeAutoNotes(notes);  // (written a moment ago by a lookup on this device)
  if (now !== null) return { n: fingerprint(notes), ...(now ? { x: now } : {}) };
  const facts = new Set(), meanings = new Set();
  for (const { entry, line } of list) {
    const [r = "", reading = "", dialect = ""] = String(entry[3] || "").split("|");
    const def = { provider: "dictionary", vocalized: "", lemma: entry[0], root: r, pos: entry[1], morphology: line, dialect_note: "" };
    for (const d of [def, { ...def, vocalized: reading }, { ...def, vocalized: entry[0] }]) {
      const at = vocabFromDefinition({ ...d, meaning: "" }, "\u0000", lang, { keep: false }).notes;
      for (const p of at.split(" · ")) facts.add(p);
    }
    if (line) facts.add(line);
    if (dialect) facts.add(dialect);
    for (const g of entry[2] || []) meanings.add(g);
  }
  const rest = [];
  // (a meaning may itself have " · " in it, never seen; then it isn't matched, and the notes stay as they are)
  for (const p of notes.split(" · ")) { if (facts.has(p)) continue; if (meanings.has(p)) { rest.push(p); continue; } return null; }
  return { n: fingerprint(notes), ...(rest.length ? { x: rest.join(" · ") } : {}) };
}

// ---------------------------------------------------------------- filling in

/** Can this card have grammar notes: a word (not a sentence) in a language of the table. */
export const fillable = (card) => !!card && !card.deleted && !!String(card.text || "").trim() && String(card.text).trim().split(/\s+/).length <= 4;

/**
 * The Wiktionary record for each card of one language: [{card, grammar?, choices?}], `grammar` the text to keep (what was
 * typed or asked before is kept in it). `null` when the language's dictionary isn't on this device. `pickOf(card)`: the
 * learner's answer to the choices, {w, p, meaning?}.
 */
export async function wikiNotes(cards, lang, { pickOf = null, pause = null, parts = null } = {}) {
  const app = parts || await appParts();
  const data = await app.files(lang);
  if (!data) return null;
  const extra = app.extra ? await app.extra(lang).catch(() => null) : null;
  let tables = null;
  if (lang === "de") { try { tables = await app.tables(lang); } catch { /* the file's own forms */ } }
  const table = (tables || []).find((x) => x instanceof LemmaTable) || null;
  const jobs = [];
  for (const card of cards) {
    if (pause && jobs.length && jobs.length % 50 === 0) await pause();
    let list = [];
    try { list = fillable(card) ? await entriesFor(data, card, lang, table, app.candidates, extra) : []; } catch (e) { console.warn("Grammar notes: a lookup failed", e); }
    const told = pickOf && pickOf(card);
    const chosen = told ? { pick: list.filter((x) => x.entry[0] === told.w && x.entry[1] === told.p)
      .map((x) => ({ ...x, at: (told.meaning && String((x.entry[2] || [])[0] || "").startsWith(told.meaning) ? 200 : 0) + fit(card.meaning, x.entry) })).sort((a, b) => b.at - a.at)[0] } : choose(list, card);
    jobs.push({ card, list, ...chosen });
  }
  const lines = linesOf(data, new Set(jobs.filter((j) => j.pick).flatMap((j) => [j.pick.key, ...(lang === "en" || lang === "ar" ? j.list.filter((x) => x.line).map((x) => x.key) : []), ...(/[aeí]rse$|irse$/.test(j.pick.key) && lang === "es" ? [j.pick.key.slice(0, -2)] : [])])));
  return jobs.map(({ card, list, pick, choices }) => {
    if (choices) return { card, choices: choices.map((x) => ({ w: x.entry[0], p: x.entry[1], meaning: String((x.entry[2] || [])[0] || "") })) };
    if (!pick) return { card };
    const at = matchKey(String(card.text), lang);
    let rec = facts(card, pick, at);
    // (had and was have an entry of their own with no facts: those of the verb they are a form of)
    if (!rec) { 
      const other = list.filter((x) => x.line && x.key !== pick.key && x.entry[1] === pick.entry[1]).map((x) => ({ ...x, at: fit(card.meaning, x.entry) })).sort((a, b) => b.at - a.at);
      if (other.length && (other.length === 1 || other[0].at > other[1].at)) rec = facts(card, other[0], at);
    }
    if (!rec) return { card };
    const old = autoNotes(card, list, lang);
    if (old) Object.assign(rec, old);
    return { card, grammar: storeNotes(refill(card.grammar, rec)) };
  });
  function facts(card, pick, at) {
    const own = lines.get(pick.key) || [], base = lang === "es" && /rse$/.test(pick.key) ? lines.get(pick.key.slice(0, -2)) || [] : [];
    return factsOf(lang, pick.entry, { lines: [...own, ...base], line: pick.line, card,
      plural: (f) => own.some(([x, l]) => x === matchKey(f, lang) && /\bplural\b/.test(l)) || at === matchKey(f, lang) && /\bplural\b/.test(pick.line) });
  }
}

/** Has the card no grammar facts yet? (Its own typed notes don't count: facts go beside them.) */
export const lacksNotes = (card) => fillable(card) && !notesOf(card);
