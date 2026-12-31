// Tamkeen web app: keep a copy of the app's own files so it opens offline. Build __BUILD__
// (This file is the service worker's source: webapp/build-web.mjs copies it to docs/app/sw.js with the build's own
// name in the placeholder above, so each build is a new service worker. tests/js/websw.test.mjs runs it.)
const CACHE = "tamkeen-__BUILD__";
// The pictures (the game's art, the app's icons) and fonts: a copy is kept across builds, so a picture shows even
// when the network fails to bring it (the owner, desktop Chrome on learntamkeen.com, 2026-11-25: creatures, egg and
// element icons blank on the Creatures screen). Still asked of the network first, so new art shows at once.
const KEEP_ART = "tamkeen-keep-art";
const ART_WAIT_MS = 4000; // a picture the network hasn't brought by then comes from the kept copy, if there is one
const RETRY_GAP_MS = 500; // a request that failed outright is sent once more after this long (on a new connection)
const SCOPE = new URL("./", location).pathname;
const isArt = (url) => /^(game-art|icons|fonts)\//.test(url.pathname.slice(SCOPE.length));
// This build's pictures and fonts, each with a fingerprint of its bytes (webapp/artlist.mjs; build-web.mjs writes it in
// in place of the placeholder below). A kept copy with this build's fingerprint is this build's very picture: it is shown at once, with no
// wait for the network (the owner, 2026-11-30: the game's places "sometimes load in very slowly"; every picture used to
// wait on the network first, up to ART_WAIT_MS, even with a copy kept). A copy is kept with its fingerprint only when
// its bytes match, so a stale copy from a cache on the way is never taken for the new one.
const ART = "__ART__";
const ART_MARK = "x-tamkeen-art"; // (the header the fingerprint is kept in, on the kept copy)
const KEEP_AT_ONCE = 4; // pictures fetched at a time when the page asks for all of them to be kept ("keep-art")
// The pictures of fights and Adventure are four fifths of them all (18 of 22 MB, 2026-12-31). On Wi-Fi they are kept ahead like
// the rest, after it. On mobile data, or where the browser doesn't say (iPhones), they are fetched when a fight or an area
// shows them (the fetch below keeps each), and LATER_A_DAY of the others are added each day, so that in the end all of it
// still works offline. Who asked the browser to save data gets only what is shown.
const LATER = ["battle", "adventure", "boss"]; // (in this order)
const LATER_A_DAY = 3e6; // bytes
const laterRank = (rel) => LATER.indexOf((/^game-art[/](\w+)[/]/.exec(rel) || [])[1]);
/** How freely art may be fetched ahead now: "all", "some" (LATER_A_DAY) or "none". Asked before each picture: Wi-Fi comes and goes. */
function ahead() {
  const c = self.navigator && self.navigator.connection;
  if (!c) return "some";
  if (c.saveData) return "none";
  return (c.type && !/^(wifi|ethernet)$/.test(c.type)) || /(2|3)g$/.test(String(c.effectiveType || "")) ? "some" : "all";
}
const listed = (url) => (ART && typeof ART === "object" ? ART[url.pathname.slice(SCOPE.length)] || "" : "");
// The page's own code, styles and words (js/, css/, i18n/), each with its fingerprint too (the list below, artlist.mjs
// codeList). Checking each with the server on every visit (below, "no-cache") was right for freshness but slow: about
// 240 files, one round trip each, every time the app opens (the performance pass, 2026-12-04: a return visit on a slow
// phone network took 6.5 s to show the game, 2.7 s of it work and the rest waiting on those checks; the owner: "almost
// all of my users only use the web app"). A kept copy whose bytes are this build's is this build's very file: it is
// served at once; any other file (changed, not kept yet, or asked past the copies, as the update check does) is still
// checked with the server. Copies are kept across builds, so a release only fetches what it changed.
const CODE = "__CODE__";
const KEEP_CODE = "tamkeen-keep-code";
const isCode = (url) => /^(js|css|i18n)[/]/.test(url.pathname.slice(SCOPE.length));
const coded = (url) => (CODE && typeof CODE === "object" ? CODE[url.pathname.slice(SCOPE.length)] || "" : "");
// The code files the page loads on its first visit anyway (app.js, its start files and each page's: the preload plan,
// build-web.mjs / modgraph.mjs), which keepAllCode below keeps, from the browser's own copy.
const WARM = "__WARM__";
/** The first 12 hex digits of the SHA-1 of a response's bytes (artlist.mjs fingerprint). */
async function fingerprint(res) {
  const hash = await crypto.subtle.digest("SHA-1", await res.clone().arrayBuffer());
  return [...new Uint8Array(hash)].map((b) => b.toString(16).padStart(2, "0")).join("").slice(0, 12);
}
// The server's headers about how its bytes were sent (GitHub Pages sends the code packed: "Content-Encoding: gzip",
// and "Content-Length" the packed size). A copy made here holds the bytes already unpacked, so those headers would be
// wrong on it: one browser may ignore them, another may cut the file at that length or try to unpack it again (the
// main chat, 2026-12-05: the owner's phone, v0.88.1, "error loading dynamically imported module: …/pageview.js", a
// file the server sends as 3,895 packed bytes for 9,644 bytes of code). They are left off every copy made here.
const SENT_AS = ["content-encoding", "content-length", "transfer-encoding"];
/** The headers of `res` for a copy made here: its fingerprint added, how it was sent left off. */
function copyHeaders(res, want) {
  const headers = new Headers(res.headers);
  for (const h of SENT_AS) headers.delete(h);
  headers.set(ART_MARK, want);
  return headers;
}
/** Keep picture `res` (from the network) by its address `key`, with its fingerprint when it is this build's. */
async function keepArt(key, res, want, store = KEEP_ART) {
  let kept = res.clone();
  const same = want && (await fingerprint(res)) === want;
  if (store !== KEEP_ART && !same) return; // (code is kept only as this build's: a copy of anything else is no use)
  if (same) kept = new Response(await res.clone().arrayBuffer(), { status: res.status, statusText: res.statusText, headers: copyHeaders(res, want) });
  await (await caches.open(store)).put(key, kept);
}
/** The kept copy of picture `key` when it is this build's (fingerprint `want`), else null. A copy an older build kept
 * with the server's SENT_AS headers on it is kept again without them, from its own bytes (no download). */
async function keptArt(key, want, store = KEEP_ART) {
  if (!want) return null;
  const cache = await caches.open(store);
  const kept = await cache.match(key);
  if (!kept || kept.headers.get(ART_MARK) !== want) return null;
  if (!SENT_AS.some((h) => kept.headers.has(h))) return kept;
  const clean = new Response(await kept.arrayBuffer(), { status: kept.status, statusText: kept.statusText, headers: copyHeaders(kept, want) });
  await cache.put(key, clean.clone());
  return clean;
}
/** Fetch each [rel, fingerprint] of `todo` a few at a time and keep it in `store`; how many couldn't be kept. `may()`: false
 * stops it there; `got(bytes)`: told of each picture that came. */
async function fetchAndKeep(todo, store, may = () => true, got = async () => {}) {
  const base = location.origin + SCOPE;
  let missed = 0;
  const one = async () => {
    for (let job = todo.shift(); job; job = todo.shift()) {
      if (!may()) { missed += todo.length + 1; todo.length = 0; return; }
      try {
        const res = await network(new Request(base + job[0]));
        if (!res.ok) { missed++; continue; }
        await got(Number(res.headers.get("content-length")) || (await res.clone().arrayBuffer()).byteLength);
        await keepArt(base + job[0], res, job[1], store);
        if (store !== KEEP_ART && !(await keptArt(base + job[0], job[1], store))) missed++; // (not this build's bytes yet)
      } catch { missed++; /* next time */ }
    }
  };
  await Promise.all(Array.from({ length: KEEP_AT_ONCE }, one));
  return missed;
}
/** The page's code files (WARM) kept, as the pictures below. A file the page loaded before this worker took charge (the
 * first visit), or that the browser served from its own memory without asking the worker (Chrome does so for files
 * named in "modulepreload" links when the tab opens the app again: the page's start files, build-web.mjs), would
 * otherwise wait for the next visit to be kept, and that visit would check each one with the server (the performance
 * pass, 2026-12-05: a return visit on a phone took 6 s instead of 1.2). They come from the browser's own copy, fetched
 * minutes before; the rest of the code (dictionaries, the other languages' words, reading pictures' text) is kept only
 * when the page asks for it, so nothing is downloaded that the learner doesn't use. */
async function keepAllCode() {
  if (!CODE || typeof CODE !== "object" || !Array.isArray(WARM)) return;
  const base = location.origin + SCOPE;
  const done = base + "__all-code-kept__";
  try { if (await (await caches.open(CACHE)).match(done)) return; } catch { /* look */ }
  const cache = await caches.open(KEEP_CODE);
  const todo = [];
  for (const rel of WARM) {
    const want = CODE[rel];
    if (!want) continue;
    const kept = await cache.match(base + rel);
    if (!kept || kept.headers.get(ART_MARK) !== want) todo.push([rel, want]);
  }
  if (!(await fetchAndKeep(todo, KEEP_CODE))) await (await caches.open(CACHE)).put(done, new Response("1"));
}
/** Every picture of this build kept (the page asks once the game is showing: web/js/game/habitat.js): those not kept
 * yet, or changed, fetched a few at a time, those of fights and Adventure last and as freely as ahead() says; copies of
 * pictures this build no longer has let go. */
async function keepAllArt() {
  if (!ART || typeof ART !== "object") return;
  const cache = await caches.open(KEEP_ART);
  const base = location.origin + SCOPE;
  // (asked each time the game shows: once this build's pictures are all kept, it is noted in this build's own cache, so
  // the ~1,500 look-ups aren't made again on the worker's one thread while the page's files wait on it)
  const done = base + "__all-art-kept__";
  const first = base + "__first-art-kept__"; // (all but the fights' and Adventure's)
  const today = new Date().toISOString().slice(0, 10), dayKey = base + "__later-art-today__";
  let spent = 0, firstKept = false;
  try {
    const mine = await caches.open(CACHE);
    if (await mine.match(done)) return;
    firstKept = !!(await mine.match(first));
    const day = await cache.match(dayKey), was = day ? await day.json() : null;
    if (was && was.day === today) spent = was.bytes;
  } catch { /* look */ }
  const may = () => { const how = ahead(); return how === "all" || (how === "some" && spent < LATER_A_DAY); };
  if (firstKept && !may()) return; // (nothing to do today: the look-ups below aren't made for it)
  for (const req of await cache.keys()) {
    const rel = new URL(req.url).pathname.slice(SCOPE.length);
    if (/^(game-art|icons|fonts)\//.test(rel) && !ART[rel]) await cache.delete(req);
  }
  const todo = [];
  for (const [rel, want] of Object.entries(ART)) {
    const kept = await cache.match(base + rel);
    if (!kept || kept.headers.get(ART_MARK) !== want) todo.push([rel, want]);
  }
  const mark = async (key) => (await caches.open(CACHE)).put(key, new Response("1"));
  const now = todo.filter(([rel]) => laterRank(rel) < 0), later = todo.filter(([rel]) => laterRank(rel) >= 0).sort((a, b) => laterRank(a[0]) - laterRank(b[0]));
  const missed = await fetchAndKeep(now, KEEP_ART);
  if (!missed) await mark(first);
  const left = await fetchAndKeep(later, KEEP_ART, may, async (bytes) => {
    if (ahead() === "all") return; // (only what came over mobile data counts)
    spent += bytes;
    await cache.put(dayKey, new Response(JSON.stringify({ day: today, bytes: spent })));
  });
  if (!missed && !left) await mark(done);
}
let keeping = null;
self.addEventListener("message", (e) => {
  if (!e.data || e.data.tamkeen !== "keep-art") return;
  // (the code first: it is what the next opening waits on)
  if (!keeping) keeping = keepAllCode().catch(() => {}).then(keepAllArt).catch(() => {}).finally(() => { keeping = null; });
  if (e.waitUntil) e.waitUntil(keeping);
});
self.addEventListener("install", () => self.skipWaiting());
// (a cache named "tamkeen-keep-…" isn't this build's files but kept across builds: the pictures above, and what the
// learner downloaded, the courses' audio packs, web/js/coursepacks.js)
self.addEventListener("activate", (e) => e.waitUntil((async () => {
  for (const key of await caches.keys()) if (key !== CACHE && !key.startsWith("tamkeen-keep-")) await caches.delete(key);
  await self.clients.claim();
  // (kept code this build no longer has, or has changed, let go)
  if (CODE && typeof CODE === "object") {
    const kept = await caches.open(KEEP_CODE);
    for (const req of await kept.keys()) {
      const rel = new URL(req.url).pathname.slice(SCOPE.length);
      const res = await kept.match(req);
      if (!res || res.headers.get(ART_MARK) !== CODE[rel]) await kept.delete(req);
    }
  } else await caches.delete(KEEP_CODE); // (no list of this build's code: no copies of it served, so none kept)
})()));
// A chat notification tapped (web/js/chatnotify.js via mobile/src/js/app.js): open that chat in the
// app's window, or a new one.
self.addEventListener("notificationclick", (e) => {
  e.notification.close();
  const hash = (e.notification.data && e.notification.data.hash) || "#/";
  e.waitUntil((async () => {
    const wins = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
    const win = wins.find((w) => new URL(w.url).pathname.startsWith(new URL("./", location).pathname));
    if (win) { await win.focus(); win.postMessage({ tamkeen: "open", hash }); return; }
    await self.clients.openWindow(new URL("./" + hash, location).href);
  })());
});
// The learner's own audio and video files in their Google Drive (mobile/src/js/app.js videoUrl): an <audio> can't
// send the Google sign-in, so "./_drive/<file id>" is fetched from Drive here with it, a piece at a time (the
// player's Range), as the phones' DriveMediaWebViewClient does. The sign-in comes from the page ("drive-token").
let driveToken = "";
async function askDriveToken(clientId, fresh) {
  const own = clientId ? await self.clients.get(clientId) : null;
  const wins = own ? [own] : await self.clients.matchAll({ type: "window" });
  for (const win of wins) {
    const token = await new Promise((resolve) => {
      const ch = new MessageChannel();
      const timer = setTimeout(() => resolve(""), 10000);
      ch.port1.onmessage = (m) => { clearTimeout(timer); resolve((m.data && m.data.token) || ""); };
      win.postMessage({ tamkeen: "drive-token", fresh: !!fresh }, [ch.port2]);
    });
    if (token) return token;
  }
  return "";
}
async function fromDrive(e, id) {
  const range = e.request.headers.get("Range");
  const ask = (token) => fetch("https://www.googleapis.com/drive/v3/files/" + encodeURIComponent(id) + "?alt=media",
    { headers: Object.assign({ Authorization: "Bearer " + token }, range ? { Range: range } : {}) });
  if (!driveToken) driveToken = await askDriveToken(e.clientId, false);
  if (!driveToken) return new Response("Not signed in to Google.", { status: 401 });
  let res = await ask(driveToken);
  if (res.status === 401) { // its hour is up: the page's newer one, if it has one
    driveToken = await askDriveToken(e.clientId, false);
    if (driveToken) res = await ask(driveToken);
  }
  return res;
}
/** The network's answer; a request that failed outright (a dropped or stale connection) is sent once more. */
async function network(request) {
  try { return await fetch(request); } catch {
    await new Promise((r) => setTimeout(r, RETRY_GAP_MS));
    return fetch(request);
  }
}
/** The page's own files (its code, styles, dictionaries) are checked with the server each time ("no-cache": a short
 * "not changed" when they aren't), never taken unasked from the browser's copy, which GitHub Pages lets it keep for 10
 * minutes: a new build's files all arrive together, never half old, half new (the main chat, 2026-12-01: the owner's
 * phone kept running an old version). A request that already says how to use the browser's copy (the update check's
 * "no-store", web/js/webupdate.js) goes as it is, and so does opening the page itself. */
const revalidate = (req) => (req.mode === "navigate" || req.cache !== "default" ? req : new Request(req, { cache: "no-cache" }));
self.addEventListener("fetch", (e) => {
  const url = new URL(e.request.url);
  const drive = url.origin === location.origin && /\/_drive\/([\w-]+)$/.exec(url.pathname);
  if (drive && e.request.method === "GET") { e.respondWith(fromDrive(e, drive[1])); return; }
  if (e.request.method !== "GET" || url.origin !== location.origin || !url.pathname.startsWith(SCOPE)) return;
  const art = isArt(url);
  const shared = url.searchParams.has("share_url") || url.searchParams.has("share_text"); // not each shared page's address
  e.respondWith((async () => {
    // (code: only a request that takes the copies as they come; the update check's "no-store" goes to the network)
    const code = !art && isCode(url) && e.request.cache === "default" ? coded(url) : "";
    const want = art ? listed(url) : code;
    if (want) { // this build's picture or code, kept: no network
      try { const kept = await keptArt(url.origin + url.pathname, want, art ? KEEP_ART : KEEP_CODE); if (kept) return kept; } catch { /* no cache: the network */ }
    }
    const fresh = network(art ? e.request : revalidate(e.request)).then(async (res) => {
      if (res.ok && !shared) {
        // (a picture is kept by its address without the page's "?retry=…", so one copy whatever was asked)
        try {
          if (art) await keepArt(url.origin + url.pathname, res, want);
          else {
            await (await caches.open(CACHE)).put(e.request, res.clone());
            if (code) await keepArt(url.origin + url.pathname, res, code, KEEP_CODE);
          }
        } catch { /* full: still shown */ }
      }
      return res;
    });
    const saved = () => caches.match(e.request, { ignoreSearch: true });
    if (art) {
      fresh.catch(() => {}); // (answered from the copy below, its failure is no one's business)
      const first = await Promise.race([fresh.catch(() => null), new Promise((r) => setTimeout(r, ART_WAIT_MS, "slow"))]);
      if (first && first !== "slow") return first; // (a 404 too: a missing picture is missing)
      const kept = await saved();
      if (kept) return kept;
      return fresh; // no copy yet: wait for the network after all
    }
    try {
      return await fresh;
    } catch (err) {
      const kept = await saved();
      if (kept) return kept;
      throw err;
    }
  })());
});
