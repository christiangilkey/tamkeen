// Reading checks inside the games (prototype reading_in_games; the owner, 2026-12-28): the reviewer docked under a game
// lays them on its own card, at the learner's one share; to the game one is a card like any other, it pays the same
// whichever answer, and the review schedule never hears of it. The rules: review/readcheckview.js, pages/review.js.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { PROTOTYPES } from "../../web/js/prototype.js";
import * as readcheck from "../../web/js/review/readcheck.js";
import * as readsched from "../../web/js/review/readsched.js";
import { AGAIN, GOOD, answer as answerCard, replay } from "../../web/js/review/fsrs.js";
import { uidOf } from "../../web/js/review/deck.js";
import { newState, earn } from "../../web/js/game/rules.js";
import { lootState, rollAnswer } from "../../web/js/game/loot.js";
import { rng } from "../../web/js/game/genome.js";
import { CHECK, COPPER, GLOW, swapOf } from "../../web/js/game/cardart.js";

const read = (p) => readFileSync(new URL(`../../${p}`, import.meta.url), "utf8").replace(/\r\n/g, "\n");
const REVIEW = read("web/js/pages/review.js"), VIEW = read("web/js/review/readcheckview.js"), PLAY = read("web/js/game/reviewplay.js"), CSS = read("web/css/review.css");
const word = (uid) => ({ uid, id: uid, text: uid, meaning: `meaning of ${uid}`, sentence: `the ${uid} here`, translation: "" });
const known = (ivl) => ({ known: true, learning: false, ivl, s: ivl, due: 100 + ivl });
const MIN = 60000;

/** readcheckview.js readingChecks as a game's reviewer has it, with `kept` in place of this device's store. */
function game({ kept = {}, share = 30, clock = { now: Date.now() }, words = Array.from({ length: 40 }, (_, i) => word(`w${i}`)) } = {}) {
  const cut = (re) => VIEW.match(re)[0].replace(/^export /, "");
  const body = [cut(/const planNow = .*\n/), cut(/function keepAnswer\([\s\S]*?\n\}/), cut(/export function readingChecks\([\s\S]*?\n\}\n/)].join("\n");
  const deps = {
    ...readcheck, ...readsched, uidOf, AGAIN_MS: 30 * MIN, Date: { now: () => clock.now },
    noteAnswer: (s, uid, right) => readcheck.noteAnswer(s, uid, right, clock.now),
    noteReading: (s, uid, right) => readsched.noteReading(s, uid, right, clock.now),
    pickCheck: (o) => readcheck.pickCheck({ ...o, now: clock.now }),
    feature: () => true, prefetch: () => { kept.fetched = (kept.fetched || 0) + 1; }, fetchAgain: () => false,
    loadStore: () => readcheck.readStore(kept.store || null), saveStore: (s) => { kept.store = JSON.stringify(s); },
    readingShare: () => (typeof share === "function" ? share() : share), loadOwed: () => kept.owed || 0, saveOwed: (n) => { kept.owed = n; },
    readingCard: () => { throw new Error("no card of its own in a game"); },
  };
  const names = Object.keys(deps);
  const make = new Function(...names, `${body}\nreturn readingChecks;`)(...names.map((n) => deps[n]));
  const cards = new Map(words.map((v, i) => [v.uid, known(300 - i)]));
  return { open: () => make({ words, cards, inGame: true }), kept, clock, cards };
}
/** `n` attacks: every one opens the reviewer afresh and is one card, a check when one is laid. */
function attacks(n, opts, answer = () => true) {
  const g = game(opts), out = [];
  for (let i = 0; i < n; i++) {
    const reading = g.open(), it = reading.lay();
    if (it) { reading.keep(it, answer(i)); out.push(it.word.uid); } else { reading.answered(); out.push(""); }
    g.clock.now += 20000;
  }
  return { ...g, out };
}

test("a prototype of its own, off, and only by the one share of Vocab", () => {
  assert.equal(typeof PROTOTYPES.reading_in_games.released, "boolean");
  assert.match(PROTOTYPES.reading_in_games.name, /the owner, 2026-12-28: bring them into the games properly/);
  assert.match(VIEW, /export const readingInGames = \(\) => feature\("reading_checks"\) && feature\("reading_share"\) && feature\("reading_in_games"\);/);
  assert.match(REVIEW, /: readingInGames\(\) \? readingChecks\(\{ words: allWords, cards, inGame \}\) : null;/, "switched off: none under a game, as before");
  assert.match(REVIEW, /check = inGame && reading && !showBack \? reading\.lay\(\) : null;/);
  assert.match(REVIEW, /if \(reading && readingShareOn\(\)\) \$\("\.rv-reading"\)\.replaceChildren\(/, "the slider in the cards' settings, under a game too");
  assert.match(REVIEW, /\$\("\.rv-reading"\)\.hidden = !reading;/);
});

test("the share: of all the cards in a run of attacks, that many are checks, though each attack opens the cards anew", () => {
  for (const share of [10, 30, 50]) {
    const { out } = attacks(200, { share, words: Array.from({ length: 200 }, (_, i) => word(`w${i}`)) });
    const part = out.filter(Boolean).length / out.length;
    assert.ok(Math.abs(part - share / 100) < 0.02, `${share}: ${part}`);
    for (let i = 1; i < out.length; i++) assert.ok(!(out[i] && out[i - 1]), "never two together");
  }
  assert.equal(attacks(60, { share: 0 }).out.filter(Boolean).length, 0);
});

test("what is owed is shared with Vocab: earned there, laid here, and the other way", () => {
  const g = game({ kept: { owed: 0.9 }, share: 30 });
  let r = g.open();
  assert.equal(r.lay(), null);
  r.answered();
  assert.ok(g.kept.owed >= 1);
  r = g.open();
  const it = r.lay();
  assert.ok(it);
  r.keep(it, false);
  assert.ok(g.kept.owed < 1);
});

test("Cancel: an unanswered check stays owed and is the same word at the next attack; nothing is written", () => {
  const g = game({ kept: { owed: 1.2 } });
  const first = g.open().lay(), again = g.open().lay();
  assert.equal(first.word.uid, again.word.uid);
  assert.equal(g.kept.owed, 1.2);
  assert.equal(g.kept.store, undefined);
  // and the normal card under it isn't the one a cancelled attack keeps (reviewplay.js `same`)
  assert.match(REVIEW, /onTable = check \? "" : uidOf\(todo\[0\]\);/);
});

test("too few words: fewer come, a word isn't asked again within half an hour, and the normal card is there at once", () => {
  const { out } = attacks(30, { share: 50, words: [word("a"), word("b")] }, () => false);
  assert.deepEqual(out.filter(Boolean), ["a", "b"]);
  const none = attacks(20, { share: 50, words: [] });
  assert.equal(none.out.filter(Boolean).length, 0);
  assert.ok(none.kept.owed <= 1 + readsched.perCard(50), "nothing piles up");
  const later = game({ kept: { store: JSON.stringify({ words: { a: { n: 1, ok: 0, run: -2, need: true, at: Date.now() - 31 * MIN, touched: 1 } } }), owed: 1.1 }, words: [word("a")] });
  assert.equal(later.open().lay().word.uid, "a");
  const calls = attacks(30, { share: 30 });
  assert.equal(calls.kept.fetched, undefined, "an attack doesn't ask the learner's AI for sentences every time");
});

/** pages/review.js gradeCheck, run on stand-ins that write down what it does. */
async function answer(rating, { practising = null, state = newState(7), seed = 5 } = {}) {
  const src = /  async function gradeCheck\([\s\S]*?\n  \}\n/.exec(REVIEW)[0];
  const did = { kept: [], told: [], sent: 0, xp: 0 };
  const watch = () => ({ stop() {}, ms: () => 4000 });
  const rand = rng(seed), now = new Date(2026, 11, 28, 12);
  const deps = {
    check: { word: word("book") }, uidOf, GOOD, practising, here() {}, cardWatch: watch(), tableWatch: watch(), inGame: false, sideWatch: watch(), session: { xp: 0, streak: 7, answered: 3 },
    reading: { keep: (c, right) => did.kept.push([c.word.uid, right]) },
    reward: (e) => { did.reward = e; return earn(state, e, { rand, now }); },
    rollCard: (ctx) => { did.roll = ctx; return rollAnswer(state, { source: "cards", ...ctx }, rand, now); },
    cardMoves: null, buzz() {}, cheer() {}, finds: Array(10).fill(0), chipsFor: () => ({ big: false, main: null, more: [] }), clearChips() {}, header() {},
    onAnswer: (a) => did.told.push(a), leaves: async (o) => { did.left = o; },
    send: () => { did.sent++; }, recordAnswer: () => { did.sent++; }, undo: { push: () => { did.sent++; } }, record: null,
  };
  const names = Object.keys(deps);
  await new Function(...names, `let busy = false;\n${src}\nreturn gradeCheck;`)(...names.map((n) => deps[n]))(rating);
  return { did, state, src };
}

test("the same pay for both answers: XP, roll and what the game hears; no run of right answers begun or ended", async () => {
  const run = async (rating) => { const state = newState(7); lootState(state, new Date(2026, 11, 28, 12)).streak = 12; return answer(rating, { state }); };
  const yes = await run(GOOD), no = await run(AGAIN);
  assert.deepEqual(yes.state, no.state, "the saved game is the same to the last coin");
  assert.equal(yes.state.loot.streak, 12);
  assert.equal(yes.did.told[0].lucky.rolled, true, "a missed one rolls too");
  assert.deepEqual(yes.did.told[0].lucky, no.did.told[0].lucky);
  assert.deepEqual(yes.did.reward, { type: "review", quiet: true });
  assert.equal(yes.did.roll.uid, "reading:book", "the word's normal card still rolls in full that day");
  const hears = ({ remembered, rating, lucky, earned, ...rest }) => rest;
  assert.deepEqual(hears(yes.did.told[0]), hears(no.did.told[0]));
  assert.deepEqual(yes.did.kept, [["book", true]]);
  assert.deepEqual(no.did.kept, [["book", false]]);
});

test("the schedule never hears of it: nothing recorded, sent or put with Undo, and no spot check that could change a card", async () => {
  const { did, src } = await answer(AGAIN);
  assert.equal(did.sent, 0);
  assert.equal(did.told[0].entry, null);
  assert.equal(did.told[0].check, true);
  assert.doesNotMatch(src, /recordAnswer|send\(|\blog\b|undo\.|cards\.set|speedAnswered|noteAnswer/);
  assert.match(PLAY, /if \(a\.remembered && !a\.check && !hold && wantsCheck\(\)\)/);
  assert.match(REVIEW, /if \(check\) return gradeCheck\(rating, from\);\n\s+if \(practising\) return practiseAnswer/);
  assert.match(REVIEW, /else if \(check\) return;/, "the normal card's keys (its audio, notes, Delete) don't reach the card waiting under it");
});

test("in a practice round it is a card of that round: the game's moment, and no pay", async () => {
  const state = newState(7), before = JSON.stringify(state);
  const { did } = await answer(GOOD, { practising: { title: "", words: [] }, state });
  assert.equal(JSON.stringify(state), before);
  assert.equal(did.told[0].again, true);
  assert.deepEqual(did.kept, [["book", true]]);
});

test("the look: a copper sheet unlike every element's, its letters at 7 to 1, and a long sentence only in smaller letters", () => {
  assert.equal(CHECK in GLOW, false);
  assert.ok(swapOf(CHECK).has(0xd4ac6a), "the straw itself changes, not only the border");
  const app = read("web/css/app.css"), colour = (n) => new RegExp(`--${n}: (#[0-9a-f]{6});`).exec(app)[1];
  const lum = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255).map((x) => (x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4)).reduce((s, x, i) => s + x * [0.2126, 0.7152, 0.0722][i], 0);
  assert.ok((lum(colour("copper-ink")) + 0.05) / (lum(colour("copper")) + 0.05) >= 7);
  assert.equal(swapOf(CHECK).get(0xd4ac6a), parseInt(colour("copper").slice(1), 16));
  assert.equal(COPPER.length, 3);
  const sizes = /export const CHECK_SIZES = (\[[^\]]+\]);/.exec(VIEW)[1];
  const fit = new Function("face", `const CHECK_SIZES = ${sizes};${/export function fitCheck\(face\) \{([\s\S]*?)\n\}/.exec(VIEW)[1]}`);
  const face = (needs) => { let k = 1; const el = { clientHeight: 200, clientWidth: 300, scrollWidth: 300, querySelector: () => ({ classList: { toggle: (_, on) => { el.short = on; } } }), style: { setProperty: (_, v) => { k = Number(v); } }, get scrollHeight() { return needs * k; }, get k() { return k; } }; return el; };
  const short = face(150), long = face(300), huge = face(900);
  for (const f of [short, long, huge]) fit(f);
  assert.equal(short.k, 1);
  assert.ok(long.k < 1 && long.scrollHeight <= 201);
  assert.deepEqual([short.short, long.short, huge.short], [false, false, true]);
  assert.equal(huge.k, 0.5, "the smallest that can be read; the rest scrolls");
  assert.match(CSS, /\.rc-in \{ min-height: 100%;/, "never a height of its own");
});

test("a fight's own menu has the share of reading checks: the same one value", () => {
  const ui = read("web/js/components/readingshare.js"), at = ui.slice(ui.indexOf("export function readingShareLine"), ui.indexOf("/** Settings, Review cards: the control"));
  assert.match(at, /feature\("reading_in_games"\)\) return null/); assert.match(at, /slider\.value = String\(readingShare\(\)\); slider\.oninput = \(\) => \{ setReadingShare\(slider\.value\)/);
  assert.match(read("web/js/game/livebattle-ui.js"), /const share = CARDS \|\| ADV \? readingShareLine\(\) : null;/); assert.match(read("web/js/game/advresume-ui.js"), /"stay", dress, dress && pausePageOn\(\) \? checksPart\(\) : readingShareLine\(\)\)/);
});

// A player whose cards are all young (Chris, 2026-12-29: "I haven't gotten the 30% of the forward translation cards at all
// in my entire run yet"): 45 words answered once, three days ago, under the real memory model.
const DAY0 = readsched.readingDay();
const once = (day) => replay([[1, GOOD, day]]);
function youngRun(n, { words, state = () => once(DAY0 - 3), practice = false }) {
  const g = game({ words }), log = [];
  for (const [i, v] of words.entries()) { const c = state(i); if (c) g.cards.set(v.uid, c); else g.cards.delete(v.uid); }
  const before = JSON.stringify([...g.cards]);
  let k = 0;
  for (let i = 0; i < n; i++) {
    const reading = g.open(), it = reading.lay();
    if (it) { reading.keep(it, i % 2 === 0); log.push(it.word.uid); }
    else { if (!practice && k < words.length) { const u = words[k++].uid; g.cards.set(u, answerCard(g.cards.get(u) || null, GOOD, DAY0)); } reading.answered(); log.push(""); }
    g.clock.now += 20000;
  }
  return { ...g, log, before, checks: log.filter(Boolean) };
}
const many = (n) => Array.from({ length: n }, (_, i) => word(`w${i}`));

test("only young cards: the share comes all the same, on due cards and in practice, each word once", () => {
  for (const practice of [false, true]) {
    const r = youngRun(40, { words: many(45), practice });
    assert.ok(Math.max(...[...r.cards.values()].map((c) => c.ivl)) < readcheck.LONG_KNOWN_DAYS, "none is known for a long time");
    assert.ok(Math.abs(r.checks.length - 12) <= 1, `${practice ? "practice" : "due"}: ${r.checks.length} of 40`);
    assert.equal(new Set(r.checks).size, r.checks.length);
    if (practice) assert.equal(JSON.stringify([...r.cards]), r.before, "a check never moves a card");
  }
});

test("young cards: never a word first seen today, still being learned or never answered; long-known words go first", () => {
  const states = [once(DAY0), replay([[1, GOOD, DAY0 - 5], [2, AGAIN, DAY0]]), replay([[1, AGAIN, DAY0 - 1]]), null];
  assert.deepEqual(youngRun(40, { words: many(4), state: (i) => states[i], practice: true }).checks, []);
  const mixed = youngRun(12, { words: many(3), state: (i) => [once(DAY0 - 3), known(40), { ...known(9), first: DAY0 - 20 }][i], practice: true });
  assert.deepEqual(mixed.checks, ["w1", "w2", "w0"], "the longest wait first");
});

test("the learner's AI isn't asked for sentences for young words", () => {
  const src = VIEW.slice(VIEW.indexOf("function prefetch("), VIEW.indexOf("/** How many of `words` need reading practice"));
  assert.match(src, /candidates\(\{ words, cards, store, withoutSentence: true, plan: planNow\(\) \}\)/);
  const words = [{ ...word("a"), sentence: "" }], cards = new Map([["a", once(DAY0 - 3)]]), store = readcheck.emptyStore();
  assert.equal(readcheck.candidates({ words, cards, store, withoutSentence: true }).length, 0);
  assert.equal(readcheck.candidates({ words, cards, store, withoutSentence: true, today: DAY0 }).length, 1);
});
