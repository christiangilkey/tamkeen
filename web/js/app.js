// App shell: API client, live events (SSE), router, toasts, theme, downloads.

// (The pages are fetched when first opened: PAGES, under "router". These three change things the moment they load,
// so they still load at the start: the Class tab shown or hidden, and the fishing spots' and fish's new names.)
import "./dliclass.js";
import "./pagefacts.js";
import "./game/boat.js";
import "./game/pondscenes.js";
import { startBadge } from "./social.js";
import { mountLanguageSwitch, withLearningList } from "./components/langswitch.js";
import { showUpdateNotice } from "./updatenotice.js";
import { detectLanguage, setLang, setStudyLanguage, studyLanguage } from "./languages.js";
import { chosenCountry, handmadeOnly, youtubeHome } from "./youtube-home.js";
import { startTranslating } from "./i18n.js";
import { applyTabNames } from "./tabnames.js";
import { feature } from "./prototype.js";
import { cleanSound, copyAddress } from "./soundcopy.js";
import { loreHolder } from "./game/loreload.js";
import { startListenSync } from "./listensync.js";
import { startReelCovers } from "./reelcover.js";
import { applyPageSize, applyPixelNumberSize, isAbsurdPageSize, PAGE_SIZE_DEFAULT } from "./textsize.js";
import { initScrollHints } from "./scrollhint.js";
import { installSelectSheets } from "./components/selectsheet.js";
import { blockStrayDrops } from "./filedrop.js";
import { shouldRedraw } from "./syncpace.js";
import { sendNudge, setNudgeKey, startNudges } from "./syncnudge.js";
import { refreshButton } from "./components/refreshbutton.js";
import { mountHelpButton } from "./components/helpbutton.js";
import { fitTopBar } from "./game/xpbadge.js";
import { startBrandHat } from "./components/brandhat.js";
import { offerFix } from "./components/fixit.js";
import { placeToast, toastMs } from "./toaster.js";
import { startGamepad } from "./gamepad.js";
import { startSquircles } from "./squircle.js";
import { startNoZoom } from "./nozoom.js";
import { importAgain, isLoadFailure, showLoadFailure } from "./pageretry.js";

startSquircles(); // squircle corners where the browser can't draw them (DESIGN.md; app.css does it where it can)
startNoZoom(); // no pinch zoom of the whole app (nozoom.js)

// ---------- API ----------
// This run's session token: the app's server writes it into its own page (app/guard.py), and it refuses
// any change (and a few requests that reach the web) that doesn't carry it, so no website or other
// program on the computer can make one. Requests that can't carry a header have the session cookie.
const SESSION = document.querySelector('meta[name="tamkeen-session"]')?.content || "";
/** Headers for a request to the app's own server, with the session token. */
export const sessionHeaders = (extra = {}) => (SESSION ? { ...extra, "X-Tamkeen-Session": SESSION } : { ...extra });

// While Tamkeen is being reset (app/reset.py) nothing else is asked of the server: this page still holds the old
// settings and game, and a save that arrived just after would put them into the new, empty library. Done, the page
// opens again and what was waiting is dropped; if the reset fails, it goes ahead.
let resetting = null;

export async function api(path, options = {}) {
  if (path !== "/reset") {
    await resetting;
    return ask(path, options);
  }
  let goOn;
  resetting = new Promise((done) => { goOn = done; });
  let done = false;
  try {
    const result = await ask(path, options);
    done = !!result.ok;
    return result;
  } finally {
    if (!done) { resetting = null; goOn(); }
  }
}

async function ask(path, { method = "GET", body, raw, bytes } = {}) {
  const opts = { method, headers: sessionHeaders() };
  if (raw !== undefined) {
    opts.body = raw;
  } else if (body !== undefined) {
    opts.body = JSON.stringify(body);
    opts.headers["Content-Type"] = "application/json";
  }
  let res;
  try {
    res = await fetch(`/api${path}`, opts);
  } catch (e) {
    throw new Error("Lost connection to the app's local server.");
  }
  const type = res.headers.get("content-type") || "";
  // (`bytes`: the answer is a file, an ArrayBuffer: the Japanese dictionary.)
  const data = bytes && res.ok ? await res.arrayBuffer() : type.includes("application/json") ? await res.json() : await res.text();
  if (!res.ok) {
    let detail = data && data.detail ? data.detail : data;
    if (Array.isArray(detail)) detail = detail.map((d) => d.msg).join("; ");
    throw new Error(typeof detail === "string" ? detail : `Request failed (${res.status})`);
  }
  if (method === "POST" && (path === "/vocab" || path === "/vocab/batch")) cardsSaved(data);
  return data;
}

/** New cards saved (any screen): with "Add a picture to new cards" on, they get one (picturebatch.js, loaded only then). */
function cardsSaved(data) {
  import("./picturebatch.js").then((m) => m.cardsSaved(data)).catch(() => {});
  if (feature("grammar_notes")) import("./grammarfill.js").then((m) => m.cardsSaved(data)).catch(() => {});  // (their grammar notes)
}

// ---------- helpers ----------
export function esc(s) {
  return String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}

export function h(html) {
  const t = document.createElement("template");
  t.innerHTML = html.trim();
  return t.content.firstElementChild;
}

export function fmtDate(ts) {
  if (!ts) return "";
  return new Date(ts * 1000).toLocaleDateString(undefined, { year: "numeric", month: "short", day: "numeric" });
}

export function fmtDuration(sec) {
  if (!sec) return "";
  const m = Math.round(sec / 60);
  return m >= 60 ? `${Math.floor(m / 60)} h ${m % 60} min` : `${m} min`;
}

export function fmtBytes(n) {
  if (!n) return "0 MB";
  return n >= 2 ** 30 ? `${(n / 2 ** 30).toFixed(2)} GB` : `${Math.round(n / 2 ** 20)} MB`;
}

// ---------- events (SSE) ----------
const listeners = new Map();
export function on(event, fn) {
  if (!listeners.has(event)) listeners.set(event, new Set());
  listeners.get(event).add(fn);
  return () => listeners.get(event).delete(fn);
}
function emit(event, data) {
  for (const fn of listeners.get(event) || []) {
    try { fn(data); } catch (e) { console.error(e); }
  }
}
function connectEvents() {
  const es = new EventSource("/api/events");
  for (const name of ["episode", "feeds", "model_download", "gpu_pack", "sync", "anki", "youtube_watch", "netflix_watch",
    "netflix", "app_link", "reels", "reels_collections", "stt", "update", "vowels", "voice_download", "voices"]) {
    es.addEventListener(name, (e) => emit(name, JSON.parse(e.data)));
  }
  es.onopen = () => emit("reconnected", {});
}

// ---------- toasts & notifications ----------
/** A short message at the bottom right. A problem the learner can fix (a permission, a key or a sign-in
 * in Settings: fixes.js) opens the fix popup instead (components/fixit.js); the same words are never
 * shown twice at once (toaster.js). `fix: false` keeps it a message whatever it says. */
export function toast(message, { error = false, action, timeout = 5000, fix = true } = {}) {
  if (fix && !action && offerFix(message)) return h(`<div class="toast"></div>`); // (not on screen)
  return placeToast(document.getElementById("toasts"), message, {
    error, ms: toastMs({ error, action, timeout }),
    build: () => {
      const el = h(`<div class="toast${error ? " error" : ""}"><span></span></div>`);
      el.firstChild.textContent = message;
      if (action) {
        const b = h(`<button type="button"></button>`);
        b.textContent = action.label;
        b.onclick = () => { action.run(); el.remove(); };
        el.append(b);
      }
      return el; // so a caller can add to it (the game puts a pixel icon in front)
    },
  });
}

/** The system's permissions, for the fix popup (components/fixit.js): which window this is ("desktop":
 * the app's own; "web": the server opened in a browser, which has the browser's own permission
 * questions) and, in the app's window, opening the system's microphone privacy page (Windows: Privacy &
 * security → Microphone; macOS: Privacy & Security → Microphone). */
export const systemAccess = {
  device: () => (window.pywebview ? "desktop" : "web"),
  openSettings: (what) => api("/system/open-privacy", { method: "POST", body: { what } }).then((r) => !!(r && r.opened), () => false),
};

export function requestNotifications() {
  try {
    if ("Notification" in window && Notification.permission === "default") Notification.requestPermission();
  } catch { /* unsupported */ }
}

/** A browser notification for a chat message (the desktop server opened in a browser). */
function webNotification({ friend, title, text }) {
  if (!("Notification" in window) || Notification.permission !== "granted") return;
  const n = new Notification(title, { body: text, icon: "/icons/icon-256.png", tag: `chat-${friend}` });
  n.onclick = () => { window.focus(); location.hash = `#/chat/${friend}`; };
}

function notify(title, body, url) {
  try {
    if ("Notification" in window && Notification.permission === "granted") {
      const n = new Notification(title, { body, icon: "/icons/icon-256.png" });
      n.onclick = () => { window.focus(); location.hash = url; };
    }
  } catch { /* unsupported in this webview */ }
}

/** Showing only the player for one video, inside another app (/embed?v=<id>&t=<s>: Onyx Calendar's
 * News panel; see bootEmbed and app/applink.py). Nothing else of the app is shown, and messages
 * meant for the app's own window (finished transcriptions, links, the YouTube window) are left to it. */
export const EMBED = location.pathname === "/embed";

on("episode", (e) => {
  if (EMBED) return;
  if (e.status === "done" && e.title) {
    toast(`Transcription finished: ${e.title}`, { action: { label: "Open", run: () => (location.hash = `#/episode/${e.id}`) } });
    notify("Transcription finished", e.title, `#/episode/${e.id}`);
  } else if (e.status === "failed" && e.title) {
    toast(`Transcription failed: ${e.title}. ${e.error || ""}`, { error: true });
    notify("Transcription failed", e.title, `#/`);
  }
});

// ---------- platform hooks (the Android app's shell provides its own versions) ----------
export const platform = "desktop";

/** The window a reel plays in (see pages/reels.js). Reels play on the phone; the computer has none. */
export function reelSurface() {
  return null;
}

/** URL the <audio> (or <video>) element should play for an episode. */
export async function audioUrl(episodeId) {
  const local = `/api/episodes/${episodeId}/audio`;
  // The copy the transcript was written from is played when it is here; else the podcast's own, lined up with the words
  // (soundcopy.js), read through the app's server since a page may not read another site.
  const s = await api(`/episodes/${episodeId}/sound`).catch(() => null);
  const sound = s && cleanSound(s.sound);
  if (!sound) return local;
  const fetchRange = async (url, from, to) => {
    const res = await fetch(`/api/episodes/${episodeId}/sound/bytes?${new URLSearchParams({ url, start: from, end: to })}`);
    if (!res.ok && res.status !== 206) throw new Error(`error ${res.status}`);
    return { status: res.status, bytes: new Uint8Array(await res.arrayBuffer()), total: Number(res.headers.get("X-Total")) || 0,
             url: res.headers.get("X-Copy-Url") || url };
  };
  return copyAddress(episodeId, { sound, address: s.address, fetchRange });
}

/** Signed in to Google for sync (the anonymous count, social.js anonBeat). Asked of the app's server at most every ten
 *  minutes. */
let syncedKept = { at: 0, yes: false };
export async function syncedToGoogle() {
  if (Date.now() - syncedKept.at < 10 * 60 * 1000) return syncedKept.yes;
  const st = await api("/sync/status").catch(() => null);
  syncedKept = { at: Date.now(), yes: !!(st && st.signed_in) };
  return syncedKept.yes;
}

/** The Google account signed in for sync ("" = none): voice calls keep the age answer per account (callage.js). Throws
 *  when the app's server doesn't answer. */
export async function syncAccount() {
  const st = await api("/sync/status");
  return st.signed_in ? st.email || "signed-in" : "";
}

/** Google ID token for the online features (the desktop gets it from its Drive sign-in). */
export async function googleIdToken() {
  const r = await api("/sync/id-token", { method: "POST" });
  return { token: r.token };
}

/** Small physical feedback for an action ("tick" or "success"). Phones vibrate; a computer
 * has nothing to vibrate, so this does nothing here (the visual feedback is in the styles). */
export function buzz() {}

/** Why your own video or audio file didn't load (the phones and the web app look; the computer plays its own copy, and
 * the player's usual line fits it). */
export async function mediaProblem() { return ""; }

/** The text on the clipboard (the review card's Paste button). */
export async function readClipboard() {
  return navigator.clipboard.readText();
}

// ---------- audio clips of shared words ----------
/** The clip to send with a word: {blob, times}, or null when the word has no audio here. */
export async function shareClip(word) {
  try {
    const r = await api(`/vocab/${word.id}/share-clip`);
    const bytes = Uint8Array.from(atob(r.audio), (ch) => ch.charCodeAt(0));
    return { blob: new Blob([bytes], { type: "audio/ogg" }), times: r.times };
  } catch {
    return null;
  }
}

/** Keep the clip that came with a shared word (after the word itself was saved). */
export async function saveClip(vocabId, blob, times) {
  // (A card's voice without a sentence has no sentence times: those are left out.)
  const q = new URLSearchParams(Object.entries({ start: times.start, end: times.end, sent_start: times.sent_start, sent_end: times.sent_end })
    .filter(([, x]) => x !== null && x !== undefined));
  const res = await fetch(`/api/vocab/${vocabId}/clip?${q}`, { method: "PUT", body: blob, headers: sessionHeaders() });
  if (!res.ok) throw new Error("Couldn't save the audio for that word.");
}

/** Address the vocab page plays for a word that has its own clip. */
export async function clipUrl(word) {
  return `/api/vocab/${word.id}/clip`;
}

// ---------- pictures on the backs of cards (cardpicture.js, components/cardpic.js, app/pictures.py) ----------
/** The address a card's picture is shown from (its version in it, so a new picture is never an old one kept). */
export async function pictureUrl(word, meta) {
  return `/api/vocab/${word.id}/picture?v=${encodeURIComponent(meta.v)}`;
}

/** Put a picture (a small JPEG blob) on a card, with its details (cardpicture.js pictureMeta). Returns the card. */
export async function savePicture(vocabId, blob, meta) {
  let res;
  try {
    res = await fetch(`/api/vocab/${vocabId}/picture?meta=${encodeURIComponent(JSON.stringify(meta))}`,
                      { method: "PUT", body: blob, headers: sessionHeaders({ "Content-Type": "image/jpeg" }) });
  } catch {
    throw new Error("Lost connection to the app's local server.");
  }
  if (!res.ok) {
    let detail = "";
    try { detail = (await res.json()).detail; } catch { /* no words with it */ }
    throw new Error(typeof detail === "string" && detail ? detail : "Couldn't keep this picture.");
  }
  return res.json();
}

/** Take the picture off a card. Returns the card. */
export const removePicture = (vocabId) => api(`/vocab/${vocabId}/picture`, { method: "DELETE" });

// ---------- card voices (cardvoice.js, devicevoice.js, app/voices.py) ----------
/** Keep a card's voice made with Azure (Ogg Opus) and where its word and sentence are in it. */
export async function saveVoice(vocabId, blob, times) {
  const q = new URLSearchParams(Object.entries(times).filter(([, x]) => x !== null && x !== undefined));
  const res = await fetch(`/api/vocab/${vocabId}/voice?${q}`, { method: "PUT", body: blob, headers: sessionHeaders() });
  if (!res.ok) throw new Error("Couldn't keep this card's voice.");
  return res.json();
}

/** Keep the learner's own recording for a card typed in with "Add words" (cardaudio.js: Ogg Opus, or a
 * WAV file that this computer makes into Ogg Opus) as the card's voice, with where its word and
 * sentence are in it. */
export async function saveRecording(vocabId, blob, times) {
  const q = new URLSearchParams(Object.entries(times).filter(([, x]) => x !== null && x !== undefined));
  let res;
  try {
    res = await fetch(`/api/vocab/${vocabId}/recording?${q}`, { method: "PUT", body: blob, headers: sessionHeaders() });
  } catch {
    throw new Error("Lost connection to the app's local server.");
  }
  if (!res.ok) {
    let detail = "";
    try { detail = (await res.json()).detail; } catch { /* no words with it */ }
    throw new Error(typeof detail === "string" && detail ? detail : "Couldn't keep this card's recording.");
  }
  return res.json();
}

/** Photos taken for "Add words" → Scan that the device kept a copy of (Android does): nothing to do on a
 * computer, where a picture is only ever chosen from the learner's own files (and left there). */
export const forgetPhotos = async () => {};

/** The phones' own text-to-speech; the computer speaks through the browser's (speechSynthesis). */
export const speechPlugin = null;

/** "My computer" chosen: this computer makes the card's voice now with its downloaded voice model,
 * and keeps it with the card. Resolves to the card as stored (with its clip and times); throws when
 * there is no voice for its language here. */
export async function makeComputerVoice(word) {
  return api(`/voices/make/${word.id}`, { method: "POST" });
}

/** Download a web page for "Add a webpage": {url, html}. The desktop's server fetches it. */
export async function fetchPage(url) {
  return api(`/web/fetch?url=${encodeURIComponent(url)}`);
}

/** One address on itunes.apple.com (Apple's podcast charts, for Trending), as parsed JSON.
 * The app's own server (on this computer) fetches it. */
export async function appleJson(url) {
  return api(`/discover/apple?url=${encodeURIComponent(url)}`);
}

/** One web request to youtube.com, to read a video's captions: {status, text}. A page may
 * not call YouTube directly, so the app's own server (on this computer) makes the request. */
export async function ytRequest(req) {
  return api("/youtube/request", { method: "POST", body: req });
}

/** Open YouTube in the app's own browser window, on what is popular this week in the language
 * being studied (see youtube-home.js). Tapping a video there opens it in Tamkeen's player (the
 * window asks for it through the "youtube_watch" event, handled below). */
export async function openYouTube(address = "") {
  // `address`: a YouTube page to open on instead (a followed channel's videos).
  const start = address || youtubeHome(studyLanguage(), { country: chosenCountry(studyLanguage()), handmade: handmadeOnly() });
  const bridge = window.pywebview && window.pywebview.api;
  if (bridge && bridge.open_youtube) {
    const r = await bridge.open_youtube(start);
    if (r && r.error) throw new Error(r.error);
    return;
  }
  // Running in an ordinary browser (development mode): there is no second window to control.
  window.open(start, "_blank", "noopener");
  toast("Copy the link of the video you want and paste it under “Add a webpage”.");
}

// A video was tapped in the YouTube window: add it, show it, and tell the window how it went
// (it is waiting, to say "No captions available" or to step aside).
on("youtube_watch", async ({ token, video_id, at }) => {
  if (EMBED) return;
  let answered = false;
  const answer = (result) => {
    if (answered) return;
    answered = true;
    api("/youtube/watch-result", { method: "POST", body: { token, ...result } }).catch(() => {});
  };
  try {
    // `at`: the moment that came with the video (the "t" of its link), if any.
    const { watchVideo } = await import("./youtube.js");
    // No captions: the window steps aside at once, so this window's offer of Gemini captions is seen.
    const ep = await watchVideo(video_id, at ?? null, { beforeOffer: (e) => answer({ ok: true, title: e.video.title }) });
    answer({ ok: true, title: ep.title });
  } catch (e) {
    answer({ ok: false, error: e.message });
  }
});

// ---------- Netflix (netflix.js, nfmedia.js, app/netflix_overlay.py) ----------

/** The video window Netflix plays in, laid over the player's stage (see nfmedia.js for its five
 * calls), or null where there is none (running in an ordinary browser). */
export function netflixBridge() {
  const b = window.pywebview && window.pywebview.api;
  if (!b || !b.netflix_open) return null;
  return {
    open: (id, lang, reload = false) => b.netflix_open(String(id), lang || "", !!reload),
    place: (rect) => b.netflix_place(rect),
    do: (command, value) => b.netflix_do(command, value ?? null),
    state: () => b.netflix_state(),
    release: () => b.netflix_release(),
  };
}

/** Can Netflix titles play here? {ok, reason} (reason: see unavailableReason in netflix.js). Worked
 * out once per run: neither the system nor its web view changes meanwhile. */
let netflixSupported = null;
export function netflixSupport() {
  if (!netflixSupported) {
    netflixSupported = (async () => {
      const { drmAvailable, unavailableReason } = await import("./netflix.js");
      const b = window.pywebview && window.pywebview.api;
      // Running in an ordinary browser (development mode): no window of its own to play Netflix in.
      if (!b || !b.netflix_support) return { ok: false, reason: "web-computer" };
      const r = await b.netflix_support();
      const reason = unavailableReason({ platform, overlay: !!(r && r.ok), drm: await drmAvailable() });
      return { ok: !reason, reason };
    })();
    netflixSupported.catch(() => { netflixSupported = null; });
  }
  return netflixSupported;
}

/** Open Netflix in the app's own browser window, on its titles in the language being learned.
 * Picking one there opens it in Tamkeen's player (the "netflix_watch" event, handled below). */
export async function openNetflix() {
  const { browseStart, browserTexts, languageNames } = await import("./netflix.js");
  const b = window.pywebview && window.pywebview.api;
  if (!b || !b.open_netflix) throw new Error("Netflix works in Tamkeen's own window on a Windows computer.");
  const lang = studyLanguage();
  const r = await b.open_netflix(browseStart(), { lang, names: languageNames(lang), text: browserTexts(lang) });
  if (r && r.error) throw new Error(r.error);
}

// A title was picked in the Netflix window: add it, show it, and tell the window how it went.
on("netflix_watch", async ({ token, netflix_id, info }) => {
  if (EMBED) return;
  let result;
  try {
    const { watchNetflix } = await import("./netflix.js");
    const ep = await watchNetflix(netflix_id, info || {});
    result = { ok: true, title: ep.title };
  } catch (e) {
    result = { ok: false, error: e.message };
  }
  api("/youtube/watch-result", { method: "POST", body: { token, ...result } }).catch(() => {});
});

// tamkeen://watch?v=<id> links from other apps (Onyx Calendar's News; see app/applink.py): the
// server keeps them until this page asks, once it has loaded and whenever "app_link" says one came.
let openingLinks = false;
async function openLinks() {
  if (openingLinks || EMBED) return;
  openingLinks = true;
  try {
    const { links } = await api("/app/pending-links", { method: "POST" });
    const link = links && links[links.length - 1]; // several at once: the newest one
    if (!link) return;
    if (link.chat) { location.hash = `#/chat/${link.chat}`; return; } // a chat notification clicked (app/notify.py)
    const s = state.status && state.status.settings;
    if (!s || !s.welcome_seen || !s.study_language) {
      toast("Choose the language you're learning first, then open the video again.", { error: true });
      return;
    }
    const busy = toast("Getting captions…");
    try {
      const { watchVideo } = await import("./youtube.js");
      await watchVideo(link.video_id, link.at ?? null, { beforeOffer: () => busy.remove() });
    } catch (e) {
      if (!e.quiet) toast(e.message || "Couldn't open this video.", { error: true }); // e.g. "No captions available for this video."
    } finally {
      busy.remove();
    }
  } catch (e) {
    console.warn("Couldn't collect links from other apps", e);
  } finally {
    openingLinks = false;
  }
}
on("app_link", openLinks);

/** Open the in-app web browser (a second window with an "Import Page" button).
 * `signIn`: opened to sign in somewhere, not to read, so without the "Import Page" button. */
export async function openBrowser(url = "", { signIn = false } = {}) {
  const bridge = window.pywebview && window.pywebview.api;
  if (bridge && bridge.open_browser) {
    const r = await (signIn ? bridge.open_browser(url, false) : bridge.open_browser(url));
    if (r && r.error) throw new Error(r.error);
    return;
  }
  // Running in an ordinary browser (development mode): there is no second window to control.
  const home = `/browser-home.html?lang=${encodeURIComponent(state.status?.settings?.study_language || "")}`;
  window.open(url && /^https?:/i.test(url) ? url : home, "_blank", "noopener");
  toast("Copy the address of the page you want and paste it under “Add a webpage”.");
}

/** Open Instagram's sign-in page in the in-app browser. (On the phone that browser closes by itself
 * once signed in. On the computer reels sign in through the Instagram window the app opens itself.) */
export async function openInstagramSignIn() {
  return openBrowser("https://www.instagram.com/accounts/login/", { signIn: true });
}

/** Why the learner's own files can't be kept yet ("" when they can). The computer keeps them itself; a phone
 * needs the Google sign-in first (mobile/src/js/app.js). */
export function ownFilesBlocked() {
  return "";
}

/** Add one of the user's own video or audio files. Resolves to the new episode. `book` ({key, title}): a
 *  chapter of an audiobook of their own (audiobooks.js); `transcribe: false` leaves it for later. */
export function uploadVideo(file, onProgress, { book = null, transcribe = true, title = "", recording = false, lesson = false } = {}) {
  // (`title`: the item's name instead of the file's; `recording`: made with Library → My audio → Listen,
  // always audio, whatever its ending; the computer works out its length itself.)
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    const q = new URLSearchParams({ filename: file.name });
    if (book) { q.set("book", book.key); q.set("book_title", book.title); }
    if (!transcribe) q.set("transcribe", "false");
    if (title) q.set("title", title);
    if (recording) q.set("recording", "true");
    if (lesson) q.set("lesson", "true"); // (an audio track of a lesson bundle: app/lessons.py)
    xhr.open("POST", `/api/videos?${q}`);
    for (const [k, v] of Object.entries(sessionHeaders())) xhr.setRequestHeader(k, v);
    xhr.upload.onprogress = (e) => { if (e.lengthComputable && onProgress) onProgress(e.loaded / e.total); };
    xhr.onload = () => {
      let data = null;
      try { data = JSON.parse(xhr.responseText); } catch { /* not JSON */ }
      if (xhr.status < 300) resolve(data);
      else reject(new Error((data && data.detail) || `Upload failed (${xhr.status}).`));
    };
    xhr.onerror = () => reject(new Error("Upload failed: the app's server didn't respond."));
    xhr.send(file);
  });
}

// ---------- downloads ----------
export async function download(url, filename) {
  const bridge = window.pywebview && window.pywebview.api;
  if (bridge && bridge.save_file) {
    const r = await bridge.save_file(url, filename);
    if (r && r.ok) toast(`Saved to ${r.path}`);
    else if (r && r.error) toast(r.error, { error: true });
    return;
  }
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.append(a);
  a.click();
  a.remove();
}

/** Save a file the page made itself (a Blob: a lesson's pages as a PDF, web/js/pageprint.js) where the learner picks:
 *  the computer's save dialog, else the browser's own download. */
export async function saveFile(blob, filename) {
  const bridge = window.pywebview && window.pywebview.api;
  if (bridge && bridge.save_bytes) {
    const data = await new Promise((ok, bad) => {
      const r = new FileReader();
      r.onload = () => ok(String(r.result).split(",")[1] || "");
      r.onerror = () => bad(r.error);
      r.readAsDataURL(blob);
    });
    const r = await bridge.save_bytes(filename, data);
    if (r && r.ok) toast(`Saved to ${r.path}`);
    else if (r && r.error) toast(r.error, { error: true });
    return;
  }
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = filename;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 60000);
}

// ---------- status, theme, settings ----------
export const state = { status: null };

export async function loadStatus() {
  state.status = await api("/status");
  applySettings(state.status.settings);
  const banner = document.getElementById("banner");
  banner.hidden = state.status.ffmpeg_ok;
  if (!state.status.ffmpeg_ok) banner.textContent = state.status.ffmpeg_message;
  return state.status;
}

export function applySettings(s) {
  const root = document.documentElement;
  if (s.theme === "light" || s.theme === "dark") root.dataset.theme = s.theme;
  else delete root.dataset.theme;
  root.style.setProperty("--ar-size", `${s.font_size || 26}px`);
  applyPageSize(s.page_font_size);
  setStudyLanguage(s.study_language);
  if (state.status) state.status.settings = s;
  // A page text size from before the standard sizes (up to 40 px could be chosen) goes back to the standard, once.
  if (isAbsurdPageSize(s.page_font_size) && !resettingPageSize) {
    resettingPageSize = true;
    saveSettings({ page_font_size: PAGE_SIZE_DEFAULT }).catch(() => {}).finally(() => { resettingPageSize = false; });
  }
}
let resettingPageSize = false;

export async function saveSettings(values) {
  values = withLearningList(values); // a language switched to stays on the list of languages being learned
  const s = await api("/settings", { method: "PATCH", body: values });
  applySettings(s);
  return s;
}

// ---------- router ----------
// Each page, with everything it uses, is fetched the first time it is opened. Importing all fourteen up front
// made the web app's first screen wait for 426 files (the whole game too, 3.6 MB) even to show the welcome page;
// now it waits for about a quarter of them. A few seconds after the first page is up the others are fetched
// quietly (warmPages), so opening another tab later is as quick as before. A fetch that fails is tried again
// the next time the page is opened.
const lazy = (load) => { let p = null; return () => (p ||= load().catch((e) => { p = null; throw e; })); };
const PAGES = {
  home: lazy(() => import("./pages/home.js")),
  library: lazy(() => import("./pages/library.js")),
  player: lazy(() => import("./pages/player.js")),
  vocab: lazy(() => import("./pages/vocab.js")),
  search: lazy(() => import("./pages/search.js")),
  settings: lazy(() => import("./pages/settings.js")),
  about: lazy(() => import("./pages/about.js")),
  welcome: lazy(() => import("./pages/welcome.js")),
  friends: lazy(() => import("./pages/friends.js")),
  chat: lazy(() => import("./pages/chat.js")),
  discover: lazy(() => import("./pages/discover.js")),
  websites: lazy(() => import("./pages/websites.js")),
  reels: lazy(() => import("./pages/reels.js")),
  books: lazy(() => import("./pages/books.js")),
};
const routes = [
  [/^$/, "home", () => ({})],
  [/^library$/, "library", () => ({})],
  [/^feed\/(\d+)$/, "library", (m) => ({ feedId: Number(m[1]) })],
  [/^discover$/, "discover", () => ({})],
  [/^sites$/, "websites", () => ({})], // the Library's Web page screen (paste an address, saved sites, news)
  [/^reels$/, "reels", () => ({})],
  [/^reels\/play$/, "reels", () => ({ play: true })],
  [/^books$/, "books", () => ({})],
  [/^episode\/(\d+)$/, "player", (m) => ({ id: Number(m[1]) })],
  [/^vocab$/, "vocab", () => ({})],
  [/^search$/, "search", () => ({})],
  [/^settings$/, "settings", () => ({})],
  [/^about$/, "about", () => ({})],
  [/^friends$/, "friends", () => ({})],
  [/^class$/, "friends", () => ({ tab: "class" })], // DLI students and teachers: the Class part of Friends (pages/friends.js; the old address still works)
  [/^chat\/([\w-]+)$/, "chat", (m) => ({ friendId: m[1] })],
  [/^welcome$/, "welcome", () => ({ step: "welcome" })],
  [/^setup$/, "welcome", () => ({ step: "setup" })],
];
// The tab lit for each page.
const NAV = { home: "home", library: "library", discover: "library", websites: "library", reels: "library", books: "library",
  vocab: "vocab", settings: "settings", about: "about", friends: "friends", chat: "friends" };

let warmed = false;
function warmPages() {
  if (warmed || EMBED) return;
  warmed = true;
  const idle = (fn) => (typeof requestIdleCallback === "function" ? requestIdleCallback(fn, { timeout: 5000 }) : setTimeout(fn, 0));
  setTimeout(() => idle(async () => {
    for (const load of Object.values(PAGES)) { try { await load(); } catch { /* fetched again when it is opened */ } }
  }), 4000);
}

let cleanup = null;
let routeTurn = 0; // counts page changes, so a page that finishes loading late knows it was left

function parseHash() {
  const raw = location.hash.replace(/^#\/?/, "");
  const [path, qs] = raw.split("?");
  return { path, query: new URLSearchParams(qs || "") };
}

async function route() {
  const { path, query } = parseHash();
  if (EMBED && !/^episode\/\d+$/.test(path)) return; // only the player, never the rest of the app
  if (cleanup) { try { cleanup(); } catch (e) { console.error(e); } cleanup = null; }
  hideMenu();
  const view = document.getElementById("view");
  let match = null;
  for (const [re, key, params] of routes) {
    const m = path.match(re);
    if (m) { match = [key, { ...params(m), query }]; break; }
  }
  if (!match) { view.innerHTML = ""; location.hash = "#/"; return; }
  const [key, params] = match;
  // Moving around inside the Library (another kind, podcast or filter): the page on screen stays
  // until the new one has loaded, then the two swap in one go, with the side list where it was
  // scrolled to. Emptying the page first showed it half built for a moment, then jumping.
  const inPlace = key === "library" && !!view.querySelector(":scope > .library");
  const target = inPlace ? document.createElement("div") : view;
  if (!inPlace) {
    view.innerHTML = "";
    view.scrollTop = 0;
  }
  // (the Games tab while its code arrives: a line from the story, not a blank page; prototype lore_loading)
  const lore = key === "home" && !inPlace ? loreHolder() : null;
  if (lore) view.append(lore.el);
  const navKey = NAV[key] || "";
  document.querySelectorAll("[data-nav]").forEach((a) => a.classList.toggle("active", a.dataset.nav === navKey));
  applyTabNames(); // (Home → Games, Library → Content with the prototype "games_content": tabnames.js)
  const turn = ++routeTurn;
  try {
    const mod = await importAgain(PAGES[key]); // (files that didn't arrive asked for once more: pageretry.js)
    if (turn !== routeTurn) return; // left while its files were arriving
    if (lore) lore.done();
    const undo = (await mod.render(target, params)) || null;
    if (turn !== routeTurn) { if (undo) undo(); return; } // left while it was loading: tidy it away
    warmPages();
    if (inPlace) {
      const sideTop = view.querySelector(".sidebar")?.scrollTop || 0;
      view.replaceChildren(...target.childNodes);
      const side = view.querySelector(".sidebar");
      if (side) side.scrollTop = sideTop;
    }
    cleanup = undo;
  } catch (e) {
    console.error(e);
    if (turn !== routeTurn) return; // a page that was already left: its failure isn't this page's
    if (isLoadFailure(e)) { showLoadFailure(view, { forget: async () => {}, detail: String((e && e.message) || e) }); return; }
    view.innerHTML = `<div class="page"><div class="card"><h2>Something went wrong</h2><p class="muted"></p></div></div>`;
    view.querySelector("p").textContent = e.message;
  }
}

// ---------- context menu ----------
export function showMenu(x, y, label, items) {
  const menu = document.getElementById("ctxmenu");
  menu.innerHTML = "";
  if (label) {
    const l = h(`<div class="label ar"></div>`);
    l.textContent = label;
    setLang(l, detectLanguage(label));
    menu.append(l);
  }
  for (const item of items) {
    const b = h(`<button type="button" role="menuitem"></button>`);
    b.textContent = item.label;
    if (item.icon) b.insertAdjacentHTML("afterbegin", `${item.icon} `);  // one of icons.js's drawings, in front of the words
    b.onclick = () => { hideMenu(); item.run(); };
    menu.append(b);
  }
  menu.hidden = false;
  const r = menu.getBoundingClientRect();
  menu.style.left = `${Math.max(8, Math.min(x, innerWidth - r.width - 8))}px`;
  menu.style.top = `${Math.max(8, Math.min(y, innerHeight - r.height - 8))}px`;
  menu.querySelector("button")?.focus({ preventScroll: true });
}
export function hideMenu() {
  document.getElementById("ctxmenu").hidden = true;
}
document.addEventListener("pointerdown", (e) => {
  if (!e.target.closest("#ctxmenu")) hideMenu();
}, true);
document.addEventListener("keydown", (e) => { if (e.key === "Escape") hideMenu(); });
window.addEventListener("blur", hideMenu);

// ---------- boot ----------
document.getElementById("global-search").addEventListener("submit", (e) => {
  e.preventDefault();
  const q = new FormData(e.target).get("q").trim();
  if (q) location.hash = `#/search?q=${encodeURIComponent(q)}`;
});

/** /embed?v=<11-character id>[&t=<seconds>]: just this video's player and clickable captions, for
 * another app to show (embed.css lays it out for a narrow panel). The video is opened the way
 * "Open YouTube" opens one (the library's copy, or added). The host page is told how it went:
 * postMessage({source: "tamkeen", event: "ready" | "error", title | error}), when it is framed. */
async function bootEmbed() {
  const root = document.documentElement;
  root.classList.add("embed");
  const css = document.createElement("link");
  css.rel = "stylesheet";
  css.href = "/css/embed.css";
  document.head.append(css);
  const view = document.getElementById("view");
  const tell = (event, extra) => {
    try { if (window.parent !== window) window.parent.postMessage({ source: "tamkeen", event, ...extra }, "*"); } catch { /* not framed */ }
  };
  const say = (message, error = false) => {
    view.innerHTML = `<div class="embed-note${error ? " error" : ""}"><p></p></div>`;
    view.querySelector("p").textContent = message;
    if (error) tell("error", { error: message });
  };
  const q = new URLSearchParams(location.search);
  const id = q.get("v") || "";
  const t = (q.get("t") || "").trim();
  const at = /^[0-9]+(\.[0-9]+)?$/.test(t) && Number(t) < 1e6 ? Number(t) : 0;
  let s;
  try {
    s = await loadStatus();
    await startTranslating(s.settings.ui_language);
  } catch (e) {
    return say(e.message || "Tamkeen isn't answering.", true);
  }
  if (!/^[A-Za-z0-9_-]{11}$/.test(id)) return say("That isn't a YouTube video.", true);
  if (!s.settings.welcome_seen || !s.settings.study_language) {
    return say("Open Tamkeen once and choose the language you're learning, then try again.", true);
  }
  say("Getting captions…");
  let ep;
  try {
    const { getVideo } = await import("./youtube.js");
    ep = await getVideo(id);
  } catch (e) {
    if (e.quiet) return say("This video has no captions."); // (Gemini's were offered and turned down)
    return say(e.message || "Couldn't open this video.", true); // e.g. "No captions available for this video."
  }
  history.replaceState(null, "", `${location.pathname}${location.search}#/episode/${ep.id}${at > 0 ? `?t=${at}` : ""}`);
  window.addEventListener("hashchange", route);
  await route();
  tell("ready", { title: ep.title || "" });
}

/** "Skip for now" on the transcription setup page (pages/welcome.js): this computer stops opening on it.
 * Only needed for podcasts and recordings; captioned videos, courses and books work without a model. */
export const SETUP_LATER = "tamkeenSetupLater";
function setupLater() { try { return !!localStorage.getItem(SETUP_LATER); } catch { return false; } }

async function boot() {
  installSelectSheets(); // drop-down menus open Tamkeen's own list on a touch screen (components/selectsheet.js)
  blockStrayDrops(); // a file dropped outside a place that takes files never replaces the app (filedrop.js)
  applyPixelNumberSize(); // small pixel-font numbers sized so their pixels land on the screen's own (textsize.js)
  connectEvents();
  if (EMBED) return bootEmbed();
  try {
    const s = await loadStatus();
    import("./versionbanner.js").then((m) => m.versionBanner(s.version)).catch(() => {}); // "Updated to version …"
    await startTranslating(s.settings.ui_language); // the app's own words in the user's language
    if (!s.settings.welcome_seen || !s.settings.study_language) { // first run: choose a language first
      if (!location.hash.startsWith("#/welcome") && !location.hash.startsWith("#/setup")) location.hash = "#/welcome";
    } else if (!s.model_ready && !setupLater() && !feature("quick_start") // (quick first run: offered when needed, modeloffer.js)
      && !location.hash.startsWith("#/settings") && !location.hash.startsWith("#/about")) {
      location.hash = "#/setup";
    }
  } catch (e) {
    toast(e.message, { error: true });
  }
  window.addEventListener("hashchange", route);
  initScrollHints(); // rows that scroll sideways show that they do
  startGamepad(); // a game controller, once one is connected (gamepad.js; Settings → Controller)
  route();
  openLinks(); // a link this run was started with (or that came while the page was loading)
  // A friend's message while this window isn't on screen: the system's notification (chatnotify.js).
  import("./chatnotify.js").then(({ startChatNotifications }) => startChatNotifications({
    system: ({ friend, title, text }) => (window.pywebview
      ? api("/notify", { method: "POST", body: { friend, title, text } }) // the app's window: the server shows it
      : webNotification({ friend, title, text })),                          // opened in a browser
    ask: async () => { if (!window.pywebview) requestNotifications(); },
  })).catch(() => {});
  mountLanguageSwitch(document.querySelector(".topbar .brand")); // "which language am I learning now"
  startBrandHat(document.querySelector(".topbar .brand")); // (a Santa hat on the logo at Christmas)
  mountHelpButton(document.querySelector(".topbar")); // "?": how to use the screen that is open
  fitTopBar(document.querySelector(".topbar")); // (no level circle in the top bar: the owner, 2026-11-27; game/xpbadge.js)
  startBadge();
  startSyncPace();
  startListenSync(api, on); // what was listened to, watched and read reaches the user's other devices (listensync.js)
  startReelCovers(api); // saved reels without a picture get a small copy of Instagram's, a few at a time (reelcover.js)
  // DLI students: their DLI language's podcasts, with transcripts, once unlocked (dlicontent.js)
  import("./dlicontent.js").then(({ startDli }) => startDli()).catch(() => {});
  // After each sync, pass on the creature game's state in case another device saved a newer one.
  on("sync", () => api("/settings").then((s) => {
    window.dispatchEvent(new CustomEvent("tamkeen:game", { detail: s.game_state }));
    // ...and the long-term goal on the Vocab page (review/longgoalview.js), if another device changed it.
    const settings = state.status && state.status.settings;
    if (settings && JSON.stringify([settings.study_goal || {}, settings.study_goals || {}]) !== JSON.stringify([s.study_goal || {}, s.study_goals || {}])) {
      settings.study_goal = s.study_goal;
      settings.study_goals = s.study_goals;
      window.dispatchEvent(new CustomEvent("tamkeen:goal"));
    }
  }).catch(() => {}));
  // ...and when the window comes back on screen, in case another window saved since (game/merge.js decides).
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden) api("/settings").then((s) => window.dispatchEvent(new CustomEvent("tamkeen:game", { detail: s.game_state }))).catch(() => {});
  });
  if (state.status && state.status.desktop) startAppBadge();
  // A newer version? Tell the user once per start; a packaged build can install it in place.
  setTimeout(() => {
    api("/updates/check").then((r) => {
      if (r && r.update_available) offerUpdate(r);
    }).catch(() => {});
  }, 2500);
}

// ---------- keeping the devices in step (web/js/syncpace.js; the timing itself is in app/sync) ----------

/** Something on the page that would be lost if it were drawn again now: the reviewer, a box, typing. */
function busyNow() {
  if (document.body.classList.contains("rv-open")) return true;
  const f = document.activeElement;
  if (f && f !== document.body && f.matches("input, textarea, select, [contenteditable]")) return true;
  return [...document.querySelectorAll('[role="dialog"], [role="alertdialog"], .modal-back, .tour')].some((el) => el.getClientRects().length > 0);
}

/** The refresh button: sync now and wait for it. The number of changes that came, or null when it
 *  offered to sign in instead. */
async function refreshNow() {
  const st = await api("/sync/status");
  if (!st.configured) throw new Error("Sync isn't available in this build (no Google sign-in configured).");
  if (!st.signed_in) {
    offerFix("signin", { run: async () => {
      await (await import("./onlineage.js")).askAgeAtSignIn().catch(() => ""); // (prototype one_signin)
      await api("/sync/login", { method: "POST" }).catch((e) => toast(e.message, { error: true }));
    } });
    return null;
  }
  const r = await api("/sync/now?wait=true", { method: "POST" });
  if (r.state === "error") throw new Error(r.error);
  const received = (r.last_result && r.last_result.received) || 0;
  // Home and Vocab are drawn again by the "sync" message; any other page that is safe to, here.
  const at = { received, hash: location.hash, busy: busyNow() };
  if (shouldRedraw({ ...at, manual: true }) && !shouldRedraw(at)) route();
  return received;
}

/** Tell the app how its window is (on screen, in front: Drive is checked every minute while it is
 *  on screen, and at once on coming back to it; a waiting change is sent when it is left), send a
 *  review session's answers when the reviewer closes, nudge the learner's other open devices when
 *  this one sent something, and sync when one of them nudges (syncnudge.js). */
function startSyncPace() {
  const tell = () => api("/sync/presence", { method: "POST",
    body: { visible: document.visibilityState !== "hidden", focused: document.hasFocus() } }).catch(() => {});
  document.addEventListener("visibilitychange", tell);
  window.addEventListener("focus", tell);
  window.addEventListener("blur", tell);
  // (keepalive: it still goes when the page is closing, like sendBeacon, and it carries the session token)
  window.addEventListener("pagehide", () => {
    try { fetch("/api/sync/flush", { method: "POST", keepalive: true, headers: sessionHeaders() }).catch(() => {}); } catch { /* closing anyway */ }
  });
  window.addEventListener("tamkeen:review-closed", () => { api("/sync/flush", { method: "POST" }).catch(() => {}); });
  tell();
  startNudges(() => { api("/sync/check", { method: "POST" }).catch(() => {}); });
  let last = null;
  let friendsTried = 0;
  const after = (st) => {
    if (!st) return;
    setNudgeKey(st.nudge_key);
    // One sign-in for everything (prototype one_signin): signed in to Google, so Friends too when the age allows and its
    // sign-in is missing (signed in from the refresh button, or lost). Quiet; at most every ten minutes.
    if (st.signed_in && Date.now() - friendsTried > 10 * 60 * 1000) {
      friendsTried = Date.now();
      import("./social.js").then((s) => s.friendsAfterSignIn()).catch(() => {});
    }
    if (st.state !== "idle" || !st.last_result || st.last_sync === last) return;
    last = st.last_sync;
    if (st.last_result.uploaded) sendNudge();
    if (shouldRedraw({ received: st.last_result.received, hash: location.hash, busy: busyNow() })) route();
  };
  on("sync", after);
  api("/sync/status").then((st) => { setNudgeKey(st.nudge_key); last = st.last_sync; }).catch(() => {});
  const refresh = refreshButton(refreshNow);
  document.getElementById("global-search").after(refresh);
}

/** The number of cards left to review today on the taskbar button / Dock icon (app/appbadge.py):
 *  on opening, after each answer, after a sync, and every 10 minutes (for the new day). */
function startAppBadge() {
  let timer = 0;
  const refresh = () => {
    clearTimeout(timer);
    timer = setTimeout(async () => {
      try {
        const { reviewsLeft } = await import("./pages/review.js");
        const { counts } = await reviewsLeft(1);
        await api("/app-badge", { method: "POST", body: { count: counts[0] } });
      } catch { /* not important enough to bother the user */ }
    }, 800);
  };
  window.addEventListener("tamkeen:reviewed", refresh);
  on("sync", refresh);
  setInterval(refresh, 600000);
  refresh();
}

/** The update popup for a /updates/check answer (also used by Settings and About). */
export function offerUpdate(r) {
  document.getElementById("update-notice")?.remove();
  return showUpdateNotice({ latest: r.latest, current: r.current, url: r.url,
                            install: r.can_install ? installUpdate : null });
}

/** Download and install the newest release (app/updates.py); the app then closes and reopens. */
function installUpdate(report) {
  return new Promise((resolve, reject) => {
    const off = on("update", (s) => {
      report(s);
      if (s.stage === "error") { off(); reject(new Error(s.error)); }
    });
    api("/updates/install", { method: "POST" }).then((r) => {
      if (!r.ok) { off(); reject(new Error(r.error)); }
    }).catch((e) => { off(); reject(e); });
  });
}

boot();
