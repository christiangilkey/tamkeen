// A stand-in for YouTube's video pages, for youtube-e2e.mjs (prototype "extension_youtube"): only the parts the
// extension uses, made up here, with no word or file of YouTube's. Like the real page, its player fetches a caption
// file by itself once a track is picked, an advert comes first with captions of its own, and asking for a track's
// address without the player gives an empty answer.
// The web app is served beside it (http://127.0.0.1:8952/app/): docs/app as last built, with the sources of this
// checkout over it, so nothing has to be built first. Its go-between answers as YouTube answers the real one,
// "confirm you're not a bot".
import { createServer } from "node:http";
import { existsSync, readFileSync, statSync } from "node:fs";
import { extname, join, normalize } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../..", import.meta.url));
export const PORT = Number(process.env.FAKE_YOUTUBE_PORT) || 8952;

const t = (languageCode, kind = "") => ({ languageCode, kind, name: { simpleText: kind ? `${languageCode} (auto-generated)` : languageCode } });
export const VIDEOS = {
  arabicVid01: { title: "درس قصير", tracks: [t("en"), t("ar", "asr"), t("ar")], ad: true },
  arabicAuto1: { title: "حديث", tracks: [t("ar", "asr"), t("en")] },
  englishOnly: { title: "A talk in English", tracks: [t("en"), t("en", "asr")] },
  dubbedVideo: { title: "A talk with machine voices", tracks: [t("en"), t("ar", "asr")], voices: ["ar.10", "en-US.4"] },
  arabicVid02: { title: "درس ثان", tracks: [t("ar"), t("en")] },
  arabicLate1: { title: "إعلان متأخر", tracks: [t("ar"), t("en")], lateAd: true },
  tooManyReq1: { title: "كثير", tracks: [t("ar"), t("en")], busy: true },
  emptyFile01: { title: "ملف فارغ", tracks: [t("ar")], empty: true },
  signInFirst: { title: "", tracks: [], status: "LOGIN_REQUIRED" },
  liveStream1: { title: "مباشر", tracks: [t("ar", "asr")], live: true },
};
export const WORDS = { ar: ["مرحبا بكم في الدرس", "هذا كتاب جديد", "شكرا لكم"], auto: ["مرحبا بكم", "في الحديث"], en: ["Hello and welcome"], ad: ["اشتر الآن"] };
const captions = (lines) => JSON.stringify({ wireMagic: "pb3", events: lines.map((utf8, i) => ({ tStartMs: 1000 + i * 3000, dDurationMs: 2500, segs: [{ utf8 }] })) });

/** The player, as the extension meets it. */
function player(videos) {
  const el = document.getElementById("movie_player");
  const id = () => new URLSearchParams(location.search).get("v");
  let track = {};
  window.__asked = [];
  function load(v, lang, kind) {
    const x = new XMLHttpRequest();
    x.open("GET", `/api/timedtext?v=${v}&lang=${lang}&kind=${kind}&fmt=json3&pot=made-up`);
    x.send();
  }
  const data = () => {
    const v = videos[id()];
    return { videoDetails: { videoId: id(), title: v.title, author: "A channel", lengthSeconds: "60", isLive: !!v.live }, playabilityStatus: { status: v.status || "OK" },
      captions: v.tracks.length ? { playerCaptionsTracklistRenderer: { captionTracks: v.tracks.map((x) => ({ ...x, baseUrl: `/api/timedtext?v=${id()}&lang=${x.languageCode}&kind=${x.kind}` })),
        audioTracks: (v.voices || []).map((audioTrackId) => ({ audioTrackId })) } } : undefined };
  };
  el.getPlayerResponse = data;
  el.getPlayerState = () => 1;
  el.loadModule = () => {};
  el.getOption = (m, name) => (name === "track" ? track : undefined);
  el.setOption = (m, name, value) => {
    if (name !== "track") return;
    const same = !!value.languageCode && track.languageCode === value.languageCode && (track.kind || "") === (value.kind || "");
    track = value;
    window.__asked.push(value.languageCode || "");
    if (same) return; // (as the real one: a track that is on already isn't downloaded again)
    const v = videos[id()];
    if (v && v.lateAd && value.languageCode) { // an advert comes in just after the pick, whose download never happens
      v.lateAd = false;
      el.classList.add("ad-showing");
      setTimeout(() => el.classList.remove("ad-showing"), 2000);
      return;
    }
    if (value.languageCode && !el.classList.contains("ad-showing")) setTimeout(() => load(id(), value.languageCode, value.kind || ""), 100);
  };
  window.__go = (v) => { // (YouTube changes videos without loading a new page)
    history.pushState({}, "", `/watch?v=${v}`);
    track = {};
    document.dispatchEvent(new CustomEvent("yt-navigate-finish"));
  };
  if (videos[id()] && videos[id()].ad) {
    el.classList.add("ad-showing");
    setTimeout(() => load("advertVideo", "ar", ""), 300);
    setTimeout(() => {
      el.classList.remove("ad-showing");
      if (track.languageCode) load(id(), track.languageCode, track.kind || "");
    }, 4000);
  }
}
const watch = () => `<!doctype html><meta charset="utf-8"><title>Video</title>
<style>body{margin:0;background:#0f0f0f;color:#eee;font:14px sans-serif}#movie_player{width:800px;height:450px;background:#000;margin:24px}</style>
<div id="movie_player" class="html5-video-player"><video class="html5-main-video"></video></div><h1 style="margin:24px">A stand-in video page</h1>
<script>(${player})(${JSON.stringify(VIDEOS)})</script>`;

const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".mjs": "text/javascript", ".css": "text/css", ".json": "application/json", ".svg": "image/svg+xml", ".png": "image/png", ".woff2": "font/woff2", ".webmanifest": "application/manifest+json" };
function appFile(path) {
  const rel = normalize(decodeURIComponent(path) || "index.html").replace(/^[\\/]+/, "");
  if (rel.startsWith("..") || rel === "sw.js") return null; // (no service worker: it would hold on to files between runs)
  const places = /^(js|css)[\\/]/.test(rel) ? ["mobile/src", "web", "docs/app"] : ["docs/app"];
  for (const p of places) {
    const f = join(root, p, rel);
    if (existsSync(f) && statSync(f).isFile()) return f;
  }
  return null;
}

/** Starts it. `requests`: every address asked of the pretend YouTube; `proxied`: what the web app asked the go-between. */
export function start() {
  const requests = [], proxied = [];
  const server = createServer((req, res) => {
    const u = new URL(req.url, "http://localhost");
    const send = (type, body, code = 200) => { res.writeHead(code, { "content-type": type, "cache-control": "no-store" }); res.end(body); };
    if (u.pathname === "/fetch") {
      const to = u.searchParams.get("url") || "";
      proxied.push(to);
      if (/youtubei\/v1\/player/.test(to)) return send("application/json", JSON.stringify({ playabilityStatus: { status: "LOGIN_REQUIRED", reason: "Sign in to confirm you're not a bot" } }));
      return send("text/plain", "", 502);
    }
    if (u.pathname.startsWith("/app/")) {
      const f = appFile(u.pathname.slice(5));
      if (!f) return send("text/plain", "not found", 404);
      let body = readFileSync(f);
      if (f.endsWith("index.html")) body = body.toString("utf8").replace(/window\.TAMKEEN_PROXY = "[^"]*"/, `window.TAMKEEN_PROXY = "http://127.0.0.1:${PORT}"`);
      return send(TYPES[extname(f)] || "application/octet-stream", body);
    }
    requests.push(u.pathname + u.search);
    if (u.pathname === "/api/timedtext") {
      const v = u.searchParams.get("v"), lang = u.searchParams.get("lang"), video = VIDEOS[v];
      if (v === "advertVideo") return send("application/json", captions(WORDS.ad));
      if (video && video.busy) return send("text/html", "<html>Too many requests</html>", 429);
      if (!u.searchParams.get("pot") || !video || video.empty) return send("application/json", "");
      return send("application/json", captions(lang === "ar" && u.searchParams.get("kind") === "asr" ? WORDS.auto : WORDS[lang] || []));
    }
    if (u.pathname === "/watch" || u.pathname === "/") return send(TYPES[".html"], watch());
    return send("text/plain", "not found", 404);
  }).listen(PORT);
  return { requests, proxied, close() { server.closeAllConnections(); server.close(); } };
}

// (not under `node --test`, which runs every file in a folder called test: it would never end, and keep the port)
if (!process.env.NODE_TEST_CONTEXT && process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  start();
  console.log(`A stand-in for YouTube at http://localhost:${PORT}/watch?v=arabicVid01, and the web app at http://127.0.0.1:${PORT}/app/`);
}
