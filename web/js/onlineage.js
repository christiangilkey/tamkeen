// The age check for Tamkeen's online features (Friends, chat, guilds, usernames, sending things): the only
// features where Tamkeen's own online service (Supabase) keeps personal data. The owner's rule (2026-11-06):
// 16 or older everywhere. Younger learners use everything else as usual, with nothing collected.
//
// Asked once, neutrally (month and year of birth, nothing filled in, no hint of the "right" answer), and kept
// in the synced setting `online_from` so another device doesn't ask again: "" not asked yet, "ok" 16 or older,
// "YYYY-MM" the month the learner turns 16. The birth date itself is not kept, and none of it goes online.

export const ONLINE_MIN_AGE = 16;

const ym = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;

/** The `online_from` value for a birth month and year (month 1–12) on date `now`. During the birth month
 *  itself the birthday may not have come yet, so that month still counts as younger (the safe side). */
export function onlineFrom(year, month, now = new Date()) {
  const y = Number(year), m = Number(month);
  if (!Number.isInteger(y) || !Number.isInteger(m) || m < 1 || m > 12 || y < 1900 || y > now.getFullYear()) return "";
  const turns = `${y + ONLINE_MIN_AGE}-${String(m).padStart(2, "0")}`; // the month of the 16th birthday
  return turns < ym(now) ? "ok" : turns;
}

/** "ok" (may use the online features), "young" (not yet) or "ask" (not asked yet), from the setting. */
export function onlineAge(value, now = new Date()) {
  const v = String(value || "");
  if (v === "ok") return "ok";
  if (!/^\d{4}-\d{2}$/.test(v)) return "ask";
  return v < ym(now) ? "ok" : "young";
}

/** When a younger learner can use the online features, in words ("June 2028"). */
export function opensOn(value) {
  const [y, m] = String(value || "").split("-").map(Number);
  if (!y || !m) return "";
  const after = new Date(y, m, 1); // the month after the birthday month (see onlineFrom)
  return after.toLocaleDateString(undefined, { month: "long", year: "numeric" });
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
  const value = await askBirthMonth("Before you go online with Friends, chat and guilds, please enter your month and year of birth.");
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

/** The small "Wrong date of birth? Change it" line (under-16 notes), opening the same form as Settings.
 *  `before` runs first (to close a popup). One template, so the sentence is translated whole. */
export function changeLink(before) {
  const t = document.createElement("template");
  t.innerHTML = `<p class="small muted age-wrong">Wrong date of birth? <button type="button" class="age-link">Change it</button></p>`;
  const p = t.content.firstElementChild;
  p.querySelector("button").onclick = () => { if (before) before(); changeBirthDate(); };
  return p;
}

/**
 * Settings → "Date of birth" → Change, open to everyone at any time (the owner, 2026-12-05, option A). The same
 * neutral form as the first time; the answer replaces `online_from` (the birth date is still not kept). 16 or older:
 * Friends, chat and guilds open at once. Under 16: exactly as a first answer under 16: signed out of the online
 * service on this device and Friends closed, with the note on when it opens. Resolves the new status, or "" if closed.
 * Pages showing Friends listen for "tamkeen:online-age" to draw themselves again.
 */
let changing = false; // (a second tap while the form opens doesn't open a second form)
export async function changeBirthDate() {
  if (changing) return "";
  changing = true;
  let value = "";
  try { value = await askBirthMonth("Enter your month and year of birth. It decides whether Friends, chat and guilds are open to you."); }
  finally { changing = false; }
  if (!value) return "";
  const { saveSettings, toast } = await import("./app.js");
  try { await saveSettings({ online_from: value }); }
  catch { toast("Couldn't save your date of birth. Try again.", { error: true }); return ""; }
  const status = onlineAge(value);
  if (status === "ok") toast("Saved. Friends, chat and guilds are open.");
  else {
    // currentUser() signs this device out of the online service when the age says "young" (social.js).
    try { await (await import("./social.js")).currentUser(); } catch { /* offline: signed out on the next check */ }
    await showYoungNote();
  }
  if (typeof window !== "undefined") window.dispatchEvent(new CustomEvent("tamkeen:online-age", { detail: status }));
  return status;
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
    { cancel: "Skip" });
  if (!value) return "ask";
  const { saveSettings } = await import("./app.js");
  try { await saveSettings({ online_from: value }); } catch { return "ask"; /* not saved: asked again next time */ }
  return onlineAge(value);
}

/** The month-and-year form: neutral, nothing filled in, no hint of the "right" answer. Resolves the `online_from`
 *  value for the answer (onlineFrom), or "" when closed without one. Saves nothing itself. `cancel`: the words on the
 *  button that closes it. */
async function askBirthMonth(intro, { cancel = "Cancel" } = {}) {
  const { openModal } = await import("./components/modal.js");
  const { h } = await import("./app.js");
  const year = new Date().getFullYear();
  const months = Array.from({ length: 12 }, (_, i) => new Date(2000, i, 1).toLocaleDateString(undefined, { month: "long" }));
  return new Promise((resolve) => {
    let answered = false;
    const box = openModal({ title: "Your date of birth", onClose: () => { if (!answered) resolve(""); } });
    box.body.append(h(`<form class="stack" id="age-form">
      <p></p>
      <div class="row">
        <select id="age-month" aria-label="Month"><option value="">Month</option>${months.map((m, i) => `<option value="${i + 1}"></option>`).join("")}</select>
        <select id="age-year" aria-label="Year"><option value="">Year</option>${Array.from({ length: 110 }, (_, i) => `<option>${year - i}</option>`).join("")}</select>
      </div>
      <p class="small muted">Tamkeen keeps only whether you can use the online features, on your own devices and Drive, not your date of birth.</p>
      <div class="row" style="justify-content:flex-end"><button type="button" class="ghost" id="age-cancel">Cancel</button>
        <button type="submit" class="primary" id="age-ok" disabled>Continue</button></div>
    </form>`));
    const $ = (q) => box.body.querySelector(q);
    $("#age-form > p").textContent = intro;
    if (cancel !== "Cancel") $("#age-cancel").textContent = cancel;
    $("#age-month").querySelectorAll("option[value]:not([value=''])").forEach((o, i) => { o.textContent = months[i]; });
    const ready = () => { $("#age-ok").disabled = !onlineFrom($("#age-year").value, $("#age-month").value); };
    $("#age-month").onchange = ready;
    $("#age-year").onchange = ready;
    $("#age-cancel").onclick = box.close;
    $("#age-form").onsubmit = async (e) => {
      e.preventDefault();
      const value = onlineFrom($("#age-year").value, $("#age-month").value);
      if (!value) return;
      answered = true;
      box.close();
      resolve(value);
    };
  });
}
