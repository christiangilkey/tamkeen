// Picking reels on the phone itself, from the user's own Instagram saves.
//
// On the computer this is app/reels_worker.py: it drives an Instagram window and listens to each
// reel with the model on the computer. The phone has no such model, so this only works while a
// cloud provider writes the transcripts (Settings → Cloud transcription); then the phone can do
// the whole job: list a saved collection, let the user tick reels, send each ticked reel's video
// to the provider, and keep its address and words exactly as the computer would.
//
// Instagram is reached through the reel window (ReelSurface.java), opened as a one-pixel strip on
// any reel's page: a page of instagram.com can ask the site things as the signed-in user, which
// is all that is needed (instagram-phone.js runs inside it). The sign-in is the one made in the
// app's own browser; that browser and the reel window share their cookies.
//
// Reels come only from the user (the owner, 2026-12-11): their own Instagram saves, a reel shared
// to Tamkeen from Instagram, or a pasted link. All three end in startSelected.

import { GoogleDriveAuth, isNative, isWeb } from "./native.js";
import { LANGUAGES, detectLanguage, isLanguage } from "./languages.js";
import { episodeUid, feedUid } from "./shared-logic.js";
import { STT_PROVIDERS, heardAs, parseTranscription, sttConfig, sttModelLabel, MAX_UPLOAD_BYTES } from "./stt.js";
import { kv, lib, now, saveSettingsPatch, settings } from "./store.js";
import { requestSync } from "./sync.js";
import { ALL_SAVED, chooseCollection, cleanCollections, foundCollections } from "./igcollections.js";
import { Cancelled, b64ToBytes, fetchWholeB64, hereOn, localOn, postAudio, storeTranscript } from "./transcribe-service.js";
import { decodeTo16k, loadTier, localLoaded, localModelLabel, localSpeed, localTier, stopLocal, transcribeLocal, wordsToSegments } from "./localstt.js";

const SITE = "https://www.instagram.com";
export const REELS_FEED_URL = "local:reels";
const REEL_TYPE = "video/instagram";
const LIST_LIMIT = 80;
const MAX_SECONDS = 240;
const NOT_OUTSIDE = "can't be shown outside Instagram";
const SAVED = "reels_phone"; // kept on this phone only: {skipped}

const CODE = /^[A-Za-z0-9_-]{5,40}$/;
const USERNAME = /^[A-Za-z0-9._]{1,30}$/;

class NeedsSignIn extends Error {}
class Stopped extends Error {}
class TookTooLong extends Error {}
class TooLarge extends Error {}
class CameEmpty extends Error {}

// Every step of a reel has its own time limit, so nothing can sit for ever (the owner, 2026-12-04: a pasted link
// "just gets stuck and there is no progress bar"): asking Instagram, each download, reading the sound, starting the
// listening model, writing it down (from the reel's length and this device's speed), the provider's answer. A reel
// that passes one is skipped with the reason, and the next one tried. REEL_SECONDS is only the last safety net.
const REEL_SECONDS = 900;
const INFO_SECONDS = 45;
const DOWNLOAD_SECONDS = 75;
const DECODE_SECONDS = 60;
const MODEL_SECONDS = 180;
const PROVIDER_SECONDS = 180;
// A download that fails (a dropped connection, an Instagram address the phone couldn't look up, a
// stall) is tried again after these pauses, with fresh addresses from Instagram: three tries in all.
const RETRY_PAUSES = [3, 10];
// After the ticked reels have all been tried, the ones that failed for a reason that may pass (see
// canRetry) are tried once more, after this pause.
const SECOND_ROUND_PAUSE = 20;
const PROVIDER_WAIT = 90; // a "slow down" from the provider longer than this ends the batch instead

/** `work` (a promise), given up on after `seconds`, or as soon as Stop is pressed. What it was
 * doing carries on in the background but is no longer waited for. */
function bounded(work, seconds, why = "") {
  return new Promise((resolve, reject) => {
    let over = false;
    const finish = (fn, value) => {
      if (over) return;
      over = true;
      clearTimeout(timer);
      clearInterval(stop);
      fn(value);
    };
    const timer = setTimeout(() => finish(reject, new TookTooLong(why)), seconds * 1000);
    const stop = setInterval(() => { if (cancelled) finish(reject, new Stopped("Stopped.")); }, 300);
    Promise.resolve(work).then((v) => finish(resolve, v), (e) => finish(reject, e));
  });
}

/** One reel tried, within its time limit; its outcome as [kept, why]. A failure only this reel
 * has comes back as a reason; one the next reel would have too (Stop, a refused key, the
 * provider's limit) is thrown, to end the batch. */
async function tryWithin(ig, cfg, cand, options) {
  try { return await bounded(tryReel(ig, cfg, cand, options), REEL_SECONDS); }
  catch (e) {
    if (e instanceof Stopped) throw e;
    if (e instanceof Cancelled) throw new Stopped("Stopped.");
    if (e.keyRejected || e.status === 429) throw new Stopped(e.message);
    if (e instanceof TookTooLong) return [false, e.message || `took over ${REEL_SECONDS / 60} minutes`];
    return [false, String(e.message || e).replace(/\.+$/, "")]; // (said inside a sentence: no full stop of its own)
  }
}

/** Wait `seconds`, or stop waiting as soon as Stop is pressed. */
const pause = (seconds) => bounded(new Promise((r) => setTimeout(r, seconds * 1000)), seconds + 5);

/** The reel's sound to send for transcription, as {b64, name, type, audioOnly}: its audio on its own
 * when Instagram has that (small and quick), else the video (or the video only, with `videoOnly`).
 * A failed download is tried again after each of RETRY_PAUSES, with fresh addresses from Instagram
 * (they only work for a while, and point at another of its servers). Throws the last failure. */
async function download(ig, p, videoOnly = false) {
  let last = new CameEmpty();
  const tries = RETRY_PAUSES.length + 1;
  for (let attempt = 0; attempt <= RETRY_PAUSES.length; attempt++) {
    step(`downloading the video${attempt ? ` (try ${attempt + 1} of ${tries})` : ""}…`, 0.08 + 0.04 * attempt);
    if (attempt) {
      await pause(RETRY_PAUSES[attempt - 1]);
      try { Object.assign(p, tidy([((await bounded(ig.ask("info", { code: p.code }), INFO_SECONDS)) || {}).post])[0] || {}); }
      catch (e) { if (e instanceof Stopped) throw e; /* keep the addresses there were */ }
    }
    const tries = [[videoOnly ? "" : p.audio, "reel.m4a", "audio/mp4", true], [p.src, "reel.mp4", "video/mp4", false]];
    for (const [url, name, type, audioOnly] of tries) {
      if (!url) continue;
      try {
        const b64 = await bounded(fetchWholeB64(url), DOWNLOAD_SECONDS);
        if (!b64) { last = new CameEmpty(); continue; }
        if (b64.length * 0.75 > MAX_UPLOAD_BYTES) { last = new TooLarge(); continue; }
        return { b64, name, type, audioOnly };
      } catch (e) {
        if (e instanceof Stopped) throw e;
        last = e;
      }
    }
    if (last instanceof TooLarge) break; // the same file again wouldn't be any smaller
  }
  throw last;
}

/** Whether a reel skipped for `why` may work another time: everything but what is true of the reel
 * itself (not a video, too long, nothing said, the wrong language, not shown outside Instagram). */
export function canRetry(why) {
  const w = String(why || "");
  // (a step that ran out of time on this device itself would only do the same again straight away)
  return !!w && w !== NOT_OUTSIDE && !/^(not a video|too long|nothing is said|hardly any speech|in [^,]+, not )/.test(w)
    && !/on this device|doesn't show this reel publicly|only plays for people signed in|didn't answer within/.test(w);
}

const tally = (kept, skipped) => `${kept} added, ${skipped} skipped`;

// ---------------------------------------------------------------------------- what is remembered

let saved = null;
async function load() {
  if (!saved) {
    const raw = (await kv.get(SAVED)) || {};
    saved = { skipped: raw.skipped && typeof raw.skipped === "object" ? raw.skipped : {} };
    // Collections used to be kept here, on this phone only; now they are shared (below).
    if (!settings.ig_collections && Array.isArray(raw.collections) && raw.collections.length) {
      storeCollections(cleanCollections({ at: 1, items: raw.collections, chosen: raw.collection, chosen_at: 1 }));
    }
  }
  return saved;
}
const keep = () => kv.set(SAVED, saved).catch(console.error);

// The collections found and the one chosen are kept in the settings (settings.ig_collections),
// which the library sync shares with the computer; web/js/igcollections.js explains the record.
const collectionsNow = () => cleanCollections(settings.ig_collections);
function storeCollections(record) {
  saveSettingsPatch({ ig_collections: record }).catch(console.error);
  requestSync();
}

let listed = { collection: "", posts: [], at: 0 }; // the collection last looked at (in memory only)

// What the last look for collections read on the way (startCollections walks the saves, and each
// page carries its posts), so a collection chosen right after is listed from that instead of being
// read from Instagram a second time. In memory only, and only for a while (videos' addresses expire).
const WALK_KEEP = 15 * 60; // seconds
let walked = { at: 0, complete: false, all: [], lists: {}, whole: {} };

/** The posts of `collection` from the walk `w` (newest first, at most `limit`), or null when the walk
 * can't be sure it saw them all: then Instagram is asked, as before. Sure means the collection's own
 * answer said it had no more (`whole`), or every save was read, or there are `limit` already. */
export function fromWalk(w, collection, at, limit = LIST_LIMIT) {
  if (!w || !w.at || at < w.at || at - w.at > WALK_KEEP) return null;
  if (collection !== ALL_SAVED && Array.isArray(w.whole && w.whole[collection])) return w.whole[collection].slice(0, limit);
  const list = collection === ALL_SAVED ? w.all : (w.lists || {})[collection];
  if (!Array.isArray(list)) return w.complete && collection !== ALL_SAVED ? [] : null;
  return w.complete || list.length >= limit ? list.slice(0, limit) : null;
}
// `bar`: how far the reel being added has got, 0-100 (null when no reel is being added); `left`: "about 2 min left", or "".
const status = { state: "idle", message: "", kept: 0, target: 0, checked: 0, log: [], running: false, needs_signin: false, bar: null, left: "" };
const hearers = new Set();
let cancelled = false;

/** Hear how a job is getting on: fn(status), the same shape the computer's /api/reels gives. */
export function onReels(fn) { hearers.add(fn); return () => hearers.delete(fn); }
export const reelsStatus = () => ({ ...status, log: [...status.log] });
function say(state, message, more = {}) {
  if (state !== null) status.state = state;
  if (message !== null) status.message = message;
  Object.assign(status, more);
  for (const fn of hearers) { try { fn(reelsStatus()); } catch (e) { console.error(e); } }
}
// The line for the reel being worked on ("Reel 2 of the 5 you ticked"), and what it is doing now, with the bar.
let reelLine = "";
let reelTally = "";
function step(what, fraction, left = "") {
  if (!reelLine) return;
  say(null, `${reelLine}: ${what}${left ? ` · ${left}` : ""}${reelTally ? ` (${reelTally} so far)` : ""}`,
      { bar: Math.max(0, Math.min(99, Math.round(100 * fraction))), left });
}
/** "about 2 min left" / "less than a minute left" for `seconds` of work. */
export function leftText(seconds) {
  if (!(seconds > 0)) return "";
  return seconds < 50 ? "less than a minute left" : `about ${Math.max(1, Math.round(seconds / 60))} min left`;
}
// How fast each size of the listening model is guessed to write on a phone (seconds of speech per second of work)
// before this device's own speed has been measured (localstt.js measures it on the first real use).
const GUESSED_SPEED = { turbo: 0.5, small: 0.6, "small-cpu": 0.25, base: 1 };
/** Seconds this device is expected to take to write down `seconds` of sound. */
export function writingSeconds(seconds, speed = localSpeed(), tier = localTier()) {
  const s = speed > 0 ? speed : GUESSED_SPEED[tier] || 0.3;
  return Math.max(3, (seconds || 30) / s);
}
/** The time limit for writing down `seconds` of sound: four times the estimate and a minute, 2 to 15 minutes. */
export const writingLimit = (seconds, speed, tier) => Math.round(Math.min(900, Math.max(120, 4 * writingSeconds(seconds, speed, tier) + 60)));

function note(creator, title, outcome, kept) {
  status.log = [...status.log, { creator, title: title.slice(0, 80), outcome, kept }].slice(-40);
}

// --------------------------------------------------------------------------------- the window

let pageScript = null;

/** A page of instagram.com to ask things from: {ask(what, arg), close()}. */
async function instagram() {
  if (isWeb) return webInstagram();
  if (!isNative) return previewInstagram();
  if (pageScript === null) pageScript = await (await fetch(new URL("./instagram-phone.js", import.meta.url))).text();
  let latest = null;
  const waiting = new Set();
  const handle = await GoogleDriveAuth.addListener("reelState", ({ state }) => {
    let s;
    try { s = JSON.parse(JSON.parse(state)); } catch { return; } // the page hasn't started yet
    if (!s || s.ig !== 1) return;
    latest = s;
    for (const w of [...waiting]) if (w.test(s)) { waiting.delete(w); w.resolve(s); }
  });
  const until = (test, seconds, why) => new Promise((resolve, reject) => {
    if (latest && test(latest)) { resolve(latest); return; }
    const w = { test, resolve };
    waiting.add(w);
    setTimeout(() => { if (waiting.delete(w)) reject(new Error(why)); }, seconds * 1000);
  });
  const close = () => { handle.remove(); GoogleDriveAuth.reelClose().catch(() => {}); };
  // Any page of the site will do. A reel already in the library is one the window is known to
  // show; without one, an address in the same shape (the site answers it with its "not found" page).
  const known = lib.episodes.find((e) => !e.deleted && e.audio_type === REEL_TYPE && CODE.test(e.guid || ""));
  try {
    await GoogleDriveAuth.reelOpen({ url: `${SITE}/reel/${known ? known.guid : "tamkeen"}/`, script: pageScript, top: 0, height: 0 });
    await until((s) => /(^|\.)instagram\.com$/.test(s.host || ""), 40, "Instagram didn't open. Check your connection and try again.");
  } catch (e) {
    close();
    throw e;
  }
  let n = 0;
  const run = (job, what, arg) => GoogleDriveAuth.reelRun({
    script: `window.__tkIg && window.__tkIg(${job}, ${JSON.stringify(what)}, ${JSON.stringify(arg || {})})` });
  return {
    async ask(what, arg, seconds = 45) {
      const job = ++n;
      await run(job, what, arg);
      const s = await until((x) => x.job === job && x.done, seconds, "Instagram didn't answer in time.");
      run(++n, "clear").catch(() => {});
      if (s.error) throw new Error(s.error);
      return s.result;
    },
    close,
  };
}

/** Development preview in a browser: a pretend Instagram with a few saved posts, so the screen can be tried. */
/** The web app: no Instagram window, only reels' public embed pages (see web-reels.js). Enough
 *  to add a reel from its link; the rest of Instagram (saves, collections, search) needs the app. */
function webInstagram() {
  return {
    async ask(what, arg) {
      if (what === "whoami") return { username: "web" };
      if (what === "info") {
        const { reelInfo } = await import("./web-reels.js");
        const post = await reelInfo(arg && arg.code);
        if (!post) throw new Error("Instagram doesn't show this reel publicly.");
        return { post };
      }
      throw new Error("That needs the Tamkeen app (it reads Instagram while you're signed in there).");
    },
    close() {},
  };
}

function previewInstagram() {
  const posts = ["Maqlab01", "Daheka02", "Souq0003", "Qahwa004", "Photo005"].map((code, i) => ({
    code, user: ["comedy.ar", "daheka", "souq.life", "qahwa.talk", "pictures"][i], caption: ["مقلب في السوق 😂 #ضحك", "يوم في حياتي", "أسعار اليوم", "", "صورة"][i],
    video: i !== 4, seconds: [34, 58, 21, 75, 0][i], thumb: "", src: new URL(`../dev-reel-${i + 1}.mp4`, import.meta.url).href, music: i === 3 }));
  let signedIn = !!sessionStorage.getItem("tk-preview-ig");
  return {
    async ask(what, arg) {
      await new Promise((r) => setTimeout(r, 400));
      if (what === "whoami") { const was = signedIn; signedIn = true; sessionStorage.setItem("tk-preview-ig", "1"); return { username: was ? "preview" : "" }; }
      const names = { "17900000000000001": "Arabic", "17900000000000002": "Funny", "17900000000000003": "Cooking 🍲" };
      const named = (ids) => Object.fromEntries((ids || []).filter((id) => names[id]).map((id) => [id, { name: names[id] }]));
      if (what === "savedIds") return arg.max ? { ids: ["17900000000000002", "17900000000000003"], posts: 21, next: "", named: named(arg.names) }
        : { ids: ["17900000000000001", "17900000000000002"], posts: 21, next: "page2", named: named(arg.names) };
      if (what === "collectionNames") return named(arg.ids);
      if (what === "collectionName") return { name: names[arg.id] || "" };
      if (what === "list") return { posts: arg.collection === "all" ? posts : posts.slice(0, 3) };
      if (what === "info") return { post: posts.find((p) => p.code === arg.code) || null };
      return null;
    },
    close() {},
  };
}

async function signedInInstagram() {
  const ig = await instagram();
  try {
    const me = await ig.ask("whoami");
    if (!me || !me.username) throw new NeedsSignIn();
    return ig;
  } catch (e) {
    ig.close();
    throw e;
  }
}

// ----------------------------------------------------------------------------------- the jobs

// Bisaya reels are listened to only by the computer, with its Bisaya model (no cloud provider knows the
// language): the phone doesn't try, and says where to get them.
/** What is said when nothing on this device can write a reel's words down yet: both ways, and where to choose. */
export const NOT_SET_UP = "Choose how reels are written down first, in Settings → Listening & transcripts: “This device” "
  + "(Tamkeen's own listening model: free, no key, one download) or “A cloud provider” (your own Groq or OpenAI key).";

export const BISAYA_REELS = "Bisaya reels can't be transcribed on a phone. Get them in Tamkeen on your computer (Content → Reels), "
  + "with the Bisaya transcription model downloaded there (Settings → Listening & transcripts). They show up here the next time both sync.";

async function job(target, work, { instagram = true } = {}) {
  if ((settings.study_language || "") === "ceb") throw new Error(BISAYA_REELS);
  if (status.running) throw new Error("Busy with Instagram already. Try again when that has finished.");
  if (!hereOn()) throw new Error(NOT_SET_UP);
  cancelled = false;
  say("starting", isWeb || !instagram ? "Starting…" : "Opening Instagram…", { kept: 0, target, checked: 0, log: [], running: true, needs_signin: false, bar: null, left: "" });
  (async () => {
    let ig = null;
    try {
      if (instagram) ig = await signedInInstagram(); // not needed when the answer is already here
      await work(ig);
    } catch (e) {
      if (e instanceof NeedsSignIn) {
        say("signin", "Sign in to Instagram first: press “Sign in to Instagram” and sign in there. That window closes by itself and Tamkeen carries on.",
            { needs_signin: true });
      } else if (e instanceof Stopped || e instanceof Cancelled) say("stopped", e.message || "Stopped.");
      else { console.warn("Reels on the phone failed", e); say("error", e.message || String(e)); }
    } finally {
      if (ig) ig.close();
      reelLine = "";
      reelTally = "";
      status.running = false;
      say(null, null, { bar: null, left: "" });
    }
  })();
  return reelsStatus();
}

/** A picture's address made showable: Instagram's picture servers won't show pictures inside
 * other pages, so the phone fetches each small picture itself. */
async function showable(posts) {
  if (!isNative) return;
  const todo = posts.filter((p) => /^https:\/\/[^/]*\.(cdninstagram\.com|fbcdn\.net)\//.test(p.thumb || ""));
  const worker = async () => {
    for (let p = todo.shift(); p; p = todo.shift()) {
      try { p.thumb = `data:image/jpeg;base64,${await fetchWholeB64(p.thumb)}`; } catch { p.thumb = ""; }
    }
  };
  await Promise.all(Array.from({ length: 6 }, worker));
  for (const p of posts) if (!String(p.thumb || "").startsWith("data:")) p.thumb = "";
}

function tidy(posts) {
  const out = [];
  for (const p of posts || []) {
    const code = String((p && p.code) || "");
    if (!CODE.test(code) || out.some((q) => q.code === code)) continue;
    const user = String(p.user || "").toLowerCase();
    out.push({ code, user: USERNAME.test(user) ? user : "", caption: String(p.caption || "").replace(/\s+/g, " ").trim().slice(0, 160),
               video: p.video !== false, seconds: Math.round(Number(p.seconds) || 0), thumb: String(p.thumb || ""),
               src: String(p.src || ""), audio: /^https:\/\//.test(p.audio || "") ? String(p.audio) : "", music: !!p.music });
    if (out.length >= LIST_LIMIT) break;
  }
  return out;
}

// Instagram's website has no list of the user's collections, so they are worked out from the
// saves: every saved post says which collections it is in, and a collection gives its name when
// asked (see instagram-phone.js). The saves are walked newest first, a page (about 20 posts) at a
// time, until they run out, or nothing new has turned up for a while, or the limit is reached.
const WALK_PAGES = 40;  // about 800 of the newest saves
const WALK_QUIET = 10;  // pages in a row without a new collection before giving up looking

export function startCollections() {
  return job(0, async (ig) => {
    await load();
    const before = collectionsNow().items;
    const found = [];       // [{id, name}], most recently saved-to first
    const looked = new Set();  // collection numbers met in the saves
    const answered = new Set(); // ... and asked for their names
    const seen = { all: [], lists: {}, whole: {} }; // the posts read on the way (see fromWalk)
    const remember = (complete) => {
      // Collections known from before that this walk didn't reach are kept, unless it read every save.
      storeCollections(foundCollections(settings.ig_collections,
        complete ? [...found] : [...found, ...before.filter((c) => !answered.has(c.id))], Math.floor(now())));
    };
    const count = () => `${found.length} collection${found.length === 1 ? "" : "s"}`;
    let next = "";
    let quiet = 0;
    let complete = false;
    let waiting = []; // collection numbers whose names are still to be asked
    // The answers about collections' names: each named one is kept (with its posts, when that is the whole of it).
    const named = (ids, answers) => {
      for (const id of ids) {
        answered.add(id);
        const a = (answers && Object.prototype.hasOwnProperty.call(answers, id) && answers[id]) || {};
        const name = String(a.name || "").replace(/\s+/g, " ").trim().slice(0, 80);
        if (Array.isArray(a.whole)) seen.whole[id] = a.whole.slice(0, LIST_LIMIT);
        if (name) found.push({ id, name });
      }
      if (ids.length) remember(false);
    };
    try {
      for (let page = 0; page < WALK_PAGES; page++) {
        if (cancelled) throw new Stopped(`Stopped. Found ${count()} so far.`);
        say("finding", found.length ? `Looking through your Instagram saves… ${count()} so far. (Stop keeps the ones found.)` : "Looking through your Instagram saves for your collections…");
        const r = (await ig.ask("savedIds", { max: next, names: waiting }, 90)) || {};
        named(waiting, r.named);
        for (const item of Array.isArray(r.items) ? r.items : []) {
          if (!item || !item.post) continue;
          if (seen.all.length < LIST_LIMIT) seen.all.push(item.post);
          for (const id of Array.isArray(item.in) ? item.in.map(String) : []) {
            const list = Object.prototype.hasOwnProperty.call(seen.lists, id) ? seen.lists[id] : (seen.lists[id] = []);
            if (list.length < LIST_LIMIT) list.push(item.post);
          }
        }
        const fresh = (r.ids || []).map(String).filter((id) => /^\d{5,25}$/.test(id) && !looked.has(id));
        for (const id of fresh) looked.add(id);
        waiting = fresh; // named alongside the next page (or straight after the last)
        quiet = fresh.length ? 0 : quiet + 1;
        next = String(r.next || "");
        if (!next) { complete = true; break; }
        if (quiet >= WALK_QUIET) break;
      }
      if (waiting.length) named(waiting, await ig.ask("collectionNames", { ids: waiting }, 90));
    } finally {
      remember(complete); // also when stopped or cut off: what was found is kept
      walked = { at: now(), complete, ...seen };
    }
    const known = collectionsNow().items;
    say("done", known.length ? `Found ${known.length} saved collection${known.length === 1 ? "" : "s"}. Choose one from the list.`
      : "No collections found in your Instagram saves. You can still choose “Everything I've saved”.");
  });
}

/** The collection chosen on the Reels page (shared with the computer when it changes). */
function choose(collection) {
  const before = collectionsNow();
  const after = chooseCollection(before, collection, Math.floor(now()));
  if (after.chosen !== before.chosen) storeCollections(after);
}

export async function startListing(collection) {
  await load();
  if (collection !== ALL_SAVED && !collectionsNow().items.some((c) => c.id === collection)) throw new Error("That collection isn't in the list. Press “Find my collections” again.");
  choose(collection);
  // Just read while looking for the collections: no need to read it again.
  const ready = fromWalk(walked, collection, now());
  return job(0, async (ig) => {
    let posts;
    if (ready) posts = tidy(ready);
    else {
      say("finding", "Reading that collection on Instagram…");
      posts = tidy(((await ig.ask("list", { collection, limit: LIST_LIMIT }, 90)) || {}).posts);
    }
    say("finding", "Getting the pictures…");
    await showable(posts);
    listed = { collection, posts, at: now() };
    say("done", posts.length ? `${posts.length} saved post${posts.length === 1 ? "" : "s"} found. Tick the ones you want.` : "Nothing is saved there yet.");
  }, { instagram: !ready });
}

/** The first line of what the reel's maker wrote, else "@creator" (as reels.title_for on the computer). */
export function titleFor(caption, creator) {
  let first = String(caption || "").trim().split("\n")[0].replace(/\s+/g, " ").trim();
  first = first.replace(/(\s*#\S+)+\s*$/, "").trim(); // trailing hashtags are noise
  return first.length > 118 ? `${first.slice(0, 117)}…` : first || `@${creator}`;
}

/** Store a reel that was heard: its address and its words (the twin of reels.save_reel on the computer). */
export async function saveReel({ code, creator, caption, segments, language, model, seconds, signin }) {
  const t = now();
  const fuid = await feedUid(REELS_FEED_URL);
  let feed = lib.feeds.find((f) => f.uid === fuid);
  if (!feed) {
    feed = { uid: fuid, url: REELS_FEED_URL, title: "Reels", description: "Instagram reels to study. They play from Instagram; only their words are kept.",
             image: null, link: null, auto_transcribe: 0, deleted: 0, created_at: t, updated_at: t };
    lib.feeds.push(feed);
  } else if (feed.deleted) {
    Object.assign(feed, { deleted: 0, updated_at: t });
  }
  const uid = await episodeUid(fuid, code);
  const fields = { title: titleFor(caption, creator), description: creator, // (its cover, if it has one, is kept: reelcover.js)
                   audio_url: `${SITE}/reel/${code}/${signin ? "#signin" : ""}`, audio_type: REEL_TYPE,
                   duration: seconds || (segments.length ? segments.at(-1).end : null), deleted: 0 };
  let ep = lib.episodes.find((e) => e.uid === uid);
  if (ep) Object.assign(ep, fields);
  else {
    ep = { uid, feed_uid: fuid, guid: code, published: t, transcribe_requested_at: null, remote_audio: 0, created_at: t, image: null, ...fields };
    lib.episodes.push(ep);
  }
  return storeTranscript(uid, segments, model, { language });
}

/** Reading the sound out of a downloaded reel, within its time limit. */
const soundOf = (file) => bounded(decodeTo16k(new Blob([b64ToBytes(file.b64)], { type: file.type })), DECODE_SECONDS,
  "its sound took too long to read on this device");

/** One reel: [kept, why, the reel as Instagram describes it]. Each step says what it is doing, moves the bar and has
 * its own time limit (see INFO_SECONDS and the rest). */
async function tryReel(ig, cfg, known) {
  const code = known.code;
  let p = known;
  step("reading the reel on Instagram…", 0.03);
  try { p = { ...known, ...tidy([((await bounded(ig.ask("info", { code }), INFO_SECONDS, "Instagram didn't answer in time")) || {}).post])[0] }; } // asked afresh: a video's address only works for a while
  catch (e) {
    if (e instanceof Stopped) throw e;
    if (!known.src) return [false, e instanceof TookTooLong ? e.message : isWeb && e.message ? String(e.message).replace(/\.+$/, "") : "couldn't be read", p];
  }
  if (!p.user) return [false, isWeb ? "Instagram doesn't show this reel publicly (it may be private or removed)" : "couldn't be read", p];
  if (p.video === false) return [false, "not a video", p];
  if (p.seconds > MAX_SECONDS) return [false, "too long", p];
  if (!p.src && !p.audio) return [false, isWeb ? "it only plays for people signed in to Instagram (most reels with a song from Instagram's music library), so it can only be added in the Tamkeen app" : NOT_OUTSIDE, p];
  const fetched = async (videoOnly) => {
    try { return await download(ig, p, videoOnly); }
    catch (e) {
      if (e instanceof Stopped) throw e;
      return e instanceof TooLarge ? "too large to send from the phone"
        : e instanceof TookTooLong ? "the video took too long to download"
        : e instanceof CameEmpty ? "the video came back empty from Instagram"
        : `the video couldn't be downloaded${e && e.message ? ` (${String(e.message).slice(0, 120)})` : ""}`;
    }
  };
  let file = await fetched(false);
  if (typeof file === "string") return [false, file, p];
  // On this device (prototype local_stt): the sound is written down here in the language being learned.
  const study0 = settings.study_language || "ar";
  if (localOn(study0)) {
    step("reading its sound…", 0.2);
    let samples;
    try { samples = await soundOf(file); }
    catch (e) {
      if (e instanceof Stopped) throw e;
      if (!file.audioOnly || !p.src) return [false, e instanceof TookTooLong ? e.message : "its sound couldn't be read on this device", p];
      file = await fetched(true);
      if (typeof file === "string") return [false, file, p];
      try { samples = await soundOf(file); }
      catch (e2) { if (e2 instanceof Stopped) throw e2; return [false, e2 instanceof TookTooLong ? e2.message : "its sound couldn't be read on this device", p]; }
    }
    if (cancelled) throw new Cancelled();
    const tier = localTier();
    const length = samples.length / 16000;
    const expected = writingSeconds(length);
    if (!localLoaded(tier)) {
      // The first reel since the app was opened: the model is read from this device's storage into memory first.
      step("getting the listening model ready…", 0.22, leftText(expected + 20));
      try {
        await bounded(loadTier(tier, (f) => step(`getting the listening model ready… ${Math.round(100 * (f || 0))}%`, 0.22 + 0.08 * (f || 0), leftText(expected + 20 * (1 - (f || 0))))),
          MODEL_SECONDS, "the listening model took too long to start on this device. Try again, or choose a smaller size in Settings → Listening & transcripts");
      } catch (e) {
        if (e instanceof TookTooLong) stopLocal(e.message);
        throw e;
      }
    }
    // The bar follows the time this device is expected to take (a reel is usually one piece of the model's work, so
    // the work itself can't say how far it has got); it waits at 98% if this device is slower than expected.
    const began = Date.now();
    const tick = () => {
      const spent = (Date.now() - began) / 1000;
      step("writing it down on this device…", 0.3 + 0.68 * Math.min(1, spent / expected), leftText(Math.max(5, expected - spent)));
    };
    tick();
    const ticker = setInterval(tick, 2000);
    let heardHere;
    try {
      heardHere = await bounded(transcribeLocal(samples, study0), writingLimit(length),
        "writing it down took too long on this device. A smaller size of the listening model (Settings → Listening & transcripts) is quicker");
    } catch (e) {
      if (e instanceof TookTooLong || e instanceof Stopped) stopLocal(e.message); // (the worker is otherwise left busy with it)
      throw e;
    } finally { clearInterval(ticker); }
    const segments = wordsToSegments(heardHere.words);
    if (!segments.length) return [false, "nothing is said in it", p];
    step("saving…", 0.99);
    const count = await saveReel({ code, creator: p.user, caption: p.caption, segments, language: study0,
                                   model: localModelLabel(), seconds: p.seconds || Math.round(heardHere.seconds), signin: p.music });
    return [true, `${count} words${p.music ? " (plays when signed in to Instagram)" : ""}`, p];
  }
  // The provider isn't told the language: it writes down what it hears and says which language that was.
  // A "slow down" from the provider is shown, and only a short one is waited out (see PROVIDER_WAIT).
  const who = (STT_PROVIDERS[cfg.provider] || {}).label || "your cloud provider";
  const sending = `sending it to ${who} to write down…`;
  const guess = Math.max(8, (p.seconds || 30) / 6); // (an upload of a few MB and the provider's answer: seconds, not minutes)
  const began = Date.now();
  let waitNote = "";
  const tick = () => {
    const spent = (Date.now() - began) / 1000;
    step(waitNote || sending, 0.25 + 0.73 * Math.min(1, spent / guess), waitNote ? "" : leftText(Math.max(5, guess - spent)));
  };
  tick();
  const ticker = setInterval(tick, 2000);
  const job = { get cancelled() { return cancelled; }, say: (message) => { waitNote = message || ""; tick(); }, longestWait: PROVIDER_WAIT };
  const ask = (f) => bounded(postAudio(cfg, f, job), PROVIDER_SECONDS, `${who} didn't answer within ${PROVIDER_SECONDS / 60} minutes. Try again later`);
  let answer;
  try {
    try { answer = await ask(file); }
    catch (e) {
      // The sound on its own wasn't taken: send the video instead. (Stop, a refused key, the provider's
      // limit or a provider that didn't answer end it as before.)
      if (!file.audioOnly || !p.src || e instanceof Cancelled || e instanceof Stopped || e instanceof TookTooLong || e.keyRejected || e.status === 429) throw e;
      file = await fetched(true);
      if (typeof file === "string") return [false, file, p];
      answer = await ask(file);
    }
  } finally { clearInterval(ticker); }
  const heard = parseTranscription(answer);
  const words = heard.segments.reduce((n, s) => n + (s.words.length || s.text.split(/\s+/).filter(Boolean).length), 0);
  if (!words) return [false, "nothing is said in it", p];
  const study = settings.study_language || "ar";
  heard.language = heardAs(heard.language, study); // Bisaya is heard as Tagalog, Hindi as Urdu (stt.js)
  // (Hindi heard as Urdu is only Hindi to a learner when it came back in Devanagari, not in Urdu's Arabic letters.)
  if (study === "hi" && heard.language === "hi" && detectLanguage(heard.segments.map((s) => s.text).join(" "), "hi") !== "hi") heard.language = "ur";
  // Your own pick is kept whatever its language; one in another language the app teaches is filed under that.
  const language = isLanguage(heard.language) ? heard.language : study;
  step("saving…", 0.99);
  const count = await saveReel({ code, creator: p.user, caption: p.caption, segments: heard.segments, language,
                                 model: sttModelLabel(cfg), seconds: p.seconds || heard.duration, signin: p.music });
  return [true, `${count} words${language === study ? "" : `, in ${LANGUAGES[language].name}`}${p.music ? " (plays when signed in to Instagram)" : ""}`, p];
}

export function startSelected(codes) {
  const list = [...new Set((codes || []).map(String))].filter((c) => CODE.test(c)).slice(0, LIST_LIMIT);
  if (!list.length) throw new Error("Tick the reels you want first.");
  return job(list.length, async (ig) => {
    const cfg = sttConfig(settings);
    const s = await load();
    let kept = 0;
    let tried = 0; // reels with an outcome so far (each counted once, also when tried twice)
    const failed = new Map(); // code → why, for the ones that didn't work
    const one = async (code) => {
      const known = listed.posts.find((p) => p.code === code) || { code };
      const [ok, outcome, seen] = await tryWithin(ig, cfg, known);
      const p = seen && seen.user ? seen : known; // (a pasted link is known only by its code until Instagram is asked)
      note(p.user || "?", p.user ? titleFor(p.caption || "", p.user) : `instagram.com/reel/${code}`, outcome, ok);
      delete s.skipped[code];
      if (ok) failed.delete(code);
      else { failed.set(code, outcome); s.skipped[code] = String(outcome).slice(0, 120); }
      keep();
      if (ok) { kept++; say(null, null, { kept }); }
    };
    try {
      for (let i = 0; i < list.length; i++) {
        if (cancelled) throw new Stopped("Stopped.");
        reelLine = list.length === 1 ? "Adding the reel" : `Reel ${i + 1} of the ${list.length} you ticked`;
        reelTally = list.length === 1 ? "" : tally(kept, i - kept);
        say("checking", null, { kept, checked: i + 1 });
        step("starting…", 0);
        await one(list[i]);
        tried = i + 1;
      }
      // A second round for the ones that failed for a reason that may pass (a dropped connection, an
      // Instagram server that didn't answer): the owner wants every ticked reel added.
      const again = list.filter((c) => failed.has(c) && canRetry(failed.get(c)));
      if (again.length) {
        reelLine = "";
        say("checking", `${again.length === 1 && list.length === 1 ? `It didn't work (${failed.get(again[0])}). Trying once more` : `Trying the ${again.length} that didn't work again`} in ${SECOND_ROUND_PAUSE} seconds… (${tally(kept, tried - kept)} so far)`, { bar: null, left: "" });
        await pause(SECOND_ROUND_PAUSE);
        for (let j = 0; j < again.length; j++) {
          if (cancelled) throw new Stopped("Stopped.");
          reelLine = again.length === 1 ? "Trying once more" : `Trying again: ${j + 1} of ${again.length}`;
          reelTally = tally(kept, tried - kept);
          say("checking", null, { kept });
          step("starting…", 0);
          await one(again[j]);
        }
      }
    } catch (e) {
      if (e instanceof Stopped) throw new Stopped(list.length === 1 && !kept ? `${e.message} The reel wasn't added.` : `${e.message} ${tally(kept, tried - kept)}.`);
      throw e;
    }
    reelLine = "";
    const left = list.length - kept;
    if (list.length === 1) { // (a pasted link, or one ticked reel: what happened, said in full)
      const why = failed.get(list[0]);
      const got = (status.log.at(-1) || {}).outcome || "";
      say(kept ? "done" : "error", kept ? `Added${got ? ` (${got})` : ""}: it's in your reels below.` : `Couldn't add the reel: ${why || "it didn't work"}.`,
          { kept, checked: 1, bar: null, left: "" });
      return;
    }
    const retryable = [...failed.values()].filter(canRetry).length;
    const again = retryable ? ` ${retryable} of them can be ticked again to have another go.` : "";
    say("done", `${tally(kept, left)}.${left ? " The list below says why each was skipped." : ""}${again}`, { kept, checked: list.length, bar: null, left: "" });
  });
}

export function cancelReels() {
  cancelled = true;
  if (status.running) say(null, "Stopping…", { bar: null, left: "" });
}

// -------------------------------------------------------------- what the Reels page asks for

/** GET /reels on the phone. */
export async function reelsView() {
  await load();
  const known = collectionsNow();
  const lang = settings.study_language || "ar";
  return {
    phone: true, web: isWeb, available: hereOn() && lang !== "ceb", computer_only: lang === "ceb" ? BISAYA_REELS : "", model_ready: true,
    collections: known.items, collection: known.chosen, language: lang, language_name: (LANGUAGES[lang] || {}).name || lang,
    status: reelsStatus(),
  };
}

/** GET /reels/saved: the collection last looked at, each post marked if it is already here or couldn't be used. */
export async function reelsListing() {
  const s = await load();
  const fuid = await feedUid(REELS_FEED_URL);
  const have = new Set(lib.episodes.filter((e) => e.feed_uid === fuid && !e.deleted).map((e) => e.guid));
  return { collection: listed.collection, at: listed.at,
           posts: listed.posts.map(({ src, audio, music, ...p }) => {
             const skipped = have.has(p.code) || s.skipped[p.code] === NOT_OUTSIDE ? "" : s.skipped[p.code] || "";
             // `retry`: it failed for a reason that may pass (a download that broke off…), so it can be ticked again.
             return { ...p, have: have.has(p.code), skipped, retry: canRetry(skipped) };
           }) };
}

export async function setReelChoices(body) {
  await load();
  if (body && body.collection !== undefined && body.collection !== null) {
    if (body.collection !== ALL_SAVED && !collectionsNow().items.some((c) => c.id === body.collection)) throw new Error("That collection isn't in the list.");
    choose(body.collection);
  }
  return reelsView();
}
