// Practice cards in the games (prototype practice_cards; the owner, 2026-12-29): with nothing due, learned words come as
// the same flashcards, play the game as any card, and change nothing in the schedule (review/keepgoing.js).
import { ON } from "./fixtures/before-new-year.mjs";
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { forget, keepGoing, nextCard } from "../../web/js/review/keepgoing.js";
import { finishRows, quickPicks, rowsFor } from "../../web/js/review/finishcard.js";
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

test("hidden from everyone but the owner", () => { assert.equal(ON.practice_cards, true); });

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
test("the end screen: three choices in the owner's words, the suggestion first, the others in one order", () => {
  const ways = (o) => finishRows(o).map((w) => w[0]);
  assert.deepEqual(finishRows({ advice: { pick: "new" } }).map((w) => w[2]), ["Find new cards", "Pick from a folder", "Practice same cards"]);
  assert.deepEqual(ways({ advice: { pick: "practice" } }), ["play", "find", "folder"]);
  assert.deepEqual(ways({ advice: { pick: "practice" }, canPlay: false }), ["find", "folder"], "no practice offered with nothing to practise");
  assert.deepEqual(ways({ advice: { pick: "new" }, folders: false }), ["find", "play"]);
});
test("as many as one wants: the quick choices end with all", () => {
  assert.deepEqual(quickPicks(3), [3]);
  assert.deepEqual(quickPicks(10), [5, 10]);
  assert.deepEqual(quickPicks(4000), [5, 10, 20, 4000]);
});
test("a folder of thousands: only the rows in sight are drawn, the last one too", () => {
  assert.deepEqual(rowsFor(5000, 0, 220, 56), [0, 8]);
  for (const top of [0, 1000, 5000 * 56 - 220]) { const [a, b] = rowsFor(5000, top, 220, 56); assert.ok(b - a <= 13 && a * 56 <= top && b * 56 >= Math.min(5000 * 56, top + 220)); }
  assert.deepEqual(rowsFor(3, 0, 220, 56), [0, 3]);
  assert.deepEqual(rowsFor(0, 0, 220, 56), [0, 0]);
});
test("no word is added but by the tap under the list", () => {
  assert.equal(read("web/js/review/finishcard.js").match(/o\.add\(/g).length, 1);
  assert.doesNotMatch(read("web/js/wordlists.js"), /addListWords|makeCards|POST/);
});
test("Pick from a folder is the games' own setting, and new cards made meanwhile stay among them", () => {
  const f = read("web/js/game/reviewplay.js");
  assert.match(f, /setBattlePicks\(game, \[id\]\); game\.battleMode = "folder";/);
  assert.match(f, /setBattlePicks\(game, \[\.\.\.battlePicks\(game\), ids\[0\]\]\)/);
  assert.match(f, /deck = KEEP \? \[\] : vocab/, "without the switch every word, as before");
});
test("the pond and the farm have the same end screen, on every visit, whatever was shown in a fight or in the other", () => {
  forget();
  const open = (place) => keepGoing({ words: () => words("a"), place });
  assert.equal(open("").asks(), true);
  const pond = open("fish"), farm = open("farm");
  assert.equal(pond.asks(), true);
  assert.equal(farm.asks(), true);
  assert.equal(pond.asks(), false, "practice goes on without it");
  pond.pick(["n1"]);
  assert.equal(pond.asks(), true, "and again once the new cards are done");
  assert.equal(farm.asks(), false, "the other game isn't asked again for it");
  assert.equal(open("").asks(), false, "nor are the fights");
  assert.equal(open("fish").asks(), true, "a new visit");
});
test("the pond and the farm stand still under the end screen, and Content leads back to them", () => {
  const r = read("web/js/game/reviewplay.js"), back = read("web/js/game/fightback.js");
  assert.match(read("web/js/game/fishing-ui.js"), /rp\.time\(now, busy/);
  assert.match(read("web/js/game/farmpage.js"), /drawNow\(at\)/);
  assert.match(r, /offerBack\(kind\)/);
  for (const w of ["Back to the pond", "Back to the farm"]) assert.ok(back.includes(`t("${w}")`));
  assert.match(read("web/js/game/fishing-ui.js"), /!canFish\(game, vocab\) && !feature\("practice_cards"\)/, "too few words for the pond's own questions is no dead end");
});
