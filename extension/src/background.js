// Tamkeen for Netflix: the extension's background part (a service worker in Chrome and Edge, a
// background script in Firefox). It
//   - notices the subtitle files Netflix's player downloads in a Netflix tab (Netflix's video servers
//     serve them as XML; the list of subtitles inside Netflix's page is encrypted, so this is the way
//     to get them), fetches each again (no sign-in needed), reads it (web/js/netflix-ttml.js) and hands
//     it to that tab's subtitle bar (panel.html), whatever its language: the bar shows the subtitles
//     chosen in Netflix's player (the language being learned, unless the viewer picked others in the
//     bar's Subtitles menu);
//   - tells the part in Netflix's pages the language being learned and its messages (for choosing the
//     language on Netflix's "Browse by Languages" page);
//   - opens Netflix on titles in that language when the toolbar button is pressed (or the web app,
//     when the extension doesn't know the language yet).
// The settings come from the web app (content/webapp.js) and live in chrome.storage.local.
import { CONFIG } from "./js/ext/config.js";
import { MAX_TTML_BYTES, baseLanguage, cleanTitleId, isSubtitleDownload, manifestTracks, parseSubtitles, tracksToFetch } from "./js/netflix-ttml.js";
import { browseAddresses, extensionBrowserTexts, languageNames } from "./js/netflix.js";
import { setDictionary } from "./js/i18n.js";
import { isLanguage } from "./js/languages.js";

const SUB_HOSTS = new RegExp(CONFIG.subtitleHosts);
const KEEP = 16; // subtitle files kept per tab (in every language: the viewer may switch)

async function settings() {
  try { return (await chrome.storage.local.get("settings")).settings || {}; } catch { return {}; }
}

/** The title number in a Netflix watch address, else "". */
function watchId(url) {
  try {
    const u = new URL(url);
    if (!CONFIG.netflixHosts.includes(u.hostname)) return "";
    const m = u.pathname.match(/^\/watch\/(\d{3,12})(\/|$)/);
    return m ? m[1] : "";
  } catch { return ""; }
}

// ---------- subtitle files, per tab ----------
// Kept in memory and in the browser's session storage (the service worker sleeps between uses).

const files = new Map(); // tab id -> [{watchId, lang, cues, at, key}]
const ports = new Map(); // tab id -> Set of the subtitle bars' connections

async function filesOf(tabId) {
  if (!files.has(tabId)) {
    let kept = [];
    try { kept = (await chrome.storage.session.get(`subs:${tabId}`))[`subs:${tabId}`] || []; } catch { /* no session storage */ }
    if (!files.has(tabId)) files.set(tabId, kept);
  }
  return files.get(tabId);
}

async function keep(tabId, file) {
  const list = await filesOf(tabId);
  if (list.some((f) => f.key === file.key && f.watchId === file.watchId)) return false;
  list.push(file);
  while (list.length > KEEP) list.shift();
  try { await chrome.storage.session.set({ [`subs:${tabId}`]: list }); } catch { /* memory only */ }
  return true;
}

function tell(tabId, msg) {
  for (const port of ports.get(tabId) || []) { try { port.postMessage(msg); } catch { /* closed */ } }
}

// Every way a subtitle file arrives ends here: read it (TTML or WebVTT), keep it for the tab, hand it to
// the bar. `lang`: the track's language when the file doesn't say (WebVTT); `exact`: the file is known
// to be this title's (from Netflix's own list), so the bar takes it whenever it comes.
const fetched = new Map(); // tab id -> addresses already read in it (each file once)
function seen(tabId, url) {
  const key = String(url).split("#")[0];
  if (!fetched.has(tabId)) fetched.set(tabId, new Set());
  const set = fetched.get(tabId);
  if (set.has(key)) return true;
  set.add(key);
  if (set.size > 200) set.delete(set.values().next().value);
  return false;
}
async function deliver(tabId, id, text, { lang = "", exact = false } = {}) {
  let parsed;
  try { parsed = parseSubtitles(text); } catch { return; } // not a subtitle file after all
  const code = parsed.lang || lang;
  if (!parsed.cues.length || !baseLanguage(code)) return;
  const c = parsed.cues;
  const file = { watchId: id, lang: code, cues: c, at: Date.now(), exact, key: `${code}|${c.length}|${c[0][2]}|${c[c.length - 1][2]}` };
  if (await keep(tabId, file)) tell(tabId, { type: "subtitles", file });
}
async function download(url) {
  try {
    const res = await fetch(url, { credentials: "omit", cache: "no-store" });
    if (!res.ok || Number(res.headers.get("content-length") || 0) > MAX_TTML_BYTES) return "";
    const text = await res.text();
    return text.length <= MAX_TTML_BYTES ? text : "";
  } catch { return ""; }
}
async function tabWatchId(tabId) {
  try { return watchId((await chrome.tabs.get(tabId)).url); } catch { return ""; }
}

async function onDownload(d) {
  if (d.tabId < 0 || d.statusCode !== 200 || (d.method && d.method !== "GET")) return;
  const type = ((d.responseHeaders || []).find((h) => String(h.name).toLowerCase() === "content-type") || {}).value || "";
  if (!isSubtitleDownload(d.url, type, SUB_HOSTS)) return;
  const id = await tabWatchId(d.tabId);
  if (!id || seen(d.tabId, d.url)) return;
  const text = await download(d.url);
  if (text) await deliver(d.tabId, id, text);
}

/** A subtitle file Netflix's page itself downloaded (content/netflix-main.js): read as it came. */
async function onPageFile(tabId, detail) {
  let m;
  try { m = JSON.parse(detail); } catch { return; }
  if (!m || typeof m.text !== "string" || typeof m.url !== "string" || m.text.length > MAX_TTML_BYTES) return;
  let host = "";
  try { host = new URL(m.url).hostname.toLowerCase(); } catch { return; }
  if (!SUB_HOSTS.test(host)) return;
  const id = await tabWatchId(tabId);
  if (!id) return;
  seen(tabId, m.url); // (the background's own notice of it needn't download it again)
  await deliver(tabId, id, m.text);
}

/** Netflix's list of the title's subtitles (its manifest, read in the page): the files ready in the
 * language being learned are fetched at once, whether or not Netflix's player has chosen them. */
async function onTracks(tabId, detail) {
  let data;
  try { data = JSON.parse(detail); } catch { return; }
  const found = manifestTracks(data, SUB_HOSTS);
  if (!found) return;
  const id = cleanTitleId(found.movieId) || await tabWatchId(tabId);
  if (!id) return;
  const s = await settings();
  for (const t of tracksToFetch(found.tracks, [s.study_language]).slice(0, 4)) {
    if (seen(tabId, t.url)) continue;
    const text = await download(t.url);
    if (text) await deliver(tabId, id, text, { lang: t.bcp47, exact: true });
  }
}

chrome.runtime.onMessage.addListener((msg, sender) => {
  if (!msg || (msg.type !== "nf-file" && msg.type !== "nf-tracks") || typeof msg.detail !== "string") return false;
  const tab = sender.tab;
  let host = "";
  try { host = new URL(sender.url || (tab && tab.url) || "").hostname; } catch { return false; }
  if (!tab || tab.id < 0 || sender.frameId !== 0 || !CONFIG.netflixHosts.includes(host)) return false;
  (msg.type === "nf-file" ? onPageFile(tab.id, msg.detail) : onTracks(tab.id, msg.detail)).catch(() => {});
  return false;
});

chrome.webRequest.onCompleted.addListener((d) => { onDownload(d).catch(() => {}); },
  { urls: CONFIG.subtitleUrls, types: ["xmlhttprequest", "other"] }, ["responseHeaders"]);

chrome.tabs.onRemoved.addListener((tabId) => {
  files.delete(tabId);
  fetched.delete(tabId);
  chrome.storage.session.remove(`subs:${tabId}`).catch(() => {});
});

// A subtitle bar (panel.html inside a Netflix tab) connects: it gets the files seen in its tab so far,
// and each new one as it comes.
chrome.runtime.onConnect.addListener((port) => {
  if (port.name !== "panel") return;
  const tabId = port.sender && port.sender.tab ? port.sender.tab.id : -1;
  if (tabId < 0 || !port.sender.url || !port.sender.url.startsWith(chrome.runtime.getURL("panel.html"))) { port.disconnect(); return; }
  if (!ports.has(tabId)) ports.set(tabId, new Set());
  ports.get(tabId).add(port);
  port.onDisconnect.addListener(() => { const set = ports.get(tabId); if (set) set.delete(port); });
  filesOf(tabId).then((list) => { for (const file of list) port.postMessage({ type: "subtitles", file }); });
});

// ---------- what the part in Netflix's pages is told ----------

const dictionaries = new Map();
async function useLanguage(ui) {
  if (!ui || ui === "en") { setDictionary(null); return; }
  if (!dictionaries.has(ui)) {
    try { dictionaries.set(ui, await (await fetch(chrome.runtime.getURL(`i18n/${ui}.json`))).json()); } catch { dictionaries.set(ui, null); }
  }
  setDictionary(dictionaries.get(ui));
}

async function pageConfig() {
  const s = await settings();
  const lang = isLanguage(s.study_language) ? s.study_language : "";
  if (!lang) return { lang: "", webApp: CONFIG.webApp };
  await useLanguage(s.ui_language);
  return { lang, names: languageNames(lang), browse: browseAddresses(CONFIG.netflixBase), text: extensionBrowserTexts(lang), webApp: CONFIG.webApp };
}

chrome.runtime.onMessage.addListener((msg, sender, reply) => {
  if (!msg || msg.type !== "config" || !sender.tab) return false;
  pageConfig().then(reply, () => reply({ lang: "", webApp: CONFIG.webApp }));
  return true; // answered later
});

// ---------- the toolbar button, and the first start ----------

chrome.action.onClicked.addListener(async () => {
  const s = await settings();
  const url = isLanguage(s.study_language) ? browseAddresses(CONFIG.netflixBase)[0] : CONFIG.webApp;
  chrome.tabs.create({ url });
});

// ---------- Disney+ (prototype "disney_plus": the light way, as for Prime Video) ----------
// disneyplus.com is an optional permission (manifest.json optional_host_permissions): nobody is asked for it
// unless they press Allow on disney-setup.html (linked from the web app's Movies/TV notes while the prototype is
// on). Once it is given, the panel's scripts are added to Disney+'s pages; taken back, they are removed.
const DISNEY_SCRIPTS = ["js/prime-common.js", "js/disney-common.js", "content/disney.js", "content/notice.js", "content/prime.js"];
let disneyBusy = Promise.resolve();
function followDisney() {
  disneyBusy = disneyBusy.then(async () => {
    if (!chrome.scripting || !chrome.permissions || !CONFIG.disneyOrigins) return;
    const on = await chrome.permissions.contains({ origins: CONFIG.disneyOrigins }).catch(() => false);
    const have = await chrome.scripting.getRegisteredContentScripts({ ids: ["disney"] }).catch(() => []);
    if (on && !have.length) {
      await chrome.scripting.registerContentScripts([{ id: "disney", matches: CONFIG.disneyOrigins, js: DISNEY_SCRIPTS,
        runAt: "document_idle", allFrames: false }]).catch((e) => console.warn("Tamkeen: Disney+", e));
    } else if (!on && have.length) {
      await chrome.scripting.unregisterContentScripts({ ids: ["disney"] }).catch(() => {});
    }
  }).catch(() => {});
  return disneyBusy;
}
if (chrome.permissions) {
  chrome.permissions.onAdded.addListener(followDisney);
  chrome.permissions.onRemoved.addListener(followDisney);
}
followDisney();

chrome.runtime.onInstalled.addListener((d) => {
  // Once, after it is added: the web app, which hands the extension its settings (and says so).
  if (d.reason === "install") chrome.tabs.create({ url: CONFIG.webApp });
});
