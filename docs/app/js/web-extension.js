// The web app's side of the Tamkeen browser extension ("Tamkeen for Netflix & Prime Video", extension/), on a
// computer: the extension adds Tamkeen's subtitle bar to Netflix's own tab (and a panel beside Prime Video's player), but it can't read the
// web app's library (browsers keep each website's storage apart). Its small part on this page
// (extension/src/content/webapp.js) and this file pass what each needs (web/js/extbridge.js explains
// the messages):
//   - the settings it needs to look words up (languages, AI provider and key, lookup mode, pause on a
//     tapped word), whenever this page opens and whenever they change;
//   - the words saved in Netflix and the titles watched there, which come into the library here (and
//     then sync to Drive as usual): each title as a Netflix item with its subtitles, each word linked
//     to it, at its place in the title; a word saved in Prime Video goes to the Vocab with the title's name
//     (Prime Video titles are not kept in the library: the light way, primevideo.js);
//   - the learner's seen words in the language being learned (lexicon/seen.js: what was looked up or marked
//     Known, Content -> Words' ticks included), so the bar draws new words in purple as this app does; and the
//     words looked up or marked known (or new again) in Netflix or Prime Video come back into that list.
//   - the captions of a YouTube video the learner opened on YouTube (prototype extension_youtube): each comes into the
//     library as a lesson, and the extension is told which video the learner is about to open for that
//     (the event "tamkeen:ytwant", from components/extcaptions.js).
// Only messages from this very page's window and address, with the nonce of this visit, are taken,
// and what arrives is cleaned to plain values first (extbridge.js).
import { APP, EXT, checkMessage, cleanPending, cleanSeenKeys, cleanSettings, message } from "./extbridge.js";
import { studyLanguage } from "./languages.js";
import { NETFLIX_FEED, extensionOld, extensionUpdateLink } from "./netflix.js";
import { t as tr, uiLanguage } from "./i18n.js";
import { feature } from "./prototype.js";
import { lib, settings } from "./store.js";
import { episodeUid, feedUid } from "./shared-logic.js";
import { lookupMode, LOOKUP_EVENT } from "./components/lookupmode.js";
import { pauseAfterWord } from "./components/wordbubble.js";
import { voicesOnSave } from "./cardvoice.js";

let nonce = "";
let deps = null;
let busy = false;
const IMPORTED = "tk_ext_imported"; // words already taken (by uid), in case an answer got lost

const post = (type, fields = {}) => window.postMessage(message(APP, type, nonce, fields), location.origin);

/** Listen for the extension on this page. `api` answers the app's requests (backend.js), `toast`
 * says what came in, `refresh` redraws the screen on show. */
export function startExtensionBridge({ api, toast, refresh = () => {} }) {
  deps = { api, toast, refresh };
  window.addEventListener("message", (e) => {
    const d = checkMessage(e, { win: window, tag: EXT, nonce });
    if (!d) return;
    if (d.type === "hello") { // the extension's part on this page (again, if it was reloaded)
      nonce = d.nonce;
      post("hello");
      sendSettings();
      sendSeen();
      sayOld();
      return;
    }
    if (d.type === "pending") takePending(cleanPending(d)).catch((err) => console.warn("Tamkeen extension:", err));
    if (d.type === "gone") { // the extension was updated or turned off since this page opened: its part here can't pass anything on
      nonce = "";
      deps.toast("Tamkeen for Netflix changed since this page opened. Reload the page so Netflix follows your Tamkeen settings again.");
    }
  });
  window.addEventListener(LOOKUP_EVENT, () => sendSettings());
  // The language studied changed by a sync (unticked on another device; sync.js), not by saveSettings.
  window.addEventListener("tamkeen:learning", () => { sendSettings(); sendSeen(); });
  // The seen list changed (a sync, the first-run common words, Content -> Words' ticks): the extension follows.
  window.addEventListener("tamkeen:lexemes", () => sendSeen());
  // A video whose captions the learner is about to fetch on YouTube's own page (components/extcaptions.js).
  window.addEventListener("tamkeen:ytwant", (e) => { if (nonce && feature("extension_youtube")) post("want", { id: e.detail.id }); });
}

/** An extension added by hand never updates itself, and an old one shows no subtitles on Netflix: say so, at
 * most once a day, with the way to update it. */
const OLD_SAID = "tk_ext_old_said";
function sayOld() {
  if (!extensionOld()) return;
  const today = new Date().toDateString();
  try {
    if (localStorage.getItem(OLD_SAID) === today) return;
    localStorage.setItem(OLD_SAID, today);
  } catch { /* storage off: said every time */ }
  deps.toast(tr("Your Tamkeen extension is an old version, so subtitles may not show on Netflix. Download the new one to fix it."), {
    timeout: 15000,
    action: { label: tr("How to update"), run: () => window.open(extensionUpdateLink(navigator.userAgent, uiLanguage()), "_blank", "noopener") },
  });
}

/** Give the extension the learner's seen words in the language being learned (only their keys). */
let seenTimer = 0;
export function sendSeen() {
  if (!nonce || !deps) return;
  clearTimeout(seenTimer);
  seenTimer = setTimeout(async () => {
    const lang = studyLanguage();
    try {
      const r = await deps.api("/lexemes");
      if (nonce) post("seen", { lang, keys: cleanSeenKeys((r && r.keys) || [], lang) });
    } catch (err) { console.warn("Tamkeen extension: seen words", err); }
  }, 300);
}

/** Is the extension talking to this page? */
export const extensionConnected = () => !!nonce;

/** Give the extension the settings it needs (after a change too). */
export function sendSettings() {
  if (!nonce) return;
  // (card_voices: only whether saved words get their voice by themselves, for the popup's "Add audio";
  // the voice settings and the Azure key never go to the extension.)
  post("settings", { settings: cleanSettings({ ...settings, card_voices: voicesOnSave(settings), copy_details: feature("extension_details"),
    youtube_captions: feature("extension_youtube") }),
    device: { lookup_mode: lookupMode(), word_pause: pauseAfterWord() } });
}

function imported() {
  try { return new Set(JSON.parse(localStorage.getItem(IMPORTED) || "[]")); } catch { return new Set(); }
}
function remember(set) {
  try { localStorage.setItem(IMPORTED, JSON.stringify([...set].slice(-2000))); } catch { /* storage full or off */ }
}

let next = null; // what came while the last batch was being taken in: taken right after it

/** Titles watched and words saved in Netflix: into the library, then tell the extension which. */
async function takePending({ words, titles, seen = [], unseen = [], videos = [] }) {
  if (!words.length && !titles.length && !seen.length && !unseen.length && !videos.length) return;
  if (busy) { next = { words, titles, seen, unseen, videos }; return; }
  busy = true;
  const { api, toast, refresh } = deps;
  const kept = { words: [], titles: [], seen: [], unseen: [], videos: [] };
  const voiced = []; // the cards made here: they get their voice afterwards (Netflix's sound is never kept)
  try {
    for (const t of titles) {
      try {
        await api("/netflix", { method: "POST", body: { id: t.id, info: t.info, language: t.language, lines: t.lines } });
        kept.titles.push({ id: t.id, at: t.at });
        // Watched to near its end without skipping (the extension's playcover.js): toward the creature game's
        // Broadcast colouring, for the creature out now (each title counts once).
        if (t.finished) import("./game/game.js").then((g) => g.featEpisode("netflix", t.id)).catch(() => {});
      } catch (err) { console.warn("Couldn't keep a Netflix title:", err); }
    }
    for (const v of videos) { // (captions read on YouTube's own page: a lesson, like any video added here)
      try {
        const episode = await api("/youtube", { method: "POST", body: { video_id: v.id, title: v.title, channel: v.channel, duration: v.duration,
          language: v.language, auto: v.auto, kind: v.auto ? "auto" : "manual", lines: v.lines } });
        kept.videos.push({ id: v.id, at: v.at });
        // Whoever waits for it opens it (components/extcaptions.js); else a line says where it went.
        const alone = window.dispatchEvent(new CustomEvent("tamkeen:ytlesson", { cancelable: true, detail: { id: v.id, episode } }));
        if (alone) toast(tr("The video you added on YouTube is now in your library"), { timeout: 10000, action: { label: tr("Open"), run: () => { location.hash = `#/episode/${episode.id}`; } } });
      } catch (err) { console.warn("Couldn't keep a YouTube video's captions:", err); }
    }
    const feed = await feedUid(NETFLIX_FEED);
    const done = imported();
    let added = 0;
    let fromPrime = 0;
    let fromDisney = 0;
    for (const w of words) {
      if (done.has(w.uid)) { kept.words.push(w.uid); continue; }
      if (w.service === "prime" || w.service === "disney") { // (Prime Video, Disney+: a word with where it came from; no title in the library)
        try {
          voiced.push(await api("/vocab", { method: "POST", body: { text: w.text, sentence: w.sentence, source: w.source,
            language: w.language, meaning: w.meaning, notes: w.notes, translation: w.translation } }));
          done.add(w.uid);
          kept.words.push(w.uid);
          if (w.service === "disney") fromDisney++; else fromPrime++;
        } catch (err) { console.warn(`Couldn't keep a word saved in ${w.service === "disney" ? "Disney+" : "Prime Video"}:`, err); }
        continue;
      }
      try {
        const uid = await episodeUid(feed, w.netflix_id);
        if (!lib.episodes.some((e) => e.uid === uid && !e.deleted)) { // its title isn't here yet (or was removed)
          await api("/netflix", { method: "POST", body: { id: w.netflix_id, info: { title: w.title }, language: w.language } });
        }
        voiced.push(await api("/vocab", { method: "POST", body: { text: w.text, sentence: w.sentence, episode_id: uid, start: w.start, end: w.end,
          sent_start: w.sent_start, sent_end: w.sent_end, meaning: w.meaning, notes: w.notes, translation: w.translation } }));
        done.add(w.uid);
        kept.words.push(w.uid);
        added++;
      } catch (err) { console.warn("Couldn't keep a word saved in Netflix:", err); }
    }
    remember(done);
    // Words looked up or marked known in Netflix or Prime Video: seen here too (and on every device, with the sync).
    if (seen.length) {
      try { await api("/lexemes", { method: "POST", body: { items: seen } }); kept.seen = seen.map((it) => it.key); }
      catch (err) { console.warn("Tamkeen extension: seen words", err); }
    }
    if (unseen.length) {
      try { await api("/lexemes/forget", { method: "POST", body: { keys: unseen } }); kept.unseen = unseen; }
      catch (err) { console.warn("Tamkeen extension: words made new again", err); }
    }
    if (kept.seen.length || kept.unseen.length) window.dispatchEvent(new Event("tamkeen:lexemes")); // (screens and the extension follow)
    if (kept.words.length || kept.titles.length || kept.seen.length || kept.unseen.length || kept.videos.length) post("ack", kept);
    if (added === 1) toast("1 word you saved in Netflix is now in your Vocab");
    else if (added > 1) toast(`${added} words you saved in Netflix are now in your Vocab`);
    if (fromPrime === 1) toast("1 word you saved in Prime Video is now in your Vocab");
    else if (fromPrime > 1) toast(`${fromPrime} words you saved in Prime Video are now in your Vocab`);
    if (fromDisney === 1) toast("1 word you saved in Disney+ is now in your Vocab");
    else if (fromDisney > 1) toast(`${fromDisney} words you saved in Disney+ are now in your Vocab`);
    if (added || fromPrime || fromDisney || kept.titles.length || kept.videos.length) refresh();
    // Each word's voice: Azure says the word and its sentence, kept with the card (Settings → Card voices).
    if (voiced.length) {
      import("./voiceplay.js").then(({ voiceNewCard }) => {
        for (const row of voiced) voiceNewCard(row, "video/netflix");
      }).catch((err) => console.warn("Tamkeen extension: voices", err));
    }
  } finally {
    busy = false;
    const again = next;
    next = null;
    if (again) takePending(again).catch((err) => console.warn("Tamkeen extension:", err));
  }
}
