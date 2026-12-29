// What a card keeps of its grammar notes (web/js/lexicon/grammarrecord.js), against the answers its Python twin gives
// (app/grammar_notes.py; tests/test_grammar_notes.py reads the same tests/grammar_examples.json).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import TABLE from "../../web/js/grammarfields.js";
import { cleanNotes, exportNotes, exportPieces, factOf, fingerprint, mergeNotes, notesOf, ownNotes, refill, sayCode, storeNotes, withoutFacts } from "../../web/js/lexicon/grammarrecord.js";

const EX = JSON.parse(readFileSync(new URL("../grammar_examples.json", import.meta.url), "utf8"));
const cardOf = (c) => ({ ...c, grammar: typeof c.grammar === "string" ? c.grammar : JSON.stringify(c.grammar) });

test("the fingerprint and the export lines are those the examples say (the Python twin checks the same)", () => {
  for (const [s, want] of EX.fingerprints) assert.equal(fingerprint(s), want, s);
  for (const c of EX.cards) {
    const v = cardOf(c);
    assert.deepEqual(exportPieces(v), c.pieces, c.grammar && c.grammar.w);
    assert.equal(exportNotes(v), c.export);
    assert.equal(withoutFacts(v, c.export), c.notes, "read back from Anki, only the learner's own is left");
  }
  for (const b of EX.bad) assert.equal(storeNotes(b), "");
});

test("what was typed wins over the dictionary, the dictionary over the AI, and stays through a new fill", () => {
  const had = { v: 1, w: "tener", k: "verb", t: { past: "tuve" }, a: { preposition: "que" }, y: { plural: "", past: "mine" }, d: 1 };
  assert.deepEqual(factOf(cleanNotes(had), "past"), { text: "mine", by: "y" });
  assert.equal(factOf(cleanNotes(had), "plural"), null, "taken off by hand");
  const now = refill(had, { v: 1, w: "tener", k: "verb", t: { past: "other", present: "tengo" } });
  assert.deepEqual([now.y.past, now.t.present, now.a.preposition, now.d], ["mine", "tengo", "que", 1]);
  assert.equal(refill(had, { v: 1, w: "tenor", k: "noun", t: { plural: "x" } }).a, undefined, "another word: the AI's facts were about the old one");
});

test("two devices: the newer copy wins, a typed fact is never lost, and an older app sends nothing", () => {
  const typedHere = storeNotes({ v: 1, w: "tener", k: "verb", y: { past: "mine" } });
  const newer = storeNotes({ v: 1, w: "tener", k: "verb", t: { past: "tuve" } });
  assert.equal(factOf(cleanNotes(mergeNotes(newer, typedHere)), "past").text, "mine");
  assert.equal(mergeNotes(undefined, typedHere), typedHere);
  assert.equal(mergeNotes("", typedHere), typedHere);
  assert.equal(mergeNotes(newer, ""), newer);
});

test("old automatic text is hidden only while it is exactly that text", () => {
  const v = { notes: "auto text", grammar: storeNotes({ v: 1, w: "a", k: "noun", n: fingerprint("auto text"), x: "rest" }) };
  assert.equal(ownNotes(v), "rest");
  assert.equal(ownNotes({ ...v, notes: "auto text!" }), "auto text!");
  assert.equal(notesOf({ grammar: "junk" }), null);
});

test("every code a fact can have is in the table with its words", () => {
  for (const id of Object.keys(TABLE.codes)) assert.ok(sayCode(TABLE.codes[id].includes("{0}") ? `${id}=x` : id), id);
});

test("every label, code and heading is among the texts the translators get", async () => {
  const { HEAD_TEXTS } = await import("../../web/js/lexicon/grammarrecord.js");
  const known = new Set(JSON.parse(readFileSync(new URL("../../tools/i18n/strings.json", import.meta.url), "utf8")).map((s) => s.k));
  const all = [...Object.values(TABLE.labels), ...Object.values(TABLE.codes), ...Object.values(TABLE.forms), ...Object.values(TABLE.kinds), ...HEAD_TEXTS]
    .filter((s) => /\p{L}{2}/u.test(s.replace(/\{\d\}/g, "")));
  assert.deepEqual(all.filter((s) => !known.has(s)), []);
});
