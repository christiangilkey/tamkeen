// Grammar notes: a card's facts from the installed Wiktionary file. Given the entry the card is about and the forms the
// file lists for it, `factsOf` makes the record grammarrecord.js describes. Spanish has rules of its own (grammares.js); the
// other languages are read through the one table (../grammarfields.js: its "pack:", "words:", "root" and "reading" sources)
// with the few rules below. What the file doesn't say is left out, never guessed. No screen or network code here.

import TABLE from "../grammarfields.js";
import ENGLISH_COMMON from "../wordlists/en.js";
import { edOf, ingOf } from "./formof.js";
import { matchKey } from "./meaningdata.js";
import { SPANISH_OTHER, regularForms, spanishAdjective, spanishNoun, spanishVerb } from "./grammares.js";
import { cleanNotes } from "./grammarrecord.js";

/** The dictionary's word for a kind of word, as the table's kind; "" for one with no grammar notes (a name, a letter). */
export function kindOf(pos) {
  if (pos === "verb") return "verb";
  if (pos === "noun" || pos === "counter" || pos === "classifier") return "noun";
  if (pos === "adj" || pos === "adj_noun") return "adj";
  return /^(adv|prep|conj|pron|det|article|num|intj|particle|postp|phrase|contraction)$/.test(pos || "") ? "other" : "";
}

// ---------------------------------------------------------------- what form the card's word is

const PERSON = [[/^first\/third-person singular|^first\/second\/third-person singular/, "p13"], [/^first-person singular/, "p1"],
  [/^second-person (?:masculine |feminine )?singular voseo/, "v"], [/^second-person (?:masculine |feminine )?singular/, "p2"],
  [/^third-person (?:masculine |feminine )?singular/, "p3"], [/^first-person plural/, "p4"], [/^second-person plural/, "p5"], [/^third-person plural/, "p6"]];
const TENSES = [[/future subjunctive/, "future_subjunctive"], [/(imperfect|past|preterite) subjunctive|subjunctive II\b/, "past_subjunctive"],
  [/indicative\/subjunctive|present\/preterite|indicative\/imperative/, ""], [/subjunctive/, "subjunctive"], [/conditional/, "conditional"],
  [/imperative/, "command"], [/past participle/, "participle"], [/gerund|present participle/, "gerund"], [/infinitive/, "infinitive"],
  [/imperfect/, "imperfect"], [/future/, "future"], [/preterite|past historic|\bpast\b/, "past"], [/\bpresent\b|non-past/, "present"],
  [/verbal noun/, "masdar"], [/feminine plural/, "feminine_plural"], [/^(all-case |nominative |nominative\/accusative\/genitive |masculine |masculine\/feminine |common )?plural/, "plural"],
  [/^feminine( singular)?$/, "feminine"], [/apocopic/, "short"], [/comparative|superlative|elative/, "compared"]];

/** The dictionary's line for a form ("third-person singular preterite indicative of querer") as the record keeps it: "past p3". */
export function formCode(line) {
  const s = String(line || "").replace(/^\S+: (?=\S)/, "").replace(/\s*[(“].*$/, "").trim();
  if (!s) return "";
  const head = s.replace(/ (?:form )?of .*$/, "").replace(/ combined with .*$/, "");
  const tense = TENSES.find(([re]) => re.test(head));
  if (tense && tense[1]) {
    const p = PERSON.find(([re]) => re.test(head));
    if (p || !/person/.test(head)) return p ? `${tense[1]} ${p[1]}` : tense[1];
  }
  return `raw:${s.slice(0, 110)}`;
}

// ---------------------------------------------------------------- in plain English

const RANK = new Map(ENGLISH_COMMON.map((w, i) => [String(w).toLowerCase(), i]));
/** The commonest single verb among the meanings ("to desire, to want" gives "want"), or "". */
export function englishVerb(...texts) {
  for (const text of texts) {
    const all = String(text || "").replace(/\([^)]*\)/g, "").split(/[;,]/)
      .map((p) => /^\s*to ((?:be )?[a-z]+(?: (?:up|down|out|in|on|off|away|back|to|for|able to|at|with|like))?)\s*$/i.exec(p)).filter(Boolean).map((m) => m[1].toLowerCase());
    if (all.length) return all.map((v, i) => [v, i === 0 ? -50 : 0, RANK.get(v.split(" ")[0]) ?? 5000]).sort((a, b) => a[1] + a[2] - b[1] - b[2])[0][0];
  }
  return "";
}
const PAST = Object.fromEntries(("arise arose|awake awoke|bear bore|beat beat|become became|begin began|bite bit|blow blew|break broke|choose chose|come came|do did|"
  + "draw drew|drink drank|drive drove|eat ate|fall fell|fly flew|forbid forbade|forget forgot|forgive forgave|freeze froze|give gave|go went|grow grew|"
  + "hide hid|know knew|lie lay|overcome overcame|ride rode|ring rang|rise rose|run ran|see saw|shake shook|show showed|shrink shrank|sing sang|sink sank|"
  + "speak spoke|spring sprang|steal stole|swear swore|swim swam|take took|tear tore|throw threw|undergo underwent|undertake undertook|wake woke|"
  + "wear wore|weave wove|withdraw withdrew|write wrote").split("|").map((p) => p.split(" ")));
const thirdOf = (v) => ({ be: "is", have: "has", do: "does", go: "goes" }[v] || (/[^aeiou]y$/.test(v) ? `${v.slice(0, -1)}ies` : /(s|x|z|ch|sh|o)$/.test(v) ? `${v}es` : `${v}s`));
const WHO = { p1: "I", p2: "you", v: "you", p3: "he or she", p13: "I, he or she", p4: "we", p5: "you all", p6: "they" };

/** The card's form in plain English: "he, she or you (usted) wanted"; "" when it can't be said surely. */
export function plainEnglish(rec, lang) {
  if (!rec || !rec.f || !rec.e || rec.f.startsWith("raw:")) return "";
  const [what, p = ""] = rec.f.split(" ");
  const [v, ...more] = rec.e.split(" ");
  const say = (x) => [x, ...more].join(" ");
  const who = lang === "es" && p === "p3" ? "he, she or you (usted)" : lang === "es" && p === "p6" ? "they or you (ustedes)" : WHO[p];
  const be = v === "be";
  if (what === "gerund") return say(ingOf(v));
  if (what === "participle") return say(be ? "been" : edOf(v));
  if (what === "command") return `${say(v)}!`;
  if (!who) return "";
  const past = be ? (/^(p1|p3|p13)$/.test(p) ? "was" : "were") : PAST[v] || edOf(v);
  if (what === "present") return `${who} ${say(be && p === "p1" ? "am" : p === "p3" ? thirdOf(v) : be ? "are" : v)}`;
  if (what === "past") return `${who} ${say(past)}`;
  if (what === "imperfect") return `${who} used to ${say(v)}`;
  if (what === "future") return `${who} will ${say(v)}`;
  if (what === "conditional") return `${who} would ${say(v)}`;
  if (what === "subjunctive") return `… that ${who} may ${say(v)}`;
  if (what === "past_subjunctive") return `… if ${who} ${say(be ? "were" : past)}`;
  return "";
}

// ---------------------------------------------------------------- the other languages

const accentsOff = (s) => String(s || "").normalize("NFD").replace(/[\u0300\u0301]/g, "").normalize("NFC");
const noted = (r) => r[1] + (r[2] ? ` {~${r[2].split("/")[0].trim()}}` : "");
const GENDER = [[/masculine or feminine|feminine or masculine/, "mf"], [/^masculine/, "m"], [/^feminine/, "f"], [/^neuter/, "n"], [/^common/, "c"]];
const genderOf = (words) => { for (const w of words) for (const [re, g] of GENDER) if (re.test(w)) return g; return ""; };

/** The facts the table says are in the file as they are: rows with a label, grammar words, the root. */
function fromTable(lang, kind, entry) {
  const [shown, , , extra, info] = entry;
  const words = (info && info[0]) || [], rows = ((info && info[1]) || []).filter((r) => r && r[1] && r[1] !== "-" && !/\bproscribed\b/.test(r[0]));
  const [root = "", reading = ""] = String(extra || "").split("|");
  const out = {};
  for (const [field, , source] of (TABLE.languages[lang] || {})[kind] || []) {
    const at = source.indexOf(":"), how = at < 0 ? source : source.slice(0, at), wanted = at < 0 ? [] : source.slice(at + 1).split("|");
    if (how === "pack") {
      for (const label of wanted) {
        const hits = rows.filter((r) => r[0] === label && r[1] !== shown).slice(0, 2);
        if (hits.length) { out[field] = hits.map(noted).join(", "); break; }
      }
    } else if (how === "words") {
      const hit = words.find((w) => wanted.includes(w));
      if (hit) out[field] = hit;
    } else if (how === "root" && root) out[field] = root;
    else if (how === "word") out[field] = shown + (reading ? ` {~${reading}}` : "");
    else if (how === "reading" && reading) out[field] = reading;
  }
  // (a noun with a feminine of its own, médico and médica, is the masculine; dentista, dentiste is said of both)
  const both = { it: /^\p{L}+(ista|cida)$/u, pt: /^\p{L}+(ista|ante|ente|cida)$/u, ca: /^\p{L}+(ista|cida)$/u, fr: /^\p{L}+(iste|cide)$/u }[lang];
  const g = kind !== "noun" ? "" : genderOf(words) || (["es", "fr", "it", "pt", "ca", "de"].includes(lang) && rows.some((r) => r[0] === "feminine") ? "m" : both && both.test(shown) ? "mf" : "");
  delete out.gender;
  if (g) out.gender = g;
  return { out, words, rows, root, reading };
}
const row = (rows, label) => { const r = rows.find(([l]) => l === label); return r ? r[1] : ""; };
/** The form the file lists with a line that matches. */
const formBy = (lines, re) => { const hits = [...new Set(lines.filter(([, l]) => re.test(l)).map(([f]) => f))]; return hits.length === 1 ? hits[0] : ""; };

/** Up to two forms the file lists with a line that matches, as they are shown: "plurals, plurals". */
const listed = (lines, re, n = 2) => [...new Set(lines.filter(([, l]) => re.test(l)).map(([f]) => f))].slice(0, n);
/** A plural the entry itself doesn't give, from the file's list of forms ("maisons: plural of maison"). */
const pluralFrom = (out, lines, shown = "") => {
  // (the entry names only an unusual one: Catalan home, hòmens; the ordinary one, homes, first)
  if (out.plural && shown && !out.plural.includes(`${shown}s`) && lines.some(([f, l]) => f === `${shown}s` && /^plural of /.test(l))) out.plural = `${shown}s, ${out.plural.split(", ")[0]}`;
  if (!out.plural) { const p = listed(lines, /^plural of /, 2); if (p.length === 1) out.plural = p[0]; }
};
/** The same for an adjective: its feminine, and "grands, grandes". */
function agreeing(out, lines, rows = []) {
  const f = listed(lines, /^feminine singular of |^feminine of /, 2), mp = listed(lines, /^masculine plural of /, 2), fp = listed(lines, /^feminine plural of /, 2);
  const both = listed(lines, /^(masculine and feminine |masculine\/feminine )?plural of /, 2);
  if (!out.feminine && f.length === 1) out.feminine = f[0];
  const m = row(rows, "masculine plural") || (mp.length === 1 ? mp[0] : ""), g = row(rows, "feminine plural") || (fp.length === 1 ? fp[0] : "");
  if (m && g) out.plurals = `${m}, ${g}`; else if (!out.plurals && both.length === 1 && !m && !g) out.plurals = both[0];
}

// Romance verbs: only "regular" when every form the file gives is the regular one, by the endings below, spelling aside.
const ROMANCE = {
  fr: { er: { present: "e", participle: "é", subjunctive: "e", future: "erai" }, ir: { present: "is", participle: "i", subjunctive: "isse", future: "irai" }, re: { present: "s", participle: "u", subjunctive: "e", future: "rai" } },
  it: { are: { present: "o", participle: "ato", subjunctive: "i", past: "ai", future: "erò" }, ere: { present: "o", participle: "uto", subjunctive: "a", past: "ei", future: "erò" }, ire: { present: "o", participle: "ito", subjunctive: "a", past: "ii", future: "irò" } },
  pt: { ar: { present: "o", participle: "ado", subjunctive: "e", past: "ei" }, er: { present: "o", participle: "ido", subjunctive: "a", past: "i" }, ir: { present: "o", participle: "ido", subjunctive: "a", past: "i" } },
  ca: { ar: { present: "o", participle: "at", subjunctive: "i", past: "i" }, re: { present: "o", participle: "ut", subjunctive: "i", past: "i" }, er: { present: "o", participle: "ut", subjunctive: "i", past: "i" }, ir: { present: "eixo", participle: "it", subjunctive: "eixi", past: "i" } },
};
const heard = (s, lang) => {
  let x = accentsOff(s).toLowerCase();
  if (lang === "fr") return x.replace(/ç/g, "s").replace(/c(?=[eiy])/g, "s").replace(/ge(?=[ao])/g, "j").replace(/g(?=[eiy])/g, "j").replace(/y(?=e|s|r|$)/g, "i").replace(/é|è|ê/g, "e").replace(/ell|el/g, "el").replace(/ett|et/g, "et");
  if (lang === "it") return x.replace(/ch(?=[ei])/g, "k").replace(/gh(?=[ei])/g, "G").replace(/c(?=[ei])/g, "C").replace(/g(?=[ei])/g, "J").replace(/([CJ])i(?=[aou])/g, "$1").replace(/c/g, "k").replace(/g/g, "G").replace(/ii/g, "i").replace(/([CJ])ie/g, "$1e");
  x = x.replace(/qu(?=[ei])/g, "k").replace(/gu(?=[ei])/g, "G").replace(/ç/g, "s").replace(/c(?=[ei])/g, "s").replace(/g(?=[ei])/g, "j").replace(/tj/g, "tg").replace(/c/g, "k").replace(/g/g, "G");
  return lang === "ca" ? x.replace(/ï/g, "i").replace(/jj/g, "j") : x;
};
function romanceType(lang, inf, slots) {
  const plainInf = accentsOff(inf).toLowerCase();
  const cls = Object.keys(ROMANCE[lang]).find((c) => plainInf.endsWith(c));
  if (!cls || !slots.present || !slots.participle || !slots.subjunctive) return "";
  const e = ROMANCE[lang][cls], theme = { fr: { er: "e", ir: "i", re: "" }, it: { are: "a", ere: "e", ire: "i" }, pt: { ar: "a", er: "e", ir: "i" }, ca: { ar: "a", re: "", er: "e", ir: "i" } }[lang][cls];
  const stem = plainInf.slice(0, -cls.length);
  // (the stem as it sounds before the infinitive's own vowel, so that a change of spelling is no difference)
  const full = heard(stem + (theme || "e"), lang), base = full.slice(0, -1);
  const differs = [];
  let isc = 0;
  for (const [slot, end] of Object.entries(e)) {
    if (!slots[slot]) continue;
    const real = heard(slots[slot], lang);
    const ends = [end];
    if (lang === "it" && cls === "ere" && slot === "past") ends.push("etti");
    const ok = ends.some((x) => real === base + accentsOff(x).toLowerCase() || real === heard(stem + x, lang));
    if (ok) continue;
    if (lang === "it" && cls === "ire" && real === `${base}isk${end}`) { isc++; continue; }
    if (lang === "ca" && cls === "ir" && slots[slot] && real === base + end.replace(/^eix/, "")) { differs.push(slot); continue; }
    differs.push(slot);
  }
  if (differs.length) return "irr";
  return isc ? "reg isc" : lang === "ca" && cls === "ir" ? "reg eix" : "reg";
}
const DE_ART = { m: "der", f: "die", n: "das" };
const isUml = (w) => /^(haben|sein)$/.test(w);

const hangul = (ch) => { const n = ch.charCodeAt(0) - 0xac00; return n >= 0 && n < 11172 ? { l: Math.floor(n / 588), v: Math.floor((n % 588) / 28), t: n % 28 } : null; };
const syl = ({ l, v, t }) => String.fromCharCode(0xac00 + l * 588 + v * 28 + t);
const withFinal = (s, t) => { const last = hangul(s.slice(-1)); return last && last.t === 0 ? s.slice(0, -1) + syl({ ...last, t }) : ""; };
const JA_A = { う: "わ", く: "か", ぐ: "が", す: "さ", つ: "た", ぬ: "な", ぶ: "ば", む: "ま", る: "ら" };

const RULES = {
  ar: {
    // (كِبَار is what people say; كُبَرَاء after it)
    adj({ out, rows }) { const all = [...rows.filter((r) => r[0] === "common plural"), ...rows.filter((r) => r[0] === "masculine plural")]; if (all.length) out.plural = all.slice(0, 2).map(noted).join(", "); },
    verb({ out, root, shown, rows }) {
      const does = rows.find((r) => r[0] === "active participle"), done = rows.find((r) => r[0] === "passive participle");
      if (does || done) out.agent = [does, done].filter(Boolean).map(noted).join(", ");
      if (!/^[IVX]+$/.test(String(out.form || "").replace(/^form /, ""))) delete out.form; else out.form = out.form.replace(/^form /, "");
      if (!out.present && !out.form && !/^لَيْسَ$/.test(shown.normalize("NFC"))) delete out.past; // (a word like لي, no verb)
      const r = arabicRoot(root).split(" ").filter(Boolean), f = out.form || "I";
      if (r.length === 3) {
        const weak = (c) => /[ويا]/.test(c), t = [];
        // (in the forms with a doubled or long middle, II, III, V, VI, a weak middle letter is a full one: تَكَوَّنَ)
        const loose = /^(I|IV|VII|VIII|X)$/.test(f);
        if (r[1] === r[2] && loose) t.push("doubled");
        if (weak(r[0]) && /^(I|VIII)$/.test(f)) t.push("weak_first");
        // (قوي: a middle و is a full letter when the last one is weak)
        if (loose && weak(r[1]) && !weak(r[2]) && r[1] !== r[2]) t.push("hollow");
        if (weak(r[2])) t.push("weak_last");
        if (t.length) out.type = t.join(" ");
      }
    },
  },
  de: {
    verb({ out, words, shown, card }) {
      const strong = words.some((w) => /strong|irregular|preterite-present/.test(w));
      delete out.type;
      if (strong) out.type = "irr"; else if (words.includes("weak")) out.type = out.past && !/te( |$)/.test(out.past) ? "irr" : "reg";
      else if (out.past && out.participle) out.type = new RegExp(`^${shown.replace(/e?n$/, "")}e?te( |$)`).test(out.past) && /t$/.test(out.participle.split(",")[0]) ? "reg" : "irr";
      if (out.type === "reg" && /^(bringen|denken|kennen|nennen|rennen|brennen|senden|wenden|wissen)$|^(ver|be|er|an|mit|nach|aus|ge|ab|ein)(bringen|denken|kennen|nennen|brennen|wenden|senden)$/.test(shown)) out.type = "irr";
      const third = out.third_person && out.third_person.split(",")[0], split = third && /^(\S+) (\S+)$/.exec(third);
      if (split && shown.startsWith(split[2])) out.separable = `${split[1]} … ${split[2]}`;
      if (third) out.third_person = `er ${third}`;
      if (out.past) out.past = `er ${out.past.split(",")[0]}`;
      if (/^(haben|sein)$/.test(shown)) out.auxiliary = shown;
      const aux = (out.auxiliary || "").split(/,\s*/).filter(isUml);
      if (out.participle && aux.length) { out.participle = `${aux.map((a) => (a === "sein" ? "ist" : "hat")).join(" / ")} ${out.participle.split(",")[0]}`; delete out.auxiliary; }
      if (out.past_subjunctive) out.past_subjunctive = `er ${out.past_subjunctive.split(",")[0]}`;
      // (a card with sich, sich freuen: er freut sich, hat sich gefreut)
      if (/^sich\s/i.test(String(card.text || "").trim())) {
        for (const x of ["third_person", "past", "past_subjunctive"]) if (out[x]) out[x] = out[x].replace(/^(er \S+)/, "$1 sich");
        if (out.participle) out.participle = /^(hat|ist)/.test(out.participle) ? out.participle.replace(/^(hat|ist)( \/ (hat|ist))?/, "hat sich") : out.participle;
      }
    },
    noun({ out, words, shown }) {
      delete out.article; delete out.exception;
      if (!out.gender && words.includes("plural")) { out.article = `die ${shown}`; out.exception = "{plural_only}"; delete out.genitive; }
      if (DE_ART[out.gender]) out.article = `${DE_ART[out.gender]} ${shown}`;
      if (out.plural) out.plural = out.plural.split(", ").map((p) => `die ${p}`).join(", ");
      if (out.genitive && out.gender !== "f") out.genitive = `des ${out.genitive.split(", ")[0]}`; else delete out.genitive; // (die Frau, der Frau: never changes)
      if (out.gender === "m" && words.includes("weak")) out.exception = "{weak_n}";
    },
    adj({ out, rows }) { const b = row(rows, "superlative"); if (out.compare) out.compare = out.compare.split(", ")[0] + (b ? `, ${b}` : ""); },
  },
  fr: {
    verb({ out, lines, shown, rows, card }) {
      // (a card with se or s', se souvenir: je me souviens, je me suis souvenu)
      const self = /^(se\s|s['’])/i.test(String(card.text || "").trim());
      const p1 = row(rows, "present (je)") || formBy(lines, /^first(\/(second|third))?-person singular present indicative/), part = row(rows, "past participle") || formBy(lines, /^past participle/);
      const nous = row(rows, "present (nous)") || formBy(lines, /^first-person plural present indicative/), fut = row(rows, "future (je)") || formBy(lines, /^first-person singular future/);
      const sub = row(rows, "present subjunctive (je)");
      const vowel = (x) => /^[aeiouyhéèêâîœ]/i.test(x) && !/^(h[ae][iï]|hu[rm]l|hais)/.test(x);
      const type = romanceType("fr", shown, { present: p1, participle: part, subjunctive: sub, future: fut });
      if (type) out.type = type;
      const base = shown.replace(/(er|ir|re|oir)$/, "");
      const je = (x) => (self ? `je ${vowel(x) ? "m'" : "me "}${x}` : `${vowel(x) ? "j'" : "je "}${x}`);
      if (p1) out.present = `${je(p1)}${nous && !nous.startsWith(p1.replace(/[est]+$/, "")) ? `, nous ${self ? "nous " : ""}${nous}` : ""}`;
      delete out.auxiliary;
      const aux = row(rows, "auxiliary");
      if (part) out.participle = self ? `je me suis ${part}` : aux && !/^s('|e )/.test(shown) ? `${aux === "être" ? "je suis" : "j'ai"} ${part}` : part; else delete out.participle;
      if (sub) out.subjunctive = `que ${je(sub)}`;
      if (fut && type === "irr" && accentsOff(fut) !== `${accentsOff(shown).replace(/e$/, "")}ai`) out.future = je(fut); else delete out.future;
      if (base === shown) delete out.type;
    },
    noun({ out, shown, rows, lines }) {
      delete out.article;
      pluralFrom(out, lines);
      if (!out.plural && out.gender && /[sxz]$/.test(shown)) out.plural = shown; // (le temps, les temps)
      if (out.gender) out.article = out.gender === "mf" ? `un ${shown}, une ${shown}` : `${out.gender === "f" ? "une" : "un"} ${shown}`;
      if (out.plural) out.plural = `des ${out.plural.split(", ")[0]}`;
      partner(out, rows, "un", "une");
    },
    adj({ out, words, shown, lines, rows }) {
      const known = { bon: "meilleur, le meilleur", mauvais: "pire, le pire" }[shown];
      if (out.compare) { if (known) out.compare = known; else delete out.compare; }
      agreeing(out, lines, rows);
      if (out.plurals && !/, /.test(out.plurals) && out.feminine && out.feminine !== shown) out.plurals += `, ${out.feminine}s`;
      if (!out.feminine && words.includes("masculine or feminine")) out.feminine = `${shown} {same}`;
    },
  },
  it: {
    verb({ out, shown }) {
      // (the headword line marks where the stress falls, àndo, which Italian doesn't write: only a final accent stays)
      for (const k of Object.keys(out)) if (k !== "type") out[k] = out[k].split(", ").map(italian).join(", ");
      const type = romanceType("it", shown, { present: out.present, participle: out.participle, subjunctive: out.subjunctive, past: (out.past || "").split(",")[0], future: "" });
      if (type) out.type = type;
      const aux = (out.auxiliary || "").split(", ").filter((a) => /^(avere|essere)$/.test(a));
      if (out.participle && aux.length) { out.participle = `${[...new Set(aux)].map((a) => (a === "essere" ? "sono" : "ho")).join(" / ")} ${out.participle.split(", ")[0]}`; delete out.auxiliary; }
      if (out.present) out.present = `${out.present.split(", ")[0]} {p1}`;
      if (out.subjunctive) out.subjunctive = `che io ${out.subjunctive.split(", ")[0]}`;
      if (out.past) out.past = `${out.past.split(", ")[0]} {p1}`;
      if (type !== "irr") delete out.future;
    },
    noun({ out, shown, rows, lines }) {
      const fp = row(rows, "feminine plural"), g = out.gender;
      delete out.article;
      if (!fp) pluralFrom(out, lines);
      const plural = (out.plural || "").split(", ")[0] || "";
      if (g && g !== "mf") out.article = italianArticle(g, shown);
      if (plural) out.plural = `${g === "f" ? "le " : g === "m" ? `${/^(lo |l')/.test(out.article) ? "gli" : "i"} ` : ""}${plural}`;
      else if (fp && g === "m") out.plural = `le ${fp}`;
      partner(out, rows, (w) => italianArticle("m", w), (w) => italianArticle("f", w));
    },
    adj({ out, rows, words, shown, lines }) {
      const f = row(rows, "feminine"), mp = row(rows, "masculine plural") || row(rows, "plural"), fp = row(rows, "feminine plural");
      if (!f && words.includes("masculine or feminine")) out.feminine = `${shown} {same}`;
      if (mp) out.plurals = fp ? `${mp}, ${fp}` : mp;
      agreeing(out, lines, rows);
      if (!out.feminine && /e$/.test(shown) && out.plurals === shown.replace(/e$/, "i")) out.feminine = `${shown} {same}`;
      const own = { bello: ["bel, bell', bei, begli", "belli, belle"], quello: ["quel, quell', quei, quegli", "quelli, quelle"], buono: ["buon, buon'", ""], grande: ["gran", ""], santo: ["san, sant'", ""] }[shown];
      if (own) { out.short = own[0]; if (own[1]) out.plurals = own[1]; }
    },
  },
  pt: {
    verb({ out, shown, lines }) {
      const type = romanceType("pt", shown, { present: out.present, participle: (out.participle || "").split(",")[0], subjunctive: out.subjunctive, past: out.past });
      if (type) out.type = type;
      const p3 = formBy(lines, /^third-person singular preterite/), ger = formBy(lines, /^gerund/), fs = formBy(lines, /^first\/third-person singular future subjunctive/);
      const alike = !p3 && !!out.past && lines.some(([f, l]) => f === out.past && /^first\/third-person singular preterite/.test(l)); // (eu disse, ele disse)
      if (out.present) out.present += " {p1}";
      if (out.past) out.past = p3 ? `${out.past}, ${p3} {p13}` : `${out.past} ${alike ? "{p13}" : "{p1}"}`;
      if (out.subjunctive) out.subjunctive = `que eu ${out.subjunctive}`;
      if (ger) out.gerund = ger; else delete out.gerund;
      if (fs) out.future_subjunctive = `quando eu ${fs}`; else delete out.future_subjunctive;
    },
    noun({ out, shown, rows, lines }) { pluralFrom(out, lines); article(out, shown, "o", "a", "os", "as"); partner(out, rows, "o", "a"); },
    adj({ out, words, shown, rows, lines }) {
      agreeing(out, lines, rows);
      if (!out.feminine && words.includes("masculine or feminine")) out.feminine = `${shown} {same}`;
      if (out.compare && !/^(melhor|pior|maior|menor)/.test(out.compare)) delete out.compare;
    },
  },
  ca: {
    verb({ out, shown, lines }) {
      const type = romanceType("ca", shown, { present: out.present, participle: out.participle, subjunctive: out.subjunctive, past: out.past });
      if (type) out.type = type;
      const ger = formBy(lines, /^gerund/);
      if (ger) out.gerund = ger; else delete out.gerund;
      if (out.present) out.present += " {p1}";
      if (out.subjunctive) out.subjunctive = `que jo ${out.subjunctive}`;
      if (out.past) out.past += " {p1}";
    },
    noun({ out, shown, rows, lines }) {
      pluralFrom(out, lines, shown);
      article(out, shown, "el", "la", "els", "les", (a, w) => (/^h?[aeiouàèéíòóú]/i.test(w) && !(a === "la" && /^h?[iu]/i.test(w)) ? "l'" : ""));
      partner(out, rows, "", "");
    },
    adj({ out, words, shown, rows, lines }) {
      if (!row(rows, "masculine plural") && row(rows, "feminine plural")) delete out.plurals;
      agreeing(out, lines, rows);
      if (!out.feminine && words.includes("masculine or feminine")) out.feminine = `${shown} {same}`;
    },
  },
  en: {
    verb({ out, lines, shown, rows }) {
      if (shown === "be") { Object.assign(out, { type: "irr", present: "I am, he is, they are", past: "was, were", participle: "been" }); return; }
      const both = formBy(lines, /^simple past and past participle/);
      if (MODAL.test(shown)) { // (could, never "canned")
        for (const x of ["past", "participle", "type", "third_person"]) delete out[x];
        const was = { can: "could", will: "would", may: "might", shall: "should" }[shown];
        if (was) Object.assign(out, { type: "irr", past: was });
        return;
      }
      const own = lines.filter(([, l]) => /^simple past and past participle/.test(l)).map(([f]) => f), plainOne = own.find((f) => plainPast(shown).includes(f)); // (worked before wrought)
      const past = row(rows, "past") || formBy(lines, /^simple past\b(?! and)/) || both || plainOne, part = row(rows, "past participle") || formBy(lines, /^past participle\b/) || both || plainOne || (row(rows, "past") && row(rows, "past"));
      if (past) out.past = past; if (part && past && !MODAL.test(shown)) out.participle = part; else delete out.participle;
      if (past && part) out.type = past === part && plainPast(shown).includes(past) ? "reg" : "irr";
      const s = formBy(lines, /^third-person singular simple present/);
      if (s && s !== `${shown}s`) out.third_person = s; else delete out.third_person;
    },
    noun({ out, lines }) { if (!out.plural) { const p = listed(lines, /^plural of /, 2); if (p.length === 1) out.plural = p[0]; } },
    adj({ out, rows }) { const b = row(rows, "superlative"); if (/ /.test(out.compare || "")) delete out.compare; if (out.compare) out.compare = [out.compare.split(", ")[0], b.split(", ")[0]].filter(Boolean).join(", "); },
  },
  ru: {
    verb({ out, words, rows, lines, entry }) {
      const pf = words.some((w) => /^perfective/.test(w)), ipf = words.some((w) => /^imperfective/.test(w));
      delete out.aspect; delete out.aspect_partner;
      if (pf !== ipf) out.aspect = pf ? "{done_once}" : "{going}";
      const pair = rows.filter(([l]) => l === (pf ? "imperfective" : "perfective")).map((r) => r[1]).slice(0, 2);
      if (pair.length && pf !== ipf) out.aspect_partner = pair.join(", ");
      const i = formBy(lines, /^first-person singular (present|future)/), you = formBy(lines, /^second-person singular (present|future)/), cmd = formBy(lines, /^second-person singular imperative/);
      // (a verb done once has no present: its я and ты forms are the future)
      delete out.present;
      if (i && you) out[pf && !ipf ? "future" : "present"] = `я ${i}, ты ${you}`;
      const m = formBy(lines, /^masculine singular past/), f = formBy(lines, /^feminine singular past/);
      if (m && f && f !== `${m}а`) out.past = `${m}, ${f}`; else delete out.past;
      if (cmd && !/^(мо́?чь|сто́?ить)$/.test(entry[0])) out.command = cmd; else delete out.command;
    },
    noun({ out }) { delete out.animate; },
    adj({ out, rows, lines }) {
      const c = row(rows, "comparative").replace(/\([^)]*\)/g, "").trim();
      if (c && !/^of /.test(c)) out.compare = c; else delete out.compare;
      const m = formBy(lines, /^short masculine singular/), f = formBy(lines, /^short feminine singular/);
      if (m && f) out.short_form = `${m}, ${f}`; else delete out.short_form;
      delete out.feminine;
    },
  },
  ja: {
    verb({ out, words, rows, shown, reading }) {
      // (the file gives some forms in kana only, のみ for 飲む: written with the word's own kanji, as learners meet them)
      const kana = (/[ぁ-ん]+$/.exec(shown) || [""])[0], kanji = shown.slice(0, shown.length - kana.length), said = kana && reading.endsWith(kana) ? reading.slice(0, -kana.length) : "";
      const written = (x) => (kanji && said && x.startsWith(said) ? kanji + x.slice(said.length) : kanji && /^[ぁ-ん]+$/.test(x) ? "" : x);
      const stem = written(row(rows, "stem")), past = written(row(rows, "past")), w = shown;
      for (const k of ["group", "te", "polite", "negative", "transitive"]) delete out[k];
      const irr = /(する|来る|くる)$/.test(w);
      const two = !irr && stem && w.endsWith("る") && stem === w.slice(0, -1), one = !irr && stem && !two;
      if (irr) out.type = "irr"; else if (two) out.group = "{g2}"; else if (one) out.group = "{g1}";
      if (/[ただ]$/.test(past)) out.te = past.replace(/た$/, "て").replace(/だ$/, "で");
      if (stem) out.polite = `${stem}ます`;
      if (irr) out.negative = w.replace(/する$/, "しない").replace(/来る$/, "来ない").replace(/くる$/, "こない");
      else if (two) out.negative = `${stem}ない`;
      else if (one && JA_A[w.slice(-1)]) out.negative = w === "ある" ? "ない" : `${w.slice(0, -1)}${JA_A[w.slice(-1)]}ない`;
      const tr = words.some((x) => /^transitive/.test(x)), intr = words.some((x) => /^intransitive/.test(x));
      if (tr !== intr) out.transitive = tr ? "{with_obj=を}" : "{no_obj=が}";
    },
    adj({ out, rows, words, shown }) {
      const i = /い$/.test(shown) && !!row(rows, "adverbial").endsWith("く"), na = /な$/.test(row(rows, "adnominal")) || words.includes("na-adjective");
      delete out.type;
      if (i) {
        out.type = "i_adj";
        const s = /^(いい|良い)$/.test(shown) ? "よ" : shown.slice(0, -1);
        out.past = `${s}かった`; out.negative = `${s}くない`;
      } else if (na) { out.type = "na_adj"; }
    },
  },
  ko: {
    verb: koreanVerb, adj: koreanVerb,
    noun({ out, extra }) { delete out.hanja; const h = String(extra || "").split("|").find((x) => /\p{Script=Han}/u.test(x)); if (h) out.hanja = h; },
  },
  fa: {
    verb({ out, shown }) {
      delete out.past_stem; delete out.present;
      if (!/[دت]ن$/.test(shown) || / /.test(shown)) { delete out.present_stem; return; }
      out.past_stem = shown.replace(/ن$/, "");
      // "I do": می + the present stem + م; a stem that ends in a vowel (گو gu, آ) gets a ی first.
      const [, stem = "", said = ""] = /^(\S+?)(?: \{~([^}]*)\})?(?:,|$)/.exec(out.present_stem || "") || [], bare = stem.replace(/[\u064b-\u0652]/g, "");
      const own = { "داشتن": "دارم", "بودن": "هستم", "هستن": "هستم", "خواستن": "می‌خواهم" }[shown];
      if (own) out.present = own;
      else if (bare && (said || !/و$/.test(bare))) out.present = `می‌${bare}${/[uūoōâā]$/.test(said) || /[اآ]$/.test(bare) ? "ی" : ""}م`;
    },
    noun({ out }) { if (out.plural) out.plural = out.plural.split(", ")[0]; },
    adj({ out, rows }) { const c = rows.filter(([l]) => l === "comparative").pop(), s = rows.filter(([l]) => l === "superlative").pop(); if (c) out.compare = [c, s].filter(Boolean).map((r) => noted([r[0], r[1], (r[2] || "").split("/").pop()])).join(", "); },
  },
  hi: {
    verb({ out, lines, shown }) { if (shown === "जाना") { out.past = "गया, गई"; out.present = "जाता, जाती"; return; } const m = formBy(lines, /^perfective direct masculine singular/), f = formBy(lines, /^perfective feminine singular/); if (m) out.past = f ? `${m}, ${f}` : m; const hm = formBy(lines, /^habitual direct masculine singular/), hf = formBy(lines, /^habitual feminine singular/); if (hm && hf) out.present = `${hm}, ${hf}`; },
    noun({ out, lines, shown }) { const p = formBy(lines, /^direct plural/) || (out.gender === "m" && !/[ाआ]$/.test(shown) && lines.some(([, l]) => /^oblique plural/.test(l)) ? `${shown} {same}` : ""), o = formBy(lines, /^oblique singular/), op = formBy(lines, /^oblique plural/); if (p) out.plural = p; else delete out.plural; if (op) out.oblique = `${o || (formBy(lines, /^direct plural/) && out.gender === "m" && /ा$/.test(shown) ? p : shown)}, ${op}`; else delete out.oblique; },
    adj({ out, lines, shown }) { const f = formBy(lines, /^direct feminine singular/), p = formBy(lines, /^direct masculine plural/); if (f && p) out.agrees = `${shown}, ${p}, ${f}`; },
  },
  tl: {
    verb({ out, shown, words, rows }) {
      const f = words.find((w) => / focus$/.test(w));
      if (f) out.focus = `{focus_${f.split(" ")[0]}}`; else delete out.focus;
      if (out.affix) out.affix = out.affix.replace(/^affix /, "");
      if (!out.done && out.doing && /^[^aeiou]?um/.test(shown)) out.done = shown; // (kumain is the dictionary form and "ate")
      const other = rows.filter(([l]) => / focus$/.test(l) && l !== f && l !== "locative focus").slice(0, 2);
      if (other.length) out.other_focus = other.map((r) => `${r[1]} {focus_${r[0].split(" ")[0]}}`).join(", "); else delete out.other_focus;
    },
    noun({ out }) { delete out.root; },
    // (maganda + ng, malalim + na: magandang babae, mataas na bahay)
    adj({ out, shown }) { if (/^\p{L}+$/u.test(shown)) out.linking = /n$/i.test(shown) ? `${shown}g` : /[aeiouáàâéèêíìîóòôúùû]$/i.test(shown) ? `${shown}ng` : `${shown} na`; },
  },
  ceb: {
    verb({ out, rows, words }) {
      const actor = rows.filter(([l]) => l === "actor focus").map((r) => r[1]), object = rows.filter(([l]) => l === "object focus").map((r) => r[1]);
      if (actor.length) out.will = actor[0]; else delete out.will;
      if (actor[1]) out.done = actor[1];
      if (object.length) out.other_focus = object.join(", ");
      delete out.type; void words;
    },
    // (Wolff marks the stress, dakò; nobody writes it)
    adj({ out, shown }) { out.linking = `${accentsOff(shown)} nga`; },
  },
  th: {},
  la: {
    verb({ out, shown, rows, words }) {
      const p = ["present infinitive", "perfect active", "supine"].map((l) => row(rows, l)).filter(Boolean);
      if (p.length) out.parts = [shown, ...p].join(", "); else delete out.parts;
      const c = words.find((w) => / conjugation$/.test(w)); if (c) out.conjugation = ORDINAL[c.replace(/ conjugation$/, "")] || ""; if (!out.conjugation) delete out.conjugation;
      if (c === "irregular conjugation") { out.type = "irr"; delete out.conjugation; } else delete out.type;
      const d = words.find((w) => /^(semi-)?deponent$|^impersonal$/.test(w)); if (d) out.type = d;
    },
    noun({ out, shown, rows }) { const g = row(rows, "genitive"); if (g) out.genitive = `${shown}, ${g}`; out.declension = ORDINAL[(out.declension || "").replace(/ declension$/, "")] || ""; if (!out.declension) delete out.declension; },
    adj({ out, rows }) { const b = row(rows, "superlative"); if (out.compare) out.compare = [out.compare.split(", ")[0], b].filter(Boolean).join(", "); },
  },
  zh: {
    verb({ out, words, shown, card }) {
      const w = String(card.text || "").trim();
      if (words.includes("verb-object") && [...shown].length === 2) out.splits = [...(/^\p{Script=Han}{2}$/u.test(w) ? w : shown)].join(" … ");
    },
    // (個／个: as the card is written)
    noun({ out, line, card, shown }) { if (out.measure && String(card.text || "").trim() !== shown && line === "") out.measure = out.measure.replace(/(\S+?)／(\S+?)(?=,|$)/g, "$2"); },
  },
};
const ORDINAL = { first: "1", second: "2", third: "3", fourth: "4", fifth: "5" };
const MODAL = /^(can|will|may|must|shall|might|could|would|should)$/;
/** An Arabic root as three or four letters with spaces between, or "" (the file has a few that aren't one). */
function arabicRoot(s) {
  const l = [...String(s || "").replace(/[\s\u064b-\u0652]+/g, "")];
  return (l.length === 3 || l.length === 4) && l.every((c) => /[\u0621-\u064a]/.test(c)) ? l.join(" ") : "";
}
/** Hindi forms in the file's list have lost their dots (लडके for लड़के): put back from the word itself. */
function dotted(form, word) {
  const w = [...String(word).normalize("NFD")], out = [];
  let i = 0;
  for (const ch of String(form).normalize("NFD")) {
    if (i >= 0 && w[i] === ch) { out.push(ch); i++; if (w[i] === "\u093c") { out.push(w[i]); i++; } } else { out.push(ch); i = -1; }
  }
  return out.join("").normalize("NFC");
}

function koreanVerb({ out, shown, rows, entry }) {
  // (to be, and not to be: their polite forms are their own)
  const be = { "이다": ["이에요 / 예요", "이었어요 / 였어요", "인"], "아니다": ["아니에요", "아니었어요", "아닌"] }[shown];
  const inf = row(rows, "infinitive"), seq = row(rows, "sequential"), adj = entry[1] === "adj";
  for (const k of ["type", "polite", "past", "before_noun", "linking"]) delete out[k];
  if (be) { Object.assign(out, { type: "irr", polite: be[0], past: be[1], before_noun: be[2] }); return; }
  if (!inf || !shown.endsWith("다")) return;
  const stem = shown.slice(0, -1), end = hangul(stem.slice(-1)), last = hangul(inf.slice(-1));
  if (!end || !last) return;
  const irr = /하$/.test(stem) || (end.t ? !inf.startsWith(stem) : /르$/.test(stem) && /[라러]$/.test(inf) && hangul(inf.slice(-2, -1)) && hangul(inf.slice(-2, -1)).t === 8);
  out.type = irr ? `irr changes=${inf}` : end.v === 18 && end.t === 0 ? `reg changes=${inf}` : "reg"; // (크다: 커)
  out.polite = `${inf}요`;
  const past = withFinal(inf, 20);
  if (past) out.past = `${past}어요`;
  if (adj) {
    if (/(있|없)$/.test(stem)) out.before_noun = `${stem}는`;
    else { const f = seq && seq.endsWith("니") ? withFinal(seq.slice(0, -1), 4) : ""; if (f) out.before_noun = f; }
  } else out.before_noun = `${end.t === 8 ? stem.slice(0, -1) + syl({ ...end, t: 0 }) : stem}는`;
}
const plainPast = (w) => [edPlain(w), `${w}${w.slice(-1)}ed`];
const edPlain = (w) => (/e$/.test(w) ? `${w}d` : /[^aeiou]y$/.test(w) ? `${w.slice(0, -1)}ied` : `${w}ed`);
const italian = (w) => (/^(hò|sò|stò|dò|fò|vò|sù)$/.test(w) ? accentsOff(w) : w.replace(/^(.+)(.)$/u, (_, a, b) => accentsOff(a) + b.normalize("NFC")).replace(/^(.)$/u, "$1")); // (io ho, io so)
const italianArticle = (g, w) => (/^h?[aeiou]/i.test(accentsOff(w)) ? `l'${w}` : g === "f" ? `la ${w}` : /^(s[^aeiou]|z|gn|ps|pn|x|y)/i.test(w) ? `lo ${w}` : `il ${w}`);
function article(out, w, m, f, ms, fs, elide = () => "") {
  delete out.article;
  const g = out.gender;
  const one = (a) => (elide(a, w) ? `${elide(a, w)}${w}` : `${a} ${w}`);
  if (g === "m") out.article = one(m); else if (g === "f") out.article = one(f); else if (g === "mf") out.article = `${one(m)}, ${one(f)}`;
  if (out.plural) out.plural = `${g === "m" ? `${ms} ` : g === "f" ? `${fs} ` : ""}${out.plural.split(", ")[0]}`;
}
function partner(out, rows, m, f) {
  delete out.partner;
  const g = out.gender, other = g === "m" ? row(rows, "feminine") : g === "f" ? row(rows, "masculine") : "";
  if (!other) return;
  const a = g === "m" ? f : m;
  out.partner = typeof a === "function" ? a(other) : a ? `${a} ${other}` : other;
}

// ---------------------------------------------------------------- the record

/**
 * The record for a card. `entry` the dictionary's [word, part of speech, meanings, "root|reading|dialect", [words, rows]],
 * `lines` the forms the file lists for it [[form, line], ...], `line` the one for the card's own word when it is a form,
 * `card` {text, meaning}. null when the kind has no grammar notes or nothing is known.
 */
export function factsOf(lang, entry, { lines = [], line = "", card = {}, plural = () => false } = {}) {
  const k = kindOf(entry[1]);
  if (!k || !TABLE.languages[lang]) return null;
  const info = Array.isArray(entry[4]) ? entry[4] : [[], []];
  const words = info[0] || [], rows = info[1] || [];
  let shown = String(entry[0] || "").replace(/\s+[IVX]+$/, "");
  const said = String(card.text || "").trim().toLowerCase();
  let t = {}, w = shown, f = line ? formCode(line) : "";
  if (lang === "es") {
    if (k === "verb") {
      const own = /[aeiíé]rse$/.test(shown), se = own || (/r?se$/.test(said) && /combined with se\b/.test(line)) || (/te$/.test(said) && /^second-person singular imperative.* combined with te\b/.test(line));
      const inf = own ? shown.slice(0, -2) : shown;
      const bare = rows.map(([l, x]) => [l, String(x).replace(/^(me|se|que me) /, "")]);
      const clean = lines.map(([x, l]) => [x, l.replace(/^only used in .*?, /, "")]);
      t = spanishVerb(inf, bare, clean, { se });
      if (se && !own) w = `${inf}se`;
      if (said === w.toLowerCase()) f = "";
      // (habla: "inflection of hablar" in the file; it is he or she speaks, when that is the regular form)
      const reg = regularForms(inf);
      if (/^raw:inflection/.test(f)) f = reg && (said === reg.p3) ? "present p3" : "form";
      if (/^raw:first-person plural present\/preterite/.test(f)) f = "present_past p4";
      if (/^raw:/.test(f) && /combined with/.test(f)) f = "infinitive";
    } else if (k === "noun") t = spanishNoun(shown, words, rows, plural);
    else if (k === "adj") t = spanishAdjective(shown, words, rows, (x) => { const l = lines.find(([y]) => y === x); return l ? l[1] : ""; });
    else t = { ...(SPANISH_OTHER[shown.toLowerCase()] || {}) };
  } else {
    const got = fromTable(lang, k, entry);
    // (a Japanese word the file writes in kana, のむ: as the card writes it, 飲む)
    const kana = lang === "ja" && /^[ぁ-んー]+$/.test(shown) && /^(\p{Script=Han}+)([ぁ-ん]+)$/u.exec(String(card.text || "").trim());
    if (kana && shown.endsWith(kana[2]) && shown.length > kana[2].length) { got.reading = shown; shown = w = String(card.text).trim(); }
    const rule = (RULES[lang] || {})[k];
    const forms = lang === "hi" ? lines.map(([x, l]) => [dotted(x, shown), l]) : lines;
    if (rule) rule({ ...got, lines: forms, line, shown, entry, extra: entry[3], card });
    t = got.out;
    if (lang === "ar") {
      let r = arabicRoot(got.root);
      // (قَالَ has ق ي ل in the file, but يَقُولُ says ق و ل: the present shows a weak middle letter)
      const now = k === "verb" && /^I?$/.test(t.form || "") && /^\S (\S) \S$/.exec(r) && /^ي\u064e?\S\S?([وي])\u0652?\S/.exec(String(t.present || "").normalize("NFC"));
      if (now && /[وي]/.test(r[2]) && now[1] !== r[2]) r = r.slice(0, 2) + now[1] + r.slice(3); if (r) t.root = r; else delete t.root;
    }
    const with_ = ["fr", "it", "ar"].includes(lang) && k === "verb" ? got.rows.filter((r) => r[0] === "preposition").map((r) => `${shown} ${r[1]}`) : [];
    if (with_.length) t.preposition = with_.join(", ");
    // (Wiktionary's own mark for an old or rare form: челове́ки^*)
    for (const x of Object.keys(t)) t[x] = t[x].replace(/\^\*?/g, "");
  }
  if (matchKey(said, lang) === matchKey(w, lang) && !/^(plural|feminine)/.test(f)) f = "";
  const e = k === "verb" ? (String(card.meaning || "").trim() ? englishVerb(card.meaning) : englishVerb(...(entry[2] || []).slice(0, 2))) : ""; // (a card that says "I eat" already needs no more)
  // A verb, a noun or an adjective nothing is known of isn't filled in: the AI may be asked, or the learner writes.
  if (k !== "other" && !f && !Object.keys(t).length) return null;
  return cleanNotes({ v: 1, w, k, p: entry[1], ...(f ? { f } : {}), ...(f && e ? { e } : {}), t });
}
