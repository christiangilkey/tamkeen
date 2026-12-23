// The age check for Tamkeen's online features (Friends, chat, guilds, usernames, sending things): the only
// features where Tamkeen's own online service (Supabase) keeps personal data. The owner's rule (2026-11-06):
// 16 or older everywhere. Younger learners use everything else as usual, with nothing collected.
//
// Asked once, neutrally (month and year of birth, nothing filled in, no hint of the "right" answer), and kept
// in the synced setting `online_from` so another device doesn't ask again: "" not asked yet, "ok" 16 or older,
// "YYYY-MM" the month the learner turns 16, "later" ("Not now" on the one-time question below: still not asked, so
// read as "ask" everywhere). The birth date itself is not kept, and none of it goes online.
//
// While voice calls are on (prototype voice_call), every answer here also answers their 18+ question, and theirs
// answers this one (callage.js; the owner, 2026-12-20): one answer for both.

export const ONLINE_MIN_AGE = 16;

const ym = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;

/** The `online_from` value for a birth month and year (month 1–12) on date `now`. During the birth month
 *  itself the birthday may not have come yet, so that month still counts as younger (the safe side). `minAge`: the age
 *  asked about (voice calls: 18, callage.js). */
export function onlineFrom(year, month, now = new Date(), minAge = ONLINE_MIN_AGE) {
  const y = Number(year), m = Number(month);
  if (!Number.isInteger(y) || !Number.isInteger(m) || m < 1 || m > 12 || y < 1900 || y > now.getFullYear()) return "";
  const turns = `${y + minAge}-${String(m).padStart(2, "0")}`; // the month of that birthday
  return turns < ym(now) ? "ok" : turns;
}

/** "ok" (may use the online features), "young" (not yet) or "ask" (not asked yet), from the setting. */
export function onlineAge(value, now = new Date()) {
  const v = String(value || "");
  if (v === "ok") return "ok";
  if (!/^\d{4}-\d{2}$/.test(v)) return "ask";
  return v < ym(now) ? "ok" : "young";
}

/** When a younger learner can use the online features, in words ("June 2028"). `locale`: the device's unless given. */
export function opensOn(value, locale) {
  const [y, m] = String(value || "").split("-").map(Number);
  if (!y || !m) return "";
  const after = new Date(y, m, 1); // the month after the birthday month (see onlineFrom)
  return after.toLocaleDateString(locale, { month: "long", year: "numeric" });
}

const settingsNow = async () => {
  const { state } = await import("./app.js");
  return (state.status && state.status.settings) || {};
};

/** The learner's status for the online features, from the synced settings. */
export async function onlineStatus() {
  return onlineAge((await settingsNow()).online_from);
}

/** The words shown to a learner under 16 (where Friends would be). */
export function youngNote(value) {
  const when = opensOn(value);
  return `Friends, chat and guilds open when you turn ${ONLINE_MIN_AGE}${when ? ` (${when})` : ""}. Everything else in Tamkeen works as usual.`;
}

/**
 * Before connecting to the online features: true when the learner may. Asks the month and year of birth the
 * first time (and saves the answer, so it isn't asked again); says when Friends opens for a younger learner.
 */
export async function requireOnlineAge() {
  const status = await onlineStatus();
  if (status === "ok") return true;
  if (status === "young") { await showYoungNote(); return false; }
  const value = await askBirthMonth("Before you go online with Friends, chat and guilds, please enter your month and year of birth.",
    { onAnswer: forCalls });
  if (!value) return false;
  const { saveSettings } = await import("./app.js");
  try { await saveSettings({ online_from: value }); } catch { /* not saved: asked again next time */ }
  if (value === "ok") return true;
  return requireOnlineAge(); // shows when Friends opens
}

/** The "Friends & chat" popup for a learner under 16: when Friends opens, and a way to correct a wrong date. */
async function showYoungNote() {
  const { openModal } = await import("./components/modal.js");
  const { h } = await import("./app.js");
  const box = openModal({ title: "Friends & chat" });
  box.body.append(h(`<p></p>`));
  box.body.firstChild.textContent = youngNote((await settingsNow()).online_from);
  const wrong = changeLink(() => box.close());
  const ok = h(`<div class="row" style="justify-content:flex-end"><button type="button" class="primary">OK</button></div>`);
  ok.querySelector("button").onclick = box.close;
  box.body.append(wrong, ok);
}

/** The small "Wrong date of birth? Change it" line (under-16 and under-18 notes), opening the same form as Settings.
 *  `before` runs first (to close a popup); `after(status)` once the form is done (status "" when it was closed without
 *  an answer). One template, so the sentence is translated whole. */
export function changeLink(before, after) {
  const t = document.createElement("template");
  t.innerHTML = `<p class="small muted age-wrong">Wrong date of birth? <button type="button" class="age-link">Change it</button></p>`;
  const p = t.content.firstElementChild;
  p.querySelector("button").onclick = async () => {
    if (before) before();
    const status = await changeBirthDate();
    if (after) after(status);
  };
  return p;
}

/** While voice calls are on, an answer to any of the online features' forms answers theirs too (callage.js). */
const forCalls = async (year, month) => {
  try {
    if ((await import("./prototype.js")).feature("voice_call")) await (await import("./callage.js")).keepCallAge(year, month);
  } catch { /* not kept: the calls ask again */ }
};

/**
 * Keep a month and year of birth for both age questions: `online_from` (synced) and, while voice calls are on, the
 * calls' answer on this device. Under 16, this device is signed out of the online service as for any answer under 16.
 * Pages showing Friends hear "tamkeen:online-age". Resolves the online features' status, or "" when it couldn't be
 * saved. `quiet`: no message about Friends (the voice-call form says what it needs itself).
 */
export async function saveBirth(year, month, { quiet = false } = {}) {
  const value = onlineFrom(year, month);
  if (!value) return "";
  await forCalls(year, month); // (first: kept on this device even when the synced setting can't be saved)
  const { saveSettings, toast } = await import("./app.js");
  try { await saveSettings({ online_from: value }); }
  catch { if (!quiet) toast("Couldn't save your date of birth. Try again.", { error: true }); return ""; }
  const status = onlineAge(value);
  if (status === "ok") { if (!quiet) toast("Saved. Friends, chat and guilds are open."); }
  else {
    // currentUser() signs this device out of the online service when the age says "young" (social.js).
    try { await (await import("./social.js")).currentUser(); } catch { /* offline: signed out on the next check */ }
    if (!quiet) await showYoungNote();
  }
  if (typeof window !== "undefined") window.dispatchEvent(new CustomEvent("tamkeen:online-age", { detail: status }));
  return status;
}

/**
 * Settings → "Date of birth" → Change, open to everyone at any time (the owner, 2026-12-05, option A). The same
 * neutral form as the first time; the answer replaces `online_from` (the birth date is still not kept). 16 or older:
 * Friends, chat and guilds open at once. Under 16: exactly as a first answer under 16: signed out of the online
 * service on this device and Friends closed, with the note on when it opens. Resolves the new status, or "" if closed.
 * Pages showing Friends listen for "tamkeen:online-age" to draw themselves again. The same answer also replaces the one
 * for voice calls (18 or older, callage.js) while those are on: the one place to put a mistyped date right.
 */
let changing = false; // (a second tap while the form opens doesn't open a second form)
export async function changeBirthDate() {
  if (changing) return "";
  changing = true;
  let born = null;
  try {
    const calls = (await import("./prototype.js")).feature("voice_call");
    await askBirthMonth(calls ? "Enter your month and year of birth. It decides whether Friends, chat, guilds and voice calls are open to you."
      : "Enter your month and year of birth. It decides whether Friends, chat and guilds are open to you.",
    { onAnswer: (year, month) => { born = [year, month]; } });
  } finally { changing = false; }
  return born ? saveBirth(...born) : "";
}

/**
 * One sign-in for everything (the owner, 2026-12-11, option E; prototype `one_signin`): just before "Sign in with
 * Google" goes to Google, the age question, when it hasn't been answered on any device yet. 16 or older, the sign-in
 * signs in to Friends too, so the learner shows as online; under 16 (or Skip), it signs in to Google for syncing only,
 * as before. Never stops the sign-in. Resolves the status afterwards ("ok", "young" or "ask").
 */
export async function askAgeAtSignIn() {
  const { feature } = await import("./prototype.js");
  const status = await onlineStatus();
  if (status !== "ask" || !feature("one_signin")) return status;
  const value = await askBirthMonth("Signing in also opens Friends, chat and guilds, so your friends see when you're online. Please enter your month and year of birth.",
    { cancel: "Skip", onAnswer: forCalls });
  if (!value) return "ask";
  const { saveSettings } = await import("./app.js");
  try { await saveSettings({ online_from: value }); } catch { return "ask"; /* not saved: asked again next time */ }
  return onlineAge(value);
}

/**
 * The one-time question for people who already sync (the owner, 2026-12-12; prototype `one_signin`): signed in to
 * Google for syncing, but their age was never asked, so Friends never signed in and they never showed as online. Asked
 * once per account at a quiet moment (startAgeAsk, below), in the owner's words (ONCE_TEXT). "Not now" is kept as
 * `online_from` = "later" (ASKED_LATER): synced like any answer, so no other device asks, and it still reads as "not
 * asked" everywhere else (onlineAge), so Friends and Sign in ask as before, and Settings → Date of birth answers it.
 */
export const ASKED_LATER = "later";
export const ONCE_TITLE = "Show when you're online";
export const ONCE_TEXT = "Your Google sign-in can now sign you in to Friends too, so friends can see when you're online, and you can chat, battle and join guilds. Because Friends lets you talk with other people, privacy laws only allow it for people 16 and older. Tamkeen keeps only whether you can use the online features, on your own devices and Drive, not your date of birth.";
const ONCE_KEY = "tamkeenAgeAsked"; // this device asked already (before the synced answer has saved)

/** Should the one-time question show now? Only for an account synced with Google whose age was never asked (not even
 *  "Not now"), with the prototype on. Pure, for the tests: `s` the settings, `asked` this device asked already. */
export function shouldAskOnce({ on, s, synced, asked }) {
  return !!on && !!synced && !asked && String((s && s.online_from) || "") === "";
}

/** Something on screen the question must not interrupt: sound or video playing, typing, a popup, a player, the
 *  reviewer, or a game on screen (battles, fishing, Adventure: `.live-wrap`). */
export function busyNow(doc = typeof document !== "undefined" ? document : null) {
  if (!doc) return true;
  const hash = (doc.defaultView && doc.defaultView.location && doc.defaultView.location.hash) || "";
  if (/^#\/(episode|chat|welcome|reels\/play)/.test(hash)) return true;
  if ([...doc.querySelectorAll("audio, video")].some((m) => !m.paused && !m.ended)) return true;
  if (doc.body.classList.contains("rv-open") || doc.body.classList.contains("in-player")) return true;
  const f = doc.activeElement;
  if (f && f !== doc.body && f.matches("input, textarea, select, [contenteditable]")) return true;
  return [...doc.querySelectorAll('[role="dialog"], [role="alertdialog"], .modal-back, .tour, .live-wrap')].some((el) => el.getClientRects().length > 0);
}

let askingOnce = false;
/** Ask the one-time question now, if it should show and nothing is in the way. Resolves the outcome: "" (not shown),
 *  "later" (Not now), "ok" or "young". */
export async function askAgeOnce() {
  if (askingOnce) return "";
  const { feature } = await import("./prototype.js");
  let asked = false;
  try { asked = !!localStorage.getItem(ONCE_KEY); } catch { asked = true; /* storage off: never asked again and again */ }
  const app = await import("./app.js");
  if (!shouldAskOnce({ on: feature("one_signin"), s: await settingsNow(), synced: true, asked })) return ""; // (before asking the computer)
  const synced = typeof app.syncedToGoogle === "function" ? !!(await app.syncedToGoogle()) : false;
  if (!shouldAskOnce({ on: true, s: await settingsNow(), synced, asked }) || busyNow()) return "";
  askingOnce = true;
  try { localStorage.setItem(ONCE_KEY, "1"); } catch { /* storage off */ }
  let value = "";
  try { value = await askBirthMonth(ONCE_TEXT, { title: ONCE_TITLE, cancel: "Not now", note: false, onAnswer: forCalls }); } finally { askingOnce = false; }
  try { await app.saveSettings({ online_from: value || ASKED_LATER }); } catch { return ""; }
  if (!value) return ASKED_LATER;
  const status = onlineAge(value);
  const social = await import("./social.js");
  if (status === "ok") {
    // Signed in to Friends with nothing to tap (the web app: a hidden frame). If Google wants a tap there, the web
    // app's next quiet trip to Google does it instead (app.js finishWebSignIn), which says so then.
    if (await social.friendsAfterSignIn()) app.toast("You're signed in to Friends.");
  } else {
    try { await social.currentUser(); } catch { /* signs this device out of the online service when "young" */ }
    await showYoungNote();
  }
  if (typeof window !== "undefined") window.dispatchEvent(new CustomEvent("tamkeen:online-age", { detail: status }));
  return status;
}

/** The quiet moments for the one-time question (called once at start, social.js startBadge): just after a flashcard
 *  review closes, and on coming to the Games tab at least a minute after the app opened. */
export function startAgeAsk() {
  if (typeof window === "undefined") return;
  const opened = Date.now();
  const soon = () => setTimeout(() => { askAgeOnce().catch(() => {}); }, 1200);
  window.addEventListener("tamkeen:review-closed", soon);
  window.addEventListener("hashchange", () => {
    if (/^#?\/?(home)?$/.test(location.hash) && Date.now() - opened > 60000) soon();
  });
}

/** The month-and-year form: neutral, nothing filled in, no hint of the "right" answer. Resolves the `online_from`
 *  value for the answer (onlineFrom), or "" when closed without one. Saves nothing itself. `cancel`: the words on the
 *  button that closes it; `title`: the popup's title; `note`: false leaves out the line on what is kept (the intro
 *  says it), other words replace it; `onAnswer(year, month)`: the answer itself, for another age than 16 (callage.js). */
export async function askBirthMonth(intro, { cancel = "Cancel", title = "Your date of birth", note = true, onAnswer = null } = {}) {
  const { openModal } = await import("./components/modal.js");
  const { h } = await import("./app.js");
  const year = new Date().getFullYear();
  const months = Array.from({ length: 12 }, (_, i) => new Date(2000, i, 1).toLocaleDateString(undefined, { month: "long" }));
  // While voice calls are on, the same answer opens them too (callage.js): the line on what is kept says so.
  let calls = false;
  try { calls = (await import("./prototype.js")).feature("voice_call"); } catch { /* the line without calls */ }
  return new Promise((resolve) => {
    let answered = false;
    const box = openModal({ title, onClose: () => { if (!answered) resolve(""); } });
    box.body.append(h(`<form class="stack" id="age-form">
      <p></p>
      <div class="row">
        <select id="age-month" aria-label="Month"><option value="">Month</option>${months.map((m, i) => `<option value="${i + 1}"></option>`).join("")}</select>
        <select id="age-year" aria-label="Year"><option value="">Year</option>${Array.from({ length: 110 }, (_, i) => `<option>${year - i}</option>`).join("")}</select>
      </div>
      <p class="small muted">Tamkeen keeps only whether you can use the online features, on your own devices and Drive, not your date of birth.</p>
      <p class="small muted" hidden>Tamkeen keeps only whether you can use the online features and voice calls, on your own devices and Drive, not your date of birth.</p>
      <div class="row" style="justify-content:flex-end"><button type="button" class="ghost" id="age-cancel">Cancel</button>
        <button type="submit" class="primary" id="age-ok" disabled>Continue</button></div>
    </form>`));
    const $ = (q) => box.body.querySelector(q);
    $("#age-form > p").textContent = intro;
    if (cancel !== "Cancel") $("#age-cancel").textContent = cancel;
    const notes = box.body.querySelectorAll("#age-form > p.small");
    notes[calls ? 0 : 1].remove();
    if (!note) notes[calls ? 1 : 0].remove();
    else { notes[calls ? 1 : 0].hidden = false; if (note !== true) notes[calls ? 1 : 0].textContent = note; }
    $("#age-month").querySelectorAll("option[value]:not([value=''])").forEach((o, i) => { o.textContent = months[i]; });
    const ready = () => { $("#age-ok").disabled = !onlineFrom($("#age-year").value, $("#age-month").value); };
    $("#age-month").onchange = ready;
    $("#age-year").onchange = ready;
    $("#age-cancel").onclick = box.close;
    $("#age-form").onsubmit = async (e) => {
      e.preventDefault();
      const value = onlineFrom($("#age-year").value, $("#age-month").value);
      if (!value) return;
      if (onAnswer) onAnswer(Number($("#age-year").value), Number($("#age-month").value));
      answered = true;
      box.close();
      resolve(value);
    };
  });
}
