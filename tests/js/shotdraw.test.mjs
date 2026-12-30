// The foes' shots as drawings (prototype shot_looks; shotdraw.js).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { SHOT, SHOT_ELEMENTS, SHOT_FILES, hardToSee, shotDrawer, shotFile, turned, wayOf } from "../../web/js/game/shotdraw.js";
import { GROUND_LUM } from "../../web/js/game/darkrim.js";
import { artSwitches } from "../../web/js/game/artgate.js";
import { FOE_MOVES } from "../../web/js/game/advfoemoves.js";

globalThis.ImageData = globalThis.ImageData || class { constructor(w, h) { this.data = new Uint8ClampedArray(w * h * 4); } };
const N = SHOT.cell;
const paper = () => { const g = { drawImage() {}, putImageData() {}, getImageData: (x, y, w, h) => ({ data: new Uint8ClampedArray(w * h * 4) }), createImageData: (w, h) => ({ data: new Uint8ClampedArray(w * h * 4) }) }; return { getContext: () => g }; };
const board = () => { const log = []; return { log, drawImage: (c, x, y) => log.push(["pic", x, y]), fillRect: (...a) => log.push(["bit", ...a]) }; };

test("each element has its strip of eight cells, waiting for its switch", () => {
  assert.equal(SHOT_FILES.length, 6);
  for (const f of SHOT_FILES) { const b = readFileSync(new URL(`../../web/game-art/${f}`, import.meta.url)); assert.deepEqual([b.readUInt32BE(16), b.readUInt32BE(20)], [N * 8, N]); assert.deepEqual(artSwitches(f), ["shot_looks"]); }
  assert.equal(shotFile("plain"), null);
  const orbs = Object.values(FOE_MOVES || {}).filter((m) => m && JSON.stringify(m).includes('"orb"')); for (const m of orbs) assert.ok(SHOT_ELEMENTS.includes(m.element), m.id);
});

test("a shot is turned toward its flight in steps of 45 degrees, mirrored flying left, never upside down", () => {
  for (let k = 0; k < 360; k++) { const a = (k * Math.PI) / 180, w = wayOf(Math.cos(a), Math.sin(a)), g = (w.turn * Math.PI) / 4, x = Math.cos(g) * (w.left ? -1 : 1), y = Math.sin(g); assert.ok(Math.abs(w.turn) <= 2); assert.ok(x * Math.cos(a) + y * Math.sin(a) > Math.cos(Math.PI / 8) - 1e-6, `${k}`); }
  const px = new Uint32Array(N * N); px[15 * N + 27] = 0xff0000ff; const at = (o) => { const i = o.findIndex((v) => v); return [i % N, Math.floor(i / N)]; };
  assert.deepEqual(at(turned(px, wayOf(1, 0))), [27, 15]); assert.deepEqual(at(turned(px, wayOf(-1, 0))), [4, 15]); assert.equal(at(turned(px, wayOf(0, 1)))[1], 27); assert.equal(at(turned(px, wayOf(0, -1)))[1], 4);
});

test("turning keeps the drawing's own colours, whole pixels only; a stone's head rolls in quarter turns and comes round again", () => {
  const px = new Uint32Array(N * N); for (let y = 9; y < 23; y++) for (let x = 15; x < 28; x++) px[y * N + x] = 0xff000000 + ((x * 7 + y * 13) % 5); const cols = new Set([0, ...px]);
  for (const turn of [-2, -1, 0, 1, 2]) for (const left of [false, true]) for (const v of turned(px, { turn, left })) assert.ok(cols.has(v));
  const head = { x: 21.5, y: 15.5, r: 6.5 }, r = (roll) => turned(px, {}, { roll, head }); assert.deepEqual(r(4), r(0)); assert.notDeepEqual(r(1), r(0)); assert.equal(r(1).filter((v) => v).length, r(0).filter((v) => v).length);
  const lined = turned(px, {}, { line: 0xff2f222e }); assert.ok(lined.filter((v) => v === 0xff2f222e).length > 40); for (let i = 0; i < px.length; i++) if (px[i]) assert.equal(lined[i], px[i], "the line lies outside it");
});

test("in the air: one picture, a shadow where it strikes, two or three loose pixels; gone, it bursts once, in four steps", () => {
  const D = shotDrawer({ want: () => ({}), canvas: paper }); const s = { id: 7, element: "ember", x: 100.4, y: 80.6, dx: 1, dy: 0, up: 12 };
  for (let k = 0; k < 6; k++) { const b = board(); assert.ok(D.shot(b, s, 1000 + k * 16)); D.rest(b, 1000 + k * 16); assert.equal(b.log.filter((q) => q[0] === "pic").length, 1); assert.equal(b.log.filter((q) => q[0] === "bit").length, 2 + 3); assert.ok(b.log.flat().every((v) => typeof v === "string" || Number.isInteger(v))); }
  let n = 0; for (let t = 1100; t < 1700; t += 16) { const b = board(); D.rest(b, t); n += b.log.length; } assert.ok(n >= 12 && n <= 16, `${n}`); assert.equal(D.bursts, 0);
  assert.equal(shotDrawer({ want: () => null, canvas: paper }).has("ember"), false, "without its picture the old look stays");
});

test("where the ground is about as bright as the shot it wears a line; elsewhere none, and it doesn't come and go", () => {
  const G = GROUND_LUM; for (const [el, id] of [["grove", "grass"], ["grove", "flowers"], ["stone", "cobbles"], ["stone", "sand"], ["tide", "snow"], ["spark", "snow"], ["dusk", "grass"]]) assert.ok(hardToSee(el, G[id]), `${el} on ${id}`);
  assert.ok(hardToSee("stone", 100), "rock that isn't in the list"); for (const [el, id] of [["ember", "ash"], ["stone", "snow"], ["tide", "grass"], ["spark", "dirt"], ["dusk", "sand"]]) assert.ok(!hardToSee(el, G[id]), `${el} on ${id}`);
  assert.ok(hardToSee("ember", 75, true) && !hardToSee("ember", 75), "once on, it stays a little");
});
