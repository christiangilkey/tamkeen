// How game pictures are fetched so a place opens whole (web/js/game/render.js artState, warmArt, artReady, artCache's
// `missed`; web/js/game/artahead.js). The owner, 2026-11-30: the game's art "sometimes load in very slowly, this is a
// problem everywhere it seems"; at Lantern Bay his creature stood on the water until the dock came. (sceneGate itself
// needs a canvas: the timings in the notes folder's art-loading/ check it in a real browser.)
import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync } from "node:fs";

const fileOf = (url) => String(url).replace(/^.*game-art\//, "").replace(/\?.*$/, "");
const missing = new Set();
const started = []; // files, in the order their downloads started
let running = 0, most = 0;
class FakeImage {
  set src(url) {
    const file = fileOf(url);
    started.push(file);
    running++;
    most = Math.max(most, running);
    setTimeout(() => {
      running--;
      if (missing.has(file)) this.onerror && this.onerror(); else this.onload && this.onload();
    }, 3);
  }
}
globalThis.Image = FakeImage;
globalThis.fetch = async () => ({ status: 404 }); // (asked only for a picture that failed: it is missing)
const kept = new Map();
globalThis.localStorage = { getItem: (k) => (kept.has(k) ? kept.get(k) : null), setItem: (k, v) => kept.set(k, String(v)) };

const render = await import("../../web/js/game/render.js");
render.RETRY_MS.splice(0, render.RETRY_MS.length, 2, 2, 2);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

test("a picture's state: never asked for, on its way, in, or given up on", async () => {
  assert.equal(render.artState("s/a.png"), "none");
  const p = render.loadImage("s/a.png");
  assert.equal(render.artState("s/a.png"), "loading");
  await p;
  assert.equal(render.artState("s/a.png"), "ready");
  missing.add("s/gone.png");
  assert.equal(await render.loadImage("s/gone.png"), null);
  assert.equal(render.artState("s/gone.png"), "missing");
});

test("pictures fetched ahead wait behind everything on screen, a few at a time", async () => {
  started.length = 0;
  most = 0;
  const ahead = Array.from({ length: 12 }, (_, i) => `ahead/${i}.png`);
  render.warmArt(ahead);
  const shown = Array.from({ length: 30 }, (_, i) => `shown/${i}.png`);
  await Promise.all(shown.map((f) => render.loadImage(f)));
  const firstAhead = started.findIndex((f) => f.startsWith("ahead/"));
  const lastShown = started.reduce((k, f, i) => (f.startsWith("shown/") ? i : k), -1);
  // (the first AHEAD_AT_ONCE may already have started before the scene asked: nothing else was waiting then)
  assert.ok(started.filter((f, i) => f.startsWith("ahead/") && i < lastShown).length <= render.AHEAD_AT_ONCE,
    `no more ahead before the screen's are all under way (${firstAhead}, ${lastShown})`);
  await Promise.all(ahead.map((f) => render.loadImage(f, true)));
  assert.ok(ahead.every((f) => render.artState(f) === "ready"), "and they all came");
  assert.ok(most <= render.AT_ONCE);
  for (const f of ahead) assert.ok(render.artStats.warm.has(f), "counted as fetched ahead");
});

test("a picture waiting in the ahead line that a scene now wants goes first", async () => {
  started.length = 0;
  const filler = Array.from({ length: 20 }, (_, i) => `busy/${i}.png`);
  const busy = filler.map((f) => render.loadImage(f)); // the screen keeps the main line full...
  render.warmArt(Array.from({ length: 20 }, (_, i) => `later/${i}.png`)); // ...so these wait
  const want = render.loadImage("later/19.png"); // the last of them, wanted on screen now
  await want;
  await Promise.all(busy);
  const k = started.indexOf("later/19.png");
  assert.ok(k >= 0 && started.slice(0, k).filter((f) => f.startsWith("later/")).length <= render.AHEAD_AT_ONCE, "it jumped the ahead line");
  assert.ok(!render.artStats.warm.has("later/19.png"), "and counts as the scene's own");
});

test("artReady: false until each is in or given up on, asking for any not asked for yet", async () => {
  const files = ["ready/a.png", "ready/b.png", "ready/gone.png"];
  missing.add("ready/gone.png");
  assert.equal(render.artReady(files), false);
  assert.equal(render.artState("ready/a.png"), "loading", "asked for");
  for (let i = 0; i < 50 && !render.artReady(files); i++) await sleep(5);
  assert.equal(render.artReady(files), true, "a missing one doesn't hold the scene for ever");
});

test("artCache tells the scene each time a picture it drew is still on its way, never once it is in", async () => {
  const missed = [];
  const get = render.artCache(() => {}, (f) => missed.push(f));
  assert.equal(get("cache/x.png"), null);
  assert.deepEqual(missed, ["cache/x.png"]);
  await render.loadImage("cache/x.png");
  await sleep(1);
  assert.ok(get("cache/x.png"), "in");
  assert.equal(missed.length, 1);
  await render.loadImage("cache/y.png"); // (fetched before this cache ever asked: no miss at all)
  const get2 = render.artCache(() => {}, (f) => missed.push(f));
  assert.ok(get2("cache/y.png"));
  assert.equal(missed.length, 1);
});

test("the places' pictures to fetch ahead are all real files, the dock among them", async () => {
  const ahead = await import("../../web/js/game/artahead.js");
  const list = ahead.placesArt();
  assert.ok(list.length > 150);
  const art = new URL("../../web/game-art/", import.meta.url);
  assert.deepEqual(list.filter((f) => !existsSync(new URL(f, art))), []);
  for (const f of ["fish/dock.png", "battle/terrain/shallows.png", "battle/terrain/shallows_anim.png", "cove/lighthouse.png"]) assert.ok(list.includes(f), f);
});

test("what each scene drew is kept on this device, and offered for fetching ahead next time", async () => {
  const ahead = await import("../../web/js/game/artahead.js");
  ahead.noteArt("cave", "glyph/cave_wall.png");
  ahead.noteArt("cave", "glyph/cave_wall.png");
  ahead.noteArt("cove", "cove/boathouse.png");
  assert.deepEqual(ahead.learntArt().sort(), ["cove/boathouse.png", "glyph/cave_wall.png"]);
  await sleep(5200); // (written a few seconds later, once)
  assert.deepEqual(JSON.parse(kept.get("tamkeenSceneArt")), { cave: ["glyph/cave_wall.png"], cove: ["cove/boathouse.png"] });
});
