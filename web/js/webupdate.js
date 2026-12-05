// The web app looks for a new build while it stays open (the main chat, 2026-12-01: the owner's phone still ran an older
// version though 0.85.0 was live; at v0.83.0 two reloads fixed it). A phone brings an installed web app or a tab back
// from memory, so the page never loads again and its service worker never looks for a new build; and GitHub Pages lets
// the browser keep each file for 10 minutes (max-age=600).
//
// Now, a little after opening, whenever the app comes back to the front, and every CHECK_GAP_MS while it is open (never
// more often than that), it asks for js/version.js with cache "no-store" (past the browser's copy: webapp/sw.js passes
// such a request on to the network as it is) and has the service worker look for a new build (registration.update()).
// A newer version is put in place:
//   - quietly, by reloading, when the app has just come back to the front (or just opened) with nothing under way: no
//     review, battle, game sheet or popup open, nothing recording or playing, no text typed into a box;
//   - otherwise by the learner: a small notice under the top bar, "Version 0.86.0 is ready · Update now", reloads on a tap.
// A reload that still brings the old version (no network after all, a cache on the way) is not tried again in that tab:
// the notice shows instead, so it can never reload over and over.
// Only the web app (christiangilkey.github.io/tamkeen/app/ and learntamkeen.com/app/, the same build): the desktop app
// and the phones' apps update through their own installers (updatenotice.js). Started by mobile/src/js/app.js.

import { t } from "./i18n.js";
import { appAway } from "./game/away.js";

/** At most one check this often (ms), and one this often while the app stays on screen. */
export const CHECK_GAP_MS = 10 * 60 * 1000;
const START_MS = 5000; // the first check, a little after opening
const SW_WAIT_MS = 5000; // how long a reload waits for the new service worker to take over
const TRIED = "tamkeenWebUpdateTried"; // (sessionStorage: the version this tab already reloaded for)

/** The version written in a js/version.js ("export const APP_VERSION = \"0.85.0\";"), or "". */
export const versionIn = (text) => (/APP_VERSION\s*=\s*"([^"]+)"/.exec(String(text || "")) || [])[1] || "";

/** Is version `a` newer than `b`? ("0.86.0" > "0.85.10" > "0.85.9"; a test build "0.0.0-web" is never newer.) */
export function newer(a, b) {
  const nums = (v) => (String(v || "").split("-")[0].match(/\d+/g) || []).slice(0, 3).map(Number);
  const x = nums(a), y = nums(b);
  if (!x.length || x.every((n) => n === 0)) return false;
  for (let i = 0; i < 3; i++) if ((x[i] || 0) !== (y[i] || 0)) return (x[i] || 0) > (y[i] || 0);
  return false;
}

/** Screens that are a piece of work under way: a review, a live battle, a game sheet (the pond, the farm), a popup,
 * the tour. A reload there would lose it. */
export const BUSY = ".rv-wrap, .live-wrap, .battle-wrap, .game-sheet-wrap, .modal-back, .lex-offer-back, .tour";

/** Why a reload now would lose something ("" if nothing would be). `recording`: a recorder is running. */
export function busyReason(doc, { recording = false } = {}) {
  if (recording) return "recording";
  if (doc.querySelector(BUSY)) return "screen";
  for (const m of doc.querySelectorAll("audio, video")) if (!m.paused && !m.ended) return "playing";
  for (const box of doc.querySelectorAll("textarea, input")) {
    if (box.tagName === "INPUT" && !/^(text|search|url|email|number|)$/.test(box.type || "")) continue;
    if (box.value !== box.defaultValue) return "typing"; // (what the learner typed, not what the page put there)
  }
  const a = doc.activeElement;
  if (a && a.isContentEditable && String(a.textContent || "").trim()) return "typing";
  return "";
}

/**
 * The checking itself, with everything it touches passed in (so it can be tested):
 *   current      this build's version
 *   getVersion() the version on the server now (resolves to "" when it can't be asked)
 *   swUpdate()   has the service worker look for a new build; resolves once a new one has taken over (or soon)
 *   reload()     loads the page again
 *   notify(v)    shows the "Version v is ready" notice
 *   isBusy()     true while a reload would lose something (busyReason)
 *   now()        ms; store: sessionStorage
 * check({front}) checks (unless one was made within CHECK_GAP_MS; `force` checks anyway) and, if the server has a newer
 * version, reloads when `front` (just opened, or just back to the front) and nothing is under way, else notifies.
 * Resolves to "", "reloaded" or "notice".
 */
export function webUpdater({ current, getVersion, swUpdate = async () => {}, reload, notify, isBusy = () => false, now = () => Date.now(), store = null }) {
  let last = -Infinity, ready = "", checking = null;
  const read = () => { try { return store ? store.getItem(TRIED) : null; } catch { return null; } };
  const write = (v) => { try { store?.setItem(TRIED, v); } catch { /* storage off */ } };
  async function run({ front, force }) {
    if (!ready && (force || now() - last >= CHECK_GAP_MS)) {
      last = now();
      let v = "";
      try { v = await getVersion(); } catch { /* offline: next time */ }
      try { await swUpdate(); } catch { /* no service worker */ }
      if (v && newer(v, current)) ready = v;
    }
    if (!ready) return "";
    if (front && read() !== ready && !isBusy()) {
      write(ready); // (once per version in this tab: a reload that brings the old files again doesn't loop)
      reload();
      return "reloaded";
    }
    notify(ready);
    return "notice";
  }
  return {
    check({ front = false, force = false } = {}) {
      if (!checking) checking = run({ front, force }).finally(() => { checking = null; });
      return checking;
    },
    get ready() { return ready; },
  };
}

/** The notice: one line under the top bar in the style of "Updated to version …" (versionbanner.js), the whole of it a
 * button. It stays until tapped (it replaces an "Updated to version …" still showing: that version is the old one now). */
export function showReady(version, onTap, doc = document) {
  doc.querySelector(".web-update")?.remove();
  doc.querySelector(".version-banner")?.remove();
  const el = doc.createElement("div");
  el.className = "version-banner web-update";
  el.setAttribute("role", "status");
  const head = doc.createElement("button");
  head.type = "button";
  head.className = "version-banner-head";
  const text = doc.createElement("span");
  text.className = "version-banner-text";
  text.textContent = t("Version {0} is ready", version);
  const more = doc.createElement("span");
  more.className = "version-banner-more";
  more.textContent = t("Update now");
  head.append(text, more);
  el.append(head);
  const bar = doc.querySelector(".topbar");
  el.style.top = `${(bar ? bar.getBoundingClientRect().bottom : 0) + 8}px`;
  head.addEventListener("click", () => { head.disabled = true; onTap(); });
  doc.body.append(el);
  return el;
}

/** Start it in the web app (mobile/src/js/app.js, after the first screen is up). `current`: this build's version. */
export function startWebUpdates(current) {
  if (!current || !newer(current, "0.0.0") || /-/.test(current)) return null; // a test build: nothing to compare with
  // Recorders running (a voice note, a card's recording, the pronunciation check): counted here, so a reload never cuts
  // one off. (MediaRecorder's own start and stop, wrapped once.)
  const recorders = new Set();
  const MR = globalThis.MediaRecorder;
  if (MR && MR.prototype && !MR.prototype.__tamkeenWatched) {
    const start = MR.prototype.start;
    MR.prototype.start = function (...args) {
      recorders.add(this);
      this.addEventListener("stop", () => recorders.delete(this), { once: true });
      return start.apply(this, args);
    };
    MR.prototype.__tamkeenWatched = true;
  }
  const sw = navigator.serviceWorker;
  const swUpdate = async () => {
    const reg = sw && await sw.getRegistration().catch(() => null);
    if (!reg) return;
    const taken = new Promise((r) => sw.addEventListener("controllerchange", r, { once: true }));
    await reg.update().catch(() => {});
    if (reg.installing || reg.waiting) await Promise.race([taken, new Promise((r) => setTimeout(r, SW_WAIT_MS))]);
  };
  const reloadNow = async () => { await swUpdate().catch(() => {}); location.reload(); };
  const updater = webUpdater({
    current,
    getVersion: async () => {
      const res = await fetch(new URL("js/version.js", document.baseURI), { cache: "no-store" });
      return res.ok ? versionIn(await res.text()) : "";
    },
    swUpdate,
    reload: () => { reloadNow(); },
    notify: (v) => { if (!document.querySelector(".web-update")) showReady(v, reloadNow); },
    isBusy: () => !!busyReason(document, { recording: [...recorders].some((r) => r.state !== "inactive") }),
    store: (() => { try { return sessionStorage; } catch { return null; } })(),
  });
  setTimeout(() => updater.check({ front: true, force: true }), START_MS);
  document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible") updater.check({ front: true }); });
  // (every CHECK_GAP_MS while the app is in front, asked as game/away.js asks it, not only by the page's own word: the
  // owner's phones, 2026-12-05, said "hidden" while showing the app and never "shown" again, so a page opened before
  // v0.88.1 came out never looked, and ran v0.88.0 for hours, its frozen game clocks and all, while its new screens
  // came from the new build: "error loading dynamically imported module: …/pageview.js")
  setInterval(() => { if (document.visibilityState === "visible" || !appAway()) updater.check(); }, CHECK_GAP_MS);
  // A new build's service worker took charge of this page: from now on any screen not loaded yet comes from the new
  // build while the screens already open are the old one's. Put the new version in place now (quietly if nothing is
  // under way, else the notice) rather than at the next check, up to 10 minutes away.
  if (sw && sw.controller) sw.addEventListener("controllerchange", () => updater.check({ front: true, force: true }));
  return updater;
}
