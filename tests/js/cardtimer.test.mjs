// The reviewer's timers (web/js/review/cardtimer.js): the stopwatch that stops while the app is
// hidden, the session clock's text, and the timer settings.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { GOAL_CHOICES, HERE_MS, clockText, goalSeconds, presence, setClocks, setTimer, stopwatch, timerSettings } from "../../web/js/review/cardtimer.js";

test("the stopwatch counts only while it runs and the app is in front", () => {
  let now = 0;
  const w = stopwatch(() => now);
  w.start();
  now = 5000;
  assert.equal(w.ms(), 5000);
  w.pause();             // the app hidden for 20 s
  now = 25000;
  assert.equal(w.ms(), 5000);
  w.resume();
  now = 27000;
  assert.equal(w.ms(), 7000);
  w.stop();              // the card answered
  now = 40000;
  assert.equal(w.ms(), 7000);
  w.pause(); w.resume(); // coming back to the app doesn't start a stopped stopwatch
  now = 50000;
  assert.equal(w.ms(), 7000);
  w.go();                // carry on from there ("Learn more" after the end of a session)
  now = 51000;
  assert.equal(w.ms(), 8000);
  w.start();             // the next card: from zero
  assert.equal(w.ms(), 0);
});

test("a stopwatch started while the app is hidden waits for it to come back", () => {
  let now = 0;
  const w = stopwatch(() => now);
  w.pause();
  w.start();
  now = 9000;
  assert.equal(w.ms(), 0);
  w.resume();
  now = 10000;
  assert.equal(w.ms(), 1000);
});

test("the session clock reads like a clock", () => {
  assert.deepEqual([0, 999, 42000, 65000, 12 * 60000 + 5000, 3600000 + 2 * 60000 + 10000].map(clockText),
    ["0:00", "0:00", "0:42", "1:05", "12:05", "1:02:10"]);
  assert.equal(clockText(-5), "0:00");
});

test("timer settings: on at first, 'Auto' goal, a chip's goal or one typed in (5 to 300 s) kept", () => {
  const store = new Map();
  globalThis.localStorage = { getItem: (k) => (store.has(k) ? store.get(k) : null), setItem: (k, v) => store.set(k, String(v)) };
  try {
    assert.deepEqual(timerSettings(), { bar: true, clock: true, goal: "auto" });
    setTimer("bar", false);
    setTimer("goal", 20);
    assert.deepEqual(timerSettings(), { bar: false, clock: true, goal: 20 });
    setTimer("goal", 17);  // typed in (review/customchip.js): kept
    assert.equal(timerSettings().goal, 17);
    for (const bad of [4, 301, 12.5, "12"]) setTimer("goal", bad);  // out of range or not a whole number: ignored
    assert.equal(timerSettings().goal, 17);
    store.set("reviewCardGoal", "\"soon\"");
    assert.equal(timerSettings().goal, "auto", "a stored value that makes no sense");
  } finally {
    delete globalThis.localStorage;
  }
  assert.ok(GOAL_CHOICES.includes("auto"));
  assert.equal(goalSeconds("auto", 15), 15);
  assert.equal(goalSeconds(30, 15), 30);
});

// ----- the clocks can't be left stopped (the owner's Android phone, v0.88.0: "my reviews are getting stuck with the
// timer ... the no roll for this one ... gets stuck on that does not count") -----

test("away is what the page says now; a tap shows the learner is here for a while; 'hidden' said anew ends that", () => {
  let now = 1000000;
  const doc = { hidden: false };
  const p = presence(doc, { now: () => now });
  assert.equal(p.away, false);
  doc.hidden = true;  // (no event needed: it is asked afresh)
  assert.equal(p.away, true);
  doc.hidden = false;
  assert.equal(p.away, false, "shown again, with or without an event");
  // a phone whose page goes on saying "hidden" while the learner answers cards
  doc.hidden = true;
  assert.equal(p.away, true);
  p.acted();
  assert.equal(p.away, false, "a card was turned: the learner is here");
  now += HERE_MS - 1;
  assert.equal(p.away, false);
  now += 1;
  assert.equal(p.away, true, "nothing done for a minute: the page's word counts again");
  p.acted();
  assert.equal(p.away, false);
  p.hid();  // the page says "hidden" anew: the app really went away now
  assert.equal(p.away, true);
  assert.equal(HERE_MS, 60000);
});

test("the clocks are set from how things stand: a 'shown again' that never comes can't leave them stopped", () => {
  let now = 0;
  const clock = () => stopwatch(() => now);
  const session = clock().go(), table = clock(), card = clock(), side = clock();
  const all = { always: [session, table], attention: [card, side] };
  const set = (away, held) => setClocks(away, held, all);
  for (const w of [table, card, side]) w.start();
  set(false, false);
  now = 2000;
  set(true, false);   // the app hidden
  now = 30000;
  assert.deepEqual([session, table, card, side].map((w) => w.ms()), [2000, 2000, 2000, 2000]);
  set(false, false);  // the next tick finds it in front again: no "shown" event came
  now = 31000;
  assert.deepEqual([session, table, card, side].map((w) => w.ms()), [3000, 3000, 3000, 3000]);
  // a card put on the table while the clocks wait runs from the next tick (it used to read 0 ms for good: "Too fast")
  set(true, false);
  for (const w of [table, card, side]) w.start();
  now = 40000;
  assert.equal(card.ms(), 0);
  set(false, false);
  now = 42500;
  assert.deepEqual([table, card, side].map((w) => w.ms()), [2500, 2500, 2500]);
  // something else holds the learner (typing, a tool, a box): the card's time and its countdown wait, the rest runs
  set(false, true);
  now = 50000;
  assert.deepEqual([table.ms(), card.ms(), side.ms()], [10000, 2500, 2500]);
  set(false, true);   // (said twice: nothing more happens)
  set(false, false);
  set(false, false);
  now = 51000;
  assert.deepEqual([table.ms(), card.ms(), side.ms()], [11000, 3500, 3500]);
  // an answered card's clocks are stopped, and setting the clocks never starts them again
  card.stop(); side.stop(); table.stop();
  set(true, false);
  set(false, false);
  now = 60000;
  assert.deepEqual([table.ms(), card.ms(), side.ms()], [11000, 3500, 3500]);
  assert.equal(session.ms(), 60000 - 28000 - 9000, "the session's clock: all but the time away");
});

test("the reviewer sets its clocks at every tick, counts no pause on one event, and stops the countdown at the answer", () => {
  const js = readFileSync(new URL("../../web/js/pages/review.js", import.meta.url), "utf8");
  const part = (from, to) => js.slice(js.indexOf(from), js.indexOf(to, js.indexOf(from)));
  // one place sets the clocks, from the app being away and the learner being held
  assert.match(js, /setClocks\(gone, held, \{ always: \[sessionWatch, tableWatch\], attention: \[cardWatch, sideWatch\] \}\);/);
  assert.match(js, /const sideTicker = setInterval\(\(\) => \{ syncClocks\(\); if \(!away\) watchSide\(\); \}, 200\);/);
  assert.match(js, /const ticker = setInterval\(\(\) => \{ if \(!away\) tick\(\); \}, 1000\);/);
  // the page's "hidden" is read in one place only, where the page itself says so; nothing else pauses or resumes a clock
  assert.equal(js.split("document.hidden").length - 1, 1);
  assert.match(js, /if \(document\.hidden\) appFront\.hid\(\);\n    syncClocks\(\);/);
  for (const w of ["sessionWatch", "cardWatch", "sideWatch", "tableWatch"]) {
    assert.ok(!js.includes(`${w}.pause(`) && !js.includes(`${w}.resume(`), `${w} is paused and resumed by setClocks alone`);
  }
  assert.ok(!/w\.pause\(\)|w\.resume\(\)/.test(js));
  // a card turned, answered or taken back, and any tap in the reviewer, show the learner to be here
  assert.match(js, /el\.addEventListener\("pointerdown", here, true\);/);
  for (const [name, next] of [["async function flip()", "busy = true;"], ["async function grade(", "busy = true;"], ["function takeBack()", "flushEdits();"]]) {
    assert.match(part(name, next), /\n    here\(\);\n/, name);
  }
  // the answer stops the card's countdown before anything is awaited (a big find plays for seconds in the card's place)
  const grade = part("async function grade(", "const { before, entry } = recordAnswer(");
  assert.match(grade, /cardWatch\.stop\(\);[^\n]*\n    tableWatch\.stop\(\);\n(?:    \/\/[^\n]*\n)*    sideWatch\.stop\(\);\n    bar\.firstElementChild\.style\.animationPlayState = "paused";/);
  assert.ok(!grade.includes("await "));
  // the streak's number is painted with the answer; "too fast" goes by the time on the table
  assert.match(js, /saveRecord\(record\);\n      paintSpeed\(\);/);
  assert.match(js, /rollCard\(\{ correct: remembered, ms: inGame \? Infinity : Math\.max\(entry\[3\], tableWatch\.ms\(\)\) \+ carryMs, uid,/);
  // a new card's or side's clocks start from how things stand
  assert.match(part("function startSide()", "startBar();"), /sideWatch\.start\(\);\n    syncClocks\(\);/);
  assert.match(part("function show(showBack = false)", "startSide();"), /cardWatch\.start\(\);\n    tableWatch\.start\(\);/);
  // a box that holds the countdown has to be on screen
  assert.match(js, /\.cue-box"\)\]\.some\(\(box\) => box\.getClientRects\(\)\.length > 0\),/);
  // closing the reviewer takes every listener away
  for (const off of ['document.removeEventListener("visibilitychange", onVisible);', 'window.removeEventListener("pageshow", onVisible);', 'window.removeEventListener("focus", onVisible);']) {
    assert.ok(js.includes(off), off);
  }
});
