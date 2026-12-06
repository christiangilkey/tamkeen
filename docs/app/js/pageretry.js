// A page whose files didn't arrive (the main chat, 2026-12-05: the owner's phone, v0.88.1, the Content tab showed
// "Something went wrong / error loading dynamically imported module: …/js/components/pageview.js"). A browser keeps a
// module file that failed to load as failed until the page is loaded again (Firefox does, for one), so tapping the
// tab again only showed the same error. Now the page's files are asked for once more; if they still fail, the app
// loads itself again once, without the kept copies of its code (sw.js "tamkeen-keep-code"), so every file comes
// fresh from the server; and if even that didn't help, a card says so in plain words with a Reload button, not the
// browser's error. Used by both shells' route() (mobile/src/js/app.js, web/js/app.js).

export const RELOAD_KEY = "tk_page_reload"; // when the app last loaded itself again for this (sessionStorage)
export const RELOAD_GAP_MS = 30 * 1000;     // never again within this, so it can't go round and round
const AGAIN_AFTER_MS = 700;

/** A module file that didn't arrive or couldn't be read, in each browser's words (not an error in the page's own code);
 * or one from a newer build that doesn't fit the older files already running (a page open across a release: the new
 * file asks for something the old ones don't have), which loading the page again puts right. */
export function isLoadFailure(e) {
  const m = String((e && e.message) || e || "");
  return /dynamically imported module|importing a module script failed|failed to load module script|error loading module/i.test(m)
    || /does not provide an export named|doesn't provide an export named|import not found|importing binding name .* is not found/i.test(m);
}

/** `load()` (a page's import), asked once more after a moment when its files didn't arrive. */
export async function importAgain(load, wait = AGAIN_AFTER_MS) {
  try { return await load(); } catch (e) {
    if (!isLoadFailure(e)) throw e;
    await new Promise((r) => setTimeout(r, wait));
    return load();
  }
}

/** The kept copies of the app's code let go, so the next loading takes each file from the server (sw.js). */
export async function forgetKeptCode(store = globalThis.caches) {
  try { if (store) await store.delete("tamkeen-keep-code"); } catch { /* no caches here: nothing kept */ }
}

/**
 * Load the app again, once: true when it is doing so, false when it already did lately (then the card shows).
 * The web app only; the phones' and computer's apps have their files on the device.
 */
export async function reloadOnce({ store = globalThis.sessionStorage, now = Date.now(), reload = () => location.reload(), forget = forgetKeptCode } = {}) {
  let last = 0;
  try { last = Number(store.getItem(RELOAD_KEY)) || 0; } catch { return false; } // (no storage: no guard, so no reload)
  if (now - last < RELOAD_GAP_MS) return false;
  try { store.setItem(RELOAD_KEY, String(now)); } catch { return false; }
  await forget();
  reload();
  return true;
}

/** The card shown when the page's files didn't arrive even after that: plain words and a Reload button. */
export function showLoadFailure(view, { forget = forgetKeptCode, reload = () => location.reload(), detail = "" } = {}) {
  view.innerHTML = `<div class="page"><div class="card"><h2>Something went wrong</h2>`
    + `<p class="muted">This page didn't load. Check your connection, then reload.</p>`
    + `<button type="button" class="btn primary">Reload</button><p class="muted small"></p></div></div>`;
  // (the browser's own words, small, so a screenshot says which file and why: the main chat, 2026-12-06)
  const small = view.querySelector("p.small");
  if (small) small.textContent = detail;
  const b = view.querySelector("button");
  b.onclick = async () => { b.disabled = true; await forget(); reload(); };
}
