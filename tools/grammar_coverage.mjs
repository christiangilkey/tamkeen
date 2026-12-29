// How well Grammar notes cover each language, and whether the forms are right: node tools/grammar_coverage.mjs [--say] [langs…]
// For the most common words of each kind (web/js/wordlists; Spanish 50, the others 20) it makes the facts as the app does,
// from the files in docs/lexicon (or a file given as lang=path), counts who has each "must" fact, and looks every form up in
// a second list that doesn't come from the same place: <lang>-lemmas (Lemmatization lists, ODbL; Russian: OpenRussian).
import { existsSync, readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { pathToFileURL } from "node:url";
import TABLE from "../web/js/grammarfields.js";
import { wikiNotes } from "../web/js/grammarwiki.js";
import { kindOf } from "../web/js/lexicon/grammarfacts.js";
import { factOf, notesOf, pieces } from "../web/js/lexicon/grammarrecord.js";
import { keyedTables, matchKey, ordinary, wordKeys } from "../web/js/lexicon/meaningdata.js";
import { LemmaTable } from "../web/js/lexicon/romance.js";
import { lexemeOf } from "../web/js/lexicon/words.js";
import { KoreanWords, koreanKeys } from "../web/js/lexicon/korean.js";
import { JapaneseDictionary } from "../web/js/lexicon/kuromoji.js";
import { Dictionary, matchForm } from "../web/js/lexicon/arabic.js";

const root = new URL("../", import.meta.url);
// The second list of the languages without a <lang>-lemmas: Arabic the CAMeL tables (GPL: read here, on this computer, only
// to check; never copied into the app's data), Japanese IPADIC, Korean mecab-ko's words, Tagalog and Bisaya their root tables.
const OTHER = { ar: ["ar-msa.json.gz"], ja: ["ja-ipadic.bin.gz"], ko: ["ko-words.json.gz"], tl: ["tl-roots.json.gz"], ceb: ["ceb-roots.json.gz"] };
const dictionaryOf = (lang, at) => { const raw = gunzipSync(readFileSync(at));
  return lang === "ja" ? new JapaneseDictionary(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.byteLength)) : lang === "ko" ? new KoreanWords(JSON.parse(raw)) : lang === "ar" ? new Dictionary(JSON.parse(raw)) : new LemmaTable(JSON.parse(raw)); };
const gz = (p) => JSON.parse(gunzipSync(readFileSync(p)));
const args = process.argv.slice(2), say = args.includes("--say"), json = args.includes("--json");
const own = Object.fromEntries(args.filter((a) => a.includes("=") && !a.startsWith("--")).map((a) => [a.slice(0, a.indexOf("=")), a.slice(a.indexOf("=") + 1)]));
const more = args.includes("--more") || args.find((a) => a.startsWith("--more=")); // (what tools/build_grammar.py adds: from docs/lexicon, or a folder)
const langs = args.filter((a) => !a.startsWith("--")).map((a) => a.split("=")[0]);
const all = {};

for (const lang of langs.length ? langs : Object.keys(TABLE.languages)) {
  const names = lang === "ceb" ? ["ceb-meanings", "ceb-wolff-meanings"] : [`${lang}-meanings`];
  const files = names.map((n, i) => keyedTables(gz(i === 0 && own[lang] ? own[lang] : new URL(`docs/lexicon/${n}.json.gz`, root))));
  const second = new URL(`docs/lexicon/${lang}-lemmas.json.gz`, root);
  let tables = null;
  if (existsSync(second)) { try { tables = [new LemmaTable(gz(second))]; } catch { /* another shape: Russian's */ } }
  if (OTHER[lang]) tables = OTHER[lang].map((n) => dictionaryOf(lang, new URL(`docs/lexicon/${n}`, root)));
  const lemma = (f) => { try { const x = lexemeOf(f, lang, tables); return x && x.lemma; } catch { return null; } };
  const at = more ? new URL(`${lang}-grammar.json.gz`, more === true ? new URL("docs/lexicon/", root) : pathToFileURL(more.slice(7) + "/")) : null;
  const extra = at && existsSync(at) ? gz(at) : null;
  const parts = { files: async () => files, extra: async () => extra, tables: async () => tables,
    candidates: async (w) => (lang === "ko" ? { keys: [...new Set(koreanKeys(w, null).map((k) => matchKey(k, lang)))], rank: () => Infinity } : { keys: wordKeys(w, lang, lemma), rank: () => Infinity }) };
  const list = (await import(`../web/js/wordlists/${lang}.js`)).default, need = lang === "es" ? 50 : 20;
  const picked = { verb: new Map(), noun: new Map(), adj: new Map() };
  for (const w of list) {
    if (Object.values(picked).every((m) => m.size >= need)) break;
    const k = matchKey(w, lang);
    for (const d of files) {
      const keys = d.words[k] ? [k] : (d.forms[k] || []).map((x) => x[0]);
      const g = keys.flatMap((x) => d.words[x] || []).find(ordinary);
      if (!g) continue;
      const m = picked[kindOf(g[1])];
      if (m && m.size < need) m.set(`${g[0]}|${g[1]}`, g);
      break;
    }
  }
  all[lang] = {};
  for (const [kind, words] of Object.entries(picked)) {
    const cards = [...words.values()].map((g, id) => ({ id, language: lang, text: g[0], meaning: (g[2] || [])[0] || "", notes: "", p: g[1] }));
    const got = await wikiNotes(cards, lang, { parts, pickOf: (c) => ({ w: c.text, p: c.p }) });
    const row = { words: cards.length, filled: 0 }, wrong = [];
    let checked = 0;
    for (const [f, place, src] of (TABLE.languages[lang] || {})[kind] || []) if (place === "must" && src !== "ai") row[f] = 0;
    for (const { card, grammar } of got) {
      const rec = notesOf({ grammar });
      if (!rec) { if (say) console.log(`   ${card.text}: nothing`); continue; }
      if (rec.t) row.filled++;
      const line = [];
      for (const f of Object.keys(TABLE.labels)) {
        const x = factOf(rec, f);
        if (!x) continue;
        if (f in row) row[f]++;
        const { list: ps } = pieces(x);
        line.push(`${f}=${x.text}`);
        if (["type", "gender", "form", "exception", "root", "affix", "auxiliary", "compare", "group"].includes(f)) continue;
        for (const w of ps.filter((p) => p.t !== "note").map((p) => p.s).join("").split(/[,;/] ?/).flatMap((s) => s.trim().split(/\s+/).slice(-1))) {
          if (lang === "ar") { // (written without vowels a form has several readings: one of them must be of the card's word)
            const mine = tables[0].readings(matchForm(card.text)), got = w ? tables[0].readings(matchForm(w)) : [];
            if (!mine.length || !got.length) continue;
            checked++;
            if (!got.some((r) => mine.some((m) => m.lemma === r.lemma || (m.root && m.root === r.root)))) wrong.push(`${w} (${card.text})`);
            continue;
          }
          const l = w && lemma(w);
          if (l && rec.t && rec.t.root && matchKey(l, lang) === matchKey(rec.t.root, lang)) { checked++; continue; } // (Tagalog's list gives the root)
          if (!l || l === matchKey(w, lang) && l !== matchKey(card.text, lang)) continue; // (unknown there, or a word of its own too)
          checked++;
          if (matchKey(l, lang) !== matchKey(card.text, lang) && matchKey(l, lang) !== matchKey(rec.w, lang)) wrong.push(`${w}→${l} (${card.text})`);
        }
      }
      if (say) console.log(`   ${card.text}: ${line.join(" | ")}`);
    }
    all[lang][kind] = { ...row, checked, other: wrong.length };
    if (!json) console.log(lang, kind, Object.entries(row).map(([k, v]) => `${k} ${v}`).join(", "), tables ? `| second list: ${checked - wrong.length} of ${checked} agree${wrong.length ? `; not: ${wrong.slice(0, say ? 99 : 12).join(", ")}` : ""}` : "| no second list");
  }
}
if (json) console.log(JSON.stringify(all));
