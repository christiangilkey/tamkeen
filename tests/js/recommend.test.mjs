// What a game suggests when its cards are done: new words, or the ones known (web/js/review/recommend.js).
import test from "node:test";
import assert from "node:assert/strict";
import { BATCH, LOAD, MOST, habits, recommendNext } from "../../web/js/review/recommend.js";
import { reasonText } from "../../web/js/review/finishcard.js";
import { daysBehind } from "../../web/js/review/longgoal.js";

const on = { perDay: 20, started: 20, tomorrow: 40, usual: 60 };
const is = (o, pick, why, count) => { const r = recommendNext({ ...on, ...o }); assert.deepEqual([r.pick, r.why], [pick, why]); if (count != null) assert.equal(r.count, count); return r; };

test("today's goal not reached: a batch of five, or what is left of it", () => {
  assert.equal(is({ started: 5 }, "new", "today", 5).n, 15);
  is({ started: 17 }, "new", "today", 3);
});
test("a long-term goal says today's number, whatever the new words a day are: behind it counts the days, kindly", () => {
  assert.equal(is({ goal: { left: 12, days: 3 } }, "new", "behind", 5).n, 3);
  assert.equal(is({ goal: { left: 2, days: 0 } }, "new", "today", 2).n, 2);
  is({ started: 0, goal: { left: 0, days: 0 } }, "practice", "done");
  is({ perDay: 0, started: 0, goal: { left: 4, days: 0 } }, "new", "today", 4);
});
test("a heavy tomorrow or a hard day: practice, whatever the goal wants, and the number why", () => {
  assert.equal(is({ started: 0, tomorrow: 80, goal: { left: 12, days: 3 } }, "practice", "heavy").n, 80);
  assert.equal(is({ started: 0, asked: 20, missed: 8 }, "practice", "hard").n, 8);
  is({ started: 0, asked: 60, missed: 8 }, "new", "today");
  is({ started: 0, asked: 4, missed: 4 }, "new", "today");
});
test("the day's number reached: one small batch on a light day, then practice", () => {
  assert.equal(is({ tomorrow: 10 }, "new", "light", 5).n, 10);
  is({ tomorrow: 10, started: 25 }, "practice", "done");
  is({ tomorrow: 50 }, "practice", "done");
  is({ tomorrow: 10, goalOther: true }, "practice", "done");
});
test("no goal at all: tomorrow's reviews decide, and are the reason", () => {
  assert.equal(is({ perDay: 0, started: 0, tomorrow: 4 }, "new", "light", 5).n, 4);
  assert.equal(is({ perDay: 0, started: 0, tomorrow: 45 }, "practice", "tomorrow").n, 45);
  is({ perDay: 0, started: 12, tomorrow: 0 }, "new", "light");
  assert.equal(is({ perDay: 0, started: 30, tomorrow: 4 }, "practice", "enough").n, 30);
});
test("nothing to practise: new words", () => { is({ canPlay: false, perDay: 0, tomorrow: 500 }, "new", "start"); });
test("every reason says its number, also when it is one", () => {
  for (const why of ["today", "behind", "heavy", "hard", "light", "tomorrow", "enough"]) assert.match(reasonText({ why, n: 7 }), /\b7\b/, why);
  for (const why of ["today", "behind", "light"]) assert.doesNotMatch(reasonText({ why, n: 1 }), /words reach|days|reviews/, why);
  assert.match(reasonText({ why: "done" }), /Goal reached/);
});
test("days behind: the goal's own steady pace, whole days", () => {
  const goal = { target: 300, start: 0, end: 29 }; // (10 a day)
  assert.equal(daysBehind(goal, { behind: 28 }), 3);
  assert.equal(daysBehind(goal, { behind: 4 }), 0);
});
test("never past a sensible load: the batch fits under tomorrow's limit and is never more than ten", () => {
  assert.equal(is({ started: 0, tomorrow: 73 }, "new", "today").count, 2); // (60 a day: 75 is the limit)
  for (let tomorrow = 0; tomorrow < 200; tomorrow += 7) for (const usual of [0, 40, 90, 400]) for (const started of [0, 8, 20]) {
    const r = recommendNext({ perDay: 20, started, tomorrow, usual }), limit = Math.min(LOAD.most, Math.max(LOAD.least, Math.round(usual * LOAD.over)));
    assert.ok(r.count >= 1 && r.count <= Math.min(BATCH, MOST));
    if (r.pick === "new") assert.ok(tomorrow + r.count <= limit);
  }
});
test("the learner's usual day: the days with answers among the last fourteen; today's known words asked and missed", () => {
  const l = (day, kind, yes) => ({ day, kind, yes });
  const h = habits([l(99, "review", true), l(99, "again", true), l(97, "new", true), l(80, "review", true), l(100, "review", false), l(100, "review", true), l(100, "new", false), l(100, "again", false)], 100);
  assert.deepEqual(h, { usual: 1.5, asked: 2, missed: 1 });
});
