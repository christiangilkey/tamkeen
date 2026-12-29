// The long-term goal on the Vocab page (the maths is review/longgoal.js, the setting review/goalsetting.js):
// "300 new words by 15 December", a bar with a mark where a steady pace would have it today, the pace still
// needed ("About 12 a day"), today's and this week's part, and a short honest check-in. 25, 50 and 75 % are
// marked on the bar and celebrated once each when passed. Without a goal it is one quiet button.
//
// Each language has its own goal (the owner: "a user can have Spanish goals as well as an Arabic goal"): the card
// shows the goal of the language being learned, and counts only the answers to that language's words. The goals
// sync like other settings (study_goals, goalsetting.js); the numbers come from the answer log, which syncs too, so
// every device shows the same. It is drawn again whenever the Vocab page redraws its Review block, every
// minute, and when the app comes back to the front, so the day rolling over at midnight shows at once.
//
// A "new words" goal also looks at the reviewer's day (longgoal.js goalNewWords): when today's part wants more
// new words than the day's allowance lets in, the card offers "Learn N new words now" (one session with that
// many extra, the setting left as it is; the Vocab page's Review banner offers the same), and when no words
// are left to learn it says so and offers Add words.

import { h, saveSettings, state, toast } from "../app.js";
import { openModal } from "../components/modal.js";
import { t, uiLanguage } from "../i18n.js";
import { icon } from "../icons.js";
import { dayNumber } from "./fsrs.js";
import { plan, states } from "./deck.js";
import { newPerDay } from "../pages/review.js";
import { studyLanguage } from "../languages.js";
import { goalOf, migrateGoal, withGoal } from "./goalsetting.js";
import { LENGTHS, MILESTONES, checkIn, dailyAmounts, daysBehind, friendly, goalDates, goalNewWords, langLog, progress, rateFrom, rateTotal, suggestTarget } from "./longgoal.js";
import { feature } from "../prototype.js";

const TITLE = {
  learned: (n, date) => `${n} new words by ${date}`,
  reviews: (n, date) => `${n} reviews by ${date}`,
  minutes: (n, date) => `${n} minutes by ${date}`,
};
const PACE = {
  learned: (n) => (n === 1 ? "About 1 new word a day" : `About ${n} new words a day`),
  reviews: (n) => (n === 1 ? "About 1 review a day" : `About ${n} reviews a day`),
  minutes: (n) => (n === 1 ? "About 1 minute a day" : `About ${n} minutes a day`),
};
/** "17 new words to go today": today's part still to do, when the learner isn't behind. */
const TO_GO = {
  learned: (n) => (n === 1 ? "1 new word to go today" : `${n} new words to go today`),
  reviews: (n) => (n === 1 ? "1 review to go today" : `${n} reviews to go today`),
  minutes: (n) => (n === 1 ? "1 minute to go today" : `${n} minutes to go today`),
};
const MEASURE_NAME = { learned: "New words learned", reviews: "Reviews", minutes: "Minutes on flashcards" };
/** How "How many" is meant (prototype goal_rate): in all, or so many a day, a week or a month. */
const UNITS = [["total", "In total"], ["day", "A day"], ["week", "A week"], ["month", "A month"]];
const LENGTH_NAME = { 14: "2 weeks", 30: "1 month", 60: "2 months", 90: "3 months" };
const LINE = {
  reached: "Goal reached! Well done.",
  "today-done": "Today's part is done. Anything more is a head start.",
  "fresh-week": "A new week, a fresh start: this week's part puts you back on track.",
  ahead: "You're ahead of plan.",
  "on-track": "Right on track.",
  bent: "A missed day just spreads the rest out: the pace has adjusted.",
  rethink: "The pace needed has grown. A smaller goal you finish beats a big one you drop: you can change it.",
};

const SEEN_KEY = "longGoalMilestone";  // {made, m}: the last milestone celebrated on this device
const seenMilestone = (made) => { try { const v = JSON.parse(localStorage.getItem(SEEN_KEY) || "null"); return v && v.made === made ? v.m : 0; } catch { return 0; } };
const setSeen = (made, m) => { try { localStorage.setItem(SEEN_KEY, JSON.stringify({ made, m })); } catch { /* storage unavailable */ } };

const dateText = (day) => {
  try { return new Date(day * 86400000).toLocaleDateString(uiLanguage() || undefined, { timeZone: "UTC", month: "short", day: "numeric" }); }
  catch { return new Date(day * 86400000).toISOString().slice(0, 10); }
};
const shown = (n) => Math.floor(n + 1e-9);  // an amount done (minutes are counted in fractions)

const settingsNow = () => (state.status && state.status.settings) || {};

/** The goal of language `lang` (the one being learned). The one goal from before goals had a language becomes
 * this language's the first time it is asked for (goalsetting.js migrateGoal), and that is kept and synced. */
export function currentGoal(lang = studyLanguage()) {
  const s = settingsNow();
  const moved = migrateGoal(s.study_goals, s.study_goal, lang);
  if (moved) {
    s.study_goals = moved;
    saveSettings({ study_goals: moved }).catch(() => {});
  }
  return goalOf(s.study_goals, lang);
}

/** What a "new words" goal wants of the reviewer today among `words` (longgoal.js goalNewWords), or null.
 * `langWords`: all the words of the language being learned, whose answers the goal counts (`words` may be one
 * folder's). */
export function goalOffer(words, log, langWords = words) {
  const goal = currentGoal();
  if (!goal || goal.measure !== "learned") return null;
  const today = dayNumber();
  const p = progress(goal, dailyAmounts(langLog(log, langWords), goal.measure), today);
  const day = plan(words, states(log), today, newPerDay());
  return goalNewWords(goal, p, day.waiting, day.startedToday, newPerDay());
}

/** The goal for the end of the cards in a game (recommend.js, finishcard.js): {kind: "learned" or another measure, active, done and
 * target (today's part), left, days (behind the steady pace, whole), text: "1,000 new words by Jun 1: 412 so far", state: "On track"}, or null
 * with no goal. `words`: the language's words. */
export function goalToday(words, log) {
  const goal = currentGoal();
  if (!goal) return null;
  const p = progress(goal, dailyAmounts(langLog(log, words), goal.measure), dayNumber());
  const days = p.status === "active" ? daysBehind(goal, p) : 0, num = (n) => { try { return n.toLocaleString(uiLanguage() || undefined); } catch { return String(n); } };
  const date = dateText(goal.end), n = num(goal.target);
  const name = goal.measure === "learned" ? t("{0} new words by {1}", n, date) : goal.measure === "reviews" ? t("{0} reviews by {1}", n, date) : t("{0} minutes by {1}", n, date);
  return { kind: goal.measure, active: p.status === "active", done: shown(p.doneToday), target: p.todayTarget, left: Math.ceil(p.todayLeft - 1e-9), days,
    text: t("{0}: {1} so far", name, num(shown(p.done))),
    state: p.status === "reached" ? t("Goal reached!") : p.status === "ended" ? t("This goal has ended") : p.status === "upcoming" ? t("Starts {0}", dateText(goal.start))
      : days === 1 ? t("1 day behind") : days ? t("{0} days behind", days) : t("On track") };
}

/** The goal in a few words, for the Vocab page's strip (prototype vocab_top): how far it has got and how long is left,
 * or null with no goal. `words`: the language's words, whose answers the goal counts. */
export function goalGlance(words, log) {
  const goal = currentGoal();
  if (!goal) return null;
  const p = progress(goal, dailyAmounts(langLog(log, words), goal.measure), dayNumber());
  const left = p.status === "active" ? (p.daysLeft === 1 ? "Last day" : `${p.daysLeft} days left`)
    : p.status === "upcoming" ? `Starts ${dateText(goal.start)}` : "";
  return { pct: Math.floor(p.pct * 100), left, reached: p.status === "reached" };
}

/** Keep `goal` (null removes it) as the goal of the language being learned. */
async function saveGoal(goal) {
  await saveSettings({ study_goals: withGoal(settingsNow().study_goals, studyLanguage(), goal, Date.now()) });
}

/** Draw the goal into `root`. `onLearn(bonus)` opens the reviewer with that many more new words allowed today;
 * `learnButton: false` leaves out its "Learn 3 new words now" button (the Vocab page's strip has Start, which does the same:
 * prototype vocab_top). Returns {update(log, words), close()}. (No new words to learn: the Vocab page's Review banner
 * offers them.) */
export function longGoal(root, { onLearn = () => {}, learnButton = true } = {}) {
  root.classList.add("lg");
  let log = {}, words = [];
  let celebrate = false;  // milestones are only celebrated after the first drawing (not for ones passed long ago)

  function draw() {
    const goal = currentGoal();
    if (!goal) {
      // (the owner: "it should show a blank bar and the top part should say 'no long term goal set'": the card
      // keeps its place and shape, and a tap anywhere on it, or its pencil, sets one)
      root.innerHTML = `
        <div class="lg-card lg-empty">
          <div class="lg-top">
            <span class="lg-title">${icon("target", 18)} <span>No long-term goal set</span></span>
            <button type="button" class="ghost icon lg-edit" aria-label="Set a long-term goal" title="Set a long-term goal">${icon("edit", 16)}</button>
          </div>
          <div class="lg-bar" aria-hidden="true">${MILESTONES.slice(0, 3).map((m) => `<span class="lg-tick" style="inset-inline-start:${m}%"></span>`).join("")}</div>
          <p class="lg-line">Tap the pencil to set one. Goals of 1 to 3 months work best.</p>
        </div>`;
      root.querySelector(".lg-card").onclick = () => openGoalEditor(null, langLog(log, words));
      return;
    }
    const today = dayNumber();
    const own = langLog(log, words);  // (this language's answers only)
    const p = progress(goal, dailyAmounts(own, goal.measure), today);
    const kind = checkIn(p);
    const left = p.status === "active" ? (p.daysLeft === 1 ? "Last day" : `${p.daysLeft} days left`)
      : p.status === "upcoming" ? `Starts ${dateText(goal.start)}` : "";
    const line = kind === "ended" ? `This goal has ended at ${Math.round(p.pct * 100)}%. That progress is real: set the next one when you're ready.`
      : kind === "upcoming" ? `Starts ${dateText(goal.start)}.` : kind === "today-left" ? TO_GO[goal.measure](Math.ceil(p.todayLeft - 1e-9)) : LINE[kind];
    const offer = goalOffer(words, log);
    const plan = Math.min(100, (p.planToday / goal.target) * 100);
    root.innerHTML = `
      <div class="lg-card${p.status === "reached" ? " reached" : ""}">
        <div class="lg-top">
          <span class="lg-title">${icon("target", 18)} <span></span></span>
          <button type="button" class="ghost icon lg-edit" aria-label="Change goal" title="Change goal">${icon("edit", 16)}</button>
        </div>
        <div class="lg-bar" role="progressbar" aria-label="Goal progress" aria-valuemin="0" aria-valuemax="${goal.target}" aria-valuenow="${shown(p.done)}">
          <i class="lg-fill" style="width:${(p.pct * 100).toFixed(2)}%"></i>
          ${MILESTONES.slice(0, 3).map((m) => `<span class="lg-tick${p.milestone >= m ? " passed" : ""}" style="inset-inline-start:${m}%"></span>`).join("")}
          ${p.status === "active" ? `<span class="lg-plan" style="inset-inline-start:${plan.toFixed(2)}%" title="Where a steady pace would be today"></span>` : ""}
        </div>
        <div class="lg-nums"><span><b>${shown(p.done)}</b> of ${goal.target} · ${Math.floor(p.pct * 100)}%</span><span>${left}</span></div>
        ${p.status === "active" ? `
        <p class="lg-pace"></p>
        <div class="lg-parts">
          <span>Today <b>${shown(p.doneToday)}</b> of ${p.todayTarget}</span>
          <span>This week <b>${shown(p.week.done)}</b> of ${p.week.target}</span>
        </div>` : ""}
        <p class="lg-line"></p>
        ${learnButton && offer && !offer.none && offer.extra > 0 ? `<button type="button" class="lg-learn">${offer.extra === 1 ? "Learn 1 new word now" : `Learn ${offer.extra} new words now`}</button>` : ""}
        ${kind === "ended" || kind === "reached" ? `<button type="button" class="lg-next">Set the next goal</button>` : ""}
        ${kind === "rethink" ? `<button type="button" class="ghost lg-change">Change goal</button>` : ""}
      </div>`;
    root.querySelector(".lg-title span").textContent = TITLE[goal.measure](goal.target, dateText(goal.end));
    if (p.status === "active") root.querySelector(".lg-pace").textContent = PACE[goal.measure](friendly(p.pace));
    root.querySelector(".lg-line").textContent = line;
    root.querySelector(".lg-edit").onclick = () => openGoalEditor(goal, own);
    const next = root.querySelector(".lg-next");
    if (next) next.onclick = () => openGoalEditor({ ...goal, fresh: true }, own);
    const learn = root.querySelector(".lg-learn");
    if (learn) learn.onclick = () => onLearn(offer.bonus);
    const change = root.querySelector(".lg-change");
    if (change) change.onclick = () => openGoalEditor(goal, own);
    // A milestone passed since the last one celebrated on this device: said once, gently.
    const seen = seenMilestone(goal.made);
    if (p.milestone > seen) {
      if (celebrate) {
        toast(p.milestone === 100 ? "Goal reached! Well done." : `${p.milestone}% of your goal done!`, { timeout: 5000, fix: false });
        const card = root.querySelector(".lg-card");
        card.classList.add("cheer");
        setTimeout(() => card.classList.remove("cheer"), 1200);
      }
      setSeen(goal.made, p.milestone);
    }
    celebrate = true;
  }

  const timer = setInterval(() => { if (!document.hidden && root.isConnected) draw(); }, 60000);
  const onShow = () => { if (!document.hidden && root.isConnected) draw(); };
  document.addEventListener("visibilitychange", onShow);
  const onSaved = () => { if (root.isConnected) draw(); };
  window.addEventListener("tamkeen:goal", onSaved);

  return {
    update(answers, list = words) { log = answers || {}; words = list || []; draw(); },
    close() { clearInterval(timer); document.removeEventListener("visibilitychange", onShow); window.removeEventListener("tamkeen:goal", onSaved); },
  };
}

/** The box for setting (or changing) the goal. `goal` null for a new one; `goal.fresh` for the next one after it. */
export function openGoalEditor(goal, log) {
  const today = dayNumber();
  const editing = goal && !goal.fresh;
  let measure = goal ? goal.measure : "learned";
  let length = editing ? null : 30;  // a new goal: a month (the length people finish most)
  // its first and last day (goalDates: a length picked runs from today, also when changing a goal)
  let dates = goalDates({ today, length, goal: editing ? goal : null });
  let end = dates.end;
  let touched = editing;  // the target typed by the learner is kept when the measure or length changes
  // (prototype goal_rate) "How many" in all, or a day / week / month, worked out over the goal's whole time; a goal
  // typed as a rate opens as it was typed ("20 a day"), and a new end date scales it.
  const rates = feature("goal_rate");
  let unit = rates && editing && goal.rate ? goal.rate.per : "total";
  const m = openModal({ title: editing ? "Change your goal" : "Set a long-term goal" });
  m.body.append(h(`<div class="lg-edit-box">
    <p class="muted small">Goals of 1 to 3 months are the ones people finish most often. Missed days never break it: the rest is spread over the days left.</p>
    <h4>What counts</h4>
    <div class="rv-chips lg-measures">${Object.keys(MEASURE_NAME).map((k) => `<button type="button" data-m="${k}">${MEASURE_NAME[k]}</button>`).join("")}</div>
    <h4>How long</h4>
    <div class="rv-chips lg-lengths">${LENGTHS.map((d) => `<button type="button" data-d="${d}">${LENGTH_NAME[d]}</button>`).join("")}</div>
    <p class="muted small lg-ends"></p>
    <h4><label for="lg-target">How many</label></h4>
    <input type="number" id="lg-target" class="lg-target" min="1" max="1000000" step="1" inputmode="numeric">
    ${rates ? `<div class="rv-chips lg-units">${UNITS.map(([u, label]) => `<button type="button" data-u="${u}">${label}</button>`).join("")}</div>
    <p class="lg-total" hidden><span aria-hidden="true">= </span><span class="lg-total-text"></span></p>` : ""}
    <p class="lg-about"></p>
    <div class="lg-buttons">
      ${editing ? `<button type="button" class="ghost lg-remove">Remove goal</button>` : ""}
      <button type="button" class="lg-save">Save goal</button>
    </div>
  </div>`));
  const $ = (s) => m.body.querySelector(s);
  const input = $("#lg-target");
  const amounts = () => dailyAmounts(log, measure);
  const start = () => dates.start;
  const span = () => Math.max(1, end - start() + 1);  // the goal's whole time, in days
  const typed = () => Math.max(0, Math.round(Number(input.value) || 0));
  /** The goal's total: the number typed, or that rate over the goal's whole time. */
  const total = () => (unit === "total" ? typed() : rateTotal(typed(), unit, span()));
  const fmt = (n) => { try { return n.toLocaleString(uiLanguage() || undefined); } catch { return String(n); } };
  // (changing a goal: its number as it was typed; before 2026-11-25 the box opened empty)
  if (editing) input.value = String(unit !== "total" ? goal.rate.n : goal.target);

  function refresh() {
    for (const b of m.body.querySelectorAll(".lg-measures button")) b.classList.toggle("on", b.dataset.m === measure);
    for (const b of m.body.querySelectorAll(".lg-lengths button")) b.classList.toggle("on", Number(b.dataset.d) === length);
    dates = goalDates({ today, length, goal: editing ? goal : null });
    end = dates.end;
    $(".lg-ends").textContent = `Ends ${dateText(end)}`;
    if (!touched) {
      const suggested = suggestTarget(amounts(), measure, today, end - start() + 1);
      input.value = String(unit === "total" ? suggested : rateFrom(suggested, unit, span()));
    }
    const n = total();
    const days = Math.max(1, end - Math.max(today, start()) + 1);
    $(".lg-about").textContent = n ? PACE[measure](friendly(n / days)) : "";
    // (a rate typed: the number in the box is the pace, so no "about …" line to contradict it)
    $(".lg-about").hidden = unit !== "total";
    if (rates) {
      for (const b of m.body.querySelectorAll(".lg-units button")) b.classList.toggle("on", b.dataset.u === unit);
      // "= 1,800 new words by 15 Feb", as it is worked out while typing
      $(".lg-total").hidden = unit === "total" || !typed();
      $(".lg-total-text").textContent = TITLE[measure](fmt(n), dateText(end));
      input.max = unit === "total" ? "1000000" : "100000";
    }
    $(".lg-save").disabled = !(typed() >= 1 && n >= 1 && n <= 1000000 && (unit === "total" || typed() <= 100000));
  }
  m.body.querySelector(".lg-measures").onclick = (e) => { const b = e.target.closest("button"); if (b) { measure = b.dataset.m; touched = false; refresh(); } };
  m.body.querySelector(".lg-lengths").onclick = (e) => { const b = e.target.closest("button"); if (b) { length = Number(b.dataset.d); if (!editing) touched = false; refresh(); } };
  input.oninput = () => { touched = true; refresh(); };
  // Another unit: the number changes with it, so the total stays about the same ("1800 in total" → "20 a day").
  const units = $(".lg-units");
  if (units) units.onclick = (e) => {
    const b = e.target.closest("button");
    if (!b || b.dataset.u === unit) return;
    const was = total();
    unit = b.dataset.u;
    if (typed()) input.value = String(unit === "total" ? was : rateFrom(was, unit, span()));
    refresh();
  };
  $(".lg-save").onclick = async () => {
    const target = total();
    // (a goal changed to start again today is a new goal: its milestones are celebrated afresh)
    const next = { measure, target, start: start(), end, made: editing && start() === goal.start ? goal.made : Date.now() };
    if (unit !== "total") next.rate = { per: unit, n: typed() };  // (kept with the total, to show it as typed)
    try { await saveGoal(next); } catch { toast("Couldn't save the goal.", { error: true }); return; }
    m.close();
    window.dispatchEvent(new CustomEvent("tamkeen:goal"));
  };
  const remove = $(".lg-remove");
  if (remove) remove.onclick = async () => {
    try { await saveGoal(null); } catch { toast("Couldn't save the goal.", { error: true }); return; }
    m.close();
    window.dispatchEvent(new CustomEvent("tamkeen:goal"));
  };
  refresh();
  input.focus();
}
