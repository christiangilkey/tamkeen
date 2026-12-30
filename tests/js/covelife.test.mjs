// Lantern Cove comes alive (prototype "cove_life": game/glyphcove.js CHIMNEYS, SHORE; game/glyphcove-ui.js). The owner's
// Decision 5, 2026-12-12: all of the "livelier" ideas (decision-pictures/lantern-cove-livelier-ideas.png), the ones that
// need no new art first: smoke from the chimneys, the boat bobbing with ripples, the waves on the beach.
import "./fixtures/before-new-year.mjs";
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { inflateSync } from "node:zlib";
import { PROTOTYPES } from "../../web/js/prototype.js";
import { CHIMNEYS, COVE_PIECES, SHORE, chimneyTops, coveMap } from "../../web/js/game/glyphcove.js";

/** A PNG's alpha at a pixel (8-bit RGBA or RGB, as Aseprite saves them; the reader in room.test.mjs). */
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
const UI = readFileSync(new URL("../../web/js/game/glyphcove-ui.js", import.meta.url), "utf8");

test("a prototype of its own, released in v0.92.0", () => {
  assert.ok(PROTOTYPES.cove_life);
  assert.equal(PROTOTYPES.cove_life.released, true);
  assert.match(UI, /const life = feature\("cove_life"\)/);
  assert.match(UI, /if \(life\) \{/);
});

test("smoke rises from each chimney's top: a chimney's middle is drawn in its house's top row", () => {
  assert.equal(chimneyTops().length, CHIMNEYS.length);
  for (const [id, dx] of CHIMNEYS) {
    const p = COVE_PIECES.find((q) => q.id === id);
    assert.ok(p, id);
    const pic = PNG(new URL(`../../web/game-art/cove/${id}.png`, import.meta.url));
    assert.ok(pic.alpha(dx, 0) > 0, `${id}: its chimney at ${dx} reaches the picture's top`);
    for (let f = 0; f < p.frames; f++) assert.ok(pic.alpha(f * p.w + dx, 0) > 0, `${id}: the chimney in frame ${f} too`);
  }
  for (const c of chimneyTops()) assert.ok(c.x >= 0 && c.x < 640 && c.y >= 0, JSON.stringify(c));
});

test("the waves wash along the beach's edge: sand up the beach, shallows past the foam", () => {
  const m = coveMap();
  const tile = (px, py) => m.tiles[Math.floor(py / 16) * m.cols + Math.floor(px / 16)];
  for (let y = SHORE.y0; y <= SHORE.y1; y += 4) {
    assert.equal(tile(SHORE.x - SHORE.reach - 8, y), "sand", `sand above the foam at y ${y}`);
    assert.equal(tile(SHORE.x + 4, y), "shallows", `water below it at y ${y}`);
  }
});

test("nothing moves with reduce motion on, and the boat stays put then", () => {
  assert.match(UI, /const life = feature\("cove_life"\), still = calm\(\)/);
  assert.match(UI, /const dy = afloat && !still \?/);
  assert.match(UI, /if \(afloat && !still\) out\.push/);
  assert.match(UI, /const k = still \? \(i \+ 0\.5\) \/ n :/);
  assert.match(UI, /const s = still \? 0\.5 :/);
  assert.match(UI, /const t = still \? 0 :/);
});

test("smoke thickens in the evening and in autumn and winter", () => {
  assert.match(UI, /const thick = night \|\| \["autumn", "winter"\]\.includes\(seasonOf\(\)\)/);
  assert.match(UI, /const n = thick \? 6 : 4/);
});

test("A: the waterwheel is its own picture over the long house, drawn for everyone, turning only with cove_life", () => {
  const pic = PNG(new URL("../../web/game-art/cove/waterwheel.png", import.meta.url));
  assert.equal(pic.width, 27 * 4);
  assert.equal(pic.height, 27);
  assert.match(UI, /export const WHEEL = \{ on: "long_house", dx: 52, dy: 26, size: 27, frames: 4, ms: 180 \}/);
  assert.match(UI, /const wheel = p\.id === WHEEL\.on && img\("cove\/waterwheel\.png"\)/, "not behind the prototype: long_house.png lost its wheel");
  assert.match(UI, /const f = life && !still \? Math\.floor\(now \/ WHEEL\.ms\) % WHEEL\.frames : 0/);
  const DATA = readFileSync(new URL("../../web/js/game/data.js", import.meta.url), "utf8");
  assert.match(DATA, /extra\("cove\/waterwheel\.png", \[108, 27\]\)/);
  const house = COVE_PIECES.find((p) => p.id === "long_house");
  assert.ok(52 + 27 <= house.w + 1 && 26 + 27 <= house.h, "the wheel sits on the house's picture");
});

test("E: the gulls circle the bay and one sits on the fish rack's top bar; at night and with reduce motion they rest there", () => {
  const pic = PNG(new URL("../../web/game-art/cove/gull.png", import.meta.url));
  assert.equal(pic.width, 12 * 4);
  assert.equal(pic.height, 8);
  const m = UI.match(/export const GULLS = \{ w: 12, h: 8, flap: \d+, circle: \{ x: (\d+), y: (\d+), rx: (\d+), ry: (\d+), ms: \d+ \}, perch: \{ x: (\d+), y: (\d+) \}/);
  assert.ok(m, "GULLS");
  const [cx, cy, rx, ry, px, py] = m.slice(1).map(Number);
  const rack = COVE_PIECES.find((p) => p.id === "fish_rack");
  const left = rack.x - rack.w / 2, top = rack.y - rack.h;
  const RACK = PNG(new URL("../../web/game-art/cove/fish_rack.png", import.meta.url));
  let bar = 0;
  while (bar < rack.h && !RACK.alpha(Math.floor(rack.w / 2), bar)) bar++;
  assert.equal(py + 8, top + bar, "its feet (its bottom row) on the rack's top bar");
  assert.ok(px >= left && px + 12 <= left + rack.w, "over the rack");
  for (const p of [[cx - rx - 6, cy], [cx + rx + 6, cy]]) assert.ok(p[0] >= 500 && p[0] <= 640, "circling over the bay");
  assert.ok(cy - ry - 2 >= 0, "inside the picture");
  assert.match(UI, /if \(gpic\) gulls\(out, ctx, gpic, now, still \|\| dark >= 0\.35\)/);
  assert.match(UI, /if \(resting\) \{ out\.push\(\{ y: sitY, draw: \(\) => gull\(ctx, pic, 2, P\.x, P\.y, false\) \}\); return; \}/);
  const DATA = readFileSync(new URL("../../web/js/game/data.js", import.meta.url), "utf8");
  assert.match(DATA, /extra\("cove\/gull\.png", \[48, 8\]\)/);
});

test("F: Gus fishes from the sand at the beach's edge, only with cove_life; now and then he pulls up a fish", async () => {
  const { FOLK, POSE, ACT_MS, FISH_CYCLE, FISH_PULL, poseOf } = await import("../../web/js/game/muffles.js");
  const gus = FOLK.find((f) => f.id === "shorefisher");
  assert.ok(gus && gus.life && gus.scene === "cove" && gus.place === "cove" && gus.act === "fish");
  const HAB = readFileSync(new URL("../../web/js/game/habitat.js", import.meta.url), "utf8");
  assert.match(HAB, /const folk = FOLK\.filter\(\(f\) => !f\.life \|\| feature\("cove_life"\)\)\.map\(/);
  const m = coveMap();
  assert.equal(m.tiles[Math.floor(gus.y / 16) * m.cols + Math.floor(gus.x / 16)], "sand", "his feet on the sand");
  assert.equal(m.tiles[Math.floor(gus.y / 16) * m.cols + Math.floor((gus.x + 15) / 16)], "shallows", "his float in the water");
  const pic = PNG(new URL("../../web/game-art/muffle/shorefisher.png", import.meta.url));
  assert.equal(pic.width, 17 * 40);
  const frames = new Set();
  for (let t = 0; t < FISH_CYCLE; t += 50) frames.add(poseOf({ ...gus, phase: 0 }, t).frame);
  assert.deepEqual([...frames].sort(), [...POSE.fish, ...POSE.catch].sort(), "the line out, and the catch");
  assert.equal(poseOf({ ...gus, phase: 0 }, FISH_CYCLE - FISH_PULL + 10).frame, POSE.catch[Math.floor((FISH_CYCLE - FISH_PULL + 10) / ACT_MS.catch) % 2]);
});

test("H: Hettie walks the lane with her basket, Moss runs round the well and Pebble hops by it, only with cove_life", async () => {
  const { FOLK } = await import("../../web/js/game/muffles.js");
  const by = (id) => FOLK.find((f) => f.id === id);
  for (const id of ["basket", "child1", "child2"]) {
    const f = by(id);
    assert.ok(f && f.life && f.scene === "cove" && f.place === "cove", id);
    const pic = PNG(new URL(`../../web/game-art/muffle/${id}.png`, import.meta.url));
    assert.equal(pic.width, 17 * 40, id);
  }
  assert.ok(by("basket").walk && by("child1").walk && by("child1").speed > 9);
  assert.equal(by("child2").act, "dance");
  // they keep to the lanes and the square, clear of the village gate's corner (x 0-96, y 96-144) and off the water
  const m = coveMap();
  const ground = (x, y) => m.tiles[Math.floor(y / 16) * m.cols + Math.floor(x / 16)];
  for (const f of [by("basket"), by("child1")]) {
    const [x0, y0, x1, y1] = f.walk;
    assert.ok(y1 < 96 || x0 > 96, `${f.id}: not in the gate's corner`);
    for (let x = x0; x <= x1; x += 8) for (const y of [y0, y1]) assert.ok(!["shallows", "deep_water"].includes(ground(x, y)), `${f.id}: dry at ${x},${y}`);
  }
  const HAB = readFileSync(new URL("../../web/js/game/habitat.js", import.meta.url), "utf8");
  assert.match(HAB, /stroll\(f, dt, \{ left \}\)/); // (at its own `speed`: mufflewalk.js, tests/js/mufflewalk.test.mjs)
});

test("C: the washing sways (still, a breath, a gust, a breath) only with cove_life and never with reduce motion", () => {
  const laundry = COVE_PIECES.find((p) => p.id === "laundry");
  assert.equal(laundry.sway, 3);
  const pic = PNG(new URL("../../web/game-art/cove/laundry.png", import.meta.url));
  assert.equal(pic.width, laundry.w * laundry.sway);
  assert.match(UI, /export const SWAY = \{ order: \[0, 1, 2, 1\], ms: \d+ \}/);
  assert.match(UI, /const frame = p\.sway \? \(life && !still \? SWAY\.order\[/);
});

test("G: the fish stall stands below the square, clear of the well, only with cove_life; tapped, it opens your own Fishdex and never sells", async () => {
  const { coveBlocked, tapCove, STALL_FRONT, COVE_WALK } = await import("../../web/js/game/glyphcove.js");
  const st = COVE_PIECES.find((p) => p.id === "fish_stall");
  assert.ok(st && st.life && st.frames === 2 && st.block > 0);
  const pic = PNG(new URL("../../web/game-art/cove/fish_stall.png", import.meta.url));
  assert.deepEqual([pic.width, pic.height], [st.w * 2, st.h]);
  assert.ok(st.x - st.w / 2 > 96 || st.y < 96, "clear of the village gate's corner");
  // the whole well shows (the owner, 2026-12-12): the stall's picture starts below the well's foot, and keeps off the houses beside it
  const G = readFileSync(new URL("../../web/js/game/glyphcove.js", import.meta.url), "utf8");
  const well = Number(G.match(/\{ id: "well", x: \d+, y: (\d+), w: 2 \}/)[1]); // (COVE_PROPS: the row of its foot)
  assert.ok(st.y - st.h >= (well + 1) * 16, "below the well");
  for (const id of ["round_house", "balcony_house"]) {
    const h = COVE_PIECES.find((p) => p.id === id);
    assert.ok(st.x + st.w / 2 <= h.x - h.w / 2 || st.x - st.w / 2 >= h.x + h.w / 2, `beside the ${id}, not over it`);
  }
  // tapping it: only with the prototype
  assert.equal(tapCove(st.x, st.y - 10, false, true).kind, "stall");
  assert.notEqual(tapCove(st.x, st.y - 10, false, false).kind, "stall");
  // its foot blocks the ground only with the prototype; the spot in front of it stays open
  const key = (p) => `${Math.round(p.x)},${Math.round(p.y)}`;
  const foot = key({ x: st.x, y: st.y - 2 });
  assert.ok(coveBlocked(key, undefined, false, true).has(foot));
  assert.ok(!coveBlocked(key, undefined, false, false).has(foot));
  assert.ok(!coveBlocked(key, undefined, false, true).has(key(STALL_FRONT)), "the spot in front is open");
  assert.ok(STALL_FRONT.y >= COVE_WALK.y0 && STALL_FRONT.y <= COVE_WALK.y1);
  const HAB = readFileSync(new URL("../../web/js/game/habitat.js", import.meta.url), "utf8");
  assert.match(HAB, /if \(what === "covestall"\) \{ sfx\("tick"\); go\("fishdex"\); return; \}/);
  assert.match(HAB, /tapCove\(x, y, gateOn\(\), feature\("cove_life"\)\)/);
  assert.match(HAB, /coveBlocked\(\(p\) => cellKey\(p, COVE_WALK\), undefined, gateOn\(\), feature\("cove_life"\)\)/);
  assert.match(UI, /if \(p\.life && !life\) continue;/);
  const DATA = readFileSync(new URL("../../web/js/game/data.js", import.meta.url), "utf8");
  assert.match(DATA, /\["fish_stall", \[80, 34\]\]/);
});

test("I: hens peck and potter by the haystack (gone to roost after dark) and a cat sleeps on the round house's step", () => {
  const hen = PNG(new URL("../../web/game-art/cove/hen.png", import.meta.url));
  const cat = PNG(new URL("../../web/game-art/cove/cat.png", import.meta.url));
  assert.deepEqual([hen.width, hen.height], [40, 10]);
  assert.deepEqual([cat.width, cat.height], [56, 9]);
  const m = UI.match(/export const HENS = \{ w: 10, foot: 8, ms: (\d+), peck: \d+, walk: (\d+), at: (\[.*?\]) \};/);
  assert.ok(m, "HENS");
  const reach = Number(m[2]) / Number(m[1]);
  for (const h of eval(m[3])) {
    assert.ok(h.x >= 16 && h.x + reach + 10 <= 42 && h.y >= 64 && h.y <= 86, "by the haystack");
  }
  assert.match(UI, /export const CAT = \{ x: 112, y: 142, w: 14, h: 9, foot: 7,/);
  assert.match(UI, /if \(hen && dark < 0\.35\)/);
  assert.match(UI, /if \(still\) \{ sprite\(ctx, pic, 2, w, w, h\.x, h\.y - foot, false\); return; \}/);
  assert.match(UI, /const frame = still \? 0 :/);
  const DATA = readFileSync(new URL("../../web/js/game/data.js", import.meta.url), "utf8");
  assert.match(DATA, /extra\("cove\/hen\.png", \[40, 10\]\); extra\("cove\/cat\.png", \[56, 9\]\);/);
});

test("K: the lantern string spans the square's two lamp posts, lit after dark, with fireflies (none with reduce motion)", () => {
  const s = COVE_PIECES.find((p) => p.id === "lantern_string");
  assert.ok(s && s.life && s.over && s.frames === 2 && s.block === 0 && s.glows.length === 6);
  assert.match(UI, /out\.push\(\{ y: p\.over \? 999 : p\.y - 1, draw/);
  assert.equal(s.x - s.w / 2, 154, "its left end at the left post's shaft");
  assert.equal(s.x + s.w / 2, 262, "its right end at the right post's shaft");
  const pic = PNG(new URL("../../web/game-art/cove/lantern_string.png", import.meta.url));
  assert.deepEqual([pic.width, pic.height], [s.w * 2, s.h]);
  assert.match(UI, /if \(dark >= 0\.35 && !still\) out\.push\(\{ y: 1000, draw: \(\) => fireflies\(ctx, now, dark\) \}\)/);
});

test("L: the bell post beside the bell-ringer rings in the first minute of every hour, never with reduce motion", async () => {
  const { bellFrame, BELL } = await import("../../web/js/game/glyphcove-ui.js").catch(() => ({}));
  const pic = PNG(new URL("../../web/game-art/cove/bell_post.png", import.meta.url));
  assert.deepEqual([pic.width, pic.height], [54, 28]);
  assert.match(UI, /export const BELL = \{ x: \d+, foot: 80, w: 18, h: 28, post: 2, base: 25, swing: \[0, 1, 0, 2, 0\], ms: 150, every: 4000 \};/);
  assert.match(UI, /if \(still \|\| date\.getMinutes\(\) !== 0\) return 0;/);
  if (bellFrame) {
    const onHour = new Date(2026, 11, 12, 9, 0, 30), later = new Date(2026, 11, 12, 9, 1, 0);
    assert.equal(bellFrame(150, onHour, false), 1);
    assert.equal(bellFrame(450, onHour, false), 2);
    assert.equal(bellFrame(2000, onHour, false), 0, "rests between swings");
    assert.equal(bellFrame(150, later, false), 0, "only in the hour's first minute");
    assert.equal(bellFrame(150, onHour, true), 0, "still with reduce motion");
    assert.ok(BELL.x - BELL.post >= 300 + 8, "right of the bell-ringer (cove x 300)");
  }
  const DATA = readFileSync(new URL("../../web/js/game/data.js", import.meta.url), "utf8");
  assert.match(DATA, /extra\("cove\/bell_post\.png", \[54, 28\]\)/);
});

test("J: the cove's sounds go through sfx (only with game sound on), each once as its moment comes, none on arriving", async () => {
  const { coveSounds, forgetCoveSounds } = await import("../../web/js/game/glyphcove-ui.js");
  const heardNow = [], hear = (k) => heardNow.push(k);
  const day = new Date(2026, 11, 12, 9, 30), onHour = new Date(2026, 11, 12, 9, 0, 10);
  forgetCoveSounds();
  coveSounds(1000, day, hear);
  assert.deepEqual(heardNow, [], "nothing on arriving");
  for (let t = 1000; t < 61000; t += 50) coveSounds(t, day, hear);
  const n = (k) => heardNow.filter((x) => x === k).length;
  assert.ok(n("cove_wave") >= 5 && n("cove_wave") <= 7, `a wave every ~9.4 s (${n("cove_wave")})`);
  assert.ok(n("cove_gull") >= 3 && n("cove_gull") <= 10, `the gull calls now and then (${n("cove_gull")})`);
  assert.ok(n("cove_creak") >= 8 && n("cove_creak") <= 11, `the wheel creaks every ~6 s (${n("cove_creak")})`);
  assert.equal(n("cove_bell"), 0, "no bell off the hour");
  heardNow.length = 0;
  coveSounds(200000, day, hear);
  assert.deepEqual(heardNow, [], "nothing on coming back after a while away");
  heardNow.length = 0; forgetCoveSounds();
  for (let t = 0; t < 20000; t += 50) coveSounds(t, onHour, hear);
  assert.ok(n("cove_bell") >= 4, "the bell rings on the hour");
  heardNow.length = 0; forgetCoveSounds();
  for (let t = 0; t < 60000; t += 50) coveSounds(t, onHour, hear, { still: true, night: true });
  assert.deepEqual([...new Set(heardNow)], ["cove_wave"], "with reduce motion only the waves");
  const GAME = readFileSync(new URL("../../web/js/game/game.js", import.meta.url), "utf8");
  for (const k of ["cove_wave", "cove_gull", "cove_creak", "cove_bell"]) assert.ok(GAME.includes(`kind === "${k}"`), k);
  assert.match(GAME, /export function sfx\(kind\) \{\n  const s = app\.status && app\.status\.settings;\n  if \(\(s && s\.game_sound === false\) \|\| !gameOn\(\)\) return;/);
  const HAB = readFileSync(new URL("../../web/js/game/habitat.js", import.meta.url), "utf8");
  assert.match(HAB, /now, sound: sfx \}\); \/\/ \(the houses, the lighthouse; prototype "cove_life": its sounds\)/);
  assert.match(UI, /if \(sound\) coveSounds\(now, new Date\(\), sound,/);
});

test("the new houses and layout (prototype new_ground, the owner 2026-12-29): the round house beyond the gate, the stand on the square's far edge with its counter open, something calm where it was", async () => {
  const C = await import("../../web/js/game/glyphcove.js"), U = await import("../../web/js/game/glyphcove-ui.js");
  const old = [C.covePieces(), C.coveMap(true), C.stallFront()]; assert.equal(old[0], COVE_PIECES); assert.deepEqual(old[2], C.STALL_FRONT);
  PROTOTYPES.new_ground.released = true;
  try {
    const at = (id) => C.covePieces().find((p) => p.id === id), box = (p) => [p.x - p.w / 2, p.y - p.h, p.x + p.w / 2, p.y], apart = (a, b) => a[2] <= b[0] || b[2] <= a[0] || a[3] <= b[1] || b[3] <= a[1];
    for (const id of ["fish_stall", "round_house", "tiny_hut"]) for (const s of ["", "_snow"]) { const p = at(id), pic = PNG(new URL(`../../web/game-art/${p.art}${s}.png`, import.meta.url)); assert.deepEqual([pic.width, pic.height], [p.w * 2, p.h], id + s); for (const [x, y] of p.glows) assert.ok(pic.alpha(p.w + Math.floor(x), Math.floor(y)) > 0, `${id}: its light is on it`); }
    const house = at("round_house"), G = C.GATE; assert.ok(house.y - 1 < G.foot - 2, "drawn before the gate, its wall and its post"); assert.ok(house.x - house.w / 2 >= G.x1, "and not over them");
    const door = [house.x - 24 + 18, house.x - 24 + 28]; assert.ok(U.CAT_NOW.x - U.CAT.w / 2 >= door[1], "the cat beside the door, not before it");
    const st = at("fish_stall"), m = C.coveMap(true), tile = (x, y) => m.tiles[Math.floor(y / 16) * m.cols + Math.floor(x / 16)];
    for (const x of [st.x - 5, st.x, st.x + 12]) assert.equal(tile(x, st.y + 8), "cobbles", "stones before its counter");
    for (const id of ["tall_house", "cottage", "laundry", "round_house"]) assert.ok(apart(box(st), box(at(id))), `clear of the ${id}`);
    const well = m.props.find((p) => p.id === "well"), lamp = m.props.find((p) => p.id === "lamp_post" && p.x === 9); assert.ok(st.x + st.w / 2 <= well.x * 16, "clear of the well"); assert.ok(st.y - 3 <= (lamp.y + 1) * 16 - 48, "and of the lamp post");
    for (const p of m.props) { const i = p.y * m.cols + p.x; assert.equal(m.propTiles[i], p.id, `${p.id}: one thing a place`); }
    const key = (p) => `${Math.round(p.x)},${Math.round(p.y)}`, no = C.coveBlocked(key, undefined, true, true), F = C.stallFront(), even = (v) => v - (v % 2);
    assert.ok(!no.has(key(F)) && no.has(key({ x: st.x, y: st.y - 4 }))); assert.equal(C.tapCove(st.x, st.y - 20, true, true).kind, "stall"); assert.notEqual(C.tapCove(174, 110, true, true).kind, "stall", "not where it was");
    // everywhere that matters can still be walked to from the way in
    const K = st.keeper, stall = PNG(new URL("../../web/game-art/village/fish_stall.png", import.meta.url)); assert.ok(K && K.box[0] < K.x && K.x < K.box[2] && K.box[1] < K.y && K.y < K.box[3], "a seller behind the counter"); assert.ok(st.glows[0][2] >= 24, "and its lantern glows");
    assert.equal(stall.width, 92); assert.ok(U.inside(46, 34, 47) && U.inside(69, 41, 63) && !U.inside(0x4d, 0x9b, 0xe6) && !U.inside(0xe8, 0x3b, 0x3b) && !U.inside(0x9e, 0x45, 0x39), "seen only through the dark opening, never over the fish");
    const wash = at("laundry"); for (const p of C.covePieces()) if (p !== wash && !p.over) assert.ok(apart(box(wash), box(p)), `the washing clear of the ${p.id}`);
    const seen = new Set(), todo = [[even(C.COVE_DOWN.x), even(C.COVE_DOWN.y)]]; while (todo.length) { const [x, y] = todo.pop(), k = `${x},${y}`; if (seen.has(k) || no.has(k) || x < C.COVE_WALK.x0 || x > C.COVE_WALK.x1 || y < C.COVE_WALK.y0 || y > C.COVE_WALK.y1) continue; seen.add(k); todo.push([x + 2, y], [x - 2, y], [x, y + 2], [x, y - 2]); }
    for (const [n, x, y] of [["the stand", F.x, F.y], ["the gate", G.spot.x, G.spot.y], ["the well", 192, 84], ["the bridge", 350, 104], ["the beach", 500, 80]]) assert.ok(seen.has(`${even(x)},${even(y)}`), n);
    const { FOLK } = await import("../../web/js/game/muffles.js"); for (const f of FOLK.filter((q) => q.scene === "cove" && q.walk)) for (let x = f.walk[0]; x <= f.walk[2]; x += 2) assert.ok(!(x > st.x - 23 && x < st.x + 23 && f.walk[1] < st.y), `${f.id} walks before the stand`);
    assert.equal(C.chimneyTops().find((c) => c.foot === at("tiny_hut").y && c.x < 80).x, Math.round(40 - 22.5) + 35);
  } finally { PROTOTYPES.new_ground.released = false; }
  assert.equal(C.coveMap(true).props.length, old[1].props.length, "with the switch off, as before");
});
