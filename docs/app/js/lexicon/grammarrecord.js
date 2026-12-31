// Grammar notes: what a card keeps of them (its `grammar`, a short JSON text; prototype "grammar_notes"). The facts are kept
// apart from the learner's own notes, and each one with who said it, so that what a person typed is never changed by the
// dictionary or the AI, and what the AI said can be marked as such. app/grammar_notes.py is the Python twin: the two must
// agree letter for letter (tests/js/grammarrecord.test.mjs and tests/test_grammar_notes.py read the same examples).
//
//   {"v":1, "w":"tener", "k":"verb", "p":"verb",      the dictionary form, the kind, the dictionary's word for the kind
//    "f":"past p3", "e":"have",                       what form the card's word is; one English verb for it
//    "t":{"present":"ten*g*o, t*ie*ne {p13}"},        from Wiktionary: *…* what is irregular, {code} or {~text} a short note
//    "a":{"preposition":"que + verb"},                from the AI
//    "y":{"plural":"las aguas"},                      typed by the learner ("" = taken off)
//    "d":1,                                           the AI was asked, and had nothing (more) to say
//    "n":"1a2b3c4d", "x":"…"}                         the old automatic text in `notes`: its fingerprint, and what of it still says something
//
// The old automatic text is never deleted: while `notes` is still exactly that text (its fingerprint), the card shows `x`
// instead of it, and an older version of the app goes on showing it as before.

import TABLE from "../grammarfields.js";

const KINDS = Object.keys(TABLE.kinds);
const FIELDS = new Set(Object.keys(TABLE.labels));
export const MAX_VALUE = 160;
const MAX_RECORD = 3000;

const text = (x, n) => (typeof x === "string" ? x.replace(/[\u0000-\u001f\u2028\u2029]+/g, " ").replace(/\s+/g, " ").trim().slice(0, n) : "");

/** The text's fingerprint (CRC-32 of its UTF-8, eight hex digits), the same in Python's zlib.crc32. */
export function fingerprint(s) {
  let c = 0xffffffff;
  for (const b of new TextEncoder().encode(String(s ?? ""))) {
    c ^= b;
    for (let i = 0; i < 8; i++) c = c & 1 ? (c >>> 1) ^ 0xedb88320 : c >>> 1;
  }
  return ((c ^ 0xffffffff) >>> 0).toString(16).padStart(8, "0");
}

function facts(raw, { empty = false } = {}) {
  const out = {};
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return out;
  for (const f of [...Object.keys(raw)].sort()) {
    if (!FIELDS.has(f) || typeof raw[f] !== "string") continue;
    const v = text(raw[f], MAX_VALUE);
    if (v || empty) out[f] = v;
  }
  return out;
}

/** A record as it may be kept (from JSON text or an object), or null when it is wrong or says nothing. */
export function cleanNotes(raw) {
  let r = raw;
  if (typeof r === "string") { if (!r.trim() || r.length > MAX_RECORD * 2) return null; try { r = JSON.parse(r); } catch { return null; } }
  if (!r || typeof r !== "object" || Array.isArray(r) || r.v !== 1) return null;
  const w = text(r.w, 100), k = KINDS.includes(r.k) ? r.k : "";
  if (!w || !k) return null;
  const out = { v: 1, w, k };
  for (const [key, n] of [["p", 24], ["f", 120], ["e", 40]]) { const v = text(r[key], n); if (v) out[key] = v; }
  const t = facts(r.t), a = facts(r.a), y = facts(r.y, { empty: true });
  if (Object.keys(t).length) out.t = t;
  if (Object.keys(a).length) out.a = a;
  if (Object.keys(y).length) out.y = y;
  if (r.d === 1) out.d = 1;
  if (typeof r.n === "string" && /^[0-9a-f]{8}$/.test(r.n)) { out.n = r.n; const x = text(r.x, 600); if (x) out.x = x; }
  return out;
}

/** The text a card keeps: "" for none. */
export function storeNotes(raw) {
  const r = cleanNotes(raw);
  if (!r) return "";
  const s = JSON.stringify(r);
  return s.length <= MAX_RECORD ? s : "";
}

/** Card `v`'s record, or null. */
export const notesOf = (v) => cleanNotes(v && v.grammar);

/** One fact and who said it: {text, by: "t" | "a" | "y"}, or null. The learner's own always wins; then the dictionary. */
export function factOf(rec, field) {
  if (!rec) return null;
  if (rec.y && field in rec.y) return rec.y[field] ? { text: rec.y[field], by: "y" } : null;
  for (const by of ["t", "a"]) if (rec[by] && rec[by][field]) return { text: rec[by][field], by };
  return null;
}

/** Does it say anything besides what kind of word it is? */
export const saysSomething = (rec) => !!rec && [...FIELDS].some((f) => factOf(rec, f));

/**
 * `next` (just filled in) put on the card in place of `had`: what the learner typed stays as it is, and for the same word
 * the AI's facts and that it was asked stay where the new record has none.
 */
export function refill(had, next) {
  const old = cleanNotes(had), rec = cleanNotes(next);
  if (!rec) return old;
  if (!old) return rec;
  const out = { ...rec };
  if (old.y) out.y = { ...(rec.y || {}), ...old.y };
  if (old.w === rec.w && old.k === rec.k) {
    if (old.a) out.a = { ...old.a, ...(rec.a || {}) };
    if (old.d) out.d = 1;
  }
  if (old.n && !rec.n) { out.n = old.n; if (old.x) out.x = old.x; }
  return cleanNotes(out);
}

/**
 * Two devices' records of one card, `newer` from the later change: the newer wins, but what a person typed on the other
 * device is kept where the newer has nothing typed for that fact. Returns the text to keep.
 */
export function mergeNotes(newer, older) {
  if (newer === undefined || newer === null) return typeof older === "string" ? older : "";
  const a = cleanNotes(newer), b = cleanNotes(older);
  if (!b || !b.y) return typeof newer === "string" && a ? newer : storeNotes(newer);
  if (!a) return storeNotes(b); // (never typed facts lost to an empty copy)
  const missing = Object.keys(b.y).filter((f) => !(a.y && f in a.y));
  if (!missing.length) return typeof newer === "string" ? newer : storeNotes(newer);
  return storeNotes({ ...a, y: { ...b.y, ...(a.y || {}) } });
}

/** The learner's own Grammar notes: all of `notes`, unless it is still the old automatic text (then what of it still says something). */
export function ownNotes(v) {
  const notes = String((v && v.notes) || "");
  const rec = notes && v.grammar ? notesOf(v) : null;
  return rec && rec.n && fingerprint(notes) === rec.n ? rec.x || "" : notes;
}

// ---------------------------------------------------------------- the words on the card

/** The table's rows for this kind of word: [[field, "must" | "more", source, why], ...]. */
export const rowsFor = (lang, kind) => ((TABLE.languages[lang] || {})[kind]) || [];
const put = (s, x) => String(s).replace("{0}", () => String(x));
const same = (s, x) => (x === undefined ? s : put(s, x));

const HEADS = { m: "Masculine noun", f: "Feminine noun", n: "Neuter noun", mf: "Masculine or feminine noun", c: "Common gender noun" };
const POS = { adv: "Adverb", prep: "Preposition", conj: "Conjunction", pron: "Pronoun", det: "Determiner", article: "Article", num: "Number",
  intj: "Exclamation", particle: "Particle", postp: "Postposition", phrase: "Phrase", contraction: "Contraction" };
/** The texts of the headings, for the translations (tools/i18n reads the code). */
export const HEAD_TEXTS = [...Object.values(HEADS), ...Object.values(POS), "Regular verb", "Irregular verb", "Verb", "Noun", "Adjective", "Other words", "Verb, form {0}"];

/** One code said in words: "past=tuv-" is "past changes: tuv-"; an unknown one is "". `tr(text, ...values)` translates. */
export function sayCode(code, tr = same) {
  const [id, ...rest] = String(code).split("=");
  const s = TABLE.codes[id];
  return s ? tr(s, ...(rest.length ? [rest.join("=")] : [])) : "";
}

/** {title, notes: [...]}: "Irregular verb", and what is irregular about it. What a person typed there is shown as it is. */
export function heading(rec, tr = same) {
  const type = factOf(rec, "type"), gender = factOf(rec, "gender");
  const codes = type && type.by !== "y" ? type.text.split(/\s(?=[a-z0-9_]+(?:=|\s|$))/) : [];
  const known = codes.filter((c) => TABLE.codes[c.split("=")[0]]);
  let title = "";
  if (rec.k === "verb") {
    const form = factOf(rec, "form");
    title = known[0] === "irr" ? tr("Irregular verb") : known[0] === "reg" ? tr("Regular verb") : form && /^[IVX]+$/.test(form.text) ? tr("Verb, form {0}", form.text) : tr("Verb");
  } else if (rec.k === "noun") title = tr((gender && HEADS[gender.text]) || "Noun");
  else if (rec.k === "adj") title = tr("Adjective");
  else title = tr(POS[rec.p] || TABLE.kinds.other);
  const notes = type && (type.by === "y" || !known.length) ? [type.text] : known.filter((c) => c !== "irr" && c !== "reg").map((c) => sayCode(c, tr));
  return { title, notes: notes.filter(Boolean), by: type ? type.by : gender ? gender.by : "t" };
}

/** What the card's word is a form of: "past of querer · él, ella, usted", or "". `lang` for its pronouns. */
export function formText(rec, lang, tr = same) {
  if (!rec || !rec.f) return "";
  if (rec.f.startsWith("raw:")) return rec.f.slice(4);
  const [what, person = ""] = rec.f.split(" ");
  const s = TABLE.forms[what];
  if (!s) return "";
  const who = ((TABLE.persons[lang] || {})[person]) || "";
  return tr(s, rec.w) + (who ? ` · ${who}` : "");
}

/**
 * A fact cut into pieces to draw: [{t: "text" | "irr" | "note", s}], and `who`, whose forms they are ("I; he, she").
 * A learner's own text has no signs in it: one piece, as typed.
 */
export function pieces(fact, tr = same) {
  if (!fact) return { list: [], who: "" };
  if (fact.by === "y") return { list: [{ t: "text", s: fact.text }], who: "" };
  let who = "";
  const list = [];
  for (const m of fact.text.matchAll(/\{([a-z0-9_]+)(?:=([^}]*))?\}|\{~([^}]*)\}|\*([^*]*)\*|([^{*]+|[{*])/g)) {
    if (m[3] !== undefined) { if (m[3]) list.push({ t: "note", s: m[3] }); continue; }
    if (m[1]) {
      if (/^(p\d+|tu)$/.test(m[1])) { who = sayCode(m[1], tr); continue; }
      const s = sayCode(m[2] === undefined ? m[1] : `${m[1]}=${m[2]}`, tr);
      if (s) list.push({ t: "note", s });
    } else if (m[4] !== undefined) { if (m[4]) list.push({ t: "irr", s: m[4] }); } else list.push({ t: "text", s: m[5] });
  }
  const last = list[list.length - 1];
  if (last && last.t === "text") last.s = last.s.trimEnd();
  return { list, who };
}

// The facts said in the heading, not as rows of their own.
export const IN_HEAD = new Set(["type", "gender", "form"]);

/** The rows of a card: {must: [{field, label, fact}], more: [...]}, in the table's order; a fact the table doesn't list for this kind comes last. */
export function cardRows(rec, lang, tr = same) {
  const out = { must: [], more: [] };
  if (!rec) return out;
  const table = rowsFor(lang, rec.k), listed = new Set(table.map((r) => r[0]));
  for (const [field, place] of table) {
    if (IN_HEAD.has(field)) continue;
    const fact = factOf(rec, field);
    if (fact) out[place === "must" ? "must" : "more"].push({ field, label: tr(TABLE.labels[field]), fact });
  }
  for (const field of Object.keys(TABLE.labels)) {
    if (listed.has(field) || IN_HEAD.has(field)) continue;
    const fact = factOf(rec, field);
    if (fact) out.more.push({ field, label: tr(TABLE.labels[field]), fact });
  }
  return out;
}

/** The record as the pieces of a line for the exports, in English: ["Irregular verb: …", "Present: tengo, tiene", ...]. */
export function exportPieces(v) {
  const rec = notesOf(v);
  if (!rec) return [];
  const lang = v.language || "", out = [];
  const flat = (s) => s.replace(/\s*[·•]\s*/g, ", ");
  const h = heading(rec);
  out.push(flat(h.notes.length ? `${h.title}: ${h.notes.join("; ")}` : h.title));
  const form = formText(rec, lang);
  if (form) out.push(flat(`Form: ${form}`));
  const { must, more } = cardRows(rec, lang);
  for (const { label, fact } of [...must, ...more]) {
    const { list } = pieces(fact), bare = list.every((p) => p.t === "note");
    const s = list.map((p) => (p.t === "note" && !bare ? `(${p.s})` : p.s)).join("");
    if (s) out.push(flat(`${label}: ${s}`));
  }
  return out;
}

/** The notes as a table's one column has them: the facts, then the learner's own. */
export const exportNotes = (v) => [...exportPieces(v), ...(ownNotes(v).trim() ? [ownNotes(v)] : [])].join(" · ");

/** Notes read back from an Anki card without the facts the card shows (they aren't the learner's own notes). */
export function withoutFacts(v, notes) {
  const facts = new Set(exportPieces(v));
  if (!facts.size) return notes;
  return String(notes || "").split(" · ").filter((p) => !facts.has(p.trim())).join(" · ");
}
