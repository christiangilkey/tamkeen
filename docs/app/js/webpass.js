// The web app's hour-long Drive pass, renewed without leaving the page (the main chat, 2026-12-05: the owner's "When I
// first open the web app, it takes forever to load"). Once the pass had run out, opening the app went to Google's
// sign-in page and back before showing anything (app.js renewQuietly), so it loaded twice. Now the first screen comes
// from what is on the device, and the pass is asked for here: Google's same sign-in address, with nothing to see
// (prompt=none, the account it had), opened in a hidden frame. Google answers by sending the frame to this app's own
// address with the pass after the "#"; the page's first script (index.html) hands that answer to this page and loads
// nothing more. Whether Google answers inside a frame depends on the browser (Safari keeps Google's sign-in from a
// frame, for one): when no answer comes, the app makes the old trip at a better moment (app.js renewQuietly).
//
// The pass stays in this page and its storage, as before: nothing new is kept or sent anywhere.

const FRAME_FAIL_KEY = "tk_web_frame_fail"; // when a frame last got no pass (not tried again for half an hour)
export const FRAME_WAIT_MS = 10 * 1000;     // Google's answer arrives in a second or two on a phone's network
// Half an hour, not a day (the owner, 2026-12-11: a reconnect button on every use): one slow or refused try (Google's
// redirect address was missing until 2026-12-04) kept the frame from trying again all day. A try is a hidden frame for
// a few seconds, so browsers where it never works lose nothing by it.
const FAIL_GAP_MS = 30 * 60 * 1000;

/** Google's answer as the frame's address had it after the "#": {token, expiresIn, scope, error, state}. */
export function readAnswer(hash) {
  const a = new URLSearchParams(String(hash || "").replace(/^#/, ""));
  return { token: a.get("access_token") || "", expiresIn: a.get("expires_in") || "", scope: a.get("scope") || "", error: a.get("error") || "", state: a.get("state") || "", ...(a.get("id_token") ? { idToken: a.get("id_token") } : {}) };
}

/** Google's sign-in address for a pass with nothing on screen. */
export function frameUrl({ clientId, email, redirect, scope, state, nonce = "" }) {
  const q = new URLSearchParams({ client_id: clientId, response_type: nonce ? "id_token token" : "token", scope, include_granted_scopes: "true",
    redirect_uri: redirect, state, prompt: "none" });
  if (nonce) q.set("nonce", nonce); // (asking for the Friends sign-in too: an ID token, with the hash of a one-time code)
  if (email) q.set("login_hint", email);
  return `https://accounts.google.com/o/oauth2/v2/auth?${q}`;
}

/** A frame got no pass lately in this browser (so it isn't tried on every opening). */
export function frameFailedLately(store = globalThis.localStorage, now = Date.now()) {
  try { return now - (Number(store.getItem(FRAME_FAIL_KEY)) || 0) < FAIL_GAP_MS; } catch { return true; }
}

let trying = null;
/**
 * Ask Google for a new pass in a hidden frame. Resolves {token, expiresIn, scope} or null (no answer in time, Google
 * wants a tap, or the answer wasn't for this question). `scope`: what to ask for (the Drive scope at least). `nonce`:
 * the hash of a one-time code, to get an ID token as well (the pass then carries `idToken`).
 */
export function renewInFrame({ clientId, email, scope, nonce = "", doc = document, win = window, wait = FRAME_WAIT_MS, store = globalThis.localStorage } = {}) {
  if (trying) return trying;
  if (!clientId || frameFailedLately(store)) return Promise.resolve(null);
  trying = new Promise((resolve) => {
    const state = Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) => b.toString(16).padStart(2, "0")).join("");
    const frame = doc.createElement("iframe");
    frame.hidden = true;
    frame.setAttribute("aria-hidden", "true");
    frame.tabIndex = -1;
    frame.style.cssText = "position:absolute;width:0;height:0;border:0;visibility:hidden";
    let timer = 0;
    const done = (pass) => {
      clearTimeout(timer);
      win.removeEventListener("message", heard);
      frame.remove();
      if (!pass) { try { store.setItem(FRAME_FAIL_KEY, String(Date.now())); } catch { /* storage off */ } }
      else { try { store.removeItem(FRAME_FAIL_KEY); } catch { /* storage off */ } }
      resolve(pass);
    };
    function heard(e) {
      // Only this app's own address, in the frame made here, answering this question.
      if (e.origin !== win.location.origin || e.source !== frame.contentWindow || !e.data || typeof e.data.tamkeenPass !== "string") return;
      const a = readAnswer(e.data.tamkeenPass);
      if (a.state !== state) return;
      done(a.token && !a.error ? { token: a.token, expiresIn: a.expiresIn, scope: a.scope, ...(a.idToken ? { idToken: a.idToken } : {}) } : null);
    }
    win.addEventListener("message", heard);
    timer = setTimeout(() => done(null), wait);
    frame.src = frameUrl({ clientId, email, scope, state, nonce, redirect: win.location.origin + win.location.pathname });
    doc.body.append(frame);
  }).finally(() => { trying = null; });
  return trying;
}
