// Grammar notes for Spanish: the facts of a verb, a noun or an adjective, from the forms the installed Wiktionary file
// lists (grammarfacts.js calls these; the table of fields is ../grammarfields.js). Whether a verb is regular is worked
// out, not looked up in a list: its regular forms are built from the infinitive and compared, by sound, with the real
// ones, so that busqué (only spelled differently) counts as regular and tengo doesn't. A form the file lacks is left out,
// and a verb whose main forms are missing says nothing about being regular. No screen or network code here.
//
// What a value may hold besides text: *x* round the letters that differ from the regular form, {code} for a short note
// in the learner's language (grammarfields.js "codes").

const plain = (s) => String(s || "").normalize("NFD").replace(/[\u0300\u0301]/g, "").normalize("NFC"); // (ñ and ü stay)
const VOWEL = /[aeiouáéíóúü]/;

/** How a word sounds, one sign per sound, in Spain's Spanish: what tells a spelling change from a real one. */
export function sound(w) {
  return String(w || "").toLowerCase().replace(/qu(?=[eiéí])/g, "k").replace(/gu(?=[eiéí])/g, "G").replace(/gü/g, "Gw")
    .replace(/gu(?=[aoáó])/g, "Gw").replace(/c(?=[eiéí])/g, "Z").replace(/ch/g, "C").replace(/c/g, "k").replace(/z/g, "Z")
    .replace(/g(?=[eiéí])/g, "j").replace(/g/g, "G").replace(/ll/g, "L");
}
/** The other way round: the usual spelling of those sounds. */
function spell(s, soft = "j") {
  return s.replace(/k(?=[eiéí])/g, "qu").replace(/k/g, "c").replace(/Gw(?=[eiéí])/g, "gü").replace(/Gw/g, "gu")
    .replace(/G(?=[eiéí])/g, "gu").replace(/G/g, "g").replace(/Z(?=[eiéí])/g, "c").replace(/Z/g, "z").replace(/C/g, "ch")
    .replace(/L/g, "ll").replace(/j(?=[eiéí])/g, soft);
}

const ENDINGS = {
  ar: { p1: "o", p3: "a", past1: "é", past3: "ó", sub: "e", part: "ado", ger: "ando", imp: "aba", cmd: "a", psub: "ara" },
  er: { p1: "o", p3: "e", past1: "í", past3: "ió", sub: "a", part: "ido", ger: "iendo", imp: "ía", cmd: "e", psub: "iera" },
  ir: { p1: "o", p3: "e", past1: "í", past3: "ió", sub: "a", part: "ido", ger: "iendo", imp: "ía", cmd: "e", psub: "iera" },
};

/** The regular forms of an infinitive, as they would be spelled: {p1, p3, past1, ...}; null for no infinitive. */
export function regularForms(inf) {
  const m = /^(.*)([aeií])r$/.exec(String(inf || "").toLowerCase());
  if (!m) return null;
  const cls = `${m[2] === "í" ? "i" : m[2]}r`, e = ENDINGS[cls];
  const stem = sound(m[1] + (m[2] === "í" ? "i" : m[2])).slice(0, -1);
  const soft = /g[eiéí]r$/.test(plain(inf)) ? "g" : "j";
  const out = {};
  for (const [k, end] of Object.entries(e)) {
    let s = stem + end;
    // i between vowels is written y (leyó, cayendo); it goes after ñ and ll (bulló, tañendo): spelling, not grammar.
    if (/^i[eó]/.test(end)) {
      if (VOWEL.test(stem.slice(-1)) || /[^G]u$/.test(stem)) s = `${stem}y${end.slice(1)}`;
      else if (/[ñL]$/.test(stem)) s = stem + end.slice(1);
    }
    out[k] = spell(s, soft);
  }
  out.fut = `${plain(inf)}é`;
  out.stem = stem;
  out.cls = cls;
  return out;
}

const same = (a, b) => plain(sound(a)) === plain(sound(b));

/** `actual` with *…* round the part that isn't in the `regular` form. */
export function marked(actual, regular) {
  if (!actual || !regular || actual === regular) return actual || "";
  const a = [...actual], r = [...regular], pa = [...plain(actual)], pr = [...plain(regular)];
  let i = 0, j = 0;
  while (i < a.length && i < r.length && pa[i] === pr[i]) i++;
  while (j < a.length - i && j < r.length - i && pa[a.length - 1 - j] === pr[r.length - 1 - j]) j++;
  if (i + j >= a.length) return actual; // (something is only missing: poniré, pondré always adds)
  return `${a.slice(0, i).join("")}*${a.slice(i, a.length - j).join("")}*${a.slice(a.length - j).join("")}`;
}
/** With the whole of a change in the marks: t*ie*ne, j*ue*go, cono*zc*o. */
const whole = (m) => m.replace(/\*([iu])\*e/, "*$1e*").replace(/([iu])\*e\*/, "*$1e*").replace(/z\*c\*/, "*zc*");
/** The same for a past with a stem of its own: tuve, tuvo: t*uv*e, not t*uve*. */
function markedPast(actual, regular) {
  const m = marked(actual, regular);
  return m.replace(/^(.*)\*(.*[^aeiouáéíóú*])([eo])\*$/, "$1*$2*$3");
}

// Which of the file's lines tell each form.
const LINES = {
  p1: /^(first-person singular present indicative|first-person singular present$)/,
  p3: /^third-person singular present indicative|^third-person singular present$/,
  p2: /^second-person singular present indicative/,
  past1: /^first-person singular preterite/, past3: /^third-person singular preterite/,
  sub: /^first\/third-person singular present subjunctive|^(first|third)-person singular present subjunctive/,
  part: /^(masculine singular )?past participle/, ger: /^gerund/,
  fut: /^first-person singular future indicative/, fut3: /^third-person singular future indicative/,
  imp: /^(first\/third|first|third)-person singular imperfect indicative/,
  cmd: /^second-person singular imperative/, psub: /^(first\/third|first|third)-person singular imperfect subjunctive/,
};
const ROWS = { p1: "first-person singular present", p3: "third-person singular present", past1: "first-person singular preterite",
  past3: "third-person singular preterite", sub: "present subjunctive (yo)", part: "past participle", psub: "imperfect subjunctive (yo)" };

/** The verb's real forms: from the entry's own rows first, then the file's list of forms ([[form, line], ...]). */
function realForms(inf, rows, lines, reg) {
  const out = {};
  for (const [slot, label] of Object.entries(ROWS)) {
    const r = rows.find(([l, f]) => l === label && f && f !== "-");
    if (r) out[slot] = r[1];
  }
  const never = new Set(rows.filter(([, f]) => f === "-").map(([l]) => l));
  for (const [slot, re] of Object.entries(LINES)) {
    if (out[slot] || (ROWS[slot] && never.has(ROWS[slot]))) continue;
    const hits = [...new Set(lines.filter(([, l]) => re.test(l) && !/combined with|voseo|there is/.test(l)).map(([f]) => f))];
    if (inf === "errar" && hits.some((f) => /^y/.test(f))) out[slot] = hits.find((f) => /^y/.test(f)); // (yerro in Spain and the Academy's model; erro is also said)
    else if (hits.length === 1) out[slot] = hits[0];
    else if (hits.length > 1) {
      // Two verbs of one spelling, or two forms that both exist: the regular one if it is there, else nothing sure.
      const ok = (slot === "p3" && out.p1 && hits.find((f) => sound(f).slice(0, -1) === sound(out.p1).slice(0, -1))) // (acuesto: acuesta, not the other acostar's acosta)
        || hits.find((f) => reg && f === reg[slot]) || (inf === "ir" && slot === "p3" && hits.find((f) => f === "va")); // (the file also has old imos)
      if (ok) out[slot] = ok;
    }
    // (habla is only "inflection of hablar" in the file: taken when it is exactly the regular form)
    if (!out[slot] && reg && reg[slot] && lines.some(([f, l]) => f === reg[slot] && /^inflection\b/.test(l))) out[slot] = reg[slot];
  }
  // (acuesta, too, is only an "inflection": taken when it is yo's own form with the regular ending)
  if (!out.p3 && out.p1 && reg && /o$/.test(out.p1)) {
    const p3 = spell(sound(out.p1).slice(0, -1) + ENDINGS[reg.cls].p3, /g[ei]r$/.test(plain(inf)) ? "g" : "j");
    if (lines.some(([f, l]) => f === p3 && /^inflection\b/.test(l))) out.p3 = p3;
  }
  return out;
}

const lastVowel = (stem) => { const m = /^(.*?)([aeiou])([^aeiou]*)$/.exec(plain(stem)); return m && { before: m[1], v: m[2], after: m[3] }; };
const CHANGES = { e: [["ie", "ie"], ["i", "i"]], o: [["ue", "ue"]], u: [["ue", "uue"]], i: [["ie", "iie"]] };

/** Which stem change turns the regular `reg` stem into the real present: "ie", "ue", "i", "uue", "iie" or "". */
function stemChange(r, real) {
  const lv = lastVowel(r.stem);
  if (!lv || (!real.p3 && !real.p1)) return "";
  if (!real.p3) { // (acuesto alone says it too)
    const hit = (CHANGES[lv.v] || []).find(([to]) => plain(sound(real.p1)) === plain(sound(spell(`${lv.before}${to}${lv.after}o`))));
    return hit ? hit[1] : "";
  }
  const end = r.cls === "ar" ? "a" : "e";
  for (const [to, code] of CHANGES[lv.v] || []) {
    const s = `${lv.before}${to}${lv.after}`;
    const all = [s, s.replace(/^ie/, "ye"), s.replace(/^ue/, "hue"), s.replace(/Gue/, "Gwe")];
    if (all.some((x) => plain(sound(real.p3)) === plain(sound(spell(x + end))) || plain(sound(real.p3)) === plain(x + end))) return code;
  }
  // (tiene, viene: the change shows only here; reír, ríe)
  if (/^(re|fre|sonre|sofre)$/.test(plain(r.stem)) && /r[ií]e$/.test(real.p3)) return "i";
  return "";
}

const TWO_PARTICIPLES = /(imprimir|freir|proveer)$/;
const PERSONS = { both: "p13", first: "p1", third: "p3" };
const joined = (list) => list.filter(Boolean).join(", ");

/**
 * A verb's facts: {type, present, past, subjunctive, participle, gerund, future?, imperfect?, command?, past_subjunctive?}.
 * `rows` the entry's forms [[label, form], ...], `lines` every form the file lists for it [[form, line], ...];
 * `se`: the card has it with -se on (sentirse), so its forms are said with me and se.
 */
export function spanishVerb(inf, rows = [], lines = [], { se = false } = {}) {
  const r = regularForms(inf);
  if (!r) return {};
  const real = realForms(inf, rows, lines, r);
  // Two participles, both said: only the three verbs of today's Spanish that have two (the Academy's grammar: imprimir,
  // freír, proveer and what is made from them; the file also lists old ones, pago for pagado).
  const parts = !TWO_PARTICIPLES.test(plain(inf)) ? [] : [...new Set(lines.filter(([f, l]) => /^(masculine singular )?past participle/.test(l) && /o$/.test(f)).map(([f]) => f))]
    .filter((f) => f !== real.part);
  const part2 = real.part && parts.length === 1 && !same(parts[0], r.part) ? parts[0] : "";
  const out = {};
  const irr = [], small = [];
  // Rain and snow: the entry gives only the he/it forms (llueve), though the list of forms has a made-up lluevo.
  if (!rows.some(([l]) => l === ROWS.p1) && rows.some(([l]) => l === ROWS.p3)) for (const k of ["p1", "past1", "cmd"]) delete real[k];
  const main = real.p1 && real.past1 && real.sub && real.part;
  const only3 = !real.p1 && real.p3 && real.past3;
  const change = stemChange(r, real);
  // The present: yo.
  if (real.p1 && !same(real.p1, r.p1)) {
    const p = plain(real.p1);
    const stemmed = change && (!real.p3 || plain(sound(real.p1)) === plain(sound(real.p3)).slice(0, -1) + "o");
    if (stemmed) { /* the stem change says it */ }
    else if (/zco$/.test(p) && !/zco$/.test(r.p1)) irr.push("zco");
    else if (/go$/.test(p) && !/Go$/.test(sound(r.p1))) irr.push("go");
    else if (/oy$/.test(p)) irr.push("oy");
    else if (/uyo$/.test(p)) irr.push("y");
    else irr.push(`yo=${real.p1}`);
  }
  if (inf === "oír" || /[a-z]oír$/.test(inf)) irr.push("y"); // (oigo, but oye)
  if (change) irr.push(change);
  if (real.p1 && !irr.length && real.p1 !== r.p1 && plain(real.p1).length > 3) {
    // Same letters, the accent on another one: envío, continúo. Not called irregular.
    if (plain(real.p1) === plain(r.p1)) small.push(`accent=${real.p1}`);
  }
  // Only spelled differently somewhere (busqué, venzo): said, and still regular.
  const spelled = ["past1", "p1", "past3"].map((k) => {
    const kept = inf.slice(0, -2);
    return real[k] && same(real[k], r[k]) && plain(real[k]) !== plain(kept + ENDINGS[r.cls][k]) ? real[k] : "";
  }).find(Boolean);

  // The past.
  const strong = real.past1 && !same(real.past1, r.past1);
  if (strong) {
    const m = /^(.*)e$/.exec(real.past1);
    if (m && /o$/.test(real.past3 || "")) irr.push(`past=${m[1]}-`);
    else irr.push(`past=${[real.past1, real.past3].filter(Boolean).join("/")}`);
  } else if (real.past3 && !same(real.past3, r.past3)) irr.push(`past3=${real.past3}`);
  // The rest, each only when it isn't what the others lead one to expect.
  if (real.sub && real.p1) {
    const e = r.cls === "ar" ? "e" : "a";
    const from = /oy$/.test(real.p1) ? spell(r.stem + e) : `${real.p1.replace(/o$/, "")}${e}`;
    if (!same(real.sub, from) && !same(real.sub, spell(sound(`${real.p1}`).replace(/o$/, "") + e))) irr.push(`subj=${real.sub}`);
  }
  if (real.part && !same(real.part, r.part)) irr.push(`part=${real.part}`);
  else if (part2) irr.push(`part=${part2}`);
  const fut = real.fut || "";
  if (fut && plain(fut) !== plain(r.fut)) irr.push(`fut=${fut.replace(/é$/, "")}-`);
  const imp = real.imp && !same(real.imp, r.imp) ? real.imp : "";
  if (imp) irr.push(`imp=${imp}`);
  const cmd = inf !== "haber" && real.cmd && real.p3 && !same(real.cmd, real.p3) ? real.cmd : "";
  if (cmd) irr.push(`cmd=${cmd}`);

  if (main || only3) {
    out.type = [irr.length ? "irr" : "reg", ...irr, ...(irr.length ? [] : small), ...(!irr.length && !small.length && spelled ? [`spell=${spelled}`] : []),
      ...(only3 ? ["only3"] : [])].join(" ");
  }

  const me = (x, p) => (x && se ? `${p} ${x}` : x);
  const two = (a, b, code) => (a || b ? `${joined([a, b])} {${a && b ? PERSONS.both : a ? PERSONS.first : PERSONS.third}}`.trim() : "") || code || "";
  const showP3 = change || !real.p1 || /oy$/.test(real.p1) || (real.p3 && !same(real.p3, r.p3));
  out.present = two(me(whole(marked(real.p1, r.p1)), "me"), showP3 ? me(whole(marked(real.p3, r.p3)), "se") : "");
  out.past = two(me(markedPast(real.past1, r.past1), "me"), me(markedPast(real.past3, r.past3), "se"));
  if (real.sub) out.subjunctive = `que ${me(whole(marked(real.sub, r.sub)), "me")} {p13}`;
  else if (only3) {
    const sub3 = lines.find(([, l]) => LINES.sub.test(l));
    if (sub3) out.subjunctive = `que ${whole(marked(sub3[0], r.sub))} {p3}`;
  }
  if (real.part) out.participle = joined([marked(real.part, r.part), part2 && marked(part2, r.part)]);
  if (se) {
    const g = lines.find(([f, l]) => /^gerund\b/.test(l) && /ndose$/.test(f));
    if (g) out.gerund = g[0];
  } else if (real.ger) out.gerund = marked(real.ger, r.ger);
  if (fut && plain(fut) !== plain(r.fut)) out.future = `${me(marked(fut, r.fut), "me")} {p1}`;
  if (imp) out.imperfect = `${me(marked(imp, r.imp), "me")} {p13}`;
  if (cmd) out.command = `${cmd} {tu}`;
  if (real.psub) out.past_subjunctive = `que ${me(real.psub, "me")} {p13}`;
  if (inf === "haber" && lines.some(([f]) => f === "hay")) out.present = out.present.replace(/ (\{p\d+\})$/, "; hay {there_is} $1");
  for (const k of Object.keys(out)) if (!out[k]) delete out[k];
  return out;
}

// ---------------------------------------------------------------- nouns

/** Is the word said with its first sound stressed and an a: el agua, el hacha, el alma? (never the letters' names) */
export function stressedA(w) {
  const s = String(w || "").toLowerCase().normalize("NFC");
  if (!/^h?[aá]/.test(s) || /^(a|hache|árabe|ácrata)$/.test(s)) return false;
  if (/^h?á/.test(s)) return true;
  if (/[áéíóú]/.test(s)) return false;
  // syllables: a run of vowels is one, but two strong ones (a, e, o) are two
  const vowels = s.replace(/^h/, "").replace(/qu(?=[ei])|gu(?=[ei])/g, "k").match(/[aeo]|[iu]+(?=[aeo])|[iuü]+/g) || [];
  const strong = [];
  let run = "";
  for (const g of s.replace(/^h/, "").replace(/qu(?=[ei])|gu(?=[ei])/g, "k").matchAll(/[aeiouü]+/g)) {
    run = g[0];
    const n = (run.match(/[aeo]/g) || []).length;
    for (let i = 0; i < Math.max(1, n); i++) strong.push(1);
  }
  const n = strong.length;
  if (!vowels.length) return false;
  if (n === 1) return true;
  return n === 2 && /[aeiouns]$/.test(s);
}

export function spanishPlural(w) {
  const s = String(w || "").normalize("NFC");
  if (/[aeiouáéó]$/.test(s)) return `${s}s`;
  if (/z$/.test(s)) return `${s.slice(0, -1)}ces`;
  if (/[áéíóú][sx]$/.test(s) && (s.match(/[aeiouáéíóú]+/g) || []).length > 1) return `${plain(s)}es`;
  if (/[sx]$/.test(s)) return (s.match(/[aeiouáéíóú]+/g) || []).length > 1 ? s : `${s}es`; // (la crisis, las crisis)
  if (/[áéíóú][nl]$/.test(s)) return `${plain(s)}es`;
  return `${s}es`;
}

// People whose word is one for men and women, el and la (the file leaves the gender of these out): -ista, -nte, -cida, -ota
// and the ones the Academy names ("sustantivos comunes en cuanto al género").
const EITHER = /^(\p{L}+(ista|ante|ente|iente|cida|crata|ópata)|atleta|colega|testigo|detective|idiota|patriota|compatriota|poeta|guía|soldado|sargento|piloto|rehén|pirata|nazi|cómplice|joven|juez|camarada|espía|astronauta|líder|portavoz|mártir|militar|rebelde|gimnasta|chófer|chofer|canciller|policía|imbécil|bebé|fan|menor|adolescente|homicida)$/u;
/** A noun's facts: {gender, article, plural, exception?, partner?}. `isPlural(form)`: the file has it as this word's plural. */
export function spanishNoun(w, words = [], rows = [], isPlural = () => false) {
  const out = {};
  const said = words.join(" ");
  const only = /^(masculine|feminine) plural$/.test(said);
  const both = /masculine or feminine|feminine or masculine/.test(said);
  const she = rows.some(([l]) => l === "feminine");
  const g = both ? "mf" : /^masculine/.test(said) ? "m" : /^feminine/.test(said) ? "f" : she ? "m" : EITHER.test(w) ? "mf" : ""; // (médico, médica)
  if (!g) return out;
  out.gender = g;
  const el = g === "f" && !only && stressedA(w);
  if (only) { out.article = `${g === "m" ? "los" : "las"} ${w}`; out.exception = "{plural_only}"; return out; }
  out.article = g === "mf" ? `el ${w}, la ${w}` : `${g === "m" || el ? "el" : "la"} ${w}`;
  const given = rows.find(([l]) => l === "plural");
  const ruled = spanishPlural(w);
  const plural = given ? given[1] : isPlural(ruled) || ruled === w ? ruled : "";
  if (plural && plural !== "-") out.plural = `${g === "m" ? "los" : g === "f" ? "las" : "los, las"} ${plural}`;
  if (el) out.exception = "{el_a}";
  else if (g === "m" && /a$/.test(w)) out.exception = "{m_a}";
  else if (g === "f" && /o$/.test(w)) out.exception = "{f_o}";
  const other = rows.find(([l]) => l === (g === "m" ? "feminine" : "masculine"));
  if (other && g !== "mf") out.partner = g === "m" ? `la ${other[1]}` : `el ${other[1]}`;
  return out;
}

// ---------------------------------------------------------------- adjectives

const COMPARED = { bueno: "mejor", malo: "peor", grande: "mayor", "pequeño": "menor" };
/** An adjective's facts: {feminine, plurals, short?, compare?}. `lineOf(form)`: the file's line for that form of it, or "". */
export function spanishAdjective(w, words = [], rows = [], lineOf = () => "") {
  const row = (label) => { const r = rows.find(([l]) => l === label); return r && r[1] !== "-" ? r[1] : ""; };
  const out = {};
  const fem = row("feminine") || (/o$/.test(w) && /^feminine singular/.test(lineOf(`${w.slice(0, -1)}a`)) ? `${w.slice(0, -1)}a` : "");
  const one = words.includes("masculine or feminine");
  if (fem) out.feminine = fem;
  else if (one) out.feminine = `${w} {same}`;
  const mp = row("masculine plural") || row("masculine feminine plural");
  const ruleM = spanishPlural(w), ruleF = fem ? spanishPlural(fem) : "";
  const m = mp || (/plural/.test(lineOf(ruleM)) ? ruleM : "");
  const f = row("feminine plural") || (ruleF && /plural/.test(lineOf(ruleF)) ? ruleF : "");
  if (m && one && !fem) out.plurals = m;
  else if (m && f) out.plurals = `${m}, ${f}`;
  const short = rows.map(([l, x]) => (l === "masculine singular" && /^before a noun (\S+)$/.exec(x)) || null).find(Boolean);
  if (short) out.short = `${short[1]} {${w === "grande" ? "both_genders" : "masc"}}`;
  if (COMPARED[w] && rows.some(([l, x]) => /^(comparative|superlative)$/.test(l) && x === COMPARED[w])) out.compare = COMPARED[w];
  return out;
}

/** The little words with something fixed to say. */
export const SPANISH_OTHER = {
  del: { contracts: "de + el" }, al: { contracts: "a + el" }, conmigo: { contracts: "con + mí" }, contigo: { contracts: "con + ti" },
  consigo: { contracts: "con + sí" },
};
