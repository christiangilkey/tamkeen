// Grammar notes in the other languages (prototype "grammar_notes"), on the real dictionary files: tests/grammar_langs.txt.
import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import TABLE from "../../web/js/grammarfields.js";
import { keyedTables, matchKey, wordKeys } from "../../web/js/lexicon/meaningdata.js";
import { LemmaTable } from "../../web/js/lexicon/romance.js";
import { lexemeOf } from "../../web/js/lexicon/words.js";
import { koreanKeys } from "../../web/js/lexicon/korean.js";
import { exportPieces } from "../../web/js/lexicon/grammarrecord.js";
import { wikiNotes } from "../../web/js/grammarwiki.js";

const at = (n) => new URL(`../../docs/lexicon/${n}.json.gz`, import.meta.url);
const gz = (n) => JSON.parse(gunzipSync(readFileSync(at(n))));
const cases = {};
let lang = "";
for (const line of readFileSync(new URL("../grammar_langs.txt", import.meta.url), "utf8").split("\n")) {
  if (/^[a-z]{2,3}$/.test(line)) cases[lang = line] = [];
  else if (!line.startsWith("#") && line.includes(" > ")) { const [card, says] = line.split(" > "); const [text, meaning] = card.split("="); cases[lang].push({ text, meaning, says }); }
}

test("every language of the table has examples", () => {
  assert.deepEqual(Object.keys(cases).sort(), Object.keys(TABLE.languages).filter((l) => l !== "es").sort());
});

for (const [code, list] of Object.entries(cases)) {
  test(`${code}: the facts of ${list.length} words`, async () => {
    const files = (code === "ceb" ? ["ceb-meanings", "ceb-wolff-meanings"] : [`${code}-meanings`]).map((n) => keyedTables(gz(n)));
    let tables = null;
    if (existsSync(at(`${code}-lemmas`))) { try { tables = [new LemmaTable(gz(`${code}-lemmas`))]; } catch { /* another shape */ } }
    const lemma = (f) => { try { const x = lexemeOf(f, code, tables); return x && x.lemma; } catch { return null; } };
    const parts = { files: async () => files, tables: async () => tables, extra: async () => (existsSync(at(`${code}-grammar`)) ? gz(`${code}-grammar`) : null),
      candidates: async (w) => ({ keys: code === "ko" ? [...new Set(koreanKeys(w, null).map((k) => matchKey(k, code)))] : wordKeys(w, code, lemma), rank: () => Infinity }) };
    const cards = list.map((c, id) => ({ id, language: code, text: c.text, meaning: c.meaning, notes: "" }));
    const got = await wikiNotes(cards, code, { parts });
    assert.deepEqual(got.map(({ card, grammar }) => `${card.text}: ${grammar ? exportPieces({ ...card, grammar }).join(" • ") : "nothing"}`), list.map((c) => `${c.text}: ${c.says}`));
  });
}
