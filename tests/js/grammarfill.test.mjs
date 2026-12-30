// Filling in grammar notes (web/js/grammarfill.js, grammarai.js) with a pretend AI and a pretend dictionary: what is asked,
// what is thrown away, the estimate, pause, stop, going on after a restart, failures tried again, own notes never touched.
import "./fixtures/before-new-year.mjs";
import { test, beforeEach } from "node:test";
import assert from "node:assert/strict";
import { checkValue, askItem, dictionarySays, estimateTokens, grammarPrompt, readGrammar, wantedFields } from "../../web/js/grammarai.js";
import { factOf, notesOf, storeNotes } from "../../web/js/lexicon/grammarrecord.js";

const mem = new Map([["tamkeenPrototype", "1"]]);
globalThis.localStorage = { getItem: (k) => (mem.has(k) ? mem.get(k) : null), setItem: (k, v) => mem.set(k, String(v)), removeItem: (k) => mem.delete(k) };
const F = await import("../../web/js/grammarfill.js");

const tener = { v: 1, w: "tener", k: "verb", p: "verb", t: { type: "irr go", present: "tengo" } };
const good = (n, more = {}) => ({ n, word: "tener", kind: "verb", sure: true, facts: [{ field: "preposition", value: "que + verb: to have to" }], ...more });

test("the AI is asked only for what the dictionary doesn't say, with the meaning and the sentence", () => {
  assert.deepEqual(wantedFields(tener, "es", "verb"), ["preposition", "reflexive"]);
  assert.deepEqual(wantedFields({ ...tener, d: 1 }, "es", "verb"), [], "asked already");
  const card = { text: "tengo", meaning: "I have", sentence: "⟦Tengo⟧ hambre.", language: "es", grammar: storeNotes(tener) };
  const p = grammarPrompt([askItem(card)], { lang: "es", study: "Spanish", speaks: "English" });
  assert.match(p.user, /Card 1: tengo\nMeaning: I have\nSentence: Tengo hambre\.\nIt is: tener \(verb\)\nFacts: preposition, reflexive/);
  assert.match(p.system, /Never guess/);
  assert.ok(!/present:/.test(p.system), "not what is known already");
  assert.equal(askItem({ ...card, grammar: storeNotes({ ...tener, d: 1 }) }), null);
});

test("an answer is kept only when it fits: the word, the kind, sure, the fields asked for, the right letters", () => {
  const items = [askItem({ text: "tener", language: "es", grammar: storeNotes(tener) })];
  const read = (a, known) => readGrammar({ items: [a] }, items, "es", { known })[0];
  const ok = read(good(1, { facts: [{ field: "preposition", value: "*que* {x}+ verb" }, { field: "past", value: "tení" }, { field: "nonsense", value: "x" }] }));
  assert.deepEqual([ok.ok, ok.grammar.a, ok.grammar.d], [true, { preposition: "que x+ verb" }, 1]);
  assert.equal(read(good(1, { sure: false })).why, "unsure");
  assert.equal(read(good(1, { word: "tenor", kind: "noun" })).why, "word");
  assert.equal(read(good(1, { word: "poner" })).why, "word");
  assert.equal(read(good(2)).why, "missing");
  assert.equal(readGrammar(null, items, "es")[0].why, "missing");
  assert.equal(readGrammar({ items: [good(1), good(1)] }, items, "es")[0].why, "missing", "two answers for one card");
  assert.equal(read(good(1, { facts: "no" })).why, "shape");
  assert.deepEqual(read(good(1, { facts: [] })).grammar.d, 1, "nothing to add: not asked again");
});

test("values are checked: length, letters, a real preposition, no 'none'", () => {
  assert.equal(checkValue("preposition", "with people", "es"), "");
  assert.equal(checkValue("preposition", "con alguien", "es"), "con alguien");
  assert.equal(checkValue("plural", "none", "es"), "");
  assert.equal(checkValue("plural", "kutub", "ar"), "");
  assert.equal(checkValue("plural", "كُتُب", "ar"), "كُتُب");
  assert.equal(checkValue("usage", "x".repeat(200), "es"), "");
  assert.equal(checkValue("type", "Irregular", "es"), "irr");
});

test("a form the dictionary has for another word only throws the whole answer away", () => {
  const files = [{ words: { poner: [["poner", "verb", [], "", [[], [["x", "pongo"]]]]] }, forms: { puso: [["poner", "past"]] } }];
  const says = dictionarySays(files, "es");
  assert.equal(says("puso", "poner"), true);
  assert.equal(says("puso", "tener"), false);
  assert.equal(says("tuvo", "tener"), null);
  const items = [askItem({ text: "zzz", language: "es" })];
  const a = { items: [{ n: 1, word: "tener", kind: "verb", sure: true, facts: [{ field: "past", value: "puse, puso" }, { field: "present", value: "tengo" }] }] };
  assert.equal(readGrammar(a, items, "es", { known: (f) => (f === "puse" ? false : null) })[0].why, "against");
});

// ----- a run -----

let cards, asks, answer, wikiCalls, parts, waits;
const FILE = { ser: { w: "ser", p: "verb" }, casa: { w: "casa", p: "noun" }, tener: { w: "tener", p: "verb" } };
beforeEach(() => {
  F._reset();
  mem.delete(F.RUN_KEY);
  asks = []; wikiCalls = 0; waits = [];
  cards = [
    { id: 1, uid: "u1", text: "tener", language: "es", notes: "my own note" }, { id: 2, uid: "u2", text: "casa", language: "es", notes: "" },
    { id: 3, uid: "u3", text: "zzz", language: "es", notes: "" }, { id: 4, uid: "u4", text: "fue", language: "es", notes: "", folders: ["f"] },
    { id: 5, uid: "u5", text: "done", language: "es", grammar: storeNotes(tener) },
  ];
  answer = (p) => ({ items: [...p.user.matchAll(/Card (\d+): (\S+)([\s\S]*?)(?=\n\nCard|$)/g)].map(([, n, text, rest]) => {
    const is = /It is: (\S+) \((\w+)\)/.exec(rest);
    if (/It is one of/.test(rest)) return { n: +n, word: "ser", kind: "verb", sure: true, facts: [] };
    return { n: +n, word: is ? is[1] : text, kind: is ? is[2] : "noun", sure: true, facts: is && is[2] === "verb" ? [{ field: "preposition", value: "que + verb" }] : is ? [] : [{ field: "article", value: `el ${text}` }] };
  }) });
  parts = {
    api: async (path, { body } = {}) => {
      if (path === "/vocab") return cards.map((c) => ({ ...c }));
      assert.equal(path, "/vocab/grammar");
      const kept = [];
      for (const x of body.items) { const c = cards.find((y) => y.id === x.id); if ((c.grammar || "") === x.before) { c.grammar = x.grammar; kept.push(x.id); } }
      return { kept };
    },
    askAi: async (p) => { asks.push(p); return answer(p); },
    config: () => ({ provider: "claude", model: "m", language: "English" }), aiReady: () => true, files: async () => [{ words: {}, forms: {} }],
    wiki: async (list, lang, { pickOf } = {}) => { wikiCalls++; return list.map((card) => {
      const x = (pickOf && pickOf(card) && FILE[pickOf(card).w]) || FILE[card.text];
      if (!x && card.text === "fue") return { card, choices: [{ w: "ser", p: "verb", meaning: "to be" }, { w: "ir", p: "verb", meaning: "to go" }] };
      return x ? { card, grammar: storeNotes({ v: 1, w: x.w, k: x.p, p: x.p, t: x.p === "verb" ? { type: "irr" } : { gender: "f", article: "la casa" } }) } : { card };
    }); },
    cents: (u) => (u.in * 100 + u.out * 500) / 1e6, study: () => "es", store: localStorage, wait: async (ms) => { waits.push(ms); }, online: () => true,
  };
  F._useParts(parts);
});
const rec = (id) => notesOf(cards.find((c) => c.id === id));
const run = async (opts) => { await F.startRun(F.cardsFor(cards), "es", opts); await F.finished(); return F.currentRun(); };

test("which cards: those without facts, whatever their own notes say; folders", () => {
  assert.deepEqual(F.cardsFor(cards).map((c) => c.id), [1, 2, 3, 4]);
  assert.deepEqual(F.cardsFor(cards, ["f"]).map((c) => c.id), [4]);
  assert.deepEqual(F.cardsFor(cards, [], { more: true }).map((c) => c.id), [1, 2, 3, 4, 5], "and, when asked, those the AI can add to");
});

test("the plan says what is free and what the AI would cost, and changes nothing", async () => {
  const p = await F.planRun(F.cardsFor(cards), "es");
  assert.deepEqual([p.cards, p.wiki, p.choose, p.none], [4, 2, 1, 1]);
  assert.equal(p.ai, 3, "the preposition of tener, which word fue is, and zzz; nothing is asked about casa");
  assert.equal(p.any, 4);
  assert.ok(p.cents > 0 && p.cents < 2, String(p.cents));
  assert.ok(cards.slice(0, 4).every((c) => !c.grammar));
  assert.equal(asks.length, 0);
});

test("the estimate comes from the very requests, and grows with them", () => {
  const items = F.cardsFor(cards).map((c) => askItem(c));
  const one = estimateTokens(items.slice(0, 1), { lang: "es" }), many = estimateTokens(Array.from({ length: 80 }, () => items[0]), { lang: "es" });
  assert.equal(many.requests, 10);
  assert.ok(many.in > one.in * 9 && many.out > one.out * 9);
});

test("without the AI: from the dictionary only, and a card that can be two words waits for its owner", async () => {
  const r = await run({ ai: false });
  assert.equal(asks.length, 0);
  assert.deepEqual([r.done, r.n.wiki, r.n.choose, r.n.none], [true, 2, 1, 1]);
  assert.equal(rec(1).t.type, "irr");
  assert.equal(cards[0].notes, "my own note");
  assert.equal(rec(4), null);
});

test("with the AI: the dictionary first, then what is missing, marked as the AI's", async () => {
  const r = await run({ ai: true });
  assert.equal(r.done, true);
  assert.deepEqual(factOf(rec(1), "preposition"), { text: "que + verb", by: "a" });
  assert.equal(factOf(rec(1), "type").by, "t");
  assert.equal(rec(3).a.article, "el zzz");
  assert.equal(rec(4).w, "ser", "which word it is was asked, its facts came from the dictionary");
  assert.equal(factOf(rec(4), "type").by, "t");
  assert.equal(cards[0].notes, "my own note");
  assert.equal(F.doneOf(r), r.total);
  assert.deepEqual(F.cardsFor(cards), [], "nothing left: a second run costs nothing");
});

test("stop, close the app, open it again: it goes on where it was", async () => {
  let n = 0;
  cards = Array.from({ length: 20 }, (_, i) => ({ id: i + 1, uid: `u${i}`, text: "tener", language: "es", notes: "" }));
  const ask = parts.askAi;
  parts.askAi = async (p) => { if (++n === 2) F.pauseRun(); return ask(p); };
  await run({ ai: true });
  assert.equal(F.currentRun().paused, true);
  assert.equal(F.doneOf(F.currentRun()), 16, "the answer on its way is still used");
  const kept = mem.get(F.RUN_KEY);
  F._reset(); mem.set(F.RUN_KEY, kept);
  assert.equal((await F.resumeRun()).paused, true);
  assert.equal(n, 2, "paused stays paused");
  F.goOn(); await F.finished();
  assert.equal(F.currentRun().done, true);
  assert.equal(n, 3);
  // closed in the middle (not paused): it goes on by itself
  const half = { ...JSON.parse(kept), paused: false };
  F._reset(); mem.set(F.RUN_KEY, JSON.stringify(half));
  await F.resumeRun(); await F.finished();
  assert.equal(F.currentRun().done, true);
  F.stopRun();
  assert.equal(mem.has(F.RUN_KEY), false);
});

test("stopped while an answer is on its way: nothing more is written", async () => {
  parts.askAi = async (p) => { F.stopRun(); return answer(p); };
  await F.startRun(F.cardsFor(cards), "es", { ai: true }); await F.finished();
  assert.equal(F.currentRun(), null);
  assert.ok(!(rec(1).a || {}).preposition);
});

test("a busy AI is tried again; one that never answers leaves the cards to try later", async () => {
  let n = 0;
  parts.askAi = async (p) => { if (++n < 3) throw Object.assign(new Error("busy"), { status: 429 }); return answer(p); };
  let r = await run({ ai: true });
  assert.deepEqual([r.done, r.failed.length], [true, 0]);
  F.stopRun(); cards.forEach((c) => { delete c.grammar; });
  parts.askAi = async () => { throw Object.assign(new Error("broken"), { status: 500 }); };
  r = await run({ ai: true });
  assert.deepEqual([r.done, r.failed.length > 0], [true, true]);
  parts.askAi = async (p) => answer(p);
  F.retryFailed(); await F.finished();
  assert.equal(F.currentRun().failed.length, 0);
  assert.equal(rec(3).a.article, "el zzz");
});

test("a refused key and no connection stop the run, and it can go on", async () => {
  parts.askAi = async () => { throw Object.assign(new Error("Your key was refused."), { status: 401, keyRejected: true }); };
  let r = await run({ ai: true });
  assert.deepEqual([r.stop, r.why, r.done], ["key", "Your key was refused.", false]);
  parts.askAi = async () => { throw Object.assign(new Error("offline"), { status: 0 }); };
  parts.online = () => false;
  F.goOn(); await F.finished();
  assert.equal(F.currentRun().stop, "offline");
  parts.askAi = async (p) => answer(p); parts.online = () => true;
  F.goOn(); await F.finished();
  assert.equal(F.currentRun().done, true);
});

test("a card changed by hand while the AI was thinking keeps what was typed", async () => {
  parts.askAi = async (p) => { const c = cards[0]; c.grammar = F.typed(c, "preposition", "mine"); return answer(p); };
  await run({ ai: true });
  assert.deepEqual(factOf(rec(1), "preposition"), { text: "mine", by: "y" });
});

test("typing over a fact, taking it off, and a new fill leaves both", async () => {
  const c = { ...cards[4] };
  c.grammar = F.typed(c, "present", "tengo (I have)");
  c.grammar = F.typed(c, "type", "");
  assert.equal(factOf(notesOf(c), "present").by, "y");
  assert.equal(factOf(notesOf(c), "type"), null);
  c.grammar = F.typed(c, "type", "");
  assert.equal(notesOf(c).t.type, "irr go", "the dictionary's own is only hidden");
});

test("one card: the dictionary, the choice, the AI's doubt", async () => {
  const c = { ...cards[3] };
  const { choices } = await F.fillFromWiki(c, "es");
  assert.deepEqual(choices.map((x) => `${x.w} ${x.k}`), ["ser verb", "ir verb"]);
  cards[3] = c;
  await F.fillFromWiki(c, "es", choices[0]);
  assert.equal(notesOf(c).w, "ser");
  parts.askAi = async () => ({ items: [{ n: 1, word: "ser", kind: "verb", sure: false, facts: [] }] });
  assert.equal((await F.fillWithAi(c, "es")).why, "unsure");
});

test("a new card is filled in by itself from the dictionary, never by the AI; with the switch off nothing happens", async () => {
  await F.cardsSaved({ ...cards[0] });
  assert.equal(rec(1).w, "tener");
  await F.cardsSaved({ cards: [cards[1], cards[2]] });
  assert.equal(rec(2).k, "noun");
  assert.equal(asks.length, 0);
  mem.delete("tamkeenPrototype");
  try { assert.equal(F.cardsSaved({ ...cards[3] }), null); } finally { mem.set("tamkeenPrototype", "1"); }
});
