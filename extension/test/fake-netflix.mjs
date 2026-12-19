// A local stand-in for Netflix, for testing the extension "Tamkeen for Netflix" without Netflix or
// any account (extension/test/e2e.mjs drives a real Edge against it). Three small servers:
//   http://localhost:8931   "Netflix": a browse page with a language menu, title cards, and a watch
//                           page whose player API imitates Netflix's (netflix.appContext.state.playerApp
//                           .getAPI().videoPlayer, times in ms) around a plain <video>; Netflix-like
//                           controls and subtitles that the extension must hide; the metadata address.
//   http://127.0.0.1:8932   the "video servers": subtitle files (TTML, text/xml, at "/") — the full
//                           Arabic file, Netflix's few "forced" lines, and an English file.
//   http://127.0.0.1:8933   the web app (the repository's docs/ folder, as GitHub Pages serves it).
// The subtitle lines are written for this test; nothing comes from Netflix.
//   node extension/test/fake-netflix.mjs [--video path/to/sample.webm]
import { createServer } from "node:http";
import { existsSync, readFileSync, statSync } from "node:fs";
import { extname, join, normalize } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../..", import.meta.url));
/** What has stopped working: subtitles = the files never come (e2e.mjs turns it on). */
export const down = { subtitles: false };
export const PORTS = { netflix: 8931, subs: 8932, docs: 8933 };
export const TITLE = "80001001";

const LINES = [
  "مرحباً، كيف حالك اليوم؟", "أنا بخير، شكراً. وأنت؟", "الجو جميل جداً هذا الصباح.", "هل تريد أن نشرب القهوة معاً؟",
  "نعم، أحب القهوة كثيراً.", "المقهى قريب من البيت.", "سأتصل بأخي أيضاً.", "هو يعمل في المدينة.",
  "متى ينتهي عمله؟", "في الساعة الخامسة مساءً.", "إذن نلتقي بعد العمل.", "فكرة ممتازة!",
  "لا تنسَ الكتاب الجديد.", "سأحضره معي، لا تقلق.", "إلى اللقاء إذن.", "مع السلامة يا صديقي.",
  "انتظر، نسيت المفتاح.", "المفتاح على الطاولة.", "شكراً جزيلاً.", "عفواً، إلى اللقاء.",
];
const TICKS = 10_000_000;
function ttml(lang, cues) {
  const ps = cues.map(([b, e, text], i) => `<p begin="${Math.round(b * TICKS)}t" end="${Math.round(e * TICKS)}t" region="region0" xml:id="subtitle${i + 1}">${text}</p>`);
  return `<?xml version="1.0" encoding="utf-8"?>
<tt xmlns:tt="http://www.w3.org/ns/ttml" xmlns:ttp="http://www.w3.org/ns/ttml#parameter" xmlns:tts="http://www.w3.org/ns/ttml#styling" ttp:tickRate="10000000" ttp:timeBase="media" xmlns="http://www.w3.org/ns/ttml" xml:lang="${lang}">
<head><styling><style tts:fontStyle="italic" xml:id="s2"/></styling><layout><region xml:id="region0"/></layout></head>
<body><div xml:space="preserve">
${ps.join("\n")}
</div></body></tt>
`;
}
const FULL = ttml("ar-LB", LINES.map((t, i) => [1 + i * 4, 4.6 + i * 4, i === 4 ? `- ${t}<br/>- <span style="s2">نعم</span>` : t]));
const FORCED = ttml("ar-LB", [[10, 12, "مقهى البحر"], [40, 42, "شارع النخيل"]]);
const ENGLISH = ttml("en", LINES.map((_, i) => [1 + i * 4, 4.6 + i * 4, `English line ${i + 1}`]));

const page = (title, body) => `<!doctype html><html><head><meta charset="utf-8"><title>${title}</title>
<style>body{margin:0;background:#141414;color:#fff;font:16px system-ui}a{color:#fff}.row{display:flex;gap:12px;padding:20px}
.title-card{width:200px;height:112px;background:#333;display:flex;align-items:end;padding:8px;box-sizing:border-box}
nav{padding:20px;border-bottom:1px solid #333} .menu a{margin-right:10px}</style></head><body>${body}</body></html>`;

function browse(lang) {
  return page("Netflix", `<nav><h1>Browse by Languages</h1>
  <div class="nfDropDown"><div class="label" aria-haspopup="true">Original Language</div>
  <div class="menu"><a href="/browse/original-audio/en">English</a><a href="/browse/original-audio/ar">Arabic</a><a href="/browse/original-audio/es">Spanish</a></div></div>
  <p id="shown">Showing: ${lang || "(choose a language)"}</p></nav>
  <div class="row">${lang === "ar" ? `<a class="title-card" aria-label="حكايات الحي" href="/watch/${TITLE}?tctx=0">حكايات الحي</a>
  <a class="title-card" aria-label="بيت الجدة" href="/watch/80002002">بيت الجدة</a>` : ""}</div>
${PREVIEWS}`);
}

// As on Netflix's browse pages: the pointer resting on a title card plays its preview in a bigger card
// (a <video> and a player session of its own, named like Netflix's); Netflix's page stays usable around it.
// window.__preview(card) opens one by hand, window.__unpreview() closes it.
const PREVIEWS = `<script>
(() => {
  const sessions = [];
  const quiet = { getCurrentTime: () => 3000, getDuration: () => 60000, isPaused: () => false, getPlaybackRate: () => 1,
    getAudioTrackList: () => [{ bcp47: "en", displayName: "English" }], getAudioTrack: () => ({ bcp47: "en", displayName: "English" }),
    setAudioTrack: () => (window.__previewLog = window.__previewLog || []).push("audio"),
    getTextTrackList: () => [], getTextTrack: () => null, setTextTrack: () => (window.__previewLog = window.__previewLog || []).push("text") };
  if (!window.netflix) window.netflix = { appContext: { state: { playerApp: {
    getAPI: () => ({ videoPlayer: { getAllPlayerSessionIds: () => sessions.slice(), getVideoPlayerBySessionId: (id) => (sessions.includes(id) ? quiet : null) } }),
    getState: () => ({ videoPlayer: { videoMetadata: {} } }),
  } } } };
  let open = null;
  window.__unpreview = () => { if (open) open.remove(); open = null; sessions.length = 0; };
  window.__preview = (card) => {
    window.__unpreview();
    const r = card.getBoundingClientRect();
    const box = document.createElement("div");
    box.className = "previewModal--wrapper mini-modal";
    box.setAttribute("style", "position:fixed;z-index:10;pointer-events:none;background:#181818;border-radius:6px;overflow:hidden;width:427px;" +
      "left:" + Math.max(0, r.left - 100) + "px;top:" + Math.max(0, r.top - 60) + "px");
    const v = document.createElement("video");
    v.muted = true;
    v.setAttribute("style", "display:block;width:427px;height:241px;background:#2a5");
    const info = document.createElement("div");
    info.className = "previewModal--info";
    info.setAttribute("style", "padding:10px;height:90px");
    info.textContent = "PREVIEW CARD: " + (card.getAttribute("aria-label") || "");
    box.append(v, info);
    // (pointer-events none: a click still reaches the title card under it, as the test clicks one next)
    document.body.appendChild(box);
    open = box;
    sessions.push("motion-preview-" + Date.now());
  };
  document.querySelectorAll(".title-card").forEach((card) => card.addEventListener("mouseenter", () => window.__preview(card)));
})();
</script>`;

let MODERN = ""; // "xhr" or "manifest": Netflix's player as it is since 2026 (start's `modern`)
function watch(id, video) {
  return page("Netflix", `<div class="watch-video" style="position:fixed;inset:0;background:#000">
  <div data-uia="video-canvas" style="position:absolute;inset:0;display:flex;align-items:center;justify-content:center">
    <video id="v" muted playsinline ${video ? `src="/media/sample.webm"` : ""} style="width:100%;height:100%;object-fit:contain"></video>
  </div>
  <div class="player-timedtext" style="position:absolute;bottom:12%;left:0;right:0;text-align:center;font-size:28px">NETFLIX'S OWN SUBTITLE (must be hidden)</div>
  <div class="watch-video--bottom-controls-container" style="position:absolute;left:0;right:0;bottom:0;height:70px;background:#e50914">NETFLIX CONTROLS (hidden while a title plays)</div>
  <div data-uia="video-title" style="position:absolute;top:10px;left:10px"><h4>حكايات الحي</h4><span>E1</span><span>الصباح</span></div>
</div>
<script>
(() => {
  const video = document.getElementById("v");
  const clicks = (window.__clicks = []);
  document.querySelector("[data-uia=video-canvas]").addEventListener("click", (e) => clicks.push([e.clientX, e.clientY]));
  // Without a video file the "picture" is a clock kept here (the test can still see where it is).
  let clock = 0, running = false, last = performance.now(), rate = 1;
  const t = () => { if (running) { const n = performance.now(); clock += (n - last) / 1000 * rate; last = n; } return clock; };
  const real = ${video ? "true" : "false"};
  const tracks = [
    { trackId: "T0", bcp47: "ar-LB", displayName: "Off", trackType: "PRIMARY", isNoneTrack: false, isForcedNarrative: false, isImageBased: false },
    { trackId: "T1", bcp47: "ar-LB", displayName: "Arabic (Lebanon)", trackType: "PRIMARY", isNoneTrack: false, isForcedNarrative: false, isImageBased: false },
    { trackId: "T2", bcp47: "en", displayName: "English", trackType: "PRIMARY", isNoneTrack: false, isForcedNarrative: false, isImageBased: false },
  ].filter((x) => ${id === TITLE ? "true" : "x.bcp47 === 'en'"}); // (the other title has no Arabic subtitles)
  let current = tracks[2];
  const audio = [{ bcp47: "ar-LB", displayName: "Arabic (Lebanon) [Original]", isNative: true }];
  const log = (window.__playerLog = []);
  const SUBS = "http://127.0.0.1:${PORTS.subs}/";
  const modern = ${JSON.stringify(MODERN)};
  // Since 2026 Netflix's player downloads with XMLHttpRequest, and (for the test) its video servers
  // label the files as plain bytes: only the page's own copy can tell they are subtitles ("xhr"). Or the
  // title's file is never downloaded by the player and only its address in the manifest is there ("manifest").
  const xhr = (url) => new Promise((done) => { const r = new XMLHttpRequest(); r.open("GET", url); r.onloadend = done; r.send(); });
  const get = (url) => (modern ? xhr(url) : fetch(url).catch(() => {}));
  async function download(track) { // as Netflix's player does: the chosen track, plus other files
    await get(SUBS + "?o=forced&v=5&e=1");
    await get(SUBS + "?o=english&v=5&e=1");
    if (track.bcp47.startsWith("ar") && modern !== "manifest") await get(SUBS + "?o=full&v=5&e=1");
  }
  if (modern) { // Netflix's manifest, read in the page (shape since June 2026): Arabic is ready only in "manifest" mode
    const ready = modern === "manifest";
    JSON.parse(JSON.stringify({ result: { movieId: Number(${JSON.stringify(id)}), textTracks: [
      { id: "T1", language: "ar-LB", languageDescription: "Arabic (Lebanon)", trackType: "PRIMARY", rawTrackType: "subtitles", hydrated: ready,
        downloadables: ready ? { "nflx-cmisc": { urls: [{ cdnId: 1, url: SUBS + "?o=pics" }] }, "dfxp-ls-sdh": { urls: [{ cdnId: 1, url: SUBS + "?o=full&v=5&e=2" }] } } : {} },
      { id: "T2", language: "en", languageDescription: "English", trackType: "PRIMARY", rawTrackType: "subtitles", hydrated: false, downloadables: {} },
    ] } }));
  }
  const player = {
    getCurrentTime: () => (real ? video.currentTime : t()) * 1000,
    getDuration: () => (real && isFinite(video.duration) ? video.duration : 90) * 1000,
    seek: (ms) => { log.push("seek " + ms); if (real) video.currentTime = ms / 1000; else { t(); clock = ms / 1000; } },
    play: () => { log.push("play"); if (real) return video.play(); t(); running = true; last = performance.now(); },
    pause: () => { log.push("pause"); if (real) video.pause(); else { t(); running = false; } },
    isPaused: () => (real ? video.paused : !running),
    getPlaybackRate: () => (real ? video.playbackRate : rate),
    setPlaybackRate: (r) => { log.push("rate " + r); if (real) video.playbackRate = r; else { t(); rate = r; } },
    getTextTrackList: () => tracks, getTextTrack: () => current,
    setTextTrack: (track) => { log.push("text " + track.trackId); current = track; return download(track); },
    getAudioTrackList: () => audio, getAudioTrack: () => audio[0], setAudioTrack: (x) => log.push("audio " + x.displayName),
  };
  if (modern) { // (the names Netflix's player uses since 2026; the old ones are gone)
    Object.assign(player, { getTimedTextTrackList: player.getTextTrackList, getTimedTextTrack: player.getTextTrack, setTimedTextTrack: player.setTextTrack });
    delete player.getTextTrackList; delete player.getTextTrack; delete player.setTextTrack;
  }
  window.netflix = { appContext: { state: { playerApp: {
    getAPI: () => ({ videoPlayer: { getAllPlayerSessionIds: () => ["watch-${id}"], getVideoPlayerBySessionId: () => player } }),
    getState: () => ({ videoPlayer: { videoMetadata: {} } }),
  } } } };
  window.__player = player;
  // The title ends: as Netflix does, its picture shrinks into a corner and titles to watch next are
  // offered beside it; the pointer resting on one plays its preview in a card of its own.
  window.__postplay = () => {
    const canvas = document.querySelector("[data-uia=video-canvas]");
    canvas.setAttribute("style", "position:absolute;left:40px;top:40px;width:400px;height:225px;display:flex");
    const next = document.createElement("div");
    next.className = "postplay-still-container";
    next.setAttribute("style", "position:absolute;left:480px;top:40px;width:300px;padding:10px;background:#333");
    next.textContent = "MORE LIKE THIS (Netflix's end screen)";
    const v = document.createElement("video");
    v.muted = true;
    v.setAttribute("style", "display:block;width:280px;height:158px;background:#a52");
    next.appendChild(v);
    document.querySelector(".watch-video").appendChild(next);
  };
})();
</script>`);
}

const METADATA = { video: { type: "show", title: "حكايات الحي", currentEpisode: Number(TITLE), boxart: [{ url: "https://example.invalid/box.jpg" }],
  seasons: [{ seq: 1, episodes: [{ id: Number(TITLE), seq: 1, title: "الصباح", runtime: 90 }] }] } };

const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".mjs": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8", ".json": "application/json; charset=utf-8", ".png": "image/png", ".svg": "image/svg+xml",
  ".woff2": "font/woff2", ".webmanifest": "application/manifest+json", ".zip": "application/zip", ".webm": "video/webm", ".txt": "text/plain; charset=utf-8" };

function sendFile(req, res, file) {
  const size = statSync(file).size;
  const type = TYPES[extname(file)] || "application/octet-stream";
  const range = /bytes=(\d*)-(\d*)/.exec(req.headers.range || "");
  if (range) {
    const start = range[1] ? Number(range[1]) : 0;
    const end = range[2] ? Math.min(Number(range[2]), size - 1) : size - 1;
    res.writeHead(206, { "Content-Type": type, "Content-Range": `bytes ${start}-${end}/${size}`, "Accept-Ranges": "bytes", "Content-Length": end - start + 1 });
    res.end(readFileSync(file).subarray(start, end + 1));
    return;
  }
  res.writeHead(200, { "Content-Type": type, "Accept-Ranges": "bytes", "Content-Length": size, "Cache-Control": "no-store" });
  res.end(readFileSync(file));
}

export function start({ video = "", modern = "" } = {}) {
  MODERN = modern === "xhr" || modern === "manifest" ? modern : "";
  const servers = [];
  const hasVideo = !!(video && existsSync(video));
  servers.push(createServer((req, res) => {
    const u = new URL(req.url, `http://localhost:${PORTS.netflix}`);
    const html = (body) => { res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" }); res.end(body); };
    if (u.pathname === "/" || u.pathname === "/browse") { res.writeHead(302, { Location: "/browse/original-audio" }); res.end(); return; }
    let m = /^\/browse\/original-audio(?:\/(\w+))?$/.exec(u.pathname);
    if (m) return html(browse(m[1] || ""));
    m = /^\/watch\/(\d+)$/.exec(u.pathname);
    if (m) return html(watch(m[1], hasVideo));
    if (u.pathname === "/media/sample.webm" && hasVideo) return sendFile(req, res, video);
    if (u.pathname === "/nq/website/memberapi/release/metadata") {
      res.writeHead(u.searchParams.get("movieid") === TITLE ? 200 : 404, { "Content-Type": "application/json" });
      res.end(JSON.stringify(u.searchParams.get("movieid") === TITLE ? METADATA : {}));
      return;
    }
    res.writeHead(404); res.end("not here");
  }).listen(PORTS.netflix, "127.0.0.1"));
  servers.push(createServer((req, res) => {
    const u = new URL(req.url, `http://127.0.0.1:${PORTS.subs}`);
    const body = !down.subtitles && { full: FULL, forced: FORCED, english: ENGLISH }[u.searchParams.get("o")];
    res.writeHead(body ? 200 : 404, { "Content-Type": MODERN ? "application/octet-stream" : "text/xml; charset=utf-8", "Access-Control-Allow-Origin": "*", "Cache-Control": "no-store" });
    res.end(body || "");
  }).listen(PORTS.subs, "127.0.0.1"));
  servers.push(createServer((req, res) => {
    const u = new URL(req.url, `http://127.0.0.1:${PORTS.docs}`);
    let file = normalize(join(root, "docs", decodeURIComponent(u.pathname)));
    if (!file.startsWith(join(root, "docs"))) { res.writeHead(403); res.end(); return; }
    if (existsSync(file) && statSync(file).isDirectory()) file = join(file, "index.html");
    if (!existsSync(file)) { res.writeHead(404); res.end("not here"); return; }
    sendFile(req, res, file);
  }).listen(PORTS.docs, "127.0.0.1"));
  return { close: () => servers.forEach((s) => s.close()) };
}

if (process.argv[1] && fileURLToPath(import.meta.url) === normalize(process.argv[1])) {
  const i = process.argv.indexOf("--video");
  start({ video: i > 0 ? process.argv[i + 1] : "" });
  console.log(`Fake Netflix on http://localhost:${PORTS.netflix}, subtitles on :${PORTS.subs}, the web app on http://127.0.0.1:${PORTS.docs}/app/`);
}
