// How many reading checks (reverse cards) come, and which word each asks: the prototypes reading_share and
// reading_schedule (the owner, 2026-12-22: review/readsched.js). With both off nothing differs from before.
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
const { DEFAULT_SHARE, FROM_LEVEL, SHARE_MAX, SHARE_STEP, checksFor, cleanShare, isOwed, noteReading, owedAfter, perCard, readingPlan, readingState } = readsched;
const read = (p) => readFileSync(new URL(`../../${p}`, import.meta.url), "utf8").replace(/\r\n/g, "\n");
const DAY = 86400000;
const word = (uid) => ({ uid, id: uid, text: uid, meaning: `meaning of ${uid}`, sentence: `the ${uid} here`, translation: "" });
const known = (ivl) => ({ known: true, learning: false, ivl, s: ivl, due: 100 + ivl });
const IDS = ["reading_share", "reading_schedule"];

test("two prototypes with dates, each with its own switch; the two they took the place of are gone", () => {
  assert.equal("reading_gap" in PROTOTYPES || "reading_short" in PROTOTYPES, false);
  for (const id of IDS) {
    assert.equal(typeof PROTOTYPES[id].released, "boolean", id);  // (the release turns them on)
    assert.match(PROTOTYPES[id].since, /^\d{4}-\d{2}-\d{2}$/);
  }
});

// ---------- how many ----------
test("the share: whole steps of 5 from 0 to 50%, 30% until the learner chooses, and the old setting kept at about the rate it had", () => {
  assert.deepEqual([SHARE_MAX, SHARE_STEP], [50, 5]);
  assert.deepEqual([0, "15", 12, 13, 50, 51, 100, -5].map((x) => cleanShare(x)), [0, 15, 10, 15, 50, 50, 50, 0]);
  assert.deepEqual([null, "", "x", undefined, NaN].map((x) => cleanShare(x, 15)), [15, 15, 15, 15, 15]);
  assert.equal(DEFAULT_SHARE, 30, "the owner, 2026-12-28");
  assert.equal(cleanShare(null), 30);
  assert.deepEqual(FROM_LEVEL, { off: 0, few: 5, more: 15 });
  assert.deepEqual(Object.keys(FROM_LEVEL), Object.keys(readcheck.LEVELS));
  for (const [level, share] of Object.entries(FROM_LEVEL)) {
    const was = readcheck.LEVELS[level] ? 1 / readcheck.LEVELS[level] : 0;
    assert.ok(Math.abs(perCard(share) - was) < 0.02, level);
  }
  assert.deepEqual([5, 10, 15, 20, 30, 50].map((x) => checksFor(x, 20)), [1, 2, 4, 5, 9, 20], "what the setting says of 20 cards");
});

test("the default reaches those who never chose; a moved slider, Off, A few and More often stay as they were", () => {
  const had = globalThis.localStorage, kept = new Map();
  globalThis.localStorage = { getItem: (k) => (kept.has(k) ? kept.get(k) : null), setItem: (k, v) => kept.set(k, String(v)), removeItem: (k) => kept.delete(k) };
  try {
    const share = (level, slider) => { kept.clear(); if (level) readcheck.setReadingLevel(level); if (slider !== undefined) readsched.setReadingShare(slider); return readsched.readingShare(); };
    assert.equal(share(), 30);
    assert.equal(kept.size, 0, "reading it writes nothing: the default stays a default");
    assert.deepEqual([share("off"), share("more"), share("few")], [0, 15, 5], "A few chosen by hand is a choice too");
    kept.clear();
    kept.set(readcheck.LEVEL_KEY, "\"nonsense\"");
    assert.equal(readsched.readingShare(), 30, "nothing readable kept: nothing chosen");
    assert.deepEqual([share(null, 5), share("few", 10), share("more", 0), share("off", 50)], [5, 10, 0, 50]);
  } finally { globalThis.localStorage = had; }
});

/** `days` sessions of `n` cards at `share`: the answers after which a check came, day by day. `ready`: is there a word? */
function days(share, n, count, ready = () => true) {
  let owed = 0;
  return Array.from({ length: count }, (_, day) => {
    const at = [];
    for (let i = 1; i <= n; i++) {
      owed = owedAfter(owed, share);
      if (i < n && isOwed(owed, share) && ready(day, i)) { at.push(i); owed = Math.max(0, owed - 1); }
    }
    return at;
  });
}

test("checks come evenly spread, to the share asked for, and never two together", () => {
  assert.deepEqual(days(5, 60, 1), [[19, 38, 57]]);
  assert.deepEqual(days(10, 40, 1), [[9, 18, 27, 36]]);
  assert.deepEqual(days(20, 20, 1), [[4, 8, 12, 16]]);
  assert.deepEqual(days(50, 10, 1), [[1, 2, 3, 4, 5, 6, 7, 8, 9]]);
  for (let share = 5; share <= SHARE_MAX; share += 5) {
    const [at] = days(share, 2000, 1);
    const real = at.length / (2000 + at.length);
    assert.ok(Math.abs(real - share / 100) < 0.002, `${share}%: ${real}`);
    const gaps = at.slice(1).map((x, i) => x - at[i]);
    assert.ok(Math.max(...gaps) - Math.min(...gaps) <= 1, `${share}%: evenly`);
  }
  assert.deepEqual(days(0, 500, 1), [[]]);
});

test("short sessions get their share, carried on from day to day", () => {
  const ten = days(5, 10, 28);
  assert.equal(ten.flat().length, 14, "ten cards a day at 5%: about one every other day");
  assert.ok(ten.every((x) => x.length <= 1));
  assert.equal(days(10, 3, 30).flat().length, 9, "even three cards a day");
  assert.deepEqual(days(50, 1, 5).flat(), [], "one card: nothing to come before");
});

test("with no word ready none are saved up: they don't come all at once later", () => {
  const got = days(20, 20, 3, (day) => day === 2);
  assert.deepEqual(got, [[], [], [1, 4, 8, 12, 16]]);
  assert.ok(owedAfter(50, 50) <= 2);
  assert.equal(isOwed(3, 0), false, "off is off, whatever was earned");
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
function reviewer({ on = [], kept = {}, answers = [], day = 100, level = "few", share = 5 }) {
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
    readingShare: () => (typeof share === "function" ? share() : share),
    loadOwed: () => kept.owed || 0, saveOwed: (n) => { kept.owed = n; },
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
    if (n - i && reading.due()) { at.push(i); await reading.turn({ wrap: null, card: { style: {} }, actions: null }); }
  }
  return { at, asked, kept };
}

test("in the reviewer, both switches off: the same cards at the same places, the same things kept as before", async () => {
  // (before: a check after every 15 answers of this session, or 6, today's order, only the score written)
  const kept = {};
  const { at, asked } = await run(50, { answers: [true, false, null], kept, share: 50 });
  assert.deepEqual(at, [15, 30, 45]);
  assert.deepEqual(asked, ["w0", "w1", "w2"]);
  const same = emptyStore();
  noteAnswer(same, "w0", true, 100 * DAY); noteAnswer(same, "w1", false, 100 * DAY);
  assert.equal(kept.store, JSON.stringify(same));
  assert.deepEqual(Object.keys(kept), ["store"], "nothing earned towards a share is written");
  assert.deepEqual((await run(20, { level: "more" })).at, [6, 12, 18]);
  assert.deepEqual((await run(10, {})).at, []);
  assert.deepEqual((await run(50, { level: "off" })).at, []);
});

test("in the reviewer, reading_share: the share alone decides, whatever the old setting says", async () => {
  assert.deepEqual((await run(20, { on: IDS, share: 20, level: "off" })).at, [4, 8, 12, 16]);
  assert.deepEqual((await run(50, { on: IDS, share: 0, level: "more" })).at, []);
  const kept = {};
  const counts = [];
  for (let day = 100; day < 104; day++) counts.push((await run(10, { on: IDS, kept, day })).at.length);
  assert.deepEqual(counts, [0, 1, 0, 1], "ten cards a day at 5%");
  let share = 0;
  const words = await run(20, { on: IDS, share: () => (share === 0 ? (share = 10, 0) : 50) });
  assert.ok(words.at.length > 10, "changed in the middle of a session, it counts from the next card");
});

test("in the reviewer, too few words ready: fewer checks, each word once a session", async () => {
  const got = await run(100, { on: IDS, share: 50, kept: {} });
  assert.equal(got.at.length, 60, "sixty words there are");
  assert.equal(new Set(got.asked).size, 60);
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
  assert.doesNotMatch(view + read("web/js/review/readsched.js"), /\breward\(|rollCard|cheer\(/);
  assert.equal(view.match(/keepAnswer\(store, uidOf\((?:pick\.)?word\), (?:right|got)\);/g).length, 3); // (the third: a check in a game, readgames.test.mjs)
});

test("simulated: the record never adds checks beyond the share, and brings a missed word back", () => {
  for (const seed of [1, 2, 3]) {
    const plain = learner({ n: 20, share: 20, seed }), kept = learner({ n: 20, share: 20, schedule: true, seed });
    assert.deepEqual(kept.perDay, plain.perDay);
    assert.ok(kept.log.some((x) => x.reason === "due"));
  }
});

test("the setting: one control, in the reviewer and in both Settings pages, with the note about the schedule", () => {
  const control = read("web/js/components/readingshare.js");
  assert.match(control, /type="range" min="0" max="\$\{SHARE_MAX\}" step="\$\{SHARE_STEP\}"/);
  assert.match(control, /Only your normal cards set your review schedule/);
  assert.match(control, /Fewer come when not enough words are ready/);
  assert.doesNotMatch(control.replace(/^\/\/.*$/gm, ""), /forward|reverse/i, "the app's own words for the two kinds of card");
  assert.match(read("web/js/pages/review.js"), /if \(reading && readingShareOn\(\)\) \$\("\.rv-reading"\)\.replaceChildren/);
  for (const p of ["web/js/pages/settings.js", "mobile/src/js/pages/settings.js"]) {
    assert.match(read(p), /reviews: readingShareCard,/);
    assert.match(read(p), /reviews: \(\) => readingShareSummary\(\),/);
  }
  assert.match(read("web/js/components/settingsui.js"), /\{ id: "reviews",[^}]*prototype: "reading_share" \}/);
  assert.match(read("web/js/padscreens.js"), /reviews: "reading_share"/, "a controller steps over the section while it is hidden");
  assert.match(read("mobile/scripts/build-www.mjs"), /"js\/components\/readingshare\.js"/);
});
