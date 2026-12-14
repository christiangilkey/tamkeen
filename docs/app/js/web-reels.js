// Reels in the web app. The installed apps play a reel inside Instagram's own page in a native
// window (and read reels from the user's Instagram saves there). A web page can't hold Instagram's
// page, so here a reel's public embed page is read through the go-between server for its video
// file, which plays in an ordinary <video>. Reels that only play to someone signed in to Instagram
// (most with a song from Instagram's music library) can't be played or added here.

import { NativeHttp, isNative, webFetch } from "./native.js";

/** A JavaScript string literal starting at `at` (the opening quote), as its text. */
function stringAt(text, at) {
  let i = at + 1;
  while (i < text.length && text[i] !== '"') i += text[i] === "\\" ? 2 : 1;
  return JSON.parse(text.slice(at, i + 1));
}

/** The reel's details from its embed page: {code, user, caption, video, seconds, src, music, thumb},
 *  or null when the page doesn't carry them (private, removed, or only for signed-in visitors). */
export function reelFromEmbed(html, code = "") {
  const text = String(html || "");
  const key = '"contextJSON":';
  const at = text.indexOf(key);
  if (at < 0) return null;
  let media;
  try {
    const outer = JSON.parse(stringAt(text, at + key.length));
    media = (outer.gql_data && outer.gql_data.shortcode_media) || (outer.context && outer.context.media) || null;
  } catch {
    return null;
  }
  if (!media) return null;
  const caption = ((((media.edge_media_to_caption || {}).edges || [])[0] || {}).node || {}).text || "";
  const src = String(media.video_url || "");
  return {
    code: String(media.shortcode || code),
    user: String((media.owner || {}).username || "").toLowerCase(),
    caption: caption.replace(/\s+/g, " ").trim().slice(0, 160),
    video: media.is_video !== false,
    seconds: Math.round(Number(media.video_duration) || 0),
    src: /^https:\/\//.test(src) ? src : "",
    music: media.is_video !== false && !src, // a video whose file isn't offered: Instagram plays it only when signed in
    thumb: String(media.display_url || media.thumbnail_src || ""),
  };
}

/** A reel's code from its address (or the code itself). */
export function reelCode(link) {
  const m = /instagram\.com\/(?:[\w.]+\/)?(?:reels?|p|tv)\/([A-Za-z0-9_-]{5,40})/.exec(String(link || ""));
  if (m) return m[1];
  return /^[A-Za-z0-9_-]{5,40}$/.test(String(link || "").trim()) ? String(link).trim() : "";
}

/** Why a reel read from its embed page (reelFromEmbed) can't play in the web app, or "" when it can:
 *  "music"   a video Instagram plays only on its own site or app (no video file offered: most reels with a song from
 *            its music library). Not broken: the player says so and offers it on Instagram, and doesn't skip it;
 *  "novideo" no details at all (removed, private, age-restricted) or not a video: it truly won't play. */
export function reelTrouble(info) {
  if (!info || !info.video) return "novideo";
  if (!info.src) return "music";
  return "";
}

/** Read a reel's embed page through the go-between server. */
export async function reelInfo(code) {
  let res;
  try { res = await webFetch(`https://www.instagram.com/reel/${encodeURIComponent(code)}/embed/captioned/`); }
  catch { throw new Error("Couldn't reach Instagram. Check your connection."); }
  if (res.status === 404) return null;
  if (!res.ok) throw new Error(`Instagram answered with an error (${res.status}). Try again in a minute.`);
  return reelFromEmbed(await res.text(), code);
}

/** The reel's picture from its public embed page, whole, as a data: address ("" when the page has none), to be
 *  shrunk into its cover (web/js/reelcover.js). The web app reads both through the go-between server; the phone app
 *  with its own web requests (a page inside the app can't read Instagram's). Throws when Instagram can't be reached. */
export async function reelCoverSource(code) {
  let info;
  if (isNative) {
    const res = await NativeHttp.request({ url: `https://www.instagram.com/reel/${encodeURIComponent(code)}/embed/captioned/`, method: "GET",
      responseType: "text", connectTimeout: 15000, readTimeout: 30000, headers: { "User-Agent": "Mozilla/5.0" } });
    if (res.status === 404) return "";
    if (res.status >= 400) throw new Error(`Instagram answered with an error (${res.status}).`);
    info = reelFromEmbed(typeof res.data === "string" ? res.data : "", code);
  } else {
    info = await reelInfo(code);
  }
  const thumb = info ? info.thumb : "";
  if (!/^https:\/\/[^/]+\.(cdninstagram\.com|fbcdn\.net)\//.test(thumb)) return "";
  const { fetchWholeB64 } = await import("./transcribe-service.js");
  // (Labelled a JPEG, which Instagram's stills are; the picture is read by its contents when it is shrunk.)
  return `data:image/jpeg;base64,${await fetchWholeB64(thumb)}`;
}

/** Whether the server holding a video file answers at all (whatever it says): a request that can't connect fails. */
async function fileAnswers(src) {
  if (navigator.onLine === false) return false;
  const stop = new AbortController();
  const limit = setTimeout(() => stop.abort(), 10000);
  try { await fetch(src, { method: "HEAD", mode: "no-cors", cache: "no-store", signal: stop.signal }); return true; }
  catch { return false; }
  finally { clearTimeout(limit); }
}

/** How long reading a reel's page may take before the player says Instagram couldn't be reached. */
export const PLAYER_INFO_SECONDS = 20;

/** The reel player for the shared Reels screen (the same calls as the phone's reel window), with
 *  states {ready, t, d, paused, ends, nav, error, page, why, web}. `error` is "novideo" only when Instagram's page
 *  for the reel has no video (or its video file is refused twice); "music" when Instagram plays it only on its own
 *  site or app (reelTrouble); "unreachable" when Instagram, or the go-between
 *  server, couldn't be reached just then (`why` says what happened): that reel is fine, and is tried again, not
 *  skipped (the owner, 2026-12-04, saw "Instagram won't play that reel any more" while his reels played). */
export function webReelSurface() {
  const hearers = new Set();
  let video = null;
  let page = "";
  let error = "";
  let why = "";
  let ends = 0;
  let turn = 0;
  let address = "";
  let mended = false; // the video's download broke once on this reel and it was loaded again (see open)
  let cover = "";     // the reel's own small picture, kept with it (reelcover.js): shown while Instagram is asked
  // "stopAt": pause by itself at the end of a tapped word, watched closely here (the screen hears the time only on
  // the video's own time updates, a few a second). `armed`: the video has been seen before that time since.
  let stopAt = 0;
  let armed = false;
  let stopTimer = 0;
  const stopWatching = () => { stopAt = 0; clearInterval(stopTimer); stopTimer = 0; };
  function stopAtTime(at) {
    stopWatching();
    stopAt = Math.max(0, Number(at) || 0);
    armed = false;
    if (!stopAt) return;
    stopTimer = setInterval(() => {
      if (!video) { stopWatching(); return; }
      if (video.currentTime < stopAt) armed = true;
      else if (armed && !video.paused) { stopWatching(); video.pause(); }
    }, 15);
  }
  const tell = () => {
    const s = { ready: !!video && video.readyState >= 1 && !error, t: video ? video.currentTime : 0, d: video && Number.isFinite(video.duration) ? video.duration : 0,
                paused: !video || video.paused, ends, nav: "", error, page, why, web: true };
    for (const fn of hearers) fn(s);
  };
  /** Load the reel at `url`; `at` (seconds) carries on from there (a reel whose download broke: see open). */
  async function start(url, at = 0, picture = "") {
    const mine = ++turn;
    if (url !== address) mended = false;
    address = url;
    page = new URL(url).pathname;
    error = "";
    why = "";
    ends = at ? ends : 0;
    if (!at) {
      cover = picture || "";
      if (cover) video.poster = cover;
      else video.removeAttribute("poster"); // (the last reel's picture would stay behind a reel that can't load)
    }
    stopWatching();
    video.removeAttribute("src");
    video.load();
    tell();
    let info = null;
    let limit = 0;
    try {
      const late = new Promise((_, no) => { limit = setTimeout(() => no(new Error("Instagram didn't answer in time")), PLAYER_INFO_SECONDS * 1000); });
      info = await Promise.race([reelInfo(reelCode(url)), late]);
    } catch (e) {
      if (mine !== turn) return;
      error = "unreachable";
      why = String((e && e.message) || "Couldn't reach Instagram").replace(/[.]$/, "");
      tell();
      return;
    } finally {
      clearTimeout(limit);
    }
    if (mine !== turn) return; // another reel was asked for meanwhile
    // (Until 2026-12-14 a music reel was "novideo" here, and the player said "won't play any more" and skipped it.)
    const trouble = reelTrouble(info);
    if (trouble) { error = trouble; tell(); return; }
    video.poster = cover || info.thumb || ""; // (Instagram's own still may be refused inside another page)
    video.src = info.src;
    if (at) video.addEventListener("loadedmetadata", () => { if (mine === turn) video.currentTime = Math.min(at, video.duration || at); }, { once: true });
    video.play().catch(() => tell()); // a browser may want a tap first: the play button is there
  }
  return {
    async open({ url, el, poster = "" }) {
      video = document.createElement("video");
      video.playsInline = true;
      video.preload = "auto";
      // Held inside the space above the words, whole (reels.css .reel-stage > video).
      video.style.cssText = "position:absolute;inset:0;width:100%;height:100%;object-fit:contain;background:#000;display:block";
      video.addEventListener("ended", () => { ends++; tell(); });
      for (const ev of ["timeupdate", "play", "pause", "loadedmetadata", "seeked"]) video.addEventListener(ev, tell);
      // A video that stops: its file refused (Instagram's file server answers, but not with the video) is a reel that can't
      // play here. A download that breaks, or never connects (which a browser also calls a "format error"), is the
      // connection: the reel is loaded again once, from where it was, and a second break says Instagram couldn't be reached.
      let checking = -1;
      video.addEventListener("error", async () => {
        if (!video.getAttribute("src") || checking === turn) return; // (a browser may send two for one failure)
        const mine = checking = turn;
        const code = video.error ? video.error.code : 0;
        const at = video.currentTime || 0;
        // The first stop of any kind loads the reel again (with a fresh address for its file): a refusal once is
        // not yet "won't play" (a file address can run out while a reel waits paused).
        if (!mended) { mended = true; start(address, at); return; }
        const answered = code !== 2 && code !== 3 && await fileAnswers(video.currentSrc || video.getAttribute("src"));
        if (mine !== turn) return;
        if (answered) error = "novideo";
        else { error = "unreachable"; why = "the video couldn't be downloaded"; }
        tell();
      });
      video.onclick = () => (video.paused ? video.play().catch(() => {}) : video.pause());
      el.append(video);
      await start(url, 0, poster);
    },
    load: (url, poster = "") => start(url, 0, poster),
    do(what, time = 0) {
      if (!video) return;
      if (what === "pause") video.pause();
      else if (what === "play") video.play().catch(() => {});
      else if (what === "seek") video.currentTime = Math.max(0, Number(time) || 0);
      else if (what === "stopAt") stopAtTime(time);
    },
    layout() {},
    close() { turn++; stopWatching(); if (video) { video.pause(); video.remove(); video = null; } hearers.clear(); },
    onState(fn) { hearers.add(fn); return () => hearers.delete(fn); },
  };
}
