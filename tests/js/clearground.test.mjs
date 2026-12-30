// Seeing at a glance in Adventure (prototype adv_ground_calm; the hub, 2026-12-28, of Willow falls in the rain): lighter
// rain, a line round whoever is lost against the ground (clearview.js), hills in the soft ground's hand (softhill.js),
// calmer forest floor, roots and shingle, and a level that opens once its ground's pictures are in.
import { ON } from "./fixtures/before-new-year.mjs";
import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { inflateSync } from "node:zlib";
import * as AB from "../../web/js/game/advbattle.js";
import * as battlemap from "../../web/js/game/battlemap.js";
import * as CV from "../../web/js/game/clearview.js";
import * as HG from "../../web/js/game/advheight.js";
import * as SG from "../../web/js/game/softground.js";
import * as SH from "../../web/js/game/softhill.js";
import { AREAS } from "../../web/js/game/advareas.js";
import { RIM, RIM_MS } from "../../web/js/game/darkrim.js";
import { gradeAt, rainyGrade } from "../../web/js/game/lighting.js";
import { fighters, wildTeam } from "../../web/js/game/battle.js";
import { rng } from "../../web/js/game/genome.js";
import { PROTOTYPES } from "../../web/js/prototype.js";

const src = (f) => readFileSync(new URL(`../../web/js/game/${f}`, import.meta.url), "utf8"), art = (f) => new URL(`../../web/game-art/${f}`, import.meta.url);
/** A PNG's pixels (8 bits a channel, no interlace: all the game's). */
function png(url) {
  const b = readFileSync(url); let at = 8, w = 0, h = 0, type = 0, pal = null, tr = null; const parts = [];
  while (at < b.length) { const n = b.readUInt32BE(at), t = b.toString("latin1", at + 4, at + 8), d = b.subarray(at + 8, at + 8 + n); if (t === "IHDR") { w = d.readUInt32BE(0); h = d.readUInt32BE(4); type = d[9]; assert.equal(d[8], 8); } else if (t === "PLTE") pal = d; else if (t === "tRNS") tr = d; else if (t === "IDAT") parts.push(d); at += 12 + n; }
  const bpp = { 0: 1, 2: 3, 3: 1, 6: 4 }[type], raw = inflateSync(Buffer.concat(parts)), S = w * bpp, px = Buffer.alloc(S * h), out = new Uint8ClampedArray(w * h * 4);
  for (let y = 0; y < h; y++) { const f = raw[y * (S + 1)]; for (let x = 0; x < S; x++) { const a = x >= bpp ? px[y * S + x - bpp] : 0, u = y ? px[(y - 1) * S + x] : 0, c = x >= bpp && y ? px[(y - 1) * S + x - bpp] : 0, p = a + u - c, pa = Math.abs(p - a), pb = Math.abs(p - u), pc = Math.abs(p - c); px[y * S + x] = raw[y * (S + 1) + 1 + x] + [0, a, u, (a + u) >> 1, pa <= pb && pa <= pc ? a : pb <= pc ? u : c][f]; } }
  for (let i = 0; i < w * h; i++) { const q = i * bpp; if (type === 3) out.set([pal[px[q] * 3], pal[px[q] * 3 + 1], pal[px[q] * 3 + 2], tr && px[q] < tr.length ? tr[px[q]] : 255], i * 4); else out.set([px[q], px[q + 1], px[q + 2], type === 6 ? px[q + 3] : 255], i * 4); }
  return { width: w, height: h, data: out };
}
const MOSS = [84, 126, 100], SOIL = [76, 62, 36], CAVE = [40, 36, 52], SNOW = [230, 236, 240], DAY = [1, 1, 1], RAIN = CV.shownLight({ hour: 11, rain: true });

test("behind the hidden switch: off, the rain, the wait and the lines are what they were", () => {
  assert.equal(ON.adv_ground_calm, true);
  const ui = src("livebattle-ui.js");
  assert.match(ui, /const CLEAR = SOFTLY && SOFTLY\.clear \? SOFTLY : null;/); assert.match(src("softground.js"), /paint: paintAll, files, [^\n]*clear: calm,/);
  for (const was of [/\(CLEAR \? clearRain : rainShade\)\(ctx/, /dark: CLEAR \? Math\.max\(share, RAIN_DROPS\) : share/, /haze: CLEAR && sky\.rain \? RAIN_HAZE : 1/, /sky\.ambient \|\| \(CLEAR && sky\.rain \? rainLight\(sky\.hour\) : null\)/,
    /WAITS \? longEnough : HOLD_MS/, /edge: CLEAR \? WARN_EDGE : undefined/, /CLEAR && CLEAR\.on \? null : v\.adv\.darkBoss/]) assert.match(ui, was);
  assert.match(src("adventure-draw.js"), /if \(soft && soft\.hill && !pic\.waits\)/); assert.match(src("softground.js"), /hill: calm \? /);
  for (const f of ["advbattle.js", "battlemap.js", "livebattle.js", "advareas.js", "advheight.js"]) assert.doesNotMatch(src(f), /clearview|softhill/, `${f}: rules don't read the picture`);
});

test("rain is lighter than it was, still cooler and dimmer than a dry hour, and the night stays a night", () => {
  for (const h of [9, 11, 13, 15, 18.8, 22]) { const now = CV.rainLight(h), was = rainyGrade(gradeAt(h)).amb, dry = gradeAt(h).amb; now.forEach((c, k) => { assert.ok(c > was[k], `${h}`); assert.ok(c <= dry[k]); }); assert.ok(now[2] / dry[2] > now[0] / dry[0], "cooler"); }
  assert.ok(CV.lab(CV.rainLight(22))[0] < CV.lab(CV.rainLight(11))[0] - 40);
});

test("the line goes to whoever is close to the ground in lightness and colour, as the light shows them", () => {
  const line = (body, ground, k = DAY, who) => CV.needsLine(body, ground, k, false, who);
  assert.ok(line([80, 130, 90], MOSS)); assert.ok(line([80, 130, 90], MOSS, RAIN)); // green on green
  assert.ok(line([30, 26, 40], CAVE)); // black in a cave
  assert.ok(!line([225, 220, 200], MOSS)); assert.ok(!line([200, 60, 50], MOSS)); assert.ok(!line([80, 130, 90], SOIL)); // pale, red; green on brown soil
  assert.ok(!line([235, 235, 235], SNOW), "no light line on snow: paleshadow.js darkens the shadow there");
  assert.ok(CV.CLOSE.me.on > CV.CLOSE.other.on); for (const c of Object.values(CV.CLOSE)) assert.ok(c.off > c.on);
});

test("on the screen: shadow, line, then the creature itself, untouched; the line never comes and goes twice in 0.9 s; nothing in water or for a boss", () => {
  const log = [], flat = (c, w, h) => { const d = new Uint8ClampedArray(w * h * 4); for (let i = 0; i < w * h; i++) d.set([...c, 255], i * 4); return d; };
  const canvas = (w, h) => { const c = { width: w, height: h, made: true }; c.getContext = () => ({ clearRect() {}, fillRect() {}, drawImage(img) { c.of = img; }, getImageData: (x, y, W, H) => ({ data: flat(c.of.colour, W, H) }) }); return c; };
  let ground = MOSS; const pic = { width: 32, height: 32, colour: [80, 130, 90] };
  const ctx = { beginPath() {}, ellipse() { log.push("shadow"); }, fill() {}, drawImage(img) { log.push(img === pic ? "body" : "line"); } }, bare = ctx.drawImage;
  const draw = CV.standOut({ canvas, groundOf: () => ground, light: () => DAY, pale: (c, v, th, one) => one(th) }), th = { k: 10, o: { id: 1, kind: "x", x: 50, y: 50, size: 32 } }, one = () => ctx.drawImage(pic, 0, 0);
  const at = (now) => { log.length = 0; draw(ctx, {}, th, one, now); return log.join(" "); };
  at(0); assert.equal(at(10), "shadow shadow line body"); assert.equal(ctx.drawImage, bare);
  ground = SNOW; assert.equal(at(200), "shadow shadow line body"); assert.equal(at(20 + RIM_MS), "shadow shadow body");
  ground = MOSS; assert.equal(at(100 + RIM_MS), "shadow shadow body"); assert.equal(at(30 + 2 * RIM_MS), "shadow shadow line body");
  ground = Object.assign([...MOSS], { wet: true }); assert.equal(at(40 + 2 * RIM_MS), "line body");
  th.o.boss = true; assert.equal(at(50 + 2 * RIM_MS), "body");
  assert.deepEqual(RIM, [143, 211, 255], "the line decided for dark creatures");
});

test("a hill: every colour the game's, its stairs where they were, its sides near the tiles', the same every time", () => {
  const near = (r, g, b) => { let best = 0, bd = 1e9; for (const p of SG.PALETTE) { const x = ((p >> 16) & 255) - r, y = ((p >> 8) & 255) - g, z = (p & 255) - b, d = x * x * 3 + y * y * 6 + z * z * 2; if (d < bd) { bd = d; best = p; } } return best; };
  for (let u = -500; u < 3000; u++) assert.ok(Math.abs(SH.sway(77, u)) <= 4);
  // 8 x 6 tiles: grass, a rock face along the foot with a stair in it
  const W = 9 * 16, H = 7 * 16, data = new Uint8ClampedArray(W * H * 4), cell = (x, y) => (x < 0 || y < 0 || x > 7 || y > 5 ? "" : y === 5 ? (x === 3 || x === 4 ? "ramp" : "face") : "top");
  const wood = (x, y) => 0x100 + ((x * 7 + y) & 7);
  for (let y = 0; y < 96; y++) for (let x = 0; x < 128; x++) { const k = cell(x >> 4, y >> 4), c = k === "top" ? [35, 144, 99] : k === "ramp" ? [171, 148, wood(x, y) & 255] : (y & 15) < 4 ? [35, 144, 99] : [133, 83, 65]; data.set([...c, 255], (y * W + x) * 4); }
  const px = { width: 64, height: 64, data: new Uint8ClampedArray(64 * 64 * 4) }; for (let i = 0; i < 4096; i++) { const c = [0x547e64, 0x2a6a3c, 0x165a4c][i % 5 ? (i % 3 ? 0 : 1) : 2]; px.data.set([c >> 16, (c >> 8) & 255, c & 255, 255], i * 4); }
  const make = () => SH.hillPixels({ width: W, height: H, data }, { cell, x0: 320, y0: 480, t: SG.texture("moss_grass", { fill: px }), plant: true, seed: 5, palette: near }), a = make(), b = make(), M = a.off;
  assert.deepEqual([a.width, a.height, M], [W + 2 * SH.HILL_M, H + 2 * SH.HILL_M, SH.HILL_M]); assert.ok(Buffer.from(a.data.buffer).equals(Buffer.from(b.data.buffer)));
  let old = 0, moved = 0;
  for (let y = 0; y < a.height; y++) for (let x = 0; x < a.width; x++) {
    const i = (y * a.width + x) * 4; if (!a.data[i + 3]) continue; const c = (a.data[i] << 16) | (a.data[i + 1] << 8) | a.data[i + 2], X = x - M, Y = y - M;
    if (X >= 48 && X < 80 && Y >= 84 && Y < 96) { assert.equal(a.data[i + 2], wood(X, Y) & 255, "the stair as it was"); continue; }
    if (a.data[i] === 171) continue;
    assert.ok(SG.PALETTE.has(c), c.toString(16)); if (c === 0x239063) old++; if (X < -4 || Y < -4 || X >= 132 || Y >= 100) moved++;
  }
  assert.equal(old, 0, "none of the old grass is left"); assert.equal(moved, 0);
});

test("the forest floor, the roots and the shingle are about as busy as they were or calmer (the approved pictures of 2026-12-28 and 29), and none is flat", () => {
  const light = (d, i) => d[i] * 0.3 + d[i + 1] * 0.6 + d[i + 2] * 0.1;
  for (const [id, was, most] of [["forest_floor", 14, 14.6], ["roots", 17, 20], ["shingle", 18.7, 19]]) for (const n of [1, 2]) {
    const im = png(art(SG.surfaceOf(id, n))); let jump = 0, k = 0; const seen = new Map();
    for (let y = 0; y < im.height; y++) for (let x = 1; x < im.width; x++) { const i = (y * im.width + x) * 4; jump += Math.abs(light(im.data, i) - light(im.data, i - 4)); k++; const c = (im.data[i] << 16) | (im.data[i + 1] << 8) | im.data[i + 2]; seen.set(c, (seen.get(c) || 0) + 1); }
    assert.ok(jump / k < most && jump / k > 3, `${id} ${n}: ${(jump / k).toFixed(1)} (was ${was})`); assert.ok(seen.size >= 4);
    assert.ok(Math.max(...seen.values()) / k < 0.78, `${id}: not one plain colour`);
  }
});

test("the level waits for every picture of its ground, each one there; at most 8 s after the last one came, and a minute in all", () => {
  assert.equal(CV.ENTRY_MS, 8000); assert.ok(!CV.waitedOut(7900, 0, 0) && CV.waitedOut(8100, 0, 0)); assert.ok(!CV.waitedOut(20000, 0, 13000) && CV.waitedOut(21100, 0, 13000) && CV.waitedOut(60100, 0, 60000)); globalThis.document ??= { createElement: () => ({}) };
  for (const id of Object.keys(AREAS)) {
    const run = { v: 1, seed: 5, level: 1, area: id, seen: [id], cleared: 0, minutes: 0, letters: 0, items: {}, relic: null, cards: 0, beaten: {}, hp: [], loop: 0 };
    const m = AB.newArea({ area: id, team: fighters(null, wildTeam(rng(5), 3)), cards: 0, ask: () => null, rand: rng(6), seed: 5, auto: false, jump: true, high: true, floors: true, moments: true, levelArt: true, looks: true, run }).map;
    const D = SG.softDrawer({ map: m, BM: battlemap, want: () => null, ready: () => false, layer() {}, decals() {}, calm: true, extra: m.high ? HG.cliffFiles(m.high) : [] }), files = D.files();
    assert.ok(files.length > 3, id); for (const f of files) assert.ok(existsSync(art(f)), `${id}: ${f}`);
  }
});
