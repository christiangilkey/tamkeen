// The reviewer's timers (an ADHD-friendly aid the owner asked for): a slim bar on each card that
// fills toward a time goal for that card, and a clock for the whole session in the top bar. They
// only show the time going by: nothing happens when a card runs over its goal, apart from the bar
// turning a calmer colour, and no answer is ever timed out. Both can be switched off in the
// reviewer's settings (they are on at first).
//
// The time counted is the time the reviewer was in front: while the app is hidden behind another
// window, or the phone shows another app, no clock runs. The answer log's times (review.js) are
// counted the same way, so a card left open while away no longer reads as a slow answer.
//
// The pure parts (the stopwatch, the clock's text, the settings' values) are tested in
// tests/js/cardtimer.test.mjs; review.js draws them.

export const GOAL_CHOICES = ["auto", 10, 20, 30, 60];  // a card's time goal: from the learner's own pace, or seconds
export const GOAL_MIN = 5, GOAL_MAX = 300;              // seconds that can be typed in instead (review/customchip.js)
const goodGoal = (g) => GOAL_CHOICES.includes(g) || (Number.isInteger(g) && g >= GOAL_MIN && g <= GOAL_MAX);
const KEYS = { bar: "reviewCardTimer", clock: "reviewSessionTimer", goal: "reviewCardGoal" };

function pref(key, fallback) {
  try { const v = localStorage.getItem(key); return v === null ? fallback : JSON.parse(v); } catch { return fallback; }
}
function setPref(key, value) {
  try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* storage unavailable */ }
}

/** This device's timer settings: {bar, clock, goal} (bar and clock on/off; goal "auto" or seconds). */
export function timerSettings() {
  const goal = pref(KEYS.goal, "auto");
  return { bar: pref(KEYS.bar, true) !== false, clock: pref(KEYS.clock, true) !== false, goal: goodGoal(goal) ? goal : "auto" };
}
/** Change one of them: setTimer("bar", false), setTimer("goal", 20). */
export function setTimer(name, value) {
  if (!(name in KEYS)) return;
  if (name === "goal" && !goodGoal(value)) return;
  setPref(KEYS[name], name === "goal" ? value : Boolean(value));
}

/** The seconds a card has for its goal: the chosen number, or `auto` (worked out from the learner's pace). */
export const goalSeconds = (choice, auto) => (choice === "auto" ? auto : choice);

/**
 * A stopwatch that can be paused (the app hidden) and stopped (the card answered): {start(),
 * pause(), resume(), stop(), ms(), running}. pause/resume are separate from start/stop, so the app
 * coming back to the front never restarts a stopwatch that was stopped.
 */
export function stopwatch(now = () => Date.now()) {
  let total = 0, since = null, started = false, paused = false;
  const sw = {
    get running() { return since !== null; },
    /** Start from zero. */
    start() { total = 0; started = true; since = paused ? null : now(); return sw; },
    /** Keep counting from where it was (after stop(), say: "Learn more" at the end of a session). */
    go() { started = true; if (since === null && !paused) since = now(); return sw; },
    stop() { if (since !== null) total += now() - since; since = null; started = false; return sw; },
    pause() { if (since !== null) total += now() - since; since = null; paused = true; return sw; },
    resume() { paused = false; if (started && since === null) since = now(); return sw; },
    ms() { return total + (since !== null ? now() - since : 0); },
  };
  return sw;
}

export const HERE_MS = 60000;  // how long a tap or a key shows the learner to be here, whatever the page says

/**
 * Is the app away from the learner (hidden behind another window, the phone showing another app)? Asked afresh every
 * time, never remembered from an event. The clocks used to be paused by the page's "hidden" event and started again by
 * its "shown" event, and a phone doesn't always send the second: every clock then stayed stopped for the rest of the
 * session, the countdown froze, and each later answer counted as given in 0 seconds: "Too fast, no roll for that one",
 * card after card (the owner's Android phone, v0.88.0).
 *
 * The page's own word (`doc.hidden`) is believed, with one exception: a learner who has just turned or answered a
 * card, or tapped anywhere in the reviewer, is plainly here, so for `trust` ms after such an act the app is not away
 * even when the page says "hidden" (a phone that never says "shown" again). The page saying "hidden" anew ends that.
 * Returns {away, acted(), hid()}.
 */
export function presence(doc, { now = () => Date.now(), trust = HERE_MS } = {}) {
  let actedAt = -Infinity;
  return {
    get away() { return Boolean(doc.hidden) && now() - actedAt >= trust; },
    /** The learner did something in the reviewer. */
    acted() { actedAt = now(); },
    /** The page has just said it is hidden. */
    hid() { actedAt = -Infinity; },
  };
}

/**
 * Set the reviewer's clocks to how things stand now. `always` (the session's clock, the time a card has been on the
 * table) wait only while the app is away; `attention` (the card's own time, its side's countdown) also wait while
 * something else holds the learner (`held`: typing, a tool, a box over the cards). Pausing and resuming a stopwatch
 * twice does nothing more, so this is called at every tick and every event, and a clock can never be left waiting
 * for an event that doesn't come.
 */
export function setClocks(away, held, { always = [], attention = [] }) {
  for (const w of always) { if (away) w.pause(); else w.resume(); }
  for (const w of attention) { if (away || held) w.pause(); else w.resume(); }
}

/** The session clock's text: "0:42", "12:05", "1:02:10". */
export function clockText(ms) {
  const s = Math.max(0, Math.floor((ms || 0) / 1000));
  const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), sec = s % 60;
  const two = (n) => String(n).padStart(2, "0");
  return h ? `${h}:${two(m)}:${two(sec)}` : `${m}:${two(sec)}`;
}
