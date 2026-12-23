// Adding a YouTube video: read its captions from this device (see ytcaptions.js) and store them
// as the video's transcript. The video itself is never downloaded; it plays in YouTube's own
// embedded player (see ytmedia.js).

import { api, platform, saveSettings, state, ytRequest } from "./app.js";
import { LANGUAGE_CODES, langInfo, studyLanguage } from "./languages.js";
import { audioInLanguage, fetchCaptions, fetchChannel, oembedFacts, videoId } from "./ytcaptions.js";
import { handmadeOnly } from "./youtube-home.js";
import { ownCaptionsOnly } from "./ytblocked.js";
import { cleanFollows, fillChannel, isFollowed, markWatched, setFollow } from "./ytfollow.js";

export { videoId };
export const YT_TYPE = "video/youtube";
export const isYouTube = (ep) => (ep.audio_type || "") === YT_TYPE;

/** Open a video in the player: straight away if it is already in the library, else after adding
 * it. `at`: the second to start at (a tamkeen://watch link's `t`). Resolves to its episode.
 * `opts`: as importVideo's (what happens when the video has no captions). */
export async function watchVideo(link, at = null, opts = {}) {
  const ep = await getVideo(link, opts);
  location.hash = `#/episode/${ep.id}${at > 0 ? `?t=${Math.round(at * 1000) / 1000}` : ""}`;
  return ep;
}

/** The episode for a video: the one already in the library, else the video is added first. */
export async function getVideo(link, opts = {}) {
  const id = videoId(link);
  if (!id) throw new Error("That doesn't look like a YouTube video.");
  return (await libraryVideo(id)) || importVideo(id, opts);
}

/** The video's episode when it is already in the library, else null. */
export async function libraryVideo(id) {
  try { return await api(`/youtube/${id}`); } catch { return null; /* not in the library yet */ }
}

/** Add the video at `link` to the library. Resolves to the new episode (with `auto` and `words`).
 * A video with no captions at all (or none the player could use in the language): the learner is
 * offered captions written by Gemini instead
 * (components/geminicaptions.js), unless `opts.offer` is false; `opts.beforeOffer()` runs just before
 * the offer shows (to clear the way to it, e.g. close the phone's in-app browser). Turned down, it
 * throws an Error with `quiet: true`: the learner chose that, so there is nothing to tell them.
 * When YouTube asks "confirm you're not a bot" (code "blocked": the web app's go-between server, above all) the same
 * offer says so, with the video in YouTube's own player as the way in the web app (ytblocked.js). `opts.video`: what the caller
 * already knows of the video ({title, channel, duration}, e.g. from a list of videos), for that offer. */
export async function importVideo(link, opts = {}) {
  const id = videoId(link);
  if (!id) throw new Error("Paste a YouTube link, like https://www.youtube.com/watch?v=…");
  if (ownCaptionsOnly(state.status && state.status.settings)) return importOwnWay(id, opts);
  let v;
  try {
    v = await readVideo(id);
  } catch (e) {
    // (no captions at all, or none in the language: the two that lists of videos tag, see ytcaptiontag.js; or YouTube
    // wouldn't say, "confirm you're not a bot")
    if (!(e && (e.code === "no_captions" || e.code === "no_language" || e.code === "blocked") && e.video) || opts.offer === false
        || typeof document === "undefined") throw e;
    const blocked = e.code === "blocked";
    if (blocked) e.video = { ...e.video, ...knownFacts(opts.video) };
    if (opts.beforeOffer) { try { await opts.beforeOffer(e); } catch { /* the offer shows anyway */ } }
    const { offerGeminiCaptions } = await import("./components/geminicaptions.js");
    const { aiKey } = await import("./define-service.js");
    // (a blocked video's name, if the caller didn't know it, from YouTube's oEmbed: asked only when Gemini is used)
    const make = blocked ? async (video) => makeGeminiCaptions(video.title ? video : { ...video, ...(await nameOf(video.videoId)) })
      : makeGeminiCaptions;
    const web = typeof window !== "undefined" && window.TAMKEEN_WEB === true;
    // (prototype yt_paste: on a computer the web app offers pasting YouTube's own transcript; a phone can't copy it)
    const { feature } = await import("./prototype.js");
    const phone = web && onPhone();
    const paste = blocked && web && !phone && feature("yt_paste")
      ? async (video, lines) => pasteCaptions(video.title ? video : { ...video, ...(await nameOf(video.videoId)) }, lines) : null;
    // (prototype extension_youtube: the browser extension is here, so YouTube's own page gives the captions;
    // "Another way" goes on to the offer below)
    if (blocked && web && !phone && feature("extension_youtube") && document.documentElement.dataset.tamkeenYoutube) {
      const { offerExtensionCaptions } = await import("./components/extcaptions.js");
      const got = await offerExtensionCaptions(e.video);
      if (got.episode) return got.episode;
      if (!got.another) throw declined();
    }
    const ep = await offerGeminiCaptions(e.video, { hasKey: !!aiKey("gemini"), make,
      reason: blocked ? "blocked" : "", web, paste });
    if (ep) return ep;
    throw declined();
  }
  return saveVideo(v);
}

/** importVideo for a DLI student in the web app, prototype yt_key_or_extension: YouTube isn't asked for the captions. The browser
 * extension gets them from YouTube's own page when it is there; else Gemini writes them with the learner's key; with
 * neither, the popup says which two ways there are (ytblocked.js neededOffer). */
async function importOwnWay(id, opts) {
  if (opts.offer === false || typeof document === "undefined") {
    throw new Error("YouTube videos need a Gemini key or the Chrome extension.");
  }
  const video = { videoId: id, title: "", channel: "", duration: 0, live: false, ...knownFacts(opts.video) };
  if (opts.beforeOffer) { try { await opts.beforeOffer({ code: "needs_key", video }); } catch { /* the offer shows anyway */ } }
  const [{ feature }, { aiKey }, { offerGeminiCaptions }] = await Promise.all([
    import("./prototype.js"), import("./define-service.js"), import("./components/geminicaptions.js")]);
  const phone = onPhone();
  if (!phone && feature("extension_youtube") && document.documentElement.dataset.tamkeenYoutube) {
    const { offerExtensionCaptions } = await import("./components/extcaptions.js");
    const got = await offerExtensionCaptions(video, "Your Tamkeen extension gets the captions while you have the video open on YouTube.");
    if (got.episode) return got.episode;
    if (!got.another) throw declined();
  }
  const named = async (v) => (v.title ? v : { ...v, ...(await nameOf(v.videoId)) });
  const ep = await offerGeminiCaptions(video, {
    hasKey: !!aiKey("gemini"), reason: "needed", web: true, phone,
    make: async (v) => {
      try {
        return await makeGeminiCaptions(await named(v));
      } catch (e) {
        // (ytgemini.js's words for this speak of a free allowance, which not every learner's key has)
        if (e && e.code === "quota") throw new Error("You've reached Gemini's limit for now. Try again later.");
        throw e;
      }
    },
    paste: !phone && feature("yt_paste") ? async (v, lines) => pasteCaptions(await named(v), lines) : null,
  });
  if (ep) return ep;
  throw declined();
}

/** The learner closed the offer: nothing to tell them. */
function declined() {
  const quiet = new Error("");
  quiet.quiet = true;
  quiet.code = "declined";
  return quiet;
}

/** A phone or tablet (a touch screen first): YouTube's transcript can't be copied there. */
function onPhone() {
  if (typeof navigator === "undefined") return false;
  return /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent || "")
    || (typeof matchMedia === "function" && matchMedia("(pointer: coarse)").matches);
}

/** Keep captions made from YouTube's own transcript, copied from its page and pasted (prototype yt_paste, ytpaste.js
 * transcriptLines). `video`: {videoId, title, channel, duration}. They are YouTube's captions, so they are kept as
 * such (no note that they could be Gemini's). Resolves to the episode. */
export async function pasteCaptions(video, lines) {
  if (!Array.isArray(lines) || !lines.length) throw new Error("There's no transcript to keep.");
  const end = lines.at(-1).end;
  return saveVideo({ ...video, duration: Number(video.duration) > 0 ? video.duration : end,
    language: studyLanguage(), auto: false, kind: "manual", lines });
}

/** The parts of `video` ({title, channel, duration}) worth keeping: a caller's own notes of a video, cleaned. */
export function knownFacts(video) {
  const out = {};
  if (!video || typeof video !== "object") return out;
  if (typeof video.title === "string" && video.title.trim()) out.title = video.title.trim().slice(0, 300);
  if (typeof video.channel === "string" && video.channel.trim()) out.channel = video.channel.trim().slice(0, 200);
  const d = Number(video.duration);
  if (Number.isFinite(d) && d > 0) out.duration = d;
  return out;
}

/** A video's title and channel from YouTube's oEmbed ({title, channel}; "YouTube video" when it can't say). */
async function nameOf(id) {
  const facts = await oembedFacts(id, ytRequest);
  return { title: facts.title || "YouTube video", channel: facts.channel };
}

/** Captions for a video YouTube has none for, written by the learner's Gemini from the video's link
 * (ytgemini.js: nothing is downloaded), kept like YouTube's. `video`: {videoId, title, channel, duration}.
 * Resolves to its episode. */
export async function makeGeminiCaptions(video) {
  const [{ aiKey, transport }, { geminiCaptions }, { reportUsage }] = await Promise.all([
    import("./define-service.js"), import("./ytgemini.js"), import("./definer.js")]);
  const r = await geminiCaptions(video, {
    key: aiKey("gemini"), languageName: langInfo(studyLanguage()).name, transport,
    onUsage: (u) => reportUsage({ provider: "gemini", ...u }),
  });
  return saveVideo({ ...video, language: r.language || studyLanguage(), auto: false, kind: "gemini", lines: r.lines });
}

/** A video's captions in the language being studied, read from this device and not yet kept:
 * {videoId, title, channel, duration, language, auto, kind, lines, ...} (see ytcaptions.js
 * fetchCaptions). Throws when it has none. `handmade`: "Only videos with handmade subtitles";
 * `translate` false never takes YouTube's translation (when only what is said will do). */
export async function readVideo(id, { translate = true, handmade = handmadeOnly() } = {}) {
  return fetchCaptions(id, {
    language: studyLanguage(), languageName: langInfo(studyLanguage()).name, taught: LANGUAGE_CODES, request: ytRequest,
    handmadeOnly: handmade, translate,
  });
}

/** Keep a video read by readVideo in the library. Resolves to its episode. */
export async function saveVideo(v) {
  const ep = await api("/youtube", { method: "POST", body: {
    video_id: v.videoId, title: v.title, channel: v.channel, duration: v.duration, language: v.language, auto: v.auto,
    kind: v.kind || (v.auto ? "auto" : "manual"), lines: v.lines,
  } });
  return { ...ep, auto: v.auto };
}

/** How a video's captions were made, from its episode: "manual", "auto", "translated" or "gemini". */
export function captionKind(ep) {
  const model = String((ep && ep.model) || "");
  return model === "youtube-auto" ? "auto" : model === "youtube-translated" ? "translated"
    : model === "youtube-gemini" ? "gemini" : "manual";
}

/** Whether the video has its sound in the study language too (a dubbed audio track): {id, name} or null. */
export async function dubbedTrack(ep) {
  if (ownCaptionsOnly(state.status && state.status.settings)) return null; // (the same question as the captions')
  return audioInLanguage(videoId(ep.audio_url) || ep.guid, studyLanguage(), ytRequest);
}

// ---------- followed channels (the list and its rules are in ytfollow.js) ----------
// The list is the setting `youtube_follows`; it travels between devices with the library.

const nowSeconds = () => Math.floor(Date.now() / 1000);
/** A YouTube video's channel: its name is kept as the episode's description. */
export const channelOf = (ep) => String((ep && ep.description) || "").replace(/\s+/g, " ").trim();

/** The follow list as it stands (asked afresh on the computer, where a sync may have changed it). */
export async function loadFollows() {
  if (platform === "desktop") {
    try { return cleanFollows((await api("/settings")).youtube_follows); } catch { /* fall back to what the page knows */ }
  }
  return cleanFollows(state.status && state.status.settings && state.status.settings.youtube_follows);
}

export async function isFollowing(ep) {
  return isFollowed(await loadFollows(), channelOf(ep));
}

/** Follow or unfollow the channel of this video. Its id and picture are looked up afterwards. */
export async function followChannel(ep, on) {
  const name = channelOf(ep);
  if (!name) throw new Error("This video doesn't say which channel it is from.");
  await saveSettings({ youtube_follows: setFollow(await loadFollows(), { name, lang: studyLanguage() }, on, nowSeconds()) });
  if (on && !ownCaptionsOnly(state.status && state.status.settings)) { // (the same question as the captions'; without it the channel has no picture)
    fetchChannel(videoId(ep.audio_url) || ep.guid, ytRequest).then(async (info) => {
      if (!info.id && !info.image) return;
      const list = await loadFollows();
      const filled = fillChannel(list, name, info, nowSeconds());
      if (JSON.stringify(filled) !== JSON.stringify(list)) await saveSettings({ youtube_follows: filled });
    }).catch(() => {});
  }
}

export async function unfollowChannel(name) {
  await saveSettings({ youtube_follows: setFollow(await loadFollows(), { name }, false, nowSeconds()) });
}

/** A video was opened: if its channel is followed, it moves to the front of the channel strip. */
export async function noteWatched(ep) {
  const list = await loadFollows();
  const next = markWatched(list, channelOf(ep), nowSeconds());
  if (JSON.stringify(next) !== JSON.stringify(list)) await saveSettings({ youtube_follows: next });
}
