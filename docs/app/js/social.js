// Online features (username, friends, sharing, shared folders, live quiz) through Supabase.
//
// Everything else stays in the user's own Google Drive. Signing in reuses the Google account
// the app already uses for Drive sync: the platform shell (app.js) supplies a Google ID token,
// which Supabase checks against the app's Google client IDs. Data is protected by the
// row-level security rules in supabase/schema.sql; the key below is public by design.

import { googleIdToken } from "./app.js";
import { ONLINE_MIN_AGE, onlineStatus, requireOnlineAge, startAgeAsk } from "./onlineage.js";
import * as safety from "./safety.js";

export { NotReadyError, REPORT_REASONS, REPORT_THANKS } from "./safety.js";

export const SUPABASE_URL = "https://ktzgcohmgmbccvegwxqz.supabase.co";
const SUPABASE_KEY = "sb_publishable_VttMCOKQYH9FL-kekzhqmg_w9qXTkxt";
export const USERNAME_RE = /^[A-Za-z0-9_.]{3,20}$/;
export const USERNAME_HELP = "3–20 letters, numbers, dots or underscores.";

let client = null;
let loading = null;

/** The online library, loaded once. Within ONLINE_WAIT_MS (below), or an error the next call tries again after: a load
 *  the network never finished used to leave every online feature waiting for ever. */
function loadLibrary(wait = ONLINE_WAIT_MS) {
  if (window.supabase) return Promise.resolve();
  loading = loading || new Promise((resolve, reject) => {
    const s = document.createElement("script");
    const fail = () => { clearTimeout(stop); s.onload = s.onerror = null; s.remove(); loading = null; reject(new Error("Couldn't load the online features. Check your internet connection.")); };
    const stop = setTimeout(fail, wait);
    s.src = new URL("./vendor/supabase.js", import.meta.url).href;
    s.onload = () => { clearTimeout(stop); resolve(); };
    s.onerror = fail;
    document.head.append(s);
  });
  return loading;
}

// A time limit for the sign-in and database requests. The library's own requests have none, so one that the network
// never answers (a phone waking with a weak signal, as the owner's did at the github.io address, 2026-12-07) held the
// sign-in renewal for ever, and with it every online feature: Friends stayed on "Loading…" and the creator bar never
// came. Stopped, such a request counts as a network error, which the library retries and then reports. Files
// (storage) and functions are left without a limit: a big upload on a slow phone can rightly take longer.
// The limit covers the whole answer, not just its start: in v0.89.2 it stopped once the answer began, and an answer
// that began and then stalled (the owner's phone again, 2026-12-07, Friends still on "Loading…") was waited on for
// ever. These answers are small (a sign-in, rows of a table), so each is read in full here, inside the limit.
export const ONLINE_WAIT_MS = 15000;
const LIMITED = /\/(auth|rest)\/v1\//;
const NO_BODY = new Set([204, 205, 304]); // (statuses whose answer can't have a body)

/** `fetch` with ONLINE_WAIT_MS on sign-in and database requests, answer included (the caller's own stop signal still
 *  works too). */
export function limitedFetch(input, init = {}, { wait = ONLINE_WAIT_MS, fetcher = (...a) => fetch(...a) } = {}) {
  const url = typeof input === "string" ? input : (input && input.url) || String(input);
  if (!LIMITED.test(url) || typeof AbortController === "undefined") return fetcher(input, init);
  const timer = new AbortController();
  const tooLong = () => new Error("The online service took too long to answer.");
  let stop;
  const late = new Promise((_, reject) => { stop = setTimeout(() => { timer.abort(tooLong()); reject(tooLong()); }, wait); });
  late.catch(() => {});
  let signal = timer.signal;
  if (init.signal) {
    if (typeof AbortSignal !== "undefined" && AbortSignal.any) signal = AbortSignal.any([init.signal, timer.signal]);
    else { clearTimeout(stop); return fetcher(input, init); } // (an old browser: the caller's signal, as before)
  }
  const whole = Promise.resolve(fetcher(input, { ...init, signal })).then(async (res) => {
    if (!res || typeof res.arrayBuffer !== "function" || typeof Response === "undefined" || !(res.status >= 200)) return res;
    const body = NO_BODY.has(res.status) ? null : await res.arrayBuffer();
    return new Response(body, { status: res.status, statusText: res.statusText, headers: res.headers });
  });
  // (the race too, not only the stop signal: a body that ignores the signal must not hold the caller either)
  return Promise.race([whole, late]).finally(() => clearTimeout(stop));
}

/** The Supabase client (created on first use). Only one, ever: the parts of the app that ask for it at the same moment
 *  (at startup, the Friends badge, chat notices and sync nudges together) all wait for the library above, so it is
 *  checked again after the wait. It used to be made once for each of them (six in a test of the web app, 2026-12-07),
 *  and each copy renewed the same sign-in by itself, at the same moment, and took the sign-in lock from the others. */
export async function sb() {
  if (!client) {
    await loadLibrary();
    if (!client) client = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY, {
      auth: { persistSession: true, autoRefreshToken: true, storageKey: "aps-social-auth", detectSessionInUrl: false },
      global: { fetch: limitedFetch },
    });
  }
  return client;
}

let guestClient = null;
/** A second client that is never signed in (class guests, classguest.js: decision 42 B). It keeps no session, so a
 *  guest is the signed-out "anon" role even in a browser where someone is signed in. */
export async function guestSb() {
  if (!guestClient) {
    await loadLibrary();
    if (!guestClient) guestClient = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY, {
      auth: { persistSession: false, autoRefreshToken: false, storageKey: "aps-guest-none", detectSessionInUrl: false },
      global: { fetch: limitedFetch },
    });
  }
  return guestClient;
}

function friendly(error) {
  const special = safety.serverText(error); // the database's own refusals: daily limits and the like
  if (special) return special;
  const msg = (error && (error.message || error.error_description)) || String(error);
  if (/fetch|network|Failed to/i.test(msg)) return "Couldn't reach the online service. Check your internet connection.";
  return msg;
}

/** Is a sign-in kept on this device? (currentUser is null when the online service can't be reached too; the library
 *  keeps the sign-in through a network failure and lets it go when the service itself refuses it.) */
export function hasSavedSession() {
  try { return !!localStorage.getItem("aps-social-auth"); } catch { return false; }
}

/** The signed-in user, or null. Never throws (offline just means "not available right now").
 *  Null too until the learner's age allows the online features (onlineage.js): under 16 also signs out. */
export async function currentUser() {
  try {
    const age = await onlineStatus();
    if (age !== "ok") {
      if (age === "young") await (await sb()).auth.signOut({ scope: "local" }).catch(() => {});
      return null;
    }
    const { data } = await (await sb()).auth.getSession();
    return data.session ? data.session.user : null;
  } catch {
    return null;
  }
}

/** Sign in to the online features with the app's Google account. `opts.host`: in the web app,
 *  where to put Google's sign-in button (instead of a small window with it). Asks the learner's age
 *  first (once); under 16 it stops here with a note on when Friends opens. */
export async function connect(opts = {}) {
  if (!(await requireOnlineAge())) throw new AgeError();
  return connectWithIdToken(await googleIdToken(opts));
}

/** Thrown when the online features aren't open to this learner (yet); its message is safe to show. */
export class AgeError extends Error {
  constructor() { super(`Friends, chat and guilds are for people ${ONLINE_MIN_AGE} and older.`); this.age = true; }
}

/** Sign in to the online features with a Google ID token already in hand ({token, nonce}). */
export async function connectWithIdToken({ token, nonce }) {
  if ((await onlineStatus()) !== "ok") throw new AgeError();
  const c = await sb();
  const { data, error } = await c.auth.signInWithIdToken({ provider: "google", token, ...(nonce ? { nonce } : {}) });
  if (error) throw new Error(friendly(error));
  return data.user;
}

/**
 * One sign-in for everything (prototype `one_signin`, the owner 2026-12-11): just after signing in to Google on the
 * computer or a phone, sign in to Friends too when the age allows and it isn't signed in already, so the learner shows
 * as online. Quiet: true when it signed in, false otherwise (never throws). The web app does this on its way back from
 * Google's page instead (app.js finishWebSignIn), so it is never called there.
 */
export async function friendsAfterSignIn() {
  try {
    const { feature } = await import("./prototype.js");
    if (!feature("one_signin") || (await onlineStatus()) !== "ok" || (await currentUser())) return false;
    // The web app: never by leaving the page (googleIdToken goes to Google's), only from a hidden frame.
    const app = await import("./app.js");
    if (typeof app.friendsInFrame === "function") {
      const quiet = await app.friendsInFrame();
      if (quiet !== null) return quiet;
    }
    await connectWithIdToken(await googleIdToken());
    return true;
  } catch { return false; }
}

export async function disconnect() {
  const c = await sb();
  await c.auth.signOut().catch(() => {});
  forgetDliShare();
}

/** Signed out on this device only (Reset Tamkeen): the person's other devices stay signed in. Never waits long for
 *  the internet, and works without it. */
export async function signOutHere() {
  const leave = async () => {
    const c = await sb();
    c.auth.stopAutoRefresh();
    await c.auth.signOut({ scope: "local" });
  };
  if (hasSavedSession()) await Promise.race([leave().catch(() => {}), new Promise((done) => setTimeout(done, 3000))]);
  try { localStorage.removeItem("aps-social-auth"); } catch { /* storage off */ }
  forgetDliShare();
}

/** Signed out, or the online account deleted: this device no longer knows a DLI student who shares
 *  (dliclass.js SHARE_KEY; named here because that file loads this one). */
function forgetDliShare() {
  try { localStorage.removeItem("tamkeenDliShare"); localStorage.removeItem("tamkeenDliSent"); } catch { /* storage off */ }
  if (typeof window !== "undefined") window.dispatchEvent(new CustomEvent("tamkeen:dli-share"));
}

/** {id, username, email} of the signed-in user; creates the profile row if it's missing. */
export async function myProfile() {
  const c = await sb();
  const user = await currentUser();
  if (!user) return null;
  let { data, error } = await c.from("profiles").select("id, username, avatar_path").eq("id", user.id).maybeSingle();
  if (error) throw new Error(friendly(error));
  if (!data) {
    const ins = await c.from("profiles").insert({ id: user.id }).select("id, username, avatar_path").single();
    if (ins.error) throw new Error(friendly(ins.error));
    data = ins.data;
  }
  return { ...data, email: user.email || "" };
}

export function checkUsername(name) {
  if (!USERNAME_RE.test(name)) return `Usernames are ${USERNAME_HELP.toLowerCase()}`;
  return "";
}

/** True when nobody else has this username (case doesn't matter). */
export async function usernameFree(name) {
  const c = await sb();
  const user = await currentUser();
  // By exact username only (supabase/v8-safety.sql find_user); strangers can't list profiles.
  const found = await safety.findUser(c, name);
  return !found || !!(user && found.id === user.id);
}

export async function setUsername(name) {
  const problem = checkUsername(name);
  if (problem) throw new Error(problem);
  const c = await sb();
  const user = await currentUser();
  if (!user) throw new Error("Connect first.");
  const { error } = await c.from("profiles").update({ username: name }).eq("id", user.id);
  if (error) {
    if (error.code === "23505") throw new Error(`“${name}” is taken. Try another.`);
    throw new Error(friendly(error));
  }
}

// ---------------------------------------------------------------- friends

/** {me, friends, incoming, outgoing}: each entry {id: friendship id, user: {id, username}, since}. */
export async function friendsState() {
  const c = await sb();
  const me = await myProfile();
  if (!me) return null;
  const { data: rows, error } = await c.from("friendships").select("id, requester, addressee, status, created_at")
    .order("created_at", { ascending: false });
  if (error) throw new Error(friendly(error));
  const otherIds = [...new Set(rows.map((r) => (r.requester === me.id ? r.addressee : r.requester)))];
  const names = new Map();
  const photos = new Map();
  if (otherIds.length) {
    const { data: people, error: e2 } = await c.from("profiles").select("id, username, avatar_path").in("id", otherIds);
    if (e2) throw new Error(friendly(e2));
    for (const p of people) { names.set(p.id, p.username || "(no username yet)"); photos.set(p.id, p.avatar_path || null); }
  }
  const entry = (r) => {
    const other = r.requester === me.id ? r.addressee : r.requester;
    return { id: r.id, user: { id: other, username: names.get(other) || "(unknown)", avatar_path: photos.get(other) || null },
             since: r.created_at };
  };
  const friends = rows.filter((r) => r.status === "accepted").map(entry)
    .sort((a, b) => a.user.username.localeCompare(b.user.username));
  const incoming = rows.filter((r) => r.status === "pending" && r.addressee === me.id).map(entry);
  const outgoing = rows.filter((r) => r.status === "pending" && r.requester === me.id).map(entry);
  return { me, friends, incoming, outgoing };
}

/** Send a friend request by username. If they already asked you, this accepts theirs. */
export async function addFriend(username) {
  const name = username.trim().replace(/^@/, "");
  if (!name) throw new Error("Type your friend's username.");
  const c = await sb();
  const me = await myProfile();
  if (!me) throw new Error("Connect first (Settings → Friends & sharing).");
  if (!me.username) throw new Error("Choose your own username first (Settings → Friends & sharing).");
  const nobody = `Nobody is called “${name}”. Usernames are exact (but not case-sensitive).`;
  // In one step on the server (supabase/v8-safety.sql): it also knows about blocks and the daily limit.
  const sent = await safety.sendFriendRequest(c, name);
  if (sent) return safety.requestOutcome(sent, name);
  // An online database older than v8: look the name up, then ask.
  const them = await safety.findUser(c, name);
  if (!them) throw new Error(nobody);
  if (them.id === me.id) throw new Error("That's you!");
  const { data: existing } = await c.from("friendships").select("id, requester, status")
    .or(`and(requester.eq.${me.id},addressee.eq.${them.id}),and(requester.eq.${them.id},addressee.eq.${me.id})`);
  const prior = existing && existing[0];
  if (prior) {
    if (prior.status === "accepted") throw new Error(`You and ${them.username} are already friends.`);
    if (prior.requester === me.id) throw new Error(`You already sent ${them.username} a request.`);
    await acceptFriend(prior.id);
    return { accepted: true, username: them.username };
  }
  const { error: e2 } = await c.from("friendships").insert({ requester: me.id, addressee: them.id });
  if (e2) throw new Error(e2.code === "23505" ? `You and ${them.username} already have a request pending.` : friendly(e2));
  return { accepted: false, username: them.username };
}

export async function acceptFriend(friendshipId) {
  const { error } = await (await sb()).rpc("accept_friend", { request_id: friendshipId });
  if (error) throw new Error(friendly(error));
}

/** Decline a request, cancel your own, or unfriend. */
export async function removeFriendship(friendshipId) {
  const { error } = await (await sb()).from("friendships").delete().eq("id", friendshipId);
  if (error) throw new Error(friendly(error));
}

// ---------------------------------------------------------------- live updates + badge

/** Call `handler` whenever friend requests, messages, status cards or quiz invites change. Returns an unsubscribe. */
export async function onActivity(handler) {
  const user = await currentUser();
  if (!user) return () => {};
  const c = await sb();
  const channel = c.channel(`activity-${user.id}-${Math.random().toString(36).slice(2, 8)}`);
  for (const table of ["friendships", "messages", "game_invites", "statuses", "guild_members", "guild_invites", "guilds"]) {
    channel.on("postgres_changes", { event: "*", schema: "public", table }, () => handler(table));
  }
  channel.subscribe();
  return () => { c.removeChannel(channel); };
}

/** Things waiting for you: friend requests, unread messages (incl. shared words), quiz invites. */
export async function pendingCount() {
  const user = await currentUser();
  if (!user) return 0;
  const c = await sb();
  const counts = await Promise.all([
    c.from("friendships").select("id", { count: "exact", head: true }).eq("addressee", user.id).eq("status", "pending"),
    c.from("messages").select("id", { count: "exact", head: true }).eq("recipient", user.id).is("read_at", null),
    c.from("game_invites").select("id", { count: "exact", head: true }).eq("invitee", user.id),
    c.from("guild_invites").select("id", { count: "exact", head: true }).eq("invitee", user.id),
  ]);
  return counts.reduce((n, r) => n + (r.count || 0), 0);
}

/**
 * A live subscription that follows who is signed in. The returned function is what an onAuthStateChange handler
 * calls: `subscribe()` (resolving to its "off") runs again only when the signed-in person changes, and `after()` every
 * time. Supabase repeats SIGNED_IN (on start next to INITIAL_SESSION, and when the window comes back), and the old
 * `off(); off = await subscribe()` made a second channel whenever two calls overlapped, and kept only one "off": the
 * other channel stayed open for good, with its own connection, re-running its handler on every change.
 */
export function followSignIn(subscribe, after = () => {}) {
  let off = () => {};
  let who = null; // the person the channel is for (null: none)
  let turn = 0;
  return async () => {
    const mine = ++turn;
    const user = await currentUser();
    if (mine !== turn) return; // a newer call is dealing with it
    const id = user ? user.id : null;
    if (id === who) { after(); return; } // same person: the channel there is kept
    off();
    off = () => {};
    who = id;
    if (id) {
      const o = await Promise.resolve().then(subscribe).catch(() => () => {});
      if (who !== id) { o(); return; } // signed out (or in as someone else) meanwhile
      off = o;
    }
    after();
  };
}

let badgeStarted = false;
/** Keep the number on the Friends tab up to date (call once at startup). */
export function startBadge() {
  if (badgeStarted) return;
  badgeStarted = true;
  const paint = async () => {
    const n = await pendingCount().catch(() => 0);
    document.querySelectorAll('[data-nav="friends"] .nav-count').forEach((el) => {
      el.textContent = n ? String(n) : "";
      el.hidden = !n;
    });
  };
  const watch = followSignIn(() => onActivity(paint), paint);
  sb().then((c) => c.auth.onAuthStateChange((event) => {
    if (event === "SIGNED_IN" || event === "SIGNED_OUT" || event === "INITIAL_SESSION") setTimeout(watch, 0);
    if (event === "SIGNED_IN") setTimeout(() => heartbeat(true), 0);
    if (event === "SIGNED_IN" || event === "INITIAL_SESSION") setTimeout(tidyOldFiles, 8000);
  })).catch(() => {});
  setInterval(paint, 120000);
  // "I'm here": while the app is in use, about once a minute; "gone" as soon as it's put away.
  const beat = () => { if (document.visibilityState !== "hidden") heartbeat(true); };
  setInterval(beat, 60000);
  setTimeout(beat, 1500);
  document.addEventListener("visibilitychange", () => heartbeat(document.visibilityState !== "hidden"));
  window.addEventListener("pagehide", () => heartbeat(false));
  // The one-time age question for people who already sync (prototype one_signin): at quiet moments (onlineage.js).
  startAgeAsk();
  // The anonymous count (anonBeat, below): the same rhythm, for a device not signed in to Friends.
  const here = () => { if (document.visibilityState !== "hidden") anonBeat(true); };
  setInterval(here, 60000);
  setTimeout(here, 2500);
  document.addEventListener("visibilitychange", () => anonBeat(document.visibilityState !== "hidden"));
  window.addEventListener("pagehide", () => anonBeat(false));
}

// ---------------------------------------------------------------- the anonymous count
// How many people use Tamkeen without signing in to Friends (the owner, 2026-12-11, option A; supabase/v25-anonymous-
// count.sql). A device that isn't signed in to Friends says "I'm here" about once a minute while it is on screen, with a
// random code made on the device that changes every day (UTC) and nothing else: whether it is signed in to Google
// (sync) is the only other thing sent. No account, no email, no device name. A new code each day: nobody can be
// followed from one day to the next. Signed-in people are counted by the heartbeat above. Under 16: nothing is sent.
// The creator reads the totals (components/creatorbar.js, creator_visitors).

const HERE_KEY = "tamkeenHereCode"; // {day: "YYYY-MM-DD" (UTC), code}
export const CODE_RE = /^[0-9a-f]{32}$/;

/** This device's code for today (UTC): the one kept, or a new random one when the day has changed. */
export function dayCode(store = globalThis.localStorage, now = new Date(), random = () => crypto.getRandomValues(new Uint8Array(16))) {
  const day = now.toISOString().slice(0, 10);
  try {
    const kept = JSON.parse(store.getItem(HERE_KEY) || "null");
    if (kept && kept.day === day && CODE_RE.test(String(kept.code))) return kept.code;
  } catch { /* storage off, or something else in it: a new code */ }
  const code = Array.from(random(), (b) => b.toString(16).padStart(2, "0")).join("");
  try { store.setItem(HERE_KEY, JSON.stringify({ day, code })); } catch { /* storage off: a new code each time, counted once a minute at most */ }
  return code;
}

/** A browser run by a program, such as our own hidden test browsers: not a person, so never counted. The sign that works is
 *  "Headless" in the browser's name (Edge and Chrome started with --headless=new and a debugging port say navigator.webdriver
 *  is false); webdriver is there for the tools that set it (Playwright, --enable-automation). Never judged by the address:
 *  the desktop app runs on a local one, and its people count. */
export function automatedBrowser(nav = globalThis.navigator) {
  return !!nav && (nav.webdriver === true || /Headless/i.test(String(nav.userAgent || "")));
}

let hereOff = false; // the database has no v25 yet (or refused): not asked again until the app is opened again
let lastHere = 0;

/** "I'm here" (or, with false, "gone") for the anonymous count. True when it was sent. Never throws. */
export async function anonBeat(inUse = true, { client = null, now = Date.now(), nav = globalThis.navigator } = {}) {
  try {
    if (automatedBrowser(nav)) return false;
    if (hereOff || (typeof navigator !== "undefined" && navigator.onLine === false)) return false;
    if (inUse && now - lastHere < 50000) return false; // (the timer and a coming-back together: once is enough)
    const age = await onlineStatus().catch(() => "ask");
    if (age === "young") return false;
    if (age === "ok" && (await currentUser())) return false; // counted by the heartbeat
    let synced = false;
    try {
      const app = await import("./app.js");
      synced = typeof app.syncedToGoogle === "function" ? !!(await app.syncedToGoogle()) : false;
    } catch { /* not known: counted as not signed in */ }
    if (inUse) lastHere = now;
    const c = client || (await guestSb());
    const { error } = await c.rpc("here", { device_code: dayCode(), in_use: !!inUse, synced_drive: synced });
    if (error) {
      // No such function (v25 not run yet) or not allowed: stop for this opening rather than ask every minute.
      if (/PGRST202|42883|42501/.test(String(error.code || "")) || /Could not find the function|permission denied/i.test(String(error.message || ""))) hereOff = true;
      return false;
    }
    return true;
  } catch { return false; }
}

/** For the tests: forget what anonBeat remembers. */
export function resetAnonBeat() { hereOff = false; lastHere = 0; }

// ---------------------------------------------------------------- "What I'm studying" cards

const YOUTUBE_HOSTS = ["www.youtube.com", "youtube.com", "m.youtube.com", "music.youtube.com", "youtu.be"];
const SPOTIFY_HOST = "open.spotify.com";
const APPLE_HOST = "music.apple.com";
const IMDB_HOSTS = ["www.imdb.com", "imdb.com", "m.imdb.com"];
export const MAX_STUDY_ITEMS = 3;

/** The kinds of links a "What I'm studying" bar accepts (shown in the editor's help). */
export const LINK_TYPES = [
  ["▶ YouTube", "a video or a YouTube Music song", "https://www.youtube.com/watch?v=…  or  https://youtu.be/…"],
  ["♫ Spotify", "a song, album, playlist or podcast episode (Share → Copy link)", "https://open.spotify.com/track/…"],
  ["♪ Apple Music", "a song, album or playlist (Share → Copy Link)", "https://music.apple.com/…/album/…"],
  ["🎬 IMDb", "a film, series or person page", "https://www.imdb.com/title/tt…"],
  ["🎞 Instagram reel", "a reel (Share → Copy link). Friends open it in Tamkeen's reel player", "https://www.instagram.com/reel/…"],
  ["📄 Web page", "any article or page. Friends open it in Tamkeen's reader", "https://example.com/article"],
  ["🎧 Podcast episode", "any episode from your own library: use the 🎧 button on the bar", ""],
];

function httpsUrl(text) {
  try {
    const u = new URL(text.trim());
    return u.protocol === "https:" ? u : null;
  } catch {
    return null;
  }
}

/** Only https links (and nothing else) are ever shown or opened from a friend's card. */
export function safeUrl(text) {
  const u = typeof text === "string" ? httpsUrl(text) : null;
  return u ? u.href : "";
}

/** Spotify's official mini-player address for a track/album/playlist/episode link, or "". */
export function spotifyEmbedUrl(link) {
  const u = httpsUrl(link || "");
  if (!u || u.hostname !== SPOTIFY_HOST) return "";
  const m = u.pathname.match(/\/(track|album|playlist|episode|show)\/([A-Za-z0-9]+)/);
  return m ? `https://open.spotify.com/embed/${m[1]}/${m[2]}` : "";
}

/** Apple Music's official mini-player address for a song/album/playlist link, or "". */
export function appleEmbedUrl(link) {
  const u = httpsUrl(link || "");
  if (!u || u.hostname !== APPLE_HOST || !/\/(album|song|playlist)\//.test(u.pathname)) return "";
  return `https://embed.music.apple.com${u.pathname}${u.searchParams.get("i") ? `?i=${encodeURIComponent(u.searchParams.get("i"))}` : ""}`;
}

async function getJson(url) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(String(res.status));
  return res.json();
}

async function previewApple(u) {
  const country = (u.pathname.match(/^\/([a-z]{2})\//) || [])[1] || "us";
  const id = u.searchParams.get("i") || (u.pathname.match(/\/(\d+)\/?$/) || [])[1];
  if (id) {
    // Apple's public catalogue lookup gives the song name and artist.
    const data = await getJson(`https://itunes.apple.com/lookup?id=${encodeURIComponent(id)}&country=${country}`).catch(() => null);
    const r = data && data.results && data.results[0];
    if (r) {
      return { kind: "apple", url: u.href, title: String(r.trackName || r.collectionName || "Apple Music").slice(0, 200),
               subtitle: String(r.artistName || "Apple Music").slice(0, 120),
               image: safeUrl(String(r.artworkUrl100 || "").replace("100x100bb", "300x300bb")) };
    }
  }
  const data = await getJson(`https://music.apple.com/api/oembed?url=${encodeURIComponent(u.href)}`);
  return { kind: "apple", url: u.href, title: String(data.title || "Apple Music").slice(0, 200),
           subtitle: String(data.author_name || "Apple Music").slice(0, 120), image: safeUrl(data.thumbnail_url || "") };
}

async function previewImdb(u) {
  const id = (u.pathname.match(/\/(?:title|name)\/((?:tt|nm)\d+)/) || [])[1];
  if (!id) throw new Error("bad link");
  // IMDb's public search-suggestion service: title, year, main cast and poster.
  const data = await getJson(`https://v3.sg.media-imdb.com/suggestion/x/${id}.json`);
  const r = (data.d || []).find((x) => x.id === id);
  if (!r) throw new Error("not found");
  const poster = r.i && r.i.imageUrl ? String(r.i.imageUrl).replace(/\._V1_.*\.jpg$/, "._V1_UX300_.jpg") : "";
  return { kind: "imdb", url: `https://www.imdb.com/${id.startsWith("nm") ? "name" : "title"}/${id}/`,
           title: String(r.l || "IMDb").slice(0, 200),
           subtitle: [r.y, r.q, r.s].filter(Boolean).join(" · ").slice(0, 160), image: safeUrl(poster) };
}

const INSTAGRAM_HOSTS = ["www.instagram.com", "instagram.com", "m.instagram.com"];

/** The short code of an Instagram reel or post link ("" if it isn't one). */
export function reelCode(link) {
  const u = httpsUrl(String(link || ""));
  if (!u || !INSTAGRAM_HOSTS.includes(u.hostname)) return "";
  const m = u.pathname.match(/\/(?:reels?|p|tv)\/([A-Za-z0-9_-]{5,40})(?:\/|$)/);
  return m ? m[1] : "";
}

/** A reel's card. Instagram has no public preview service, so the title comes from my own
 * library when the reel is already there. */
async function previewReel(u) {
  const code = reelCode(u.href);
  if (!code) throw new Error("That Instagram link isn't a reel. Use Share → Copy link on the reel itself.");
  let mine = null;
  try {
    const { api } = await import("./app.js");
    const feed = (await api("/feeds")).find((f) => f.url === "local:reels");
    if (feed) mine = (await api(`/episodes?feed_id=${feed.id}&limit=500`)).items.find((ep) => ep.guid === code) || null;
  } catch { /* the title is a nicety */ }
  return { kind: "reel", url: `https://www.instagram.com/reel/${code}/`,
           title: String((mine && mine.title) || "Instagram reel").slice(0, 200),
           subtitle: String((mine && mine.description) || "Instagram").replace(/\s+/g, " ").trim().slice(0, 120), image: "" };
}

/** Any other page: its title and picture are read from the page itself. */
async function previewPage(u) {
  let html = "";
  try {
    const { fetchPage } = await import("./app.js");
    html = String((await fetchPage(u.href)).html || "");
  } catch {
    throw new Error("Couldn't open that page. Check the link.");
  }
  const doc = new DOMParser().parseFromString(html, "text/html");
  const meta = (name) => (doc.querySelector(`meta[property="${name}"], meta[name="${name}"]`) || {}).content || "";
  const title = (meta("og:title") || doc.title || u.hostname).replace(/\s+/g, " ").trim();
  let image = "";
  try { image = safeUrl(new URL(meta("og:image"), u.href).href); } catch { /* no picture */ }
  return { kind: "page", url: u.href, title: title.slice(0, 200), subtitle: u.hostname.replace(/^www\./, ""), image };
}

/** Turn a pasted link into a card {kind, url, title, subtitle, image}: YouTube, Spotify, Apple
 * Music and IMDb through the sites' public preview services (no keys), an Instagram reel, or
 * any other web page. */
export async function previewLink(text) {
  const u = httpsUrl(text || "");
  if (!u) throw new Error("Paste a link that starts with https://");
  let kind;
  let endpoint;
  if (INSTAGRAM_HOSTS.includes(u.hostname)) return previewReel(u);
  if (u.hostname === APPLE_HOST || IMDB_HOSTS.includes(u.hostname)) {
    const apple = u.hostname === APPLE_HOST;
    try {
      return await (apple ? previewApple(u) : previewImdb(u));
    } catch {
      throw new Error(`Couldn't find that on ${apple ? "Apple Music" : "IMDb"}. Check the link.`);
    }
  }
  if (YOUTUBE_HOSTS.includes(u.hostname)) {
    kind = "youtube";
    endpoint = `https://www.youtube.com/oembed?format=json&url=${encodeURIComponent(u.href)}`;
  } else if (u.hostname === SPOTIFY_HOST) {
    kind = "spotify";
    endpoint = `https://open.spotify.com/oembed?url=${encodeURIComponent(u.href)}`;
  } else {
    return previewPage(u);
  }
  let data;
  try {
    const res = await fetch(endpoint);
    if (!res.ok) throw new Error(String(res.status));
    data = await res.json();
  } catch {
    throw new Error(`Couldn't find that on ${kind === "youtube" ? "YouTube" : "Spotify"}. Check the link.`);
  }
  return {
    kind,
    url: u.href,
    title: String(data.title || "").slice(0, 200) || (kind === "youtube" ? "YouTube video" : "Spotify"),
    subtitle: String(data.author_name || (kind === "spotify" ? "Spotify" : "")).slice(0, 120),
    image: safeUrl(data.thumbnail_url || ""),
  };
}

/** A card's items as a clean list (older cards stored a single item). Blank ones are dropped. */
export function studyItems(studying) {
  const list = Array.isArray(studying) ? studying : studying ? [studying] : [];
  return list.filter((x) => x && typeof x === "object" && x.kind && x.title).slice(0, MAX_STUDY_ITEMS);
}

/** My own card: {studying, message}. */
export async function myStatus() {
  const c = await sb();
  const user = await currentUser();
  if (!user) return null;
  const { data, error } = await c.from("statuses").select("studying, message").eq("user_id", user.id).maybeSingle();
  if (error) throw new Error(friendly(error));
  return data || { studying: null, message: "" };
}

export async function setStatus({ studying, message }) {
  const c = await sb();
  const user = await currentUser();
  if (!user) throw new Error("Connect first.");
  const items = studyItems(studying);
  const row = { user_id: user.id, studying: items.length ? items : null, message: (message || "").trim().slice(0, 300) };
  const { error } = await c.from("statuses").upsert(row, { onConflict: "user_id" });
  if (error) throw new Error(friendly(error));
}

/** Cards of the given friends: Map(user id -> {studying, message, updated_at}). */
export async function statusesOf(userIds) {
  const out = new Map();
  if (!userIds.length) return out;
  const { data, error } = await (await sb()).from("statuses").select("user_id, studying, message, updated_at").in("user_id", userIds);
  if (error) throw new Error(friendly(error));
  for (const r of data) out.set(r.user_id, r);
  return out;
}

// ---------------------------------------------------------------- messages, voice notes, shared words

export const VOICE_MAX_SECONDS = 120;
const conversationFolder = (a, b) => [a, b].sort().join("_");

/** Unread message counts: Map(friend id -> n). */
export async function unreadCounts() {
  const user = await currentUser();
  const out = new Map();
  if (!user) return out;
  const { data, error } = await (await sb()).from("messages").select("sender").eq("recipient", user.id).is("read_at", null);
  if (error) throw new Error(friendly(error));
  for (const r of data) out.set(r.sender, (out.get(r.sender) || 0) + 1);
  return out;
}

/** The latest messages with a friend, oldest first. */
export async function conversation(friendId, limit = 200) {
  const c = await sb();
  const user = await currentUser();
  if (!user) throw new Error("Connect first.");
  const { data, error } = await c.from("messages").select("id, sender, recipient, kind, body, payload, created_at, read_at")
    .or(`and(sender.eq.${user.id},recipient.eq.${friendId}),and(sender.eq.${friendId},recipient.eq.${user.id})`)
    .order("created_at", { ascending: false }).limit(limit);
  if (error) throw new Error(friendly(error));
  return { me: user.id, messages: data.reverse() };
}

async function insertMessage(friendId, fields) {
  const c = await sb();
  const user = await currentUser();
  if (!user) throw new Error("Connect first.");
  const { data, error } = await c.from("messages").insert({ sender: user.id, recipient: friendId, ...fields })
    .select("id, sender, recipient, kind, body, payload, created_at, read_at").single();
  if (error) {
    if (error.code === "23514") throw new Error("That is too large to send in one message.");
    throw new Error(error.code === "42501" ? "You can only message people on your friends list." : friendly(error));
  }
  return data;
}

export function sendText(friendId, text) {
  const body = text.trim();
  if (!body) throw new Error("Type a message first.");
  return insertMessage(friendId, { kind: "text", body: body.slice(0, 4000) });
}

/** Upload a recorded voice note, then send it as a message. */
export async function sendVoice(friendId, blob, seconds) {
  const c = await sb();
  const user = await currentUser();
  if (!user) throw new Error("Connect first.");
  const type = (blob.type || "audio/webm").split(";")[0];
  const ext = type.includes("ogg") ? "ogg" : type.includes("mp4") ? "m4a" : "webm";
  const path = `${conversationFolder(user.id, friendId)}/${crypto.randomUUID()}.${ext}`;
  const { error } = await c.storage.from("voice").upload(path, blob, { contentType: type });
  if (error) throw new Error(`Couldn't send the voice note: ${friendly(error)}`);
  return insertMessage(friendId, { kind: "voice", payload: { path, seconds: Math.round(seconds) } });
}

/** A temporary private link to play a voice note. */
export async function voiceUrl(path) {
  const { data, error } = await (await sb()).storage.from("voice").createSignedUrl(path, 3600);
  if (error) throw new Error(friendly(error));
  return data.signedUrl;
}

export const MAX_SHARE_CLIPS = 80;

/** Upload the audio clip that travels with a shared word. Resolves to its storage path. */
export async function uploadClip(friendId, blob) {
  const c = await sb();
  const user = await currentUser();
  if (!user) throw new Error("Connect first.");
  const path = `${conversationFolder(user.id, friendId)}/clip-${crypto.randomUUID()}.ogg`;
  const { error } = await c.storage.from("voice").upload(path, blob, { contentType: "audio/ogg" });
  if (error) throw new Error(friendly(error));
  return path;
}

/** Download a clip that came with a shared word. */
export async function downloadClip(path) {
  const { data, error } = await (await sb()).storage.from("voice").download(path);
  if (error) throw new Error(friendly(error));
  return data;
}

/** Upload the packed transcript or text that travels with something sent from the Library or a
 * player (sharetext.js; gzipped JSON). Lives beside the voice notes, so the same rules apply: only
 * the two friends can read it, and it goes when the item is accepted, dismissed or unsent.
 * Needs supabase/v7-shared-text.sql (the storage must accept "application/gzip").
 * Resolves to its storage path. */
export async function uploadText(friendId, blob) {
  const c = await sb();
  const user = await currentUser();
  if (!user) throw new Error("Connect first.");
  const path = `${conversationFolder(user.id, friendId)}/text-${crypto.randomUUID()}.json.gz`;
  const { error } = await c.storage.from("voice").upload(path, blob, { contentType: "application/gzip" });
  if (error) throw new Error(friendly(error));
  return path;
}

/** Delete the files of a share from online storage (once added, dismissed or unsent): the clips
 * of shared words, and the transcript of something sent from the Library or a player. */
export function removeShareClips(payload) {
  const media = (payload && payload.media) || {};
  return removeVoiceFiles([...((payload && payload.words) || []).map((w) => w.clip), sharedTextPath(media.transcript_path)]);
}

/** A transcript file's path as uploadText makes it ("" for anything else, so a message can't
 * point the clean-up at a voice note). */
export function sharedTextPath(path) {
  return /^[0-9a-f-]{36}_[0-9a-f-]{36}\/text-[0-9a-f-]{36}\.json\.gz$/.test(String(path || "")) ? String(path) : "";
}

/** Send copies of vocab words (optionally as a named folder) to a friend. A word may carry
 * `clip` (the storage path of its audio) and `times` (word and sentence positions in it). */
export function sendShare(friendId, { folder = null, words, challenge = null }) {
  const num = (x) => (Number.isFinite(Number(x)) ? Math.max(0, Number(x)) : 0);
  const clean = words.slice(0, 500).map((w) => ({
    text: String(w.text || "").slice(0, 300), meaning: String(w.meaning || "").slice(0, 2000),
    notes: String(w.notes || "").slice(0, 4000), sentence: String(w.sentence || "").slice(0, 2000),
    episode_title: String(w.episode_title || "").slice(0, 300),
    ...(w.clip && w.times ? { clip: String(w.clip).slice(0, 300), times: {
      start: num(w.times.start), end: num(w.times.end), sent_start: num(w.times.sent_start), sent_end: num(w.times.sent_end) } } : {}),
  })).filter((w) => w.text);
  if (!clean.length) throw new Error("There's nothing to share.");
  return insertMessage(friendId, { kind: "share", payload: { folder: folder ? String(folder).slice(0, 80) : null, words: clean,
    ...(challenge ? { challenge: { v: 1, language: String(challenge.language || "").slice(0, 12) } } : {}) } });
}

/** Challenge a friend to battles on one of my folders (game/challenge.js): its words go as a shared folder marked as a
 * challenge in `language`; they can battle my team with them, as I battle theirs. */
export function sendChallenge(friendId, { folder, words, language }) {
  return sendShare(friendId, { folder, words, challenge: { language } });
}

// Messages disappear, Snapchat-style: text once the recipient has seen it and left the chat,
// voice notes once played, shared words once added or dismissed, everything after 30 days.

async function removeVoiceFiles(paths) {
  const list = (paths || []).filter(Boolean);
  if (list.length) await (await sb()).storage.from("voice").remove(list).catch(() => {});
}

/** Mark messages as seen (they are deleted the next time `clearSeen` runs). */
export async function markSeen(ids) {
  if (ids.length) await (await sb()).rpc("mark_seen", { ids });
}

/** Delete everything from this friend that I've already seen (and its voice files). */
export async function clearSeen(friendId) {
  const { data, error } = await (await sb()).rpc("clear_seen", { friend: friendId });
  if (!error) await removeVoiceFiles(data);
}

/** Remove one message sent to me (a shared-words card I've added or dismissed). */
/** Send a media item to a friend (see components/sendmedia.js). It goes as a "share" message,
 * which waits in the chat until it is accepted or dismissed; ordinary messages vanish once read. */
export function sendMediaMessage(friendId, media) {
  const body = JSON.stringify({ media });
  if (body.length > 900000) throw new Error("That is too large to send in one message.");
  return insertMessage(friendId, { kind: "share", body: String(media.title || "").slice(0, 200), payload: { media } });
}

export async function dismissMessage(id) {
  const { data, error } = await (await sb()).rpc("dismiss_message", { message_id: id });
  if (error) throw new Error(friendly(error));
  await removeVoiceFiles(data);
}

/** Clear anything older than 30 days from my conversations. */
export async function purgeOldMessages() {
  const { data, error } = await (await sb()).rpc("purge_old_messages");
  if (!error) await removeVoiceFiles(data);
}

// The online database clears old messages itself every night (supabase/v8-safety.sql), but only
// the storage can delete their files: once in a while the app deletes those of its own chats.
let lastTidy = 0;
async function tidyOldFiles() {
  if (Date.now() - lastTidy < 6 * 3600000 || !(await currentUser())) return;
  lastTidy = Date.now();
  await purgeOldMessages().catch(() => {});
}

/** Unsend one of my own messages. */
export async function deleteMessage(message) {
  if (message.kind === "voice" && message.payload) await removeVoiceFiles([message.payload.path]);
  if (message.kind === "share") await removeShareClips(message.payload);
  const { error } = await (await sb()).from("messages").delete().eq("id", message.id);
  if (error) throw new Error(friendly(error));
}

/** Call `handler(message)` for each new message to or from me, and `onGone(id)` when one is
 * deleted (seen by the other person, or unsent). Returns an unsubscribe. */
export async function onMessage(handler, onGone = () => {}) {
  const user = await currentUser();
  if (!user) return () => {};
  const c = await sb();
  const channel = c.channel(`messages-${user.id}-${Math.random().toString(36).slice(2, 8)}`)
    .on("postgres_changes", { event: "INSERT", schema: "public", table: "messages" }, (e) => handler(e.new))
    .on("postgres_changes", { event: "DELETE", schema: "public", table: "messages" }, (e) => onGone(e.old && e.old.id))
    .subscribe();
  return () => { c.removeChannel(channel); };
}

// ---------------------------------------------------------------- profile photos

const AVATAR_SIZE = 256;

/** Public address of a profile photo ("" when the person has none). */
export function avatarUrl(path) {
  return path ? `${SUPABASE_URL}/storage/v1/object/public/avatars/${String(path).split("/").map(encodeURIComponent).join("/")}` : "";
}

/** Crop a picture to a centred square and shrink it: a small file whatever was chosen. */
async function squarePhoto(file) {
  let source;
  try {
    source = await createImageBitmap(file);
  } catch {
    throw new Error("That file isn't a picture the app can read. Try a JPG or PNG.");
  }
  const side = Math.min(source.width, source.height);
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = AVATAR_SIZE;
  canvas.getContext("2d").drawImage(source, (source.width - side) / 2, (source.height - side) / 2, side, side, 0, 0, AVATAR_SIZE, AVATAR_SIZE);
  const blob = (type) => new Promise((resolve) => canvas.toBlob(resolve, type, 0.86));
  return (await blob("image/webp")) || (await blob("image/jpeg"));
}

/** Set my profile photo from a picture file. Resolves to the new avatar path. */
export async function uploadAvatar(file) {
  const c = await sb();
  const me = await myProfile();
  if (!me) throw new Error("Connect first.");
  const photo = await squarePhoto(file);
  if (!photo) throw new Error("Couldn't prepare that picture.");
  const path = `${me.id}/${Date.now()}.${photo.type === "image/webp" ? "webp" : "jpg"}`;
  // Kept in caches for an hour at most, so a removed photo soon stops showing anywhere.
  const up = await c.storage.from("avatars").upload(path, photo, { contentType: photo.type, cacheControl: "3600" });
  if (up.error) throw new Error(`Couldn't upload the picture: ${friendly(up.error)}`);
  const { error } = await c.from("profiles").update({ avatar_path: path }).eq("id", me.id);
  if (error) throw new Error(friendly(error));
  removeOldPhotos(c, me, path);
  return path;
}

/** Delete every photo in my folder except `keep` (also any an earlier attempt left behind). */
function removeOldPhotos(c, me, keep = null) {
  const bucket = c.storage.from("avatars");
  return Promise.resolve(bucket.list(me.id, { limit: 100 })).then(({ data } = {}) => {
    const old = new Set((data || []).filter((f) => f && f.id && f.name).map((f) => `${me.id}/${f.name}`));
    if (me.avatar_path) old.add(me.avatar_path);
    old.delete(keep);
    if (old.size) return bucket.remove([...old]);
  }).catch(() => {});
}

export async function removeAvatar() {
  const c = await sb();
  const me = await myProfile();
  if (!me || !me.avatar_path) return;
  const { error } = await c.from("profiles").update({ avatar_path: null }).eq("id", me.id);
  if (error) throw new Error(friendly(error));
  removeOldPhotos(c, me);
}

// ---------------------------------------------------------------- online / offline

export const ONLINE_WITHIN_SECONDS = 150;

/** Tell the service this device is in use (or, with false, that it just stopped being). */
export async function heartbeat(online = true) {
  if (!(await currentUser())) return;
  await (await sb()).rpc("heartbeat", { online }).then(() => {}, () => {});
}

/** Seconds since each person was last seen: Map(user id -> seconds). People never seen are left out. */
export async function seenAgo(userIds) {
  const out = new Map();
  if (!userIds.length) return out;
  const { data, error } = await (await sb()).rpc("seen_ago", { people: userIds });
  if (error) return out;
  for (const r of data) if (r.seconds !== null) out.set(r.user_id, Number(r.seconds));
  return out;
}

/** Who of these people is online right now: Set of user ids. */
export async function onlineAmong(userIds) {
  const out = new Set();
  if (!userIds.length) return out;
  const { data, error } = await (await sb()).rpc("seen_ago", { people: userIds });
  if (error) return out;
  for (const r of data) if (r.seconds !== null && r.seconds < ONLINE_WITHIN_SECONDS) out.add(r.user_id);
  return out;
}

// ---------------------------------------------------------------- guilds
// A guild has a name, a short tag shown beside its members' names, and up to 50 members. You
// can be in any number of guilds. Any member can invite their own friends; the founder can
// rename it and remove members. Guild-mates see each other's cards and can message each other.

export const GUILD_TAG_HELP = "2–5 letters or numbers, no spaces.";

function guildError(error) {
  const msg = (error && error.message) || "";
  if (error && error.code === "23505") return "A guild with that name already exists. Try another name.";
  if (error && error.code === "23514") return `Guild names are 2–40 characters; tags are ${GUILD_TAG_HELP.toLowerCase()}`;
  if (error && error.code === "42501") return "You can only invite your own friends, to a guild you're in.";
  return /full|no longer available|Not signed in/.test(msg) ? msg : friendly(error);
}

/** My guilds with their members, and invitations waiting for me:
 * {me, guilds: [{id, name, tag, owner, mine, members: [{id, username, avatar_path}]}],
 *  invites: [{id, guild: {id, name, tag}, inviter}], sent: [{id, guild_id, invitee}]} */
export async function guildsState() {
  const c = await sb();
  const user = await currentUser();
  if (!user) return null;
  const mine = await c.from("guild_members").select("guild_id").eq("user_id", user.id);
  if (mine.error) throw new Error(friendly(mine.error));
  const invites = await c.from("guild_invites").select("id, guild_id, inviter, invitee, created_at");
  if (invites.error) throw new Error(friendly(invites.error));
  const myIds = mine.data.map((r) => r.guild_id);
  const guildIds = [...new Set([...myIds, ...invites.data.map((i) => i.guild_id)])];
  const guilds = new Map();
  if (guildIds.length) {
    const g = await c.from("guilds").select("id, name, tag, owner, created_at").in("id", guildIds);
    if (g.error) throw new Error(friendly(g.error));
    for (const row of g.data) guilds.set(row.id, { ...row, mine: row.owner === user.id, members: [] });
  }
  const people = new Map();
  if (myIds.length) {
    const m = await c.from("guild_members").select("guild_id, user_id, joined_at").in("guild_id", myIds).order("joined_at");
    if (m.error) throw new Error(friendly(m.error));
    const ids = [...new Set([...m.data.map((r) => r.user_id), ...invites.data.flatMap((i) => [i.inviter, i.invitee])])];
    const p = await c.from("profiles").select("id, username, avatar_path").in("id", ids);
    if (p.error) throw new Error(friendly(p.error));
    for (const row of p.data) people.set(row.id, { ...row, username: row.username || "(no username yet)" });
    for (const r of m.data) {
      const guild = guilds.get(r.guild_id);
      if (guild) guild.members.push(people.get(r.user_id) || { id: r.user_id, username: "(unknown)", avatar_path: null });
    }
  } else if (invites.data.length) {
    const p = await c.from("profiles").select("id, username, avatar_path").in("id", invites.data.map((i) => i.inviter));
    for (const row of p.data || []) people.set(row.id, row);
  }
  return {
    me: user.id,
    guilds: myIds.map((id) => guilds.get(id)).filter(Boolean).sort((a, b) => a.name.localeCompare(b.name)),
    invites: invites.data.filter((i) => i.invitee === user.id && guilds.has(i.guild_id))
      .map((i) => ({ id: i.id, guild: guilds.get(i.guild_id), inviter: (people.get(i.inviter) || {}).username || "A friend" })),
    sent: invites.data.filter((i) => i.inviter === user.id),
  };
}

/** Guild tags to show beside people's names: Map(user id -> ["TAG", ...]). */
export async function tagsOf(userIds) {
  const out = new Map();
  if (!userIds.length) return out;
  const c = await sb();
  const m = await c.from("guild_members").select("guild_id, user_id").in("user_id", userIds);
  if (m.error || !m.data.length) return out;
  const g = await c.from("guilds").select("id, tag").in("id", [...new Set(m.data.map((r) => r.guild_id))]);
  if (g.error) return out;
  const tag = new Map(g.data.map((r) => [r.id, r.tag]));
  for (const r of m.data) {
    if (!tag.has(r.guild_id)) continue;
    out.set(r.user_id, [...(out.get(r.user_id) || []), tag.get(r.guild_id)].sort());
  }
  return out;
}

export async function createGuild(name, tag) {
  const { data, error } = await (await sb()).rpc("create_guild", { guild_name: name.trim(), guild_tag: tag.trim() });
  if (error) throw new Error(guildError(error));
  return data;
}

/** Founder only: change the guild's name and/or tag. */
export async function updateGuild(id, { name, tag }) {
  const { error } = await (await sb()).from("guilds").update({ name: name.trim(), tag: tag.trim() }).eq("id", id);
  if (error) throw new Error(guildError(error));
}

export async function leaveGuild(id) {
  const { error } = await (await sb()).rpc("leave_guild", { g: id });
  if (error) throw new Error(friendly(error));
}

export async function removeGuildMember(id, person) {
  const { error } = await (await sb()).rpc("remove_guild_member", { g: id, person });
  if (error) throw new Error(friendly(error));
}

export async function inviteToGuild(id, friendId) {
  const user = await currentUser();
  if (!user) throw new Error("Connect first.");
  const { error } = await (await sb()).from("guild_invites").insert({ guild_id: id, inviter: user.id, invitee: friendId });
  if (error) throw new Error(error.code === "23505" ? "They've already been invited to this guild." : guildError(error));
}

export async function acceptGuildInvite(inviteId) {
  const { error } = await (await sb()).rpc("accept_guild_invite", { invite_id: inviteId });
  if (error) throw new Error(guildError(error));
}

export async function declineGuildInvite(inviteId) {
  const { error } = await (await sb()).from("guild_invites").delete().eq("id", inviteId);
  if (error) throw new Error(friendly(error));
}

// ---------------------------------------------------------------- the creature game between friends
// (schema v5: game_profiles, battles, gifts). Nothing here carries vocab or study material.

/** Publish my game profile: the team friends may challenge and this week's numbers. */
export async function publishGame(row) {
  const user = await currentUser();
  if (!user) return false;
  const c = await sb();
  let { error } = await c.from("game_profiles").upsert({ user_id: user.id, ...row });
  // The online database may be older than this app: without the farm's column (schema v20), without the
  // aquarium's (v9), without the flashcard streak's columns (v7), or without any of the friends-list bar's (v6).
  // Send what it has room for.
  const { farm, ...v19 } = row;
  if (error && error.code === "PGRST204" && farm !== undefined) ({ error } = await c.from("game_profiles").upsert({ user_id: user.id, ...v19 }));
  const { aquarium, ...v8 } = v19;
  if (error && error.code === "PGRST204" && aquarium !== undefined) ({ error } = await c.from("game_profiles").upsert({ user_id: user.id, ...v8 }));
  const { streak, streak_until, ...v6 } = v8;
  if (error && error.code === "PGRST204") ({ error } = await c.from("game_profiles").upsert({ user_id: user.id, ...v6 }));
  if (error && error.code === "PGRST204") {
    const { language, xp_day, xp_today, showcase, ...old } = v6;
    ({ error } = await c.from("game_profiles").upsert({ user_id: user.id, ...old }));
  }
  if (error) throw new Error(friendly(error));
  return true;
}

/** Game profiles of the given people: Map(user id -> row). */
export async function gameProfiles(userIds) {
  const out = new Map();
  if (!userIds.length) return out;
  const c = await sb();
  const base = "user_id, team, form, rating, league, week, goal_days, reviews, updated_at";
  const v6 = `${base}, language, xp_day, xp_today, showcase`;
  let { data, error } = await c.from("game_profiles").select(`${v6}, streak, streak_until, aquarium, farm`).in("user_id", userIds);
  // Older databases: without the farm (v20), without the aquarium (v9), without the flashcard streak (v7), or without
  // the bar's columns (v6).
  if (error && error.code === "42703") ({ data, error } = await c.from("game_profiles").select(`${v6}, streak, streak_until, aquarium`).in("user_id", userIds));
  if (error && error.code === "42703") ({ data, error } = await c.from("game_profiles").select(`${v6}, streak, streak_until`).in("user_id", userIds));
  if (error && error.code === "42703") ({ data, error } = await c.from("game_profiles").select(v6).in("user_id", userIds));
  if (error && error.code === "42703") ({ data, error } = await c.from("game_profiles").select(base).in("user_id", userIds));
  if (error) throw new Error(friendly(error));
  for (const r of data) out.set(r.user_id, r);
  return out;
}

async function usernames(ids) {
  const names = new Map();
  if (!ids.length) return names;
  const { data } = await (await sb()).from("profiles").select("id, username").in("id", [...new Set(ids)]);
  for (const p of data || []) names.set(p.id, p.username || "A friend");
  return names;
}

/** Tell a friend how a battle against their team went. */
export async function reportBattle(defenderId, won, detail = null) {
  const user = await currentUser();
  if (!user) return;
  const { error } = await (await sb()).from("battles").insert({ challenger: user.id, defender: defenderId, won, detail });
  if (error) throw new Error(friendly(error));
}

/** Battles friends fought against my team that I haven't seen yet: [{id, won, rival: {id, name, rating}}]. */
export async function battleInbox() {
  const user = await currentUser();
  if (!user) return [];
  const { data, error } = await (await sb()).from("battles").select("id, challenger, won, detail, created_at")
    .eq("defender", user.id).eq("seen", false).order("created_at");
  if (error) throw new Error(friendly(error));
  const names = await usernames(data.map((r) => r.challenger));
  return data.map((r) => ({ id: r.id, won: r.won, at: r.created_at,
    folder: r.detail && typeof r.detail.folder === "string" ? r.detail.folder.slice(0, 80) : null, // (a folder challenge)
    rival: { id: r.challenger, name: names.get(r.challenger) || "A friend", rating: (r.detail && r.detail.rating) || 1000 } }));
}

export async function markBattlesSeen() {
  const { error } = await (await sb()).rpc("mark_battles_seen");
  if (error) throw new Error(friendly(error));
}

/** Send a friend an item or an egg. */
export async function sendGift(recipientId, kind, payload) {
  const user = await currentUser();
  if (!user) throw new Error("Connect first (Settings → Friends & sharing).");
  const { error } = await (await sb()).from("gifts").insert({ sender: user.id, recipient: recipientId, kind, payload });
  if (error) throw new Error(/row-level security/.test(error.message || "") ? "That gift couldn't be sent (ten gifts a day at most, and only to friends or guild-mates)." : friendly(error));
}

/** Gifts waiting for me: [{id, kind, from}]. */
export async function giftInbox() {
  const user = await currentUser();
  if (!user) return [];
  const { data, error } = await (await sb()).from("gifts").select("id, sender, kind, created_at")
    .eq("recipient", user.id).is("claimed_at", null).order("created_at");
  if (error) throw new Error(friendly(error));
  const names = await usernames(data.map((r) => r.sender));
  return data.map((r) => ({ id: r.id, kind: r.kind, from: names.get(r.sender) || "A friend" }));
}

/** Open a gift (once): {kind, payload}. */
export async function claimGift(id) {
  const { data, error } = await (await sb()).rpc("claim_gift", { g: id });
  if (error) throw new Error(friendly(error));
  return data;
}

// ---------------------------------------------------------------- blocking, reporting, deleting
// (supabase/v8-safety.sql; the logic is in safety.js. Against an older online database these
// throw NotReadyError, whose message says what to do instead.)

/** Block someone: no messages, friend requests, card, online status or battles between you. */
export async function blockUser(personId) {
  await safety.block(await sb(), personId);
}

export async function unblockUser(personId) {
  await safety.unblock(await sb(), personId);
}

/** The people I blocked: [{user_id, username, avatar_path, blocked_at}]; null when the online
 * database can't block yet. */
export async function blockedPeople() {
  if (!(await currentUser())) return [];
  return safety.blockedPeople(await sb());
}

/** Report a person, or one message they sent me (`messageId`). Resolves to the report's id. */
export async function reportUser(personId, { reason, note = "", messageId = null } = {}) {
  if (!(await currentUser())) throw new Error("Connect first.");
  return safety.report(await sb(), { personId, reason, note, messageId });
}

/** Delete my online account and everything stored with it, then sign this device out of the
 * online features. Resolves to the database's summary (guilds passed on, files removed, ...). */
export async function deleteMyAccount() {
  const user = await currentUser();
  if (!user) throw new Error("Connect first.");
  const c = await sb();
  // Everyone I may have files with: their conversation folders are listed too.
  const partners = new Set();
  const [rows, members, mail] = await Promise.all([
    c.from("friendships").select("requester, addressee"),
    c.from("guild_members").select("user_id"),
    c.from("messages").select("sender, recipient"),
  ]);
  for (const r of rows.data || []) partners.add(r.requester).add(r.addressee);
  for (const r of members.data || []) partners.add(r.user_id);
  for (const r of mail.data || []) partners.add(r.sender).add(r.recipient);
  partners.delete(user.id);
  const done = await safety.deleteAccount(c, { userId: user.id, partnerIds: [...partners] });
  forgetDliShare(); // (a DLI student's record and weekly numbers went with the account)
  return done;
}
