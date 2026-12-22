// Settings → Reset Tamkeen on the phone (the desktop's is app/reset.py; the card and question are
// web/js/components/resetapp.js). The library, settings and sync bookkeeping are
// set aside in the phone's storage under "parked:<name>", checked, and the app starts again empty and
// signed out. The AI, speech and transcription keys are deleted: they aren't set aside and never come
// back from this device (Google Drive keeps its own copy, for people who sync). Transcripts and audio stay where they are (only the library
// knew about them). Everything comes back once the user signs in to Google or finishes the first
// screens, keeping what was chosen, saved and earned meanwhile. While set aside, sync does nothing.

import { DEFAULTS, RESET_KEYS as KEYS, flushLibrary, hasStartedOver, kv, kvAllOrNothing, noteReset, startOver } from "./store.js";
import { combine, isGame } from "./game/merge.js";
import { withoutSecrets } from "./aikeys.js";

// Chosen again on the first screens: always taken from the new run, even when still unset. The Google sign-in too:
// finishing the first screens brings the library back but never signs anybody in again.
const ALWAYS_NEW = ["welcome_seen", "onboarded", "study_language", "ui_language", "signed_in", "google_email"];

let isSet = false;
/** Whether a library is set aside (read once on start, see loadParked). */
export const parked = () => isSet;
export async function loadParked() {
  const marker = await kv.get("parked");
  noteReset(marker);
  listen();
  return (isSet = !!marker);
}

const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const ALREADY = "Tamkeen has already been reset. Sign in or finish the first screens to bring your library back.";

/** Set everything aside and start empty. Throws (having changed nothing) if it can't be done safely. From here on
 *  this page saves nothing more (store.js startOver): it still holds the old library, and must be opened again. */
export async function parkAll() {
  await flushLibrary();
  let already = false;
  const marker = { at: Date.now() };
  try {
    await kvAllOrNothing((s) => {
      const asked = s.get("parked");
      asked.onsuccess = () => {
        if (asked.result) { already = true; return; }
        for (const key of KEYS) {
          const was = s.get(key);
          was.onsuccess = () => { s.put(key === "settings" ? withoutSecrets(was.result) : was.result, `parked:${key}`); s.delete(key); };
        }
        s.put(marker, "parked");
      };
    });
  } catch {
    throw new Error("Your library couldn't be set aside safely, so nothing was reset.");
  }
  if (already) throw new Error(ALREADY);
  startOver();
  isSet = true;
  tellOtherTabs();
  await clearCookies();
}

/** Bring everything back if the user has signed in or finished the first screens. `now` = the
 *  settings as they are in this new run. True if it was brought back (the page should reload). */
export async function maybeRestore(now) {
  if (!isSet || hasStartedOver() || !(now.signed_in || (now.welcome_seen && now.onboarded))) return false;
  await flushLibrary();
  await kvAllOrNothing((s) => {
    const asked = s.get("parked");
    asked.onsuccess = () => {
      if (!asked.result) return; // (another tab brought it back already: this one only opens again)
      for (const key of KEYS) {
        const is = s.get(key), was = s.get(`parked:${key}`);
        was.onsuccess = () => {
          s.put(was.result, `reset-backup:${key}`);  // kept, never deleted, until a later reset
          s.put(key === "settings" ? orElse(() => together(was.result || {}, now), was.result)
            : key === "library" ? orElse(() => withNew(was.result, is.result), was.result) : was.result, key);
          s.delete(`parked:${key}`);
        };
      }
      s.put(null, "parked");
    };
  });
  startOver(); // (this page still holds the empty library: what came back is read when it opens again)
  isSet = false;
  tellOtherTabs();
  return true;
}

/** Should joining the two ever fail, what was set aside comes back just as it was. */
const orElse = (make, old) => { try { return make(); } catch (e) { console.error(e); return old; } };

/** The settings that come back, with what was chosen in the new run on top. */
function together(old, now) {
  const out = { ...old };
  for (const [key, value] of Object.entries(now)) {
    if (ALWAYS_NEW.includes(key) || !same(value, DEFAULTS[key])) out[key] = value;
  }
  // The new run's egg never takes the old game's place: the two are made into one (an egg nobody played adds nothing).
  const egg = now.game_state, game = old.game_state;
  if (isGame(game)) out.game_state = isGame(egg) && Number(egg.xp) > 0 ? combine(egg, game) : game;
  return out;
}

/** The library that comes back, and whatever was saved to the new one meanwhile. */
function withNew(old, fresh) {
  if (!old || !fresh) return old || fresh;
  const out = { ...old };
  const id = (x) => (x && (x.uid || x.url)) || JSON.stringify(x);
  for (const [key, value] of Object.entries(fresh)) {
    if (Array.isArray(value)) {
      const have = new Set((old[key] || []).map(id));
      out[key] = [...(old[key] || []), ...value.filter((x) => !have.has(id(x)))];
    } else if (value && typeof value === "object") out[key] = { ...value, ...(old[key] || {}) };
    else if (!(key in old)) out[key] = value;
  }
  return out;
}

// Other tabs of the web app still show the library as it was: they open again at once, as things are now.
let tabs = null;
function listen() {
  if (tabs || typeof document === "undefined" || typeof BroadcastChannel === "undefined") return;
  tabs = new BroadcastChannel("tamkeen-reset");
  tabs.onmessage = () => { startOver(); location.reload(); };
}
function tellOtherTabs() { try { if (tabs) tabs.postMessage("changed"); } catch { /* they open again at their next save */ } }

/** Signed out of Instagram, YouTube and every other site in the app's browser windows. */
async function clearCookies() {
  try {
    const { AppReset } = await import("./native.js");
    if (AppReset) await AppReset.clearCookies();
  } catch { /* not on a phone, or nothing to clear */ }
}
