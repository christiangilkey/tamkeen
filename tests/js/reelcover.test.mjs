// Run with: node --test tests/js/
// Covers for saved reels (web/js/reelcover.js; the owner, 2026-12-11: "lets add that"). A saved reel used to have no
// picture (image: null), so the Library showed a grey box. Now each one gets a small copy of the still Instagram's
// embed page shows, kept on the reel and synced with it: new reels and old ones alike, a few at a time, quietly.
import { test, beforeEach } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const store = new Map();
globalThis.localStorage = { getItem: (k) => (store.has(k) ? store.get(k) : null), setItem: (k, v) => store.set(k, String(v)) };
const { COVER_MAX, coverSize, dueAgain, fillReelCovers, isCover } = await import("../../web/js/reelcover.js");
const read = (p) => readFileSync(new URL(`../../${p}`, import.meta.url), "utf8");

const JPEG = "data:image/jpeg;base64," + "A".repeat(4000);
const DAY = 86400000;

beforeEach(() => store.clear());

test("a cover is a small JPEG kept as a data: address, and nothing else", () => {
  assert.ok(isCover(JPEG));
  assert.ok(!isCover("data:image/jpeg;base64," + "A".repeat(COVER_MAX)), "too big for syncing hundreds of them");
  assert.ok(!isCover("data:image/png;base64,AAAA"));
  assert.ok(!isCover("https://scontent.cdninstagram.com/v/t51/pic.jpg"), "an address stops working: the picture itself is kept");
  assert.ok(!isCover('data:image/jpeg;base64,AA"><script>'));
  assert.ok(!isCover(null));
});

test("a picture is shrunk to about twice the size the Library shows it at, keeping its shape, never made bigger", () => {
  assert.deepEqual(coverSize(1080, 1920), [135, 240], "a reel's 9:16 still");
  assert.deepEqual(coverSize(1920, 1080), [240, 135]);
  assert.deepEqual(coverSize(640, 640), [135, 135]);
  assert.deepEqual(coverSize(100, 120), [100, 120]);
  assert.deepEqual(coverSize(0, 10), [0, 0]);
});

/** A pretend backend: reels without covers, what Instagram has for each, and what was kept. */
function backend(reels, sources) {
  const kept = {};
  const asked = [];
  const api = async (path, opts = {}) => {
    asked.push(path);
    if (path === "/reels/covers/missing") return reels.filter((r) => !kept[r.id]);
    const src = /^\/reels\/cover-source\/(.+)$/.exec(path);
    if (src) {
      const s = sources[decodeURIComponent(src[1])];
      if (s instanceof Error) throw s;
      return { src: s || "" };
    }
    const put = /^\/reels\/(.+)\/cover$/.exec(path);
    if (put && opts.method === "PUT") { kept[decodeURIComponent(put[1])] = opts.body.image; return { ok: true }; }
    throw new Error("unexpected " + path);
  };
  return { api, kept, asked };
}
const shrink = async (src) => (src === "data:image/jpeg;base64,BIG" ? JPEG : "");

test("reels without a cover get one; one Instagram has no picture for is noted and left alone", async () => {
  const b = backend([{ id: "e1", code: "AAAAA1" }, { id: "e2", code: "GONE22" }], { AAAAA1: "data:image/jpeg;base64,BIG", GONE22: "" });
  let clock = 1_000 * DAY;
  assert.equal(await fillReelCovers(b.api, { shrink, now: () => clock }), 1);
  assert.equal(b.kept.e1, JPEG);
  assert.equal(b.kept.e2, undefined);
  // The next round soon after doesn't ask about it again ...
  b.asked.length = 0;
  assert.equal(await fillReelCovers(b.api, { shrink, now: () => clock + 60000 }), 0);
  assert.deepEqual(b.asked, ["/reels/covers/missing"]);
  // ... days later it is tried once more, and after that never again.
  clock += 4 * DAY;
  await fillReelCovers(b.api, { shrink, now: () => clock });
  assert.ok(b.asked.includes("/reels/cover-source/GONE22"));
  b.asked.length = 0;
  clock += 30 * DAY;
  await fillReelCovers(b.api, { shrink, now: () => clock });
  assert.deepEqual(b.asked, ["/reels/covers/missing"], "not retried for ever");
});

test("a few at a time, and a round stops when Instagram can't be reached", async () => {
  const many = Array.from({ length: 10 }, (_, i) => ({ id: `e${i}`, code: `CODE${i}x` }));
  const ok = backend(many, Object.fromEntries(many.map((r) => [r.code, "data:image/jpeg;base64,BIG"])));
  assert.equal(await fillReelCovers(ok.api, { shrink }), 6, "six in one round");
  assert.equal(await fillReelCovers(ok.api, { shrink }), 4, "the rest in the next");

  store.clear();
  const off = backend(many, Object.fromEntries(many.map((r) => [r.code, new Error("Couldn't reach Instagram.")])));
  await fillReelCovers(off.api, { shrink });
  assert.equal(off.asked.filter((p) => p.startsWith("/reels/cover-source/")).length, 2, "two failures to connect end the round");
});

test("a failed reel is due again only once, days later", () => {
  const now = 100 * DAY;
  assert.ok(dueAgain(undefined, now));
  assert.ok(!dueAgain([1, now - DAY], now));
  assert.ok(dueAgain([1, now - 3 * DAY], now));
  assert.ok(!dueAgain([2, 0], now));
});

test("every version serves the three calls, and keeps only a real cover", () => {
  const PHONE = read("mobile/src/js/backend.js");
  const DESK = read("app/api/reels.py");
  for (const path of ["covers\\/missing", "cover-source", "\\/cover$"]) assert.ok(PHONE.includes(path), `phone and web app: ${path}`);
  assert.ok(PHONE.includes('if (!isCover(body.image)) throw new ApiError'));
  assert.ok(PHONE.includes("ep.updated_at = now();"), "a new cover reaches the other devices");
  for (const path of ['"/covers/missing"', '"/cover-source/{code}"', '"/{ep_id}/cover"']) assert.ok(DESK.includes(path), `computer: ${path}`);
  // Both apps start the rounds.
  for (const f of ["web/js/app.js", "mobile/src/js/app.js"]) assert.ok(read(f).includes("startReelCovers(api);"), f);
});

test("a cover isn't lost: saving a reel again keeps it, and a newer record without one doesn't wipe it", () => {
  const SAVE = read("mobile/src/js/reels-phone.js");
  assert.ok(!/const fields = \{[^}]*image: null/.test(SAVE), "saving again leaves the cover alone");
  assert.ok(read("mobile/src/js/sync.js").includes("image: r.image || l.image || null"));
  assert.ok(read("app/sync/engine.py").includes("image=COALESCE(NULLIF(?, ''), image)"));
});

test("the web app's reel player shows the kept cover while Instagram is asked", () => {
  const SURFACE = read("mobile/src/js/web-reels.js");
  const PAGE = read("web/js/pages/reels.js");
  assert.ok(SURFACE.includes("async open({ url, el, poster = \"\" })"));
  assert.ok(SURFACE.includes("load: (url, poster = \"\") => start(url, 0, poster),"));
  assert.ok(SURFACE.includes("video.poster = cover || info.thumb || \"\";"));
  assert.ok(PAGE.includes("poster: ep.image || \"\""));
  assert.ok(PAGE.includes("surface.load(reelAddress(ep), ep.image || \"\")"));
});
