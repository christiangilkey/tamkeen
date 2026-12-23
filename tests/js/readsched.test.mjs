// When a reading check (reverse card) comes, and which word it asks: the prototypes reading_gap, reading_short and
// reading_schedule (the owner, 2026-12-22: review/readsched.js). With all three off nothing differs from before.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { PROTOTYPES } from "../../web/js/prototype.js";
import * as readcheck from "../../web/js/review/readcheck.js";
import * as readsched from "../../web/js/review/readsched.js";
import { AGAIN, GOOD, answer, replay } from "../../web/js/review/fsrs.js";
import { recordAnswer } from "../../web/js/review/answerstep.js";
import { states, uidOf } from "../../web/js/review/deck.js";
import { learner } from "../../tools/reading_sim.mjs";

const { candidates, emptyStore, noteAnswer, noteTap, readStore, trimStore, MAX_WORDS } = readcheck;
const { EASY_RUN, GAPS, SHORT_MIN, gapNow, noteReading, readPace, readingPlan, readingState, runAfter, slotNow } = readsched;
const read = (p) => readFileSync(new URL(`../../${p}`, import.meta.url), "utf8").replace(/\r\n/g, "\n");
const DAY = 86400000;
const word = (uid) => ({ uid, id: uid, text: uid, meaning: `meaning of ${uid}`, sentence: `the ${uid} here`, translation: "" });
const known = (ivl) => ({ known: true, learning: false, ivl, s: ivl, due: 100 + ivl });
const IDS = ["reading_gap", "reading_short", "reading_schedule"];

test("three hidden prototypes with dates, each with its own switch", () => {
  for (const id of IDS) {
    assert.equal(PROTOTYPES[id].released, false, id);
    assert.match(PROTOTYPES[id].since, /^\d{4}-\d{2}-\d{2}$/);
  }
});

// ---------- how often ----------
test("the gap: 8, 15 or 25 cards at A few, 4, 6 or 10 at More often, none at Off", () => {
  assert.deepEqual(GAPS, { few: { sooner: 8, usual: 15, later: 25 }, more: { sooner: 4, usual: 6, later: 10 } });
  const at = (raw) => [-2, -1, 0, 1, EASY_RUN - 1, EASY_RUN, 40].map((run) => gapNow(raw, run));
  assert.deepEqual(at("few"), [8, 8, 15, 15, 15, 25, 25]);
  assert.deepEqual(at("more"), [4, 4, 6, 6, 6, 10, 10]);
  assert.deepEqual(at("off"), [0, 0, 0, 0, 0, 0, 0]);
  assert.equal(gapNow("nonsense", 0), 15, "anything else is the default setting");
  assert.equal([true, true, false, false, true].reduce(runAfter, 3), 1);
  assert.equal([true, true].reduce(runAfter, 3), EASY_RUN);
});

test("all switches off: a check comes exactly when it did before, whatever is kept", () => {
  const pace = { run: -3, since: 90, short: 0 };
  for (const raw of ["off", "few", "more", undefined]) for (let since = 0; since < 40; since++) for (const left of [1, 5, 20]) {
    assert.equal(slotNow({ raw, since, left, pace, today: 5 }) === "gap", readcheck.checkDue(since, raw));
    assert.notEqual(slotNow({ raw, since, left, pace, today: 5 }), "short");
  }
});

/** The answers after which a session of `n` cards shows a check. */
function session(n, opts) {
  let since = 0, shown = false;
  const at = [];
  for (let answered = 1; answered < n; answered++) {
    since++;
    const why = slotNow({ raw: "few", since, answered, left: n - answered, shown, today: 10, short: true, ...opts });
    if (why) { at.push(`${answered}:${why}`); since = 0; shown = true; }
  }
  return at;
}

test("a short session gets one about halfway, once a day; one that reaches the gap is as before", () => {
  assert.deepEqual(session(10), ["5:short"]);
  assert.deepEqual(session(15), ["8:short"]);
  assert.deepEqual(session(16), ["15:gap"]);
  assert.deepEqual(session(40), ["15:gap", "30:gap"], "never one more in a longer session");
  assert.deepEqual(session(SHORT_MIN), ["3:short"]);
  assert.deepEqual(session(SHORT_MIN - 1), [], "too short even for one");
  assert.deepEqual(session(10, { short: false }), []);
  assert.deepEqual(session(10, { raw: "off" }), []);
  assert.deepEqual(session(10, { raw: "more" }), ["6:gap"]);
  assert.deepEqual(session(6, { raw: "more" }), ["3:short"]);
  assert.deepEqual(session(10, { pace: readPace({ short: 10 }) }), [], "already had one today");
  assert.deepEqual(session(10, { pace: readPace({ short: 9 }) }), ["5:short"], "a new day");
});

test("while all go right (reading_gap on too), a short session gets one every second day", () => {
  assert.deepEqual(session(10, { gaps: true, pace: readPace({ run: 5, short: 9 }) }), []);
  assert.deepEqual(session(10, { gaps: true, pace: readPace({ run: 5, short: 8 }) }), ["5:short"]);
  assert.deepEqual(session(10, { gaps: true, pace: readPace({ run: -1, short: 9 }) }), ["8:gap"]);
  assert.deepEqual(session(10, { pace: readPace({ run: 5, short: 9 }) }), ["5:short"], "reading_gap off: the run is not looked at");
});

test("what is kept of the gap reads back safely", () => {
  const none = { run: 0, since: 0, short: 0 };
  for (const raw of [null, "", "not json", "[]", "7", '{"run":"x","since":null}']) assert.deepEqual(readPace(raw), none);
  assert.deepEqual(readPace('{"run":-2,"since":7,"short":20000}'), { run: -2, since: 7, short: 20000 });
  assert.equal(readPace({ since: -5 }).since, 0);
});

// ---------- the reading record ----------
test("a reading check goes into the word's reading record only; the cards' record and states never change", () => {
  const log = { a: [[1, GOOD, 100, 900]], b: [[2, AGAIN, 100, 900]] };
  const cards = states(log);
  const before = JSON.stringify([log, [...cards]]);
  const store = emptyStore();
  for (const [uid, right, day] of [["a", true, 101], ["a", false, 103], ["b", true, 103], ["a", true, 104]]) {
    noteAnswer(store, uid, right, day * DAY);
    noteReading(store, uid, right, day * DAY, day);
    candidates({ words: [word("a"), word("b")], cards, store, now: day * DAY, plan: readingPlan(day) });
  }
  assert.equal(JSON.stringify([log, [...cards]]), before);
  assert.deepEqual(store.words.a.r.map((e) => e.slice(1)), [[GOOD, 101], [AGAIN, 103], [GOOD, 104]]);
  const byHand = answer(answer(answer(null, GOOD, 101), AGAIN, 103), GOOD, 104);
  assert.deepEqual(readingState(store.words.a), byHand, "the same memory model as the cards'");
});

test("a card's answer never changes the reading record, nor which reading words are due", () => {
  const store = emptyStore(), log = {}, cards = new Map([["a", known(30)], ["b", known(30)]]);
  for (const uid of ["a", "b"]) { noteAnswer(store, uid, true, 100 * DAY); noteReading(store, uid, true, 100 * DAY, 100); }
  const before = JSON.stringify(store);
  const list = () => candidates({ words: [word("a"), word("b")], cards, store, now: 103 * DAY, plan: readingPlan(103) }).map((c) => c.word.uid);
  const was = list();
  for (const rating of [AGAIN, AGAIN, GOOD]) recordAnswer({ cards, log, uid: "a", rating, ms: 900, now: 103 * DAY, today: 103 });
  assert.equal(JSON.stringify(store), before);
  assert.deepEqual(list(), was);
  const src = read("web/js/review/readsched.js") + read("web/js/review/readcheck.js") + read("web/js/review/readcheckview.js");
  assert.doesNotMatch(src, /recordAnswer|\/reviews|answerstep/, "nothing here writes the review log");
  for (const f of ["fsrs", "deck", "answerstep"]) assert.doesNotMatch(read(`web/js/review/${f}.js`), /from "\.\/read(check|sched|checkview)\.js"/);
});

test("which word: the most overdue for reading first, then today's order; one that isn't due rests", () => {
  const now = 100 * DAY, today = 100;
  const words = ["k", "t", "n", "late", "later", "rest", "again"].map(word);
  const cards = new Map(words.map((v) => [v.uid, known(v.uid === "k" ? 30 : 5)]));
  const store = emptyStore();
  noteTap(store, "t", "", 40);
  noteAnswer(store, "n", false, 1); noteAnswer(store, "n", false, 2);
  const did = (uid, right, day) => { noteAnswer(store, uid, right, day * DAY); noteReading(store, uid, right, day * DAY, day); };
  did("late", false, 97);            // due the day it was missed
  did("later", true, 90);            // due on day 92
  did("rest", true, 99);
  did("again", true, 99);
  noteTap(store, "again", "", 30);   // not due, but looked up again since: with the looked-up words
  const plan = readingPlan(today);
  const order = (extra) => candidates({ words, cards, store, now, plan, ...extra }).map((c) => `${c.word.uid}:${c.reason}`);
  assert.deepEqual(order(), ["later:due", "late:due", "n:need", "again:tap", "t:tap", "k:known"]);
  assert.equal(order({ skip: new Set(["later"]) })[0], "late:due");
  assert.deepEqual(order({ plan: null }), ["n:need", "again:tap", "t:tap", "k:known"], "off: today's order, records not looked at");
});

test("the record is kept with the word's reading data, reads back safely, and is not dropped for a mere tap", () => {
  const store = emptyStore();
  noteAnswer(store, "a", true, 5);
  assert.equal("r" in store.words.a, false, "nothing is recorded by the score itself");
  noteReading(store, "a", true, 5 * DAY, 5);
  assert.deepEqual(readStore(JSON.stringify(store)), store);
  const bad = readStore({ words: { a: { r: [[1, 3, 5], null, [1, "x", 5], [1, 3], "no"] }, b: { r: "x" }, c: { r: [] } } });
  assert.deepEqual(bad.words.a.r, [[1, 3, 5]]);
  assert.equal("r" in bad.words.b || "r" in bad.words.c, false);
  assert.equal(readingState(bad.words.b), null);
  assert.equal(readingState(undefined), null);
  assert.equal(noteReading(emptyStore(), "nobody", true, 1, 1).words.nobody, undefined);
  const big = emptyStore();
  for (let i = 0; i <= MAX_WORDS; i++) big.words[`u${i}`] = { need: false, touched: i, ...(i ? {} : { r: [[1, GOOD, 1]] }) };
  trimStore(big);
  assert.ok(big.words.u0 && !big.words.u1);
});

// ---------- in the reviewer ----------
/** The reviewer's readingChecks (readcheckview.js), lifted out and run with `on` switched on and `answers` given. */
function reviewer({ on = [], kept = {}, answers = [], day = 100, level = "few" }) {
  const src = read("web/js/review/readcheckview.js");
  const cut = (re) => src.match(re)[0].replace(/^export /, "");
  const body = [cut(/const planNow = .*\n/), cut(/function keepAnswer\([\s\S]*?\n\}/), cut(/export function readingChecks\([\s\S]*?\n\}\n/)].join("\n");
  const asked = [];
  const deps = {
    ...readcheck, ...readsched, uidOf,
    noteAnswer: (s, uid, right) => noteAnswer(s, uid, right, day * DAY),
    noteReading: (s, uid, right) => noteReading(s, uid, right, day * DAY, day),
    pickCheck: (o) => readcheck.pickCheck({ ...o, now: day * DAY }),
    feature: (id) => id === "reading_checks" || on.includes(id),
    readingLevel: () => level, readingDay: () => day, prefetch: () => {},
    loadStore: () => readStore(kept.store || null), saveStore: (s) => { kept.store = JSON.stringify(s); },
    loadPace: () => readPace(kept.pace || null), savePace: (p) => { kept.pace = JSON.stringify(p); },
    readingCard: ({ word: w }) => { asked.push(w.uid); return { done: Promise.resolve(answers.length ? answers.shift() : true), cancel() {} }; },
  };
  const names = Object.keys(deps);
  const make = new Function(...names, `${body}\nreturn readingChecks;`)(...names.map((n) => deps[n]));
  return { make, asked, kept };
}
/** One session of `n` cards, as pages/review.js runs it: the answers after which a check came. */
async function run(n, opts) {
  const { make, asked, kept } = reviewer(opts);
  const words = Array.from({ length: 60 }, (_, i) => word(`w${i}`));
  const reading = make({ words, cards: new Map(words.map((v, i) => [v.uid, known(100 - i)])) });
  const at = [];
  for (let i = 1; i <= n; i++) {
    reading.answered();
    if (n - i && reading.due(n - i)) { at.push(i); await reading.turn({ wrap: null, card: { style: {} }, actions: null }); }
  }
  return { at, asked, kept };
}

test("in the reviewer, all switches off: the same cards at the same places, the same things kept as before", async () => {
  // (before: a check after every 15 answers of this session, today's order, only the score written)
  const kept = { pace: '{"run":-1,"since":14,"short":1}' };
  const { at, asked } = await run(50, { answers: [true, false, null], kept });
  assert.deepEqual(at, [15, 30, 45]);
  assert.deepEqual(asked, ["w0", "w1", "w2"]);
  const same = emptyStore();
  noteAnswer(same, "w0", true, 100 * DAY); noteAnswer(same, "w1", false, 100 * DAY);
  assert.equal(kept.store, JSON.stringify(same));
  assert.equal(kept.pace, '{"run":-1,"since":14,"short":1}', "nothing of the gap is written");
  assert.deepEqual((await run(10, {})).at, []);
  assert.deepEqual((await run(50, { level: "off", on: IDS })).at, [], "Off stays off with every switch on");
});

test("in the reviewer, reading_gap: sooner after a miss, later after five right, counted on into the next session", async () => {
  const kept = {};
  assert.deepEqual((await run(60, { on: ["reading_gap"], kept, answers: [false, true, true, true, true, true] })).at, [15, 23, 38, 53]);
  assert.equal(kept.pace, '{"run":3,"since":7,"short":0}');
  assert.deepEqual((await run(24, { on: ["reading_gap"], kept })).at, [8, 23]);
  assert.deepEqual((await run(24, { on: ["reading_gap"], kept })).at, [], "five right: 25 now, and only 24 have gone by");
  assert.deepEqual((await run(24, { on: ["reading_gap"], kept })).at, [1], "but it does come, though no session is 25 long");
});

test("in the reviewer, reading_short: ten cards a day meet one a day", async () => {
  const kept = {};
  assert.deepEqual((await run(10, { on: ["reading_short"], kept, day: 100 })).at, [5]);
  assert.deepEqual((await run(10, { on: ["reading_short"], kept, day: 100 })).at, []);
  assert.deepEqual((await run(10, { on: ["reading_short"], kept, day: 101 })).at, [5]);
});

test("in the reviewer, reading_schedule: the answers are recorded, a missed word is asked again first, no more checks than before", async () => {
  const kept = {};
  const one = await run(50, { on: ["reading_schedule"], kept, answers: [true, false, true], day: 100 });
  assert.deepEqual(one.at, [15, 30, 45]);
  const two = await run(50, { on: ["reading_schedule"], kept, day: 101 });
  assert.deepEqual(two.at, [15, 30, 45]);
  assert.deepEqual(two.asked, ["w1", "w3", "w4"], "the missed one, then new ones; those recognised rest");
  const three = await run(20, { on: ["reading_schedule"], kept, day: 102 });
  assert.deepEqual(three.asked, ["w0"], "due again two days after it was recognised");
  assert.deepEqual(replay(readStore(kept.store).words.w1.r).reps, 2);
});

test("a check pays nothing, right or missed, and the round on Vocab feeds the record the same way", () => {
  const view = read("web/js/review/readcheckview.js");
  assert.doesNotMatch(view + read("web/js/review/readsched.js"), /\breward\(|rollCard|earned/);
  assert.equal(view.match(/keepAnswer\(store, uidOf\((?:pick\.)?word\), (?:right|got)\);/g).length, 2);
  assert.match(read("web/js/pages/review.js"), /reading\.due\(todo\.length\)/);
});

test("simulated: the record never adds checks beyond the setting's slots, and brings a missed word back", () => {
  for (const seed of [1, 2, 3]) {
    const plain = learner({ n: 20, raw: "few", seed }), kept = learner({ n: 20, raw: "few", schedule: true, seed });
    assert.deepEqual(kept.perDay, plain.perDay);
    assert.ok(kept.log.some((x) => x.reason === "due"));
  }
});
