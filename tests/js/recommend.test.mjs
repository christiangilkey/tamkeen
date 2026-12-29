// What a game suggests when its cards are done: new words, or the ones known (web/js/review/recommend.js).
import test from "node:test";
import assert from "node:assert/strict";
import { BATCH, LOAD, MOST, habits, recommendNext } from "../../web/js/review/recommend.js";

const on = { perDay: 20, started: 20, tomorrow: 40, usual: 60 };
const is = (o, pick, why, count) => { const r = recommendNext({ ...on, ...o }); assert.deepEqual([r.pick, r.why], [pick, why]); if (count != null) assert.equal(r.count, count); return r; };

test("today's new words not reached: a batch of five, or what is left of them", () => {
  assert.equal(is({ started: 5 }, "new", "today", 5).n, 15);
  is({ started: 17 }, "new", "today", 3);
});
test("the day's new words done, the long-term goal still behind: a few more, said kindly", () => {
  is({ goal: { active: true, left: 12, behind: true } }, "new", "behind", 5);
  is({ goal: { active: true, left: 2, behind: false } }, "new", "today", 2);
});
test("a heavy tomorrow or a hard day: practice, whatever the goal wants", () => {
  assert.equal(is({ started: 0, tomorrow: 80, goal: { active: true, left: 12, behind: true } }, "practice", "heavy").n, 80);
  is({ started: 0, asked: 20, missed: 8 }, "practice", "hard");
  is({ started: 0, asked: 60, missed: 8 }, "new", "today");
  is({ started: 0, asked: 4, missed: 4 }, "new", "today");
});
test("goal reached and on track: practice", () => { is({ goal: { active: true, left: 0, behind: false } }, "practice", "done"); });
test("no goal: one small batch on a light day, then practice", () => {
  is({ tomorrow: 10 }, "new", "light", 5);
  is({ tomorrow: 10, started: 25 }, "practice", "newdone");
  is({ tomorrow: 50 }, "practice", "newdone");
  is({ tomorrow: 10, goalOther: true }, "practice", "newdone");
  is({ tomorrow: 10, goal: { active: false, left: 0 } }, "new", "light");
});
test("new words set to 0 a day: always practice, new words only as the other button", () => {
  assert.ok(is({ perDay: 0, started: 0, tomorrow: 0 }, "practice", "off").count >= 1);
});
test("nothing to practise: new words", () => { is({ canPlay: false, perDay: 0, tomorrow: 500 }, "new", "start"); });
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
