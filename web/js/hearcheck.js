// Does the transcription key really work? Asked before the Live helper says it's listening (the owner, 2026-12-18:
// "make sure that the key is actually working before they attempt to use this, because as it stands, they're not
// going to know if it doesn't work until after they try using it for a while").
//   hear-service.js hearCheck(lang) says what to try: {id, test}. `id` names the service, the model and the key
//   ("" when nothing is sent anywhere: this device's own model needs no check); `test()` sends one second of silence.
// A pass is remembered for PASS_MS, only while the app is open, so Pause and Listen again don't ask twice.
// What went wrong is told in plain words by kind (trouble.js), never with the browser's own error text.
// Conversation's spoken answers use it too (keyProblem before the first recording, hearFailed when one isn't written down).

import { t } from "./i18n.js";
import { kindOf } from "./trouble.js";

export const CHECK_MS = 12000;         // the check gives up after this long
export const PIECE_MS = 30000;         // ...and so does writing one piece down with an online service
export const PASS_MS = 20 * 60 * 1000; // a key that worked isn't tried again for this long
export const STOP_AFTER = 2;           // pieces lost in a row before listening stops

const passes = new Map(); // id -> when it last worked (the id holds the key: never stored or shown)

export const passed = (id, now = Date.now()) => !id || (passes.has(id) && now - passes.get(id) < PASS_MS);
export const remember = (id, now = Date.now()) => { if (id) { passes.clear(); passes.set(id, now); } };
export const forget = () => passes.clear();

/** `promise`, or a "slow" failure once `ms` have gone by. */
export function inTime(promise, ms) {
  let timer = 0;
  const late = new Promise((_, no) => { timer = setTimeout(() => no(Object.assign(new Error("No answer in time"), { kind: "slow" })), ms); });
  return Promise.race([promise, late]).finally(() => clearTimeout(timer));
}

const offline = () => typeof navigator !== "undefined" && navigator.onLine === false;

/** Why a request failed: "key", "credit", "rate", "network", "server", "slow", "region", "model" or "other". */
export function whyNot(error) {
  const kind = error && error.slow ? "slow" : kindOf(error);
  if ((kind === "slow" || !kind) && offline()) return "network";
  if (kind) return kind;
  // (the page's own fetch failing, in each browser's words; and the desktop app's own server gone)
  return /NetworkError|Failed to fetch|Load failed|local server/i.test((error && error.message) || "") ? "network" : "other";
}

/** Try the key, unless it worked a moment ago: "" when it works, otherwise why not. */
export async function checkKey({ id, test }, { limit = CHECK_MS } = {}) {
  if (passed(id)) return "";
  if (offline()) return "network";
  try {
    await inTime(test(), limit);
    remember(id);
    return "";
  } catch (e) {
    forget();
    return whyNot(e);
  }
}

/** Will the next piece fail too, whatever happens? (Then listening stops at once, not after STOP_AFTER.) */
export const hopeless = (kind) => ["key", "credit", "region", "model"].includes(kind);

/** What happened and what to do, in plain words. `name`: the service. */
export function problemText(kind, name) {
  switch (kind) {
    case "key": return t("{0} refused your key. It may be wrong or expired. Paste a new one in Settings, under Listening & transcripts.", name);
    case "credit": return t("Your {0} account is out of credit. Add some on its website, then try again.", name);
    case "rate": return t("You've reached your {0} limit for now. Wait a while, then try again.", name);
    // (a service that blocks the network answers in a way a web page may not read: it looks the same as no answer)
    case "network": return t("Couldn't reach {0}. It may be blocking this network, so your key may be fine. Switch between Wi-Fi and mobile data, or turn off any ad blocker or VPN, then try again.", name);
    case "slow": return t("{0} took too long to answer, so this may not be your key. Check your internet, then try again.", name);
    case "server": return t("{0} is having trouble right now. It isn't your key. Try again in a few minutes.", name);
    case "region": return t("{0} doesn't work in your country. A VPN can also cause this.", name);
    case "model": return t("Your {0} key can't use the chosen model. Pick the recommended one in Settings, under Listening & transcripts.", name);
    default: return t("Something went wrong with {0}. Try again.", name);
  }
}

/** What to show for a failure of this kind: {text, settings}. `settings`: changing something there is what helps. */
const told = (kind, name) => ({ text: problemText(kind, name), settings: ["key", "model", "other"].includes(kind) });

/** Before recording: {text, settings} when the key doesn't work, null when it does. `ear`: hearInfo(lang), `check`: hearCheck(lang). */
export async function keyProblem(ear, check, options) {
  const why = await checkKey(check, options);
  return why ? told(why, ear.provider) : null;
}

/** A recording that wasn't written down: {text, settings}, never the raw error. A key that can't work is asked about again next time. */
export function hearFailed(error, ear) {
  if (ear.local) return error && error.slow ? { text: error.message, settings: false } : { text: t("This device's speech model didn't work."), settings: true };
  const why = whyNot(error);
  if (hopeless(why)) forget();
  return told(why, ear.provider);
}
