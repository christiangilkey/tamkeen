// Practice cards in the games (prototype practice_cards; the owner, 2026-12-29): with nothing due, learned words come as
// the same flashcards, play the game as any card, and change nothing in the schedule (review/keepgoing.js).
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { forget, keepGoing, nextCard } from "../../web/js/review/keepgoing.js";
import { finishRows } from "../../web/js/review/finishcard.js";
import { states, uidOf } from "../../web/js/review/deck.js";
import { dayNumber } from "../../web/js/review/fsrs.js";
import { PROTOTYPES } from "../../web/js/prototype.js";

const read = (p) => readFileSync(new URL(`../../${p}`, import.meta.url), "utf8");
const DAY = 86400000, today = dayNumber();
const word = (uid) => ({ uid, id: uid, text: `w-${uid}`, meaning: `meaning of ${uid}`, created_at: 1 });
const words = (...ids) => ids.map(word);
/** A log: uid -> days ago of each "Remembered". */
const logOf = (o) => Object.fromEntries(Object.entries(o).map(([uid, days], i) => [uid, days.map((d) => [Date.now() - d * DAY - 1000 * (50 - i), 3, today - d, 3000])]));
const cardsOf = (log) => states(log);

test("hidden from everyone but the owner", () => { assert.equal(PROTOTYPES.practice_cards.released, false); });

test("every word once before any again, long unseen first, today's cards last", () => {
  const list = words("today", "old", "fresh"), log = logOf({ today: [9, 5, 0], old: [90, 60], fresh: [9, 5, 1] }), cards = cardsOf(log);
  assert.equal(cards.size, 3);
  const asked = new Map(), seen = [];
  for (let i = 0; i < 6; i++) { const v = uidOf(nextCard(list, { cards, log, asked, today })); seen.push(v); asked.set(v, (asked.get(v) || 0) + 1); }
  assert.equal(seen[0], "old");
  assert.equal(seen[2], "today");
  assert.deepEqual([...seen.slice(0, 3)].sort(), ["fresh", "old", "today"]);
  assert.deepEqual([...seen.slice(3)].sort(), ["fresh", "old", "today"]);
});

test("one learned word is enough to go on with; none is no card; a word never answered isn't practised", () => {
  const log = logOf({ a: [3] }), cards = cardsOf(log), asked = new Map([["a", 7]]);
  assert.equal(uidOf(nextCard(words("a", "b"), { cards, log, asked, today })), "a");
  assert.equal(nextCard(words("b"), { cards, log, asked, today }), null);
  assert.equal(nextCard([], { cards, log, today }), null);
});

test("the card of a cancelled attack comes back first", () => {
  const log = logOf({ a: [90], b: [1] }), cards = cardsOf(log);
  assert.equal(uidOf(nextCard(words("a", "b"), { cards, log, first: "b", today })), "b");
});

test("the order, the extra new words and the one line outlive the opening of the cards (a fight opens them for each attack)", () => {
  forget();
  const list = words("a", "b", "c", "n1", "n2"), log = logOf({ a: [9], b: [8], c: [7] }), cards = cardsOf(log);
  let said = 0;
  const open = () => keepGoing({ words: () => list, began: () => said++ });
  const seen = [];
  for (let i = 0; i < 3; i++) { const k = open(); const v = k.next(cards, log); k.started(); seen.push(uidOf(v)); k.practised(uidOf(v)); }
  assert.deepEqual([...seen].sort(), ["a", "b", "c"]);
  assert.equal(said, 1);
  open().due(); open().started();
  assert.equal(said, 2, "said again once cards were due in between");
  open().pick(["n2", "a"]);
  assert.deepEqual(open().picks(cards).map(uidOf), ["n2"], "only the ones never answered");
});

test("the chosen folder's words first; with none learned there, every learned word", () => {
  forget();
  const list = words("a", "b", "z"), log = logOf({ a: [90], b: [1] }), cards = cardsOf(log);
  assert.equal(uidOf(keepGoing({ words: () => list, pool: () => words("b") }).next(cards, log)), "b");
  assert.equal(uidOf(keepGoing({ words: () => list, pool: () => words("z") }).next(cards, log)), "a");
});

// ---------- how the reviewer and the games use it ----------
test("a practice answer goes through the reviewer's practice branch, before anything is recorded or sent", () => {
  const r = read("web/js/pages/review.js"), g = r.slice(r.indexOf("async function grade("));
  assert.ok(g.indexOf("if (practising) return practiseAnswer") < g.indexOf("recordAnswer("));
  const p = r.slice(r.indexOf("function practiseAnswer("), r.indexOf("function startPractice("));
  assert.doesNotMatch(p, /send\(|recordAnswer|reward\(|rollCard/);
});
test("what is due is looked at before every practice card", () => {
  const r = read("web/js/pages/review.js"), g = r.slice(r.indexOf("function goOn()"), r.indexOf("function replan()"));
  assert.ok(g.indexOf("p.due.length") < g.indexOf("keepGoing.next("));
});
test("both marks play the same step in every game, and the four-answer Review is gone under them", () => {
  const p = read("web/js/game/reviewplay.js"), b = p.slice(p.indexOf("if (KEEP) {"), p.indexOf("if (!a.redo && again)"));
  assert.match(b, /practiceAct\(\{ right: true/);
  assert.doesNotMatch(b, /remembered/);
  assert.match(p, /onPractice: feature\("practice_round"\) && !KEEP/);
});
test("no fight is left with cards that wait for nothing: the cards go as soon as no attack waits", () => {
  assert.match(read("web/js/game/adventure-ui.js"), /return !\(a\.inst\.quiz && a\.inst\.quiz\.card\);\n {4}\};/);
  assert.match(read("web/js/game/battlecard.js"), /return !waiting\(\);/);
});
test("leaving for Content: Adventure is saved and offered back, any other fight says it ends", () => {
  const u = read("web/js/game/livebattle-ui.js"), l = u.slice(u.indexOf("el.lbLeaveTo = async"), u.indexOf("// Going to another app or tab"));
  assert.ok(l.indexOf("pauseBox(") < l.indexOf("NET.leaving.save()"));
  assert.ok(l.indexOf("NET.leaving.save()") < l.indexOf("offerBack()"));
  assert.match(l, /can't be saved/);
});
test("the end screen asks once before practice, again after new words were asked for, and the line isn't said on top of it", () => {
  forget();
  let said = 0;
  const list = words("a"), open = () => keepGoing({ words: () => list, began: () => said++ });
  assert.equal(open().asks(), true);
  open().started();
  assert.equal(open().asks(), false);
  assert.equal(said, 0);
  open().pick(["n9"]);
  assert.equal(open().asks(), true);
  const r = read("web/js/pages/review.js"), g = r.slice(r.indexOf("function goOn()"), r.indexOf("function replan()"));
  assert.ok(g.indexOf("p.due.length") < g.indexOf("keepGoing.asks()"), "due and new cards come before it");
});
test("the end screen: the suggestion first, the other choice second; new words waiting are dealt, else some are offered", () => {
  const ways = (view, o) => finishRows(view, o).map((w) => w[0]);
  const fresh = { pick: "new", count: 5 }, known = { pick: "practice", count: 5 };
  assert.deepEqual(ways("done", { advice: fresh, waiting: 12 }), ["learn", "play"]);
  assert.deepEqual(ways("done", { advice: known, waiting: 12 }), ["play", "learn"]);
  assert.deepEqual(ways("done", { advice: known, waiting: 0 }), ["play", "suggest"]);
  assert.deepEqual(ways("done", { advice: fresh, waiting: 0, canPlay: false }), ["suggest"], "no practice offered with nothing to practise");
  assert.deepEqual(ways("done", { empty: true }), ["start"]);
  assert.deepEqual(ways("more", {}), ["folder", "content"]);
  assert.match(finishRows("done", { advice: fresh, waiting: 3 })[0][2], /3/, "never more than are waiting");
});
test("no word is added but by the tap on the list", () => {
  const f = read("web/js/review/finishcard.js");
  assert.equal(f.match(/o\.add\(/g).length, 1);
  assert.ok(f.lastIndexOf("go.onclick = async", f.indexOf("o.add(")) > 0);
  const s = read("web/js/review/startwords.js"), g = s.slice(s.indexOf("export async function suggestWords"), s.indexOf("/** Add the suggested words"));
  assert.doesNotMatch(g, /addWords|makeCards|POST/);
});
