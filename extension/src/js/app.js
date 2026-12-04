// The extension's stand-in for the app shell (web/js/app.js on the computer, mobile/src/js/app.js on
// the phones): the shared parts the subtitle bar uses (the word popup, the dictionaries, the definer)
// import these names from "../app.js". `api` answers the few requests they make, from the extension's
// own storage: the dictionaries (downloaded like the web app's, lexicon-store.js), the answers already
// looked up, and the "seen words" list: the web app's own (it hands it over, extbridge.js "seen"), with the
// words looked up or marked here, which wait for the web app as words saved here do ("s:<key>", "u:<key>").
import { kv, saveSettingsPatch, settings } from "./store.js";
import { SEEN_KEY, UNSEEN_KEY, cleanSeenItem, seenHere, seenKey } from "./extbridge.js";
import { lexiconData, lexiconDownload, lexiconRemove, lexiconStatus } from "./lexicon-store.js";
import { placeToast, toastMs } from "./toaster.js";

export const platform = "extension";
export const state = { status: { settings } };

export class ApiError extends Error {}

export async function api(path, { method = "GET", body } = {}) {
  const [p, qs] = String(path).split("?");
  const q = new URLSearchParams(qs || "");
  const b = body || {};
  if (method === "GET" && p === "/lexicon/status") return lexiconStatus(q.get("lang") || "ar", q.get("kind") || "words");
  if (method === "POST" && p === "/lexicon/download") {
    try { return await lexiconDownload(b.lang || "ar", b.kind || "words"); } catch (e) { throw new ApiError(e.message); }
  }
  if (method === "POST" && p === "/lexicon/remove") return lexiconRemove(b.lang || "ar", b.kind || "words");
  let m = /^\/lexicon\/data\/([\w-]+)$/.exec(p);
  if (m && method === "GET") {
    const data = await lexiconData(m[1]);
    if (!data) throw new ApiError("That dictionary hasn't been downloaded.");
    return data;
  }
  m = /^\/definitions\/(\w+)$/.exec(p);
  if (m && method === "GET") return (await kv.get(`def:${m[1]}`)) || null;
  if (m && method === "PUT") {
    await kv.set(`def:${m[1]}`, b.data);
    return { ok: true };
  }
  // Seen words: the web app's list and what was looked up or marked here since (lexicon/seen.js reads and adds).
  if (method === "GET" && p === "/lexemes") {
    const lang = settings.study_language || "";
    return { keys: lang ? seenHere(await chrome.storage.local.get(null), lang) : [] };
  }
  if (method === "POST" && p === "/lexemes") {
    const items = (Array.isArray(b.items) ? b.items : []).map(cleanSeenItem).filter(Boolean).slice(0, 500);
    if (items.length) {
      await chrome.storage.local.remove(items.map((it) => UNSEEN_KEY + it.key));
      await chrome.storage.local.set(Object.fromEntries(items.map((it) => [SEEN_KEY + it.key, it])));
    }
    return { added: items.length };
  }
  if (method === "POST" && p === "/lexemes/forget") {
    const keys = (Array.isArray(b.keys) ? b.keys : []).map((k) => seenKey(k)).filter(Boolean).slice(0, 500);
    if (keys.length) {
      await chrome.storage.local.remove(keys.map((k) => SEEN_KEY + k));
      await chrome.storage.local.set(Object.fromEntries(keys.map((k) => [UNSEEN_KEY + k, true])));
    }
    return { removed: keys.length };
  }
  // The vocab list lives in the web app (the words saved here wait for it).
  if (method === "GET" && (p === "/lexemes/lookups" || p === "/vocab")) return [];
  throw new ApiError(`Not available in the extension: ${method} ${p}`);
}

export function esc(s) {
  return String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}
export function h(html) {
  const t = document.createElement("template");
  t.innerHTML = html.trim();
  return t.content.firstElementChild;
}

/** A short message (the same words are never shown twice at once: toaster.js). */
export function toast(message, { error = false, timeout = 4000 } = {}) {
  const box = document.getElementById("toasts");
  if (!box) return;
  placeToast(box, message, { error, ms: toastMs({ error, timeout }), build: () => {
    const el = h(`<div class="toast${error ? " error" : ""}"><span></span></div>`);
    el.firstChild.textContent = message;
    return el;
  } });
}

export function buzz() { /* no vibration on a computer */ }

export async function saveSettings(values) {
  return saveSettingsPatch(values);
}
