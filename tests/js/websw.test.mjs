// The web app's service worker (webapp/sw.js, copied into docs/app by webapp/build-web.mjs), run with a stand-in
// network and browser cache. The owner, desktop Chrome on learntamkeen.com (2026-11-25): the Creatures screen's
// element icons, egg and two creatures stayed blank, while pictures loaded before showed. Pictures now keep a copy
// across builds, and a request that failed outright is sent once more.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";
import { createHash } from "node:crypto";
import { fileURLToPath } from "node:url";

const SOURCE = readFileSync(new URL("../../webapp/sw.js", import.meta.url), "utf8");
const ORIGIN = "https://learntamkeen.com";

test("the build script uses this file, and gives each build its own name", () => {
  const build = readFileSync(new URL("../../webapp/build-web.mjs", import.meta.url), "utf8");
  assert.match(build, /readFileSync\(join\(here, "sw\.js"\), "utf8"\)\.replaceAll\("__BUILD__", build\)/);
  assert.match(SOURCE, /const CACHE = "tamkeen-__BUILD__";/);
});

/** A service worker of build `name` on a stand-in browser: `net(url)` answers each request (a Response, or throws).
 * `art`: this build's list of pictures and their fingerprints (build-web.mjs writes it in for "__ART__"). */
function worker(name, { net, caches = new Map(), waitMs = 60, art = null, code: codeList = null, warm = null, net4 = { effectiveType: "4g", type: "wifi" } } = {}) {
  const handlers = {};
  const storage = {
    async open(key) { if (!caches.has(key)) caches.set(key, new Map()); const c = caches.get(key);
      const url = (req) => (typeof req === "string" ? req : req.url);
      return { put: async (req, res) => { c.set(url(req), res); }, match: async (req) => (c.has(url(req)) ? c.get(url(req)).clone() : undefined),
        keys: async () => [...c.keys()].map((u) => new Request(u)), delete: async (req) => c.delete(url(req)) }; },
    async keys() { return [...caches.keys()]; },
    async delete(key) { return caches.delete(key); },
    async match(req, { ignoreSearch } = {}) {
      const want = (u) => (ignoreSearch ? u.replace(/\?.*$/, "") : u);
      for (const c of caches.values()) for (const [k, v] of c) if (want(k) === want(req.url)) return v.clone();
      return undefined;
    },
  };
  const asked = [], modes = [];
  const context = {
    self: { navigator: net4 ? { connection: net4 } : {}, addEventListener: (type, fn) => { handlers[type] = fn; }, skipWaiting() {}, clients: { claim: async () => {} } },
    location: new URL(`${ORIGIN}/sw.js`),
    caches: storage,
    fetch: async (req) => { asked.push(req.url); modes.push(req.cache); return net(req.url); },
    URL, Response, Request, Headers, crypto: globalThis.crypto, setTimeout, clearTimeout, console, Promise,
  };
  const code = SOURCE.replaceAll("__BUILD__", name).replace('"__ART__"', () => (art ? JSON.stringify(art) : '"__ART__"')).replace('"__CODE__"', () => (codeList ? JSON.stringify(codeList) : '"__CODE__"')).replace('"__WARM__"', () => JSON.stringify(warm || Object.keys(codeList || {}))).replace(/const ART_WAIT_MS = \d+;/, `const ART_WAIT_MS = ${waitMs};`)
    .replace(/const RETRY_GAP_MS = \d+;/, "const RETRY_GAP_MS = 5;");
  vm.runInNewContext(code, context);
  const get = async (path, init) => {
    let answer = null;
    handlers.fetch({ request: new Request(ORIGIN + path, init), respondWith: (p) => { answer = p; } });
    return answer && answer.then((res) => res);
  };
  const activate = async () => { let w; handlers.activate({ waitUntil: (p) => { w = p; } }); await w; };
  const message = async (data) => { let w; handlers.message({ data, waitUntil: (p) => { w = p; } }); await w; };
  return { get, activate, message, caches, asked, modes };
}
const png = () => new Response(new Uint8Array([137, 80, 78, 71]), { status: 200, headers: { "Content-Type": "image/png" } });
const offline = () => { throw new TypeError("Failed to fetch"); };
const settle = () => new Promise((r) => setTimeout(r, 20));

test("a picture brought by the network is kept, by its address without ?retry", async () => {
  const sw = worker("1", { net: png });
  const res = await sw.get("/game-art/icon/type_spark.png?retry=123");
  assert.equal(res.status, 200);
  await settle();
  assert.ok(sw.caches.get("tamkeen-keep-art").has(`${ORIGIN}/game-art/icon/type_spark.png`));
});

test("a new build keeps the pictures' copy (and drops the old build's files)", async () => {
  const caches = new Map([["tamkeen-old", new Map()], ["tamkeen-keep-art", new Map()], ["tamkeen-keep-course-packs", new Map()]]);
  await worker("2", { net: png, caches }).activate();
  assert.deepEqual([...caches.keys()].sort(), ["tamkeen-keep-art", "tamkeen-keep-course-packs"]);
});

test("with the network failing, a picture seen before still shows (its kept copy)", async () => {
  const caches = new Map();
  await worker("1", { net: png, caches }).get("/game-art/egg/spark.png");
  await settle();
  const sw = worker("2", { net: offline, caches }); // a later build, and the connection gone
  const res = await sw.get("/game-art/egg/spark.png?retry=9");
  assert.equal(res.status, 200, "from the kept copy");
  assert.equal(sw.asked.length, 2, "the network was asked twice first (once more on a new connection)");
});

test("with the network hanging, the kept copy answers instead of waiting", async () => {
  const caches = new Map();
  await worker("1", { net: png, caches }).get("/game-art/icon/badge.png");
  await settle();
  const sw = worker("1", { net: () => new Promise(() => {}), caches, waitMs: 30 });
  const res = await Promise.race([sw.get("/game-art/icon/badge.png"), new Promise((r) => setTimeout(r, 1000, "hung"))]);
  assert.notEqual(res, "hung");
  assert.equal(res.status, 200);
});

test("a request that failed once is sent again, so a dropped connection doesn't leave a gap", async () => {
  let n = 0;
  const sw = worker("1", { net: () => (n++ ? png() : offline()) });
  const res = await sw.get("/game-art/creature/beast/dragon_whelp/idle.png");
  assert.equal(res.status, 200);
  assert.equal(n, 2);
});

test("a missing picture stays missing (the server's 404 is passed on)", async () => {
  const sw = worker("1", { net: () => new Response("Not found", { status: 404 }) });
  assert.equal((await sw.get("/game-art/icon/nothing.png")).status, 404);
  await settle();
  assert.ok(!(sw.caches.get("tamkeen-keep-art") || new Map()).size, "and nothing is kept for it");
});

test("the app's own files: from the network, else this build's copy; not kept as pictures", async () => {
  const caches = new Map();
  const sw = worker("1", { net: () => new Response("export {}", { status: 200 }), caches });
  await sw.get("/js/app.js");
  await settle();
  assert.ok(caches.get("tamkeen-1").has(`${ORIGIN}/js/app.js`));
  assert.ok(!caches.has("tamkeen-keep-art"));
  const down = worker("1", { net: offline, caches });
  assert.equal((await down.get("/js/app.js")).status, 200, "offline: this build's copy");
  await assert.rejects(down.get("/js/never-seen.js"), "offline, never seen: the browser's own error");
});

// ---------- this build's pictures, from the kept copy at once (the owner, 2026-11-30: places loading in slowly) ----------
const PNG = new Uint8Array([137, 80, 78, 71]);
const PRINT = createHash("sha1").update(PNG).digest("hex").slice(0, 12); // (webapp/artlist.mjs fingerprint)

test("the build lists every picture with the fingerprint the service worker works out", async () => {
  const { artList, fingerprint } = await import("../../webapp/artlist.mjs");
  assert.equal(fingerprint(PNG), PRINT);
  const list = artList(fileURLToPath(new URL("../../web/", import.meta.url)));
  assert.ok(Object.keys(list).length > 1000, "the game's art");
  assert.match(list["game-art/fish/dock.png"], /^[0-9a-f]{12}$/);
  assert.ok(Object.keys(list).every((k) => /^(game-art|icons|fonts)\//.test(k)));
  assert.equal(SOURCE.split('"__ART__"').length, 2, "the placeholder once only (the build replaces the first)");
  assert.ok(readFileSync(new URL("../../webapp/build-web.mjs", import.meta.url), "utf8").includes(`.replace('"__ART__"', () => JSON.stringify(artList(out)))`));
});

test("this build's picture, kept: shown from the copy with no network at all", async () => {
  const caches = new Map();
  const art = { "game-art/fish/dock.png": PRINT };
  await worker("1", { net: png, caches, art }).get("/game-art/fish/dock.png");
  await settle();
  const sw = worker("1", { net: () => new Promise(() => {}), caches, art, waitMs: 5000 }); // (a network that never answers)
  const res = await Promise.race([sw.get("/game-art/fish/dock.png?retry=4"), new Promise((r) => setTimeout(r, 1000, "waited"))]);
  assert.notEqual(res, "waited");
  assert.deepEqual(new Uint8Array(await res.arrayBuffer()), PNG);
  assert.equal(sw.asked.length, 0, "the network wasn't asked");
});

test("a picture changed in this build: the old copy isn't used, the new one is fetched and kept", async () => {
  const caches = new Map();
  await worker("1", { net: png, caches, art: { "game-art/fish/dock.png": "000000000000" } }).get("/game-art/fish/dock.png");
  await settle();
  const sw = worker("2", { net: png, caches, art: { "game-art/fish/dock.png": PRINT } });
  await sw.get("/game-art/fish/dock.png");
  assert.equal(sw.asked.length, 1, "asked of the network: the copy kept was the old picture");
  await settle();
  const again = worker("2", { net: offline, caches, art: { "game-art/fish/dock.png": PRINT } });
  assert.equal((await again.get("/game-art/fish/dock.png")).status, 200);
  assert.equal(again.asked.length, 0, "now kept as this build's");
});

test("a copy whose bytes aren't this build's (a stale cache on the way) is never taken for it", async () => {
  const caches = new Map();
  const art = { "game-art/fish/dock.png": "ffffffffffff" };
  const sw = worker("1", { net: png, caches, art });
  await sw.get("/game-art/fish/dock.png");
  await settle();
  const next = worker("1", { net: png, caches, art });
  await next.get("/game-art/fish/dock.png");
  assert.equal(next.asked.length, 1, "still asked of the network");
});

test("keep-art: every picture of the build is kept (a few at a time), and ones it no longer has are let go", async () => {
  const caches = new Map([["tamkeen-keep-art", new Map([[`${ORIGIN}/game-art/old/gone.png`, png()], [`${ORIGIN}/game-art/a.png`, png()]])]]);
  const art = { "game-art/a.png": PRINT, "game-art/b.png": PRINT, "icons/c.png": PRINT };
  const sw = worker("1", { net: png, caches, art });
  await sw.message({ tamkeen: "keep-art" });
  const kept = caches.get("tamkeen-keep-art");
  assert.deepEqual([...kept.keys()].sort(), ["a", "b"].map((n) => `${ORIGIN}/game-art/${n}.png`).concat(`${ORIGIN}/icons/c.png`).sort());
  for (const res of kept.values()) assert.equal(res.headers.get("x-tamkeen-art"), PRINT);
  const off = worker("1", { net: offline, caches, art });
  assert.equal((await off.get("/game-art/b.png")).status, 200);
  assert.equal(off.asked.length, 0);
});

// The main chat, 2026-12-01: the owner's phone kept running an old version of the web app. GitHub Pages lets the browser
// keep each file 10 minutes, so the page's own code is checked with the server each time (web/js/webupdate.js asks for
// js/version.js past every copy).
test("the page's own files are checked with the server, not taken from the browser's copy", async () => {
  const js = () => new Response("export const APP_VERSION = \"0.86.0\";", { status: 200, headers: { "Content-Type": "text/javascript" } });
  const sw = worker("1", { net: js });
  await sw.get("/js/app.js");
  assert.equal(sw.modes.at(-1), "no-cache", "code: revalidated");
  await sw.get("/js/version.js", { cache: "no-store" });
  assert.equal(sw.modes.at(-1), "no-store", "the update check's own request goes as it is");
  const art = worker("2", { net: png });
  await art.get("/game-art/egg/spark.png");
  assert.equal(art.modes.at(-1), "default", "pictures as before");
});

// ---------- the performance pass, 2026-12-04: the page's own code from a copy that is this build's ----------
// (a return visit on a slow phone network waited about 4 s on checking some 240 files with the server)
const JS = "export const x = 1;";
const JS_PRINT = createHash("sha1").update(JS).digest("hex").slice(0, 12);
const js = () => new Response(JS, { status: 200, headers: { "Content-Type": "text/javascript" } });

test("the build lists the code, styles and words with fingerprints too", async () => {
  const { codeList } = await import("../../webapp/artlist.mjs");
  const list = codeList(fileURLToPath(new URL("../../web/", import.meta.url)));
  assert.match(list["js/app.js"], /^[0-9a-f]{12}$/);
  assert.ok(Object.keys(list).every((k) => /^(js|css|i18n)\//.test(k)));
  assert.equal(SOURCE.split('"__CODE__"').length, 2);
  assert.ok(readFileSync(new URL("../../webapp/build-web.mjs", import.meta.url), "utf8").includes(`.replace('"__CODE__"', () => JSON.stringify(KEPT_CODE ? codeList(out) : ""))`));
});

test("this build's code, kept: served with no round trip; the first time it is checked with the server", async () => {
  const caches = new Map();
  const code = { "js/game/habitat.js": JS_PRINT };
  const first = worker("1", { net: js, caches, code });
  await first.get("/js/game/habitat.js");
  assert.equal(first.modes.at(-1), "no-cache", "not kept yet: checked with the server");
  await settle();
  assert.equal(caches.get("tamkeen-keep-code").get(`${ORIGIN}/js/game/habitat.js`).headers.get("x-tamkeen-art"), JS_PRINT);
  const next = worker("2", { net: () => new Promise(() => {}), caches, code }); // (a later build, the file unchanged)
  const res = await Promise.race([next.get("/js/game/habitat.js"), new Promise((r) => setTimeout(r, 1000, "waited"))]);
  assert.notEqual(res, "waited");
  assert.equal(await res.text(), JS);
  assert.equal(res.headers.get("Content-Type"), "text/javascript");
  assert.equal(next.asked.length, 0, "the network wasn't asked");
});

test("code changed in a build, or bytes that aren't this build's: checked with the server, never the old copy", async () => {
  const caches = new Map();
  await worker("1", { net: js, caches, code: { "js/app.js": JS_PRINT } }).get("/js/app.js");
  await settle();
  const changed = worker("2", { net: () => new Response("export const x = 2;", { status: 200 }), caches, code: { "js/app.js": "aaaaaaaaaaaa" } });
  assert.equal(await (await changed.get("/js/app.js")).text(), "export const x = 2;");
  assert.equal(changed.modes.at(-1), "no-cache");
  await settle();
  assert.equal(caches.get("tamkeen-keep-code").get(`${ORIGIN}/js/app.js`).headers.get("x-tamkeen-art"), JS_PRINT, "a stale answer isn't kept as this build's");
  await changed.activate();
  assert.ok(!caches.get("tamkeen-keep-code").has(`${ORIGIN}/js/app.js`), "a copy that is no build's of now is let go when the build takes over");
});

test("the update check's no-store still goes to the network past a kept copy", async () => {
  const caches = new Map();
  const code = { "js/version.js": JS_PRINT };
  await worker("1", { net: js, caches, code }).get("/js/version.js");
  await settle();
  const sw = worker("1", { net: js, caches, code });
  await sw.get("/js/version.js", { cache: "no-store" });
  assert.equal(sw.asked.length, 1);
  assert.equal(sw.modes.at(-1), "no-store");
});

test("keep-art: once every picture of the build is kept, a later ask doesn't look through them again", async () => {
  const caches = new Map();
  const art = { "game-art/a.png": PRINT, "game-art/b.png": PRINT };
  await worker("1", { net: png, caches, art }).message({ tamkeen: "keep-art" });
  let looked = 0;
  const keep = caches.get("tamkeen-keep-art");
  const get = keep.get.bind(keep);
  keep.get = (k) => { looked++; return get(k); };
  await worker("1", { net: png, caches, art }).message({ tamkeen: "keep-art" });
  assert.equal(looked, 0);
  await worker("2", { net: png, caches, art }).message({ tamkeen: "keep-art" }); // (a new build looks again)
  assert.ok(looked >= 2);
});

// The performance pass, 2026-12-05: the page's start files, asked for by "modulepreload" links in its head, can be
// served by the browser from its own memory without the worker seeing them, so they were never kept and the next visit
// checked each with the server (6 s instead of 1.2 on a phone). When the game shows, every code file is kept too.
test("keep-art also keeps the code the first visit loads; bytes that aren't this build's are tried again next time", async () => {
  const caches = new Map();
  const code = { "js/app.js": JS_PRINT, "js/core.js": JS_PRINT, "css/app.css": "bbbbbbbbbbbb", "i18n/es.json": JS_PRINT, "js/lexicon/big.js": JS_PRINT };
  const sw = worker("1", { net: js, caches, code, art: {}, warm: ["js/app.js", "js/core.js", "css/app.css", "js/not-in-build.js"] });
  await sw.message({ tamkeen: "keep-art" });
  const kept = caches.get("tamkeen-keep-code");
  assert.deepEqual([...kept.keys()].sort(), [`${ORIGIN}/js/app.js`, `${ORIGIN}/js/core.js`]);
  assert.ok(!kept.has(`${ORIGIN}/css/app.css`), "an answer that isn't this build's file isn't kept");
  assert.ok(!sw.asked.some((u) => /i18n|lexicon|not-in-build/.test(u)), "nothing the first visit doesn't load, and nothing the build lacks");
  const off = worker("1", { net: offline, caches, code });
  assert.equal(await (await off.get("/js/core.js")).text(), JS);
  assert.equal(off.asked.length, 0, "served from the copy");
  const again = worker("1", { net: js, caches, code, art: {}, warm: ["js/app.js", "js/core.js", "css/app.css"] });
  await again.message({ tamkeen: "keep-art" });
  assert.deepEqual(again.asked, [`${ORIGIN}/css/app.css`], "only the one not kept is asked for again");
  const done = worker("1", { net: js, caches, code: { "js/app.js": JS_PRINT }, art: {} });
  await done.message({ tamkeen: "keep-art" });
  await done.message({ tamkeen: "keep-art" });
  assert.equal(done.asked.length, 0, "all kept: nothing fetched, and noted so the list isn't looked through again");
});

// v0.88.2 (the main chat, 2026-12-05): the owner's phone, v0.88.1, "error loading dynamically imported module:
// …/js/components/pageview.js". GitHub Pages sends the code packed (Content-Encoding: gzip, Content-Length the packed
// size); the copies made here hold the unpacked bytes, so those headers are left off them, and an older build's copy
// that has them is kept again without them.
const packed = () => new Response(JS, { status: 200, headers: { "Content-Type": "text/javascript", "Content-Encoding": "gzip", "Content-Length": "7" } });
test("a copy made here never says how the server packed its bytes", async () => {
  const caches = new Map();
  const code = { "js/components/pageview.js": JS_PRINT };
  await worker("1", { net: packed, caches, code }).get("/js/components/pageview.js");
  await settle();
  const kept = caches.get("tamkeen-keep-code").get(`${ORIGIN}/js/components/pageview.js`);
  assert.equal(kept.headers.get("x-tamkeen-art"), JS_PRINT);
  assert.equal(kept.headers.get("content-encoding"), null);
  assert.equal(kept.headers.get("content-length"), null);
  assert.equal(kept.headers.get("content-type"), "text/javascript", "the rest kept");
  const art = worker("1", { net: () => new Response(new Uint8Array([1, 2]), { headers: { "Content-Type": "image/png", "Content-Encoding": "gzip" } }), caches,
    art: { "game-art/a.png": createHash("sha1").update(Buffer.from([1, 2])).digest("hex").slice(0, 12) } });
  await art.get("/game-art/a.png");
  await settle();
  assert.equal(caches.get("tamkeen-keep-art").get(`${ORIGIN}/game-art/a.png`).headers.get("content-encoding"), null, "pictures too");
});

test("a copy an older build kept with those headers is served and kept again without them, with no download", async () => {
  const old = new Response(JS, { headers: { "Content-Type": "text/javascript", "Content-Encoding": "gzip", "Content-Length": "7", "x-tamkeen-art": JS_PRINT } });
  const caches = new Map([["tamkeen-keep-code", new Map([[`${ORIGIN}/js/components/pageview.js`, old]])]]);
  const sw = worker("2", { net: offline, caches, code: { "js/components/pageview.js": JS_PRINT } });
  const res = await sw.get("/js/components/pageview.js");
  assert.equal(await res.text(), JS);
  assert.equal(res.headers.get("content-encoding"), null);
  assert.equal(res.headers.get("content-length"), null);
  assert.equal(sw.asked.length, 0);
  const now = caches.get("tamkeen-keep-code").get(`${ORIGIN}/js/components/pageview.js`);
  assert.equal(now.headers.get("content-encoding"), null, "kept again, clean");
  assert.equal(now.headers.get("x-tamkeen-art"), JS_PRINT);
  assert.equal(await now.clone().text(), JS);
});

test("the web build's two switches: smaller code off, kept code copies on (the owner's choice, 2026-12-06)", () => {
  const build = readFileSync(new URL("../../webapp/build-web.mjs", import.meta.url), "utf8");
  assert.match(build, /^const SMALLER_CODE = false;$/m, "minify stays off until the owner turns it back on");
  assert.match(build, /^const KEPT_CODE = true;$/m, "the service worker gets the code list, so it keeps and serves copies");
  assert.ok(build.includes("SMALLER_CODE ? minifyBuild(out, root)"), "minify follows its own switch");
});

test("with no list of the build's code, the kept code copies are let go, and code comes from the network", async () => {
  const caches = new Map([["tamkeen-keep-code", new Map([[`${ORIGIN}/js/app.js`, new Response(JS, { headers: { "x-tamkeen-art": JS_PRINT } })]])]]);
  const sw = worker("3", { net: js, caches });
  await sw.activate();
  assert.ok(!caches.has("tamkeen-keep-code"));
  await sw.get("/js/app.js");
  assert.equal(sw.asked.length, 1);
  await settle();
  assert.ok(!caches.has("tamkeen-keep-code"), "and none kept again");
});

// ---------- the big update's art, 2026-12-31: fights and Adventure are 18 of 22 MB, most players are on phones ----------
const BIG = () => { const art = { "game-art/icon/a.png": PRINT, "fonts/f.woff2": PRINT }; for (const d of ["boss", "adventure", "battle"]) for (let i = 0; i < 4; i++) art[`game-art/${d}/${i}.png`] = PRINT; return art; };
const heavy = () => new Response(new Uint8Array([137, 80, 78, 71]), { status: 200, headers: { "Content-Type": "image/png", "Content-Length": "1000000" } });
const pictures = (sw) => sw.asked.map((u) => u.replace(`${ORIGIN}/`, ""));

test("keep-art on Wi-Fi: everything, the fights' and Adventure's pictures last", async () => {
  const sw = worker("1", { net: heavy, art: BIG() });
  await sw.message({ tamkeen: "keep-art" });
  const got = pictures(sw); assert.equal(got.length, 14); assert.deepEqual(got.slice(0, 2).sort(), ["fonts/f.woff2", "game-art/icon/a.png"]);
  assert.deepEqual(got.slice(2).map((f) => f.split("/")[1]), ["battle", "adventure", "boss"].flatMap((d) => Array(4).fill(d)));
});
for (const [name, net4] of [["on mobile data", { type: "cellular", effectiveType: "4g" }], ["where the browser doesn't say (iPhones)", null]]) test(`keep-art ${name}: the first pictures at once, the others a little each day until all are kept`, async () => {
  const caches = new Map(), art = BIG(), make = (o = {}) => worker("1", { net: heavy, caches, art, net4, ...o }), sw = make();
  await sw.message({ tamkeen: "keep-art" });
  const one = pictures(sw); assert.ok(one.includes("game-art/icon/a.png") && one.includes("fonts/f.woff2")); assert.ok(one.length >= 5 && one.length <= 8, `${one.length}: about 3 MB of the others`);
  const again = make(); await again.message({ tamkeen: "keep-art" }); assert.equal(again.asked.length, 0, "no more today");
  await again.get("/game-art/boss/3.png"); await settle(); assert.equal(again.asked.length, 1, "what a fight shows comes at once");
  const off = make({ net: offline }); assert.equal((await off.get("/game-art/boss/3.png")).status, 200, "and is there offline from then on"); assert.equal(off.asked.length, 0);
  let days = 1; const day = `${ORIGIN}/__later-art-today__`, keep = caches.get("tamkeen-keep-art");
  for (; days < 9 && Object.keys(art).some((f) => !keep.has(`${ORIGIN}/${f}`)); days++) { keep.set(day, new Response(JSON.stringify({ day: "2026-01-01", bytes: 9e9 }))); await make().message({ tamkeen: "keep-art" }); }
  assert.ok(days > 1 && days < 6, `all of it within days: ${days}`);
});
test("keep-art when the browser saves data: only the first pictures; back on Wi-Fi: the rest", async () => {
  const caches = new Map(), art = BIG(), sw = worker("1", { net: heavy, caches, art, net4: { type: "cellular", saveData: true } });
  await sw.message({ tamkeen: "keep-art" }); assert.equal(sw.asked.length, 2);
  const home = worker("1", { net: heavy, caches, art }); await home.message({ tamkeen: "keep-art" }); assert.equal(home.asked.length, 12);
});
test("an update on mobile data keeps the old build's pictures working offline", async () => {
  const caches = new Map([["tamkeen-keep-art", new Map([[`${ORIGIN}/game-art/battle/0.png`, new Response("old", { status: 200, headers: { "x-tamkeen-art": "000000000000" } })]])]]);
  const sw = worker("2", { net: heavy, caches, art: { "game-art/battle/0.png": PRINT }, net4: { type: "cellular", saveData: true } }); await sw.message({ tamkeen: "keep-art" });
  const off = worker("2", { net: offline, caches, art: { "game-art/battle/0.png": PRINT } }); assert.equal(await (await off.get("/game-art/battle/0.png")).text(), "old");
});
