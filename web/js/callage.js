// Voice calls ("Talk in Tamkeen", prototype voice_call) are only for learners who have answered that they are 18 or
// older (the owner, 2026-12-18). Asked before the key box or any call, with the same neutral form as the online
// features (onlineage.js): month and year of birth, nothing filled in, no hint of which answer opens calls.
//
// The answer is kept on this device only, and for the account signed in here: "ok", or "YYYY-MM", the month the learner
// turns 18 (never the birth date). Unlike `online_from` it isn't synced, so one person's yes never reaches another
// device, and another account signing in here is asked again. A signed-out answer is forgotten once somebody signs in.
// Two people sharing one device and one account (or both signed out) can't be told apart.
//
// `online_from` settles it only when it holds a month (that person turns 18 two years later); its bare "ok" means only
// 16 or older, so that learner is asked. If either says "not yet", calls stay closed.
//
// Everything that could reach Google or the microphone asks here first (voicecall.js and components/voicecall.js), and
// an answer that can't be read counts as "not asked".

import { uiLanguage } from "./i18n.js";
import { ONLINE_MIN_AGE, askBirthMonth, onlineAge, onlineFrom, opensOn } from "./onlineage.js";

export const CALL_MIN_AGE = 18;
const KEPT = "tamkeenCallAge";      // {account: "ok" | "YYYY-MM"}
const MONTH = /^\d{4}-\d{2}$/;

let memory = {};                    // the answers when the browser's storage is off: gone when Tamkeen closes
let known = { who: null, status: "ask", value: "" }; // the last look, for the checks that can't wait

/** A short code for an account, so no address or id is written down with the answer. "" = signed out. */
export function accountCode(account) {
  const s = String(account || "").trim().toLowerCase();
  if (!s) return "";
  let a = 0xdeadbeef, b = 0x41c6ce57;
  for (let i = 0; i < s.length; i++) {
    a = Math.imul(a ^ s.charCodeAt(i), 2654435761);
    b = Math.imul(b ^ s.charCodeAt(i), 1597334677);
  }
  return (a >>> 0).toString(36) + (b >>> 0).toString(36);
}

/** What the online features' answer says about 18: the month they turn 18 ("" = nothing). */
export function fromOnline(onlineValue) {
  const v = String(onlineValue || "");
  return MONTH.test(v) ? `${Number(v.slice(0, 4)) + CALL_MIN_AGE - ONLINE_MIN_AGE}${v.slice(4)}` : "";
}

/** {status: "ok" | "young" | "ask", value}, from this device's answer and the online features' answer. Pure. */
export function callAge(kept, onlineValue, now = new Date()) {
  const all = [String(kept || ""), fromOnline(onlineValue)].map((value) => ({ value, status: onlineAge(value, now) }));
  const young = all.filter((a) => a.status === "young").sort((a, b) => (a.value < b.value ? 1 : -1))[0];
  return young || all.find((a) => a.status === "ok") || { value: "", status: "ask" };
}

function readKept() {
  try {
    const all = JSON.parse(localStorage.getItem(KEPT) || "{}");
    return all && typeof all === "object" && !Array.isArray(all) ? { ...all, ...memory } : { ...memory };
  } catch { return { ...memory }; }
}
function writeKept(all) {
  try { localStorage.setItem(KEPT, JSON.stringify(all)); memory = {}; } catch { memory = all; }
}

/** Who is signed in here: the Google account, or the Friends sign-in where there is only that. "" = nobody. */
async function whoIsHere() {
  const { syncAccount } = await import("./app.js");
  const google = await syncAccount();
  if (google) return accountCode(google);
  try { return accountCode((JSON.parse(localStorage.getItem("aps-social-auth") || "{}").user || {}).id); } catch { return ""; }
}

async function look() {
  try {
    const { state } = await import("./app.js");
    const who = await whoIsHere();
    const all = readKept();
    if (who && "" in all) { delete all[""]; memory = {}; writeKept(all); }
    known = { who, ...callAge(all[who], ((state.status && state.status.settings) || {}).online_from) };
  } catch { known = { who: null, status: "ask", value: "" }; }
  return known;
}

/** "ok", "young" or "ask", for whoever is signed in on this device now. */
export const callStatus = async () => (await look()).status;

/** May a call run? What the last look said, checked again against today: for the checks that can't wait. */
export const callsOpenNow = () => known.status === "ok" && onlineAge(known.value) === "ok";

/** The line shown instead of calls to a learner under 18. One value in it, the month, with words on both sides: two
 *  values side by side can't be told apart when the line is translated. The month is in the app's own language. */
export function callYoungNote(value = known.value) {
  const when = opensOn(value, `${uiLanguage()}-u-ca-gregory`);
  return `Voice calls open when you turn 18 (${when}). You can still talk with your own AI app.`;
}

/** Keep an answer (a birth year and month) for whoever is signed in here. */
export async function keepCallAge(year, month) {
  const value = onlineFrom(year, month, new Date(), CALL_MIN_AGE);
  const { who } = await look();
  if (!value || who === null) return;
  writeKept({ ...readKept(), [who]: value });
  await look();
}

let asking = false; // (a second tap while the form opens doesn't open a second form)
/**
 * Before the key box, the microphone or a call: true when the learner may. Asks the month and year of birth when that
 * isn't settled yet; a learner under 18 gets a short line instead, with `useOwn()` (their own AI app) where given.
 */
export async function requireCallAge({ useOwn = null } = {}) {
  let status = await callStatus();
  if (status === "ok") return true;
  if (asking) return false;
  asking = true;
  try {
    if (status === "ask") {
      let answer = null;
      await askBirthMonth("Before your first voice call, enter your month and year of birth.", {
        note: "Tamkeen keeps only whether voice calls are open to you, on this device, not your date of birth.",
        onAnswer: (year, month) => { answer = [year, month]; },
      });
      if (!answer) return false;
      await keepCallAge(...answer);
      status = await callStatus();
      if (typeof window !== "undefined") window.dispatchEvent(new CustomEvent("tamkeen:call-age", { detail: status }));
    }
    if (status === "young") await showYoung(useOwn);
    return status === "ok";
  } finally { asking = false; }
}

async function showYoung(useOwn) {
  const { openModal } = await import("./components/modal.js");
  const { h } = await import("./app.js");
  const box = openModal({ title: "Voice calls" });
  const el = h(`<div class="stack call-young"><p></p><div class="row" style="justify-content:flex-end">
    <button type="button" class="call-own">Use my own AI app</button><button type="button" class="primary call-ok">OK</button></div></div>`);
  el.querySelector("p").textContent = callYoungNote();
  const own = el.querySelector(".call-own");
  if (useOwn) own.onclick = () => { box.close(); useOwn(); }; else own.remove();
  el.querySelector(".call-ok").onclick = box.close;
  box.body.append(el);
}
