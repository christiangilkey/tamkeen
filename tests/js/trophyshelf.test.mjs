// The trophy cabinet in the cottage (prototype "trophy_shelf", web/js/game/trophyshelf.js; drawn by habitat.js): a trophy
// per badge earned, in the order earned from the bottom shelf, a shelf more every four badges, new ones twinkling until
// the badge case is opened.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { inflateSync } from "node:zlib";
import { BADGES } from "../../web/js/game/data.js";
import { ROOM, roomLayout } from "../../web/js/game/room.js";
import { SHELF, SHELF_MAX, TROPHY, TROPHY_FRAMES, onShelf, shelfHeight, shelfOf, shelfTiers, trophyFrame } from "../../web/js/game/trophyshelf.js";
import { normalize } from "../../web/js/game/rules.js";
import { combine } from "../../web/js/game/merge.js";
import { PROTOTYPES } from "../../web/js/prototype.js";

/** A PNG's size and the alpha at a pixel (8-bit RGBA or RGB, as Aseprite saves them; the reader of room.test.mjs). */
function PNG(url) {
  const buf = readFileSync(url);
  let pos = 8, w = 0, h = 0, type = 0;
  const idat = [];
  while (pos < buf.length) {
    const len = buf.readUInt32BE(pos), kind = buf.toString("ascii", pos + 4, pos + 8), data = buf.subarray(pos + 8, pos + 8 + len);
    if (kind === "IHDR") { w = data.readUInt32BE(0); h = data.readUInt32BE(4); type = data[9]; }
    else if (kind === "IDAT") idat.push(data);
    pos += 12 + len;
  }
  const ch = type === 6 ? 4 : 3;
  const raw = inflateSync(Buffer.concat(idat));
  const stride = w * ch, rows = [], prev = new Uint8Array(stride);
  for (let y = 0; y < h; y++) {
    const row = new Uint8Array(stride), f = raw[y * (stride + 1)];
    for (let x = 0; x < stride; x++) {
      const v = raw[y * (stride + 1) + 1 + x], a = x >= ch ? row[x - ch] : 0, b = prev[x], c = x >= ch ? prev[x - ch] : 0;
      const p = a + b - c, pa = Math.abs(p - a), pb = Math.abs(p - b), pc = Math.abs(p - c);
      row[x] = (v + [0, a, b, (a + b) >> 1, pa <= pb && pa <= pc ? a : pb <= pc ? b : c][f]) & 255;
    }
    rows.push(row);
    prev.set(row);
  }
  return { width: w, height: h, alpha: (x, y) => (ch === 4 ? rows[y][x * 4 + 3] : 255) };
}
const art = (f) => PNG(new URL(`../../web/game-art/room/${f}`, import.meta.url));
const src = (f) => readFileSync(new URL(`../../web/js/game/${f}`, import.meta.url), "utf8");

test("the cabinet has its feature switch (released or not)", () => {
  assert.ok(PROTOTYPES.trophy_shelf);
  assert.match(src("habitat.js"), /feature\("trophy_shelf"\)/);
});

test("the art is the size the numbers say: the full five-shelf cabinet, and a 6 x 8 trophy per frame", () => {
  const c = art("trophy_case.png");
  assert.equal(c.width, SHELF.w);
  assert.equal(c.height, shelfHeight(SHELF.tiers));
  const t = art("trophies.png");
  assert.equal(t.height, TROPHY.h);
  assert.equal(t.width, TROPHY.w * (TROPHY_FRAMES.length + 1), "a frame per badge and the plain cup");
  for (let f = 0; f <= TROPHY_FRAMES.length; f++) {
    let n = 0;
    for (let x = 0; x < TROPHY.w; x++) for (let y = 0; y < TROPHY.h; y++) if (t.alpha(f * TROPHY.w + x, y)) n++;
    assert.ok(n > 8, `frame ${f} is drawn`);
  }
});

test("every badge has its own trophy; one added later gets the plain cup", () => {
  for (const b of BADGES) assert.ok(TROPHY_FRAMES.includes(b.id), `${b.id} has a trophy`);
  assert.equal(trophyFrame("first_word"), 0);
  assert.equal(trophyFrame("five_star"), 15);
  assert.equal(trophyFrame("some_new_badge"), TROPHY.cup);
});

test("a shelf more every four badges, from one up to five", () => {
  assert.deepEqual([0, 1, 4, 5, 8, 9, 16, 17, 20, 30].map(shelfTiers), [1, 1, 1, 2, 2, 3, 4, 5, 5, 5]);
  assert.equal(shelfHeight(1), 22);
  assert.equal(shelfHeight(5), 66);
});

test("trophies stand in the order earned, from the bottom shelf, left to right, on the shelf boards", () => {
  const ids = BADGES.map((b) => b.id).slice(0, 6);
  const s = shelfOf({ badges: ids, trophySeen: ids });
  assert.equal(s.tiers, 2);
  assert.equal(s.y + s.h, SHELF.foot + 2, "its feet stay on the floor however tall it grows");
  assert.ok(s.y + s.h - 2 < ROOM.walk.y0, "behind wherever the creature walks");
  const [first, , , fourth, fifth] = s.trophies;
  assert.equal(first.x, SHELF.x0 + 3);
  assert.equal(fourth.x, SHELF.x0 + 3 + 18);
  assert.equal(fifth.x, first.x, "the fifth starts the shelf above");
  assert.equal(first.y - fifth.y, SHELF.tier);
  // the bottom shelf's board is the cabinet's art row 57 (tier 1: rows 48-58), shown at s.y + 4 + (57 - s.src)
  assert.equal(first.y + TROPHY.h, s.y + SHELF.cornice + (57 - s.src), "standing on the board");
  assert.equal(s.trophies.every((t) => !t.fresh), true);
  // past twenty, the rest wait
  const many = Array.from({ length: 25 }, (_, k) => `b${k}`);
  assert.equal(shelfOf({ badges: many, trophySeen: many }).trophies.length, SHELF_MAX);
});

test("a trophy earned since the badge case was opened twinkles; older saves twinkle nothing", () => {
  const g = normalize(null);
  assert.deepEqual(g.trophySeen, []);
  g.badges = ["first_word", "first_hatch"];
  g.trophySeen = ["first_word"];
  assert.deepEqual(shelfOf(g).trophies.map((t) => t.fresh), [false, true]);
  // a save from before the shelf: every badge it has counts as seen
  const old = normalize(null);
  old.badges = ["first_word", "streak_7", "raid_win"];
  delete old.trophySeen;
  const loaded = normalize(old);
  assert.deepEqual(loaded.trophySeen, ["first_word", "streak_7", "raid_win"]);
  assert.equal(shelfOf(loaded).trophies.some((t) => t.fresh), false);
  // the badge case marks them seen
  assert.match(src("creatures.js"), /game\.trophySeen = \[\.\.\.game\.badges\]/);
  // a broken save is made safe
  assert.deepEqual(normalize({ ...normalize(null), trophySeen: ["a", 3, "x".repeat(40), "a"] }).trophySeen, ["a"]);
});

test("two devices: badges from both stand on the shelf, and what either has seen stays seen", () => {
  const a = { ...normalize(null), badges: ["first_word", "streak_7"], trophySeen: ["first_word", "streak_7"], clock: { a: 3 } };
  const b = { ...normalize(null), badges: ["first_word", "raid_win"], trophySeen: ["first_word"], clock: { b: 2 } };
  const m = combine(a, b);
  assert.deepEqual(m.badges, ["first_word", "streak_7", "raid_win"]);
  assert.deepEqual(shelfOf(m).trophies.map((t) => [t.id, t.fresh]), [["first_word", false], ["streak_7", false], ["raid_win", true]]);
});

test("a tap on the cabinet, and the first decoration's spot beside it", () => {
  const g = { badges: ["first_word"], trophySeen: [] };
  const s = shelfOf(g);
  assert.ok(onShelf(g, SHELF.x0 + 10, SHELF.foot - 5));
  assert.ok(!onShelf(g, SHELF.x0 + 10, s.y - 4), "above it, at one shelf, is the wall");
  assert.ok(!onShelf(g, SHELF.x0 + 40, SHELF.foot - 5));
  const decor = [{ id: "decor/bed" }, { id: "decor/radio" }];
  assert.deepEqual(roomLayout(decor)[0], { id: "decor/bed", x: 104, y: 95 }, "as before without it");
  const beside = roomLayout(decor, {}, true)[0];
  assert.ok(beside.x - 16 > SHELF.x0 + SHELF.w, "clear of the cabinet");
  assert.deepEqual(roomLayout(decor, {}, true)[1], roomLayout(decor)[1], "the rest stay where they were");
});
