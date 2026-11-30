// One streak (prototype "one_streak"; the owner, 2026-11-29: "Streaks I choose A, but the animated one should go where the
// other one is, in fact i think the 20 minutes a day thing for game streak should be removed"): the flashcard streak
// (review/streak.js) is the only streak, shown in the game's bar; the game's streak freezes guard it; the game's daily
// minutes goal and its goal streak are gone, and finishing the day's flashcards pays the day instead (rules.js flameDay).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

// Prototype mode on: this is a prototype.
const store = new Map([["tamkeenPrototype", "1"]]);
globalThis.localStorage = { getItem: (k) => (store.has(k) ? store.get(k) : null), setItem: (k, v) => store.set(k, String(v)), removeItem: (k) => store.delete(k) };

const { GOOD } = await import("../../web/js/review/fsrs.js");
const { plan, states } = await import("../../web/js/review/deck.js");
const { freezeGap, streak, streakUntil } = await import("../../web/js/review/streak.js");
const R = await import("../../web/js/game/rules.js");
const { meets } = await import("../../web/js/game/idle.js");
const { combine } = await import("../../web/js/game/merge.js");
const { PROTOTYPES } = await import("../../web/js/prototype.js");

const root = new URL("../../", import.meta.url);
const read = (p) => readFileSync(new URL(p, root), "utf8");

const D = 20000; // a day number to start from
const words = (n) => Array.from({ length: n }, (_, i) => ({ uid: `w${i}`, id: `w${i}`, text: `كلمة${i}`, meaning: `m${i}`, created_at: 1 }));
let clock = 1e12;
function study(list, log, day, goal = 5) {
  const p = plan(list, states(log), day, goal);
  for (const v of [...p.due, ...p.fresh]) (log[v.uid] = log[v.uid] || []).push([clock++, GOOD, day, 5000]);
  return log;
}
/** Five days studied (D .. D+4), then none. */
function fiveDays() {
  const list = words(60);
  const log = {};
  for (let d = D; d < D + 5; d++) study(list, log, d);
  return { list, log };
}

test("a day a streak freeze covered is passed over: the streak carries on without it adding", () => {
  const { list, log } = fiveDays();
  // D+5 missed, today D+6 not done yet
  assert.equal(streak(list, log, { today: D + 6, goal: 5 }).days, 0, "without a freeze it is gone");
  const s = streak(list, log, { today: D + 6, goal: 5, frozen: new Set([D + 5]) });
  assert.deepEqual([s.days, s.through, s.alive, s.today], [5, D + 4, D + 5, "open"]);
  // a friend sees it until the end of the day after the covered one, so all of today is there to keep it
  assert.equal(streakUntil(s.alive), streakUntil(D + 5));
  // studied today as well: it adds today
  study(list, log, D + 6);
  assert.equal(streak(list, log, { today: D + 6, goal: 5, frozen: new Set([D + 5]) }).days, 6);
  // no streak: nothing alive
  assert.equal(streak([], {}, { today: D, goal: 5 }).alive, null);
});

test("freezes cover the missed days before today only when there are enough for all of them and a streak to keep", () => {
  const { list, log } = fiveDays();
  assert.deepEqual(freezeGap(list, log, { today: D + 6, goal: 5, freezes: 1 }), [D + 5]);
  assert.deepEqual(freezeGap(list, log, { today: D + 6, goal: 5, freezes: 0 }), []);
  assert.deepEqual(freezeGap(list, log, { today: D + 7, goal: 5, freezes: 1 }), [], "two missed days, one freeze: none spent");
  assert.deepEqual(freezeGap(list, log, { today: D + 7, goal: 5, freezes: 3 }), [D + 6, D + 5]);
  assert.deepEqual(freezeGap(list, log, { today: D + 6, goal: 5, freezes: 2, frozen: new Set([D + 5]) }), [], "already covered");
  assert.deepEqual(freezeGap(list, log, { today: D + 5, goal: 5, freezes: 2 }), [], "nothing missed yet");
  const fresh = words(10);
  assert.deepEqual(freezeGap(fresh, study(fresh, {}, D), { today: D + 2, goal: 5, freezes: 3 }).length, 1, "a one-day streak is kept too");
  assert.deepEqual(freezeGap(fresh, {}, { today: D + 2, goal: 5, freezes: 3 }), [], "no streak to keep");
});

test("the game spends one freeze for each covered day, never twice for a day, and keeps them in its save", () => {
  const g = R.newState();
  g.items.freeze = 2;
  assert.equal(R.flameFreeze(g, [D + 5]), 1);
  assert.equal(R.flameFreeze(g, [D + 5]), 0, "a day already covered");
  assert.equal(g.items.freeze, 1);
  assert.equal(R.flameFreeze(g, [D + 7, D + 6]), 0, "not enough for the whole gap");
  assert.deepEqual(g.flame.frozen, [D + 5]);
  const again = R.normalize(JSON.parse(JSON.stringify(g)));
  assert.deepEqual(again.flame, { days: 0, best: 0, frozen: [D + 5] });
});

test("finishing the day's flashcards pays the day, once; every 7th day earns a freeze and opens the 7-day prizes", () => {
  const g = R.newState();
  const now = new Date(2026, 10, 29, 12);
  g.items.freeze = 0;
  assert.equal(R.flameDay(g, { days: 6, met: false }, now), null, "not done yet");
  assert.equal(g.flame.days, 6);
  const out = R.flameDay(g, { days: 7, met: true }, now);
  assert.ok(out && out.goalDone, "the day's payout");
  assert.equal(out.xp, R.DAILY_COMPLETE_XP);
  assert.equal(g.stats.goals, 1, "it counts as the day's goal: the garden, the badge, the quests");
  assert.equal(g.goalWeek.days, 1, "and a league day");
  assert.equal(g.items.freeze, 1, "the 7th day in a row earns a freeze");
  assert.ok(g.tags.includes("streak_7"), "the 7-day prizes open");
  assert.ok(g.badges.includes("streak_7"), "the badge goes by the flashcard streak's best");
  assert.equal(R.flameDay(g, { days: 7, met: true }, now), null, "paid once a day");
  assert.equal(g.items.freeze, 1);
  assert.equal(g.flame.best, 7);
  assert.equal(R.bestStreak(g), 7);
  assert.ok(meets(g, { streak: 5 }), "the garden's 5-day streak plot");
  // the old goal streak is left as it was, unused
  assert.deepEqual([g.streak, g.best_streak, g.last_complete], [0, 0, ""]);
});

test("the minutes goal and Anki's cleared day no longer pay the day; a missed day no longer spends the old streak's freezes", () => {
  const g = R.newState();
  const now = new Date(2026, 10, 29, 12);
  for (let i = 0; i < 25; i++) R.earn(g, { type: "study", seconds: 60, source: "podcast", mode: "listen" }, { now, rand: () => 0.5 });
  assert.equal(g.day.done, false, "25 minutes of listening: no goal reached");
  assert.ok(g.xp > 0, "the listening trickle still pays");
  R.earnAnki(g, [{ day: R.dayKey(now), reviews: 30, matured: 0, due_left: 0 }], now);
  assert.equal(g.day.done, false);
  const old = R.newState();
  Object.assign(old, { streak: 4, best_streak: 4, last_complete: "2026-11-26" });
  old.items.freeze = 3;
  old.day.key = "2026-11-26";
  R.rollDay(old, now);
  assert.equal(old.items.freeze, 3, "the freezes are kept for the flashcard streak");
});

test("an old save, without the flame, loads and plays", () => {
  const g = R.normalize(JSON.parse(JSON.stringify({ ...R.newState(), streak: 12, best_streak: 30, goal: 20 })));
  assert.equal(g.flame, undefined, "nothing added until it is needed");
  assert.equal(R.flameOf(g).best, 0);
  assert.equal(R.bestStreak(g), 0, "the flashcard streak's best, not the old goal streak's");
  assert.deepEqual(R.cleanFlame({ days: "x", best: -2, frozen: [3, 3, "a", 1.5, 2] }), { days: 0, best: 0, frozen: [2, 3] });
});

test("two copies of the game keep the days covered on either, and the higher best", () => {
  const a = R.newState();
  const b = R.newState();
  a.flame = { days: 3, best: 9, frozen: [D + 1] };
  b.flame = { days: 4, best: 5, frozen: [D + 2] };
  const out = combine(a, b);
  assert.deepEqual(out.flame, { days: 4, best: 9, frozen: [D + 1, D + 2] });
  const py = read("app/sync/gamemerge.py");
  assert.match(py, /out\["flame"\] = \{"days"/, "the desktop server's merge keeps it too");
});

test("the screens: one streak in the game's bar, no minutes goal, no ring, no second pill; a prototype row", () => {
  assert.ok(PROTOTYPES.one_streak, "its row in prototype.js (released or not)");
  const hab = read("web/js/game/habitat.js");
  assert.match(hab, /id="g-goal" title="Today's goal: tap to change it"\$\{oneStreak \? " hidden" : ""\}/);
  assert.match(hab, /<b><\/b><span class="streak-pic">\$\{fireHtml\(0\)\}<\/span><\/button>/, "the number, then the flame");
  assert.doesNotMatch(hab, /freeze-badge/, "no snowflake on the flame (the owner, 2026-11-30); the streak's sheet says the freezes held");
  assert.match(read("web/js/game/info.js"), /streak freeze ready: it covers a missed day\./);
  assert.match(read("web/js/game/info.js"), /wrap\.querySelector\("\.info-name"\)\.textContent = title;/, "the title beside the flame, not inside it");
  assert.match(hab, /if \(!oneStreak\) ctx\.drawImage\(ringPic\.back/);
  assert.match(hab, /if \(!oneStreak\) ctx\.drawImage\(ringPic\.front/);
  assert.match(hab, /holdable\(\$\("#g-streak"\), \(\) => openEarned\("streak", game, go\), \(\) => openEarned\("freeze", game, go\)\)/);
  assert.match(hab, /window\.addEventListener\("tamkeen:flame", onFlame\)/);
  assert.match(hab, /streakToGuard\(\) > 0 && hour >= 18 \? "sweat"/, "the evening fret is about the flashcard streak");
  assert.match(read("web/js/pages/home.js"), /el\.hidden = feature\("one_streak"\) && gameOn\(\);/, "the pill at the top goes while the game shows it");
  const flame = read("web/js/review/flame.js");
  assert.match(flame, /freezeGap\(list, log/);
  assert.match(flame, /streakUntil\(result\.alive \?\? result\.through\)/);
  assert.match(flame, /game\.syncFlame\(result\)/);
  assert.match(read("web/js/game/game.js"), /if \(event\.type === "review"\) flameSoon\(\);/);
  const info = read("web/js/game/info.js");
  assert.match(info, /title: "Daily streak"/);
});

test("the goal's old wording says what counts now: the day's flashcards (plots, the badge, quests, the league, the garden)", async () => {
  const { BADGES, PLOTS, STRUCTURES, said } = await import("../../web/js/game/data.js");
  const { CURRENCIES } = await import("../../web/js/game/currencies.js");
  const goal10 = BADGES.find((b) => b.id === "goal_10");
  assert.equal(said(goal10), "Finish your flashcards on 10 days");
  assert.equal(said(goal10, "name"), "Ten full days");
  assert.equal(said(STRUCTURES.find((s) => s.id === "echo_shell").need), "Finish your flashcards on 2 days");
  assert.equal(said(PLOTS[1].need), "Finish your flashcards on 3 days");
  assert.equal(said(BADGES.find((b) => b.id === "streak_7")), "A 7-day streak", "a line with nothing new keeps its words");
  assert.match(said(CURRENCIES.coins.get[0]), /^Finish the day's flashcards \(10\)/);
  assert.doesNotMatch(said(CURRENCIES.glow.get[1]), /daily goal/);
  for (const [file, re] of [
    ["web/js/game/quests-ui.js", /feature\("one_streak"\) \? t\("Finish your flashcards on \{0\} days"/],
    ["web/js/game/quests-ui.js", /feature\("one_streak"\) \? "Each day you finish your flashcards counts\."/],
    ["web/js/game/garden.js", /t\("Collects itself after \{0\} more days of finished flashcards", f\.goalsLeft\)/],
    ["web/js/game/friends-game.js", /feature\("one_streak"\) \? "Ranked by the share of days this week each of you finished the day's flashcards\./],
    ["web/js/game/friend-bar.js", /with the flashcards finished\./],
    ["web/js/game/battle-ui.js", /Finish today's flashcards to hatch it/],
    ["web/js/game/info.js", /days of finished flashcards it gathers itself/],
    ["web/js/game/info.js", /Rise a league \(finish your flashcards on 5 days of a week\)/],
    ["web/js/pages/home.js", /feature\("one_streak"\) \? "It grows with the XP you earn while studying\."/],
    ["web/js/pages/settings.js", /a little for each day's reviews, and a bonus for cards that become/],
    ["web/js/game/creatures.js", /infoBox\(said\(b, "name"\)/],
    ["web/js/game/idle.js", /Not yet: \$\{said\(s\.need\)\}/],
  ]) assert.match(read(file), re, file);
});
