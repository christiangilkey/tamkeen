// The Word Collector's room in its drawn pieces (prototype adv_collector_room; web/js/game/collectorart.js): the files, the gate, the
// colours; no question mark; and the ink counts where its picture is, no further.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { pngPixels } from "./pngpixels.mjs";
const kept = new Map();
globalThis.localStorage = { getItem: (k) => (kept.has(k) ? kept.get(k) : null), setItem: (k, v) => kept.set(k, String(v)), removeItem: (k) => kept.delete(k) };
const { LABEL, POOL, ROOM_ART, ROOM_DIR, collectorArt, inPool, jarFrame, roomArtFiles } = await import("../../web/js/game/collectorart.js");
const { artSwitches, artWaits } = await import("../../web/js/game/artgate.js"), { PROTOTYPES } = await import("../../web/js/prototype.js"), { TRICKS, TALE } = await import("../../web/js/game/advboss-collector.js");
const ART = new URL("../../web/game-art/", import.meta.url), read = (f) => pngPixels(fs.readFileSync(new URL(f, ART)));

test("every file is there, is listed, waits for its switch, is whole cells, and has only the palette's colours", () => {
  assert.equal(PROTOTYPES.adv_collector_room.released, false); assert.deepEqual(fs.readdirSync(new URL(ROOM_DIR, ART)).map((f) => ROOM_DIR + f).sort(), roomArtFiles().sort());
  const pal = new Set(fs.readFileSync(new URL("../../game/palette-resurrect64.gpl", import.meta.url), "utf8").split(/\r?\n/).map((l) => l.match(/^\s*(\d+)\s+(\d+)\s+(\d+)/)).filter(Boolean).map((m) => `${+m[1]},${+m[2]},${+m[3]}`));
  for (const [n, A] of Object.entries(ROOM_ART)) { const f = `${ROOM_DIR}${n}.png`, p = read(f), odd = new Set(); assert.deepEqual(artSwitches(f), ["adv_collector_room"]); assert.ok(artWaits(f)); assert.equal(p.h, A.h); assert.equal(p.w, A.w * { great_jar: 5, great_jar_own_mark: 1, great_quill: 3, ink_pool: 4 }[n]);
    for (let i = 0; i < p.px.length; i += 4) if (p.px[i + 3]) { assert.equal(p.px[i + 3], 255); if (!pal.has([...p.px.slice(i, i + 3)].join())) odd.add([...p.px.slice(i, i + 3)].join()); } assert.deepEqual([...odd], [], f); }
});
test("the ink counts where it is seen: the picture and the place agree, and nowhere is it wet beyond the picture's edge", () => {
  const p = read(`${ROOM_DIR}ink_pool.png`), [ax, ay] = ROOM_ART.ink_pool.at; let both = 0, seen = 0, counts = 0, far = 0;
  const on = (x, y) => x >= 0 && y >= 0 && x < 64 && y < 40 && p.px[(y * p.w + x) * 4 + 3] > 0;
  for (let y = 0; y < 40; y++) for (let x = 0; x < 64; x++) { const s = on(x, y), c = inPool({ x: 0, y: 0, ...POOL }, x - ax, y - ay); seen += s; counts += c; both += s && c; if (c && !s) { let near = false; for (let q = -4; q <= 4 && !near; q++) for (let w = -4; w <= 4 && !near; w++) near = on(x + q, y + w); far += !near; } }
  assert.ok(both / seen > 0.8 && both / counts > 0.8, `${(both / seen).toFixed(2)} ${(both / counts).toFixed(2)}`); assert.equal(far, 0);
  assert.ok(inPool({ x: 0, y: 0, r: 29 }, 20, 20) && !inPool({ x: 0, y: 0, r: 29 }, 21, 21), "the painted one is a circle, as before");
  const go = (roomArt) => { const t = {}, me = { x: 200, y: 200 }; TRICKS.tide_leviathan.begin({ a: { roomArt, inst: {} }, me, api: { rand: () => 0.3, canStand: () => true, blocked: () => false } }, t); return t.pools; };
  assert.equal(go(false).length, 4); assert.equal(go(false)[0].r, TALE.pool); const l = go(true); assert.equal(l.length, 7); assert.ok(l.every((q) => q.rx === POOL.rx)); for (const q of l) for (const o of l) if (q !== o) assert.ok(Math.hypot(q.x - o.x, q.y - o.y) > 40);
});
test("a jar: shut, opening, open, bursting, burst; the borrowed boss on the blank label, his own mark for his own tricks; a quill hums only when it matters", () => {
  assert.deepEqual([["shut", 9], ["open", 0.1], ["open", 1], ["burst", 0.1], ["burst", 1], ["burst", 0]].map(([s, t]) => jarFrame(s, t)), [0, 1, 2, 3, 4, 3]); assert.equal(jarFrame("burst", 0, true), 4);
  const drawn = [], ghosts = [], ctx = new Proxy({ drawImage: (img, ...n) => drawn.push([img.f, ...n]) }, { get: (o, k) => (k in o ? o[k] : () => {}), set: (o, k, v) => ((o[k] = v), true) }); let missing = true;
  const A = collectorArt({ ctx, want: (f) => (missing ? null : { f }), ghost: (id, x, y, s) => ghosts.push([id, x, y, s]) }), J = (o) => ({ x: 100, y: 100, at: 0, state: "shut", trick: "ifrit", ...o });
  assert.equal(A.jar(J(), 0, 5), false); assert.equal(A.pen(0, 0, false, 0), false); assert.equal(A.pool({ x: 0, y: 0, ...POOL }, 1, 0), false); missing = false;
  assert.ok(A.jar(J(), 0, 5)); assert.equal(ghosts[0][0], "ifrit"); assert.ok(ghosts[0][2] - ghosts[0][3] >= 100 - 79 + LABEL[1] && ghosts[0][2] <= 100 - 79 + LABEL[1] + LABEL[3], "on the label");
  assert.ok(A.jar(J({ trick: "own_pen", state: "open" }), 0, 5)); assert.equal(ghosts.length, 1); assert.ok(drawn.some((d) => /own_mark/.test(d[0])));
  A.jar(J({ state: "burst" }), 0, 5); assert.equal(ghosts.length, 1);
  drawn.length = 0; A.pen(10, 10, false, 95); assert.equal(drawn[0][1], 0); A.pen(10, 10, true, 95); assert.equal(drawn[1][1], 32); A.pen(10, 10, false, 95, 0.1); assert.equal(drawn[2][1], 64);
  assert.equal(A.pool({ x: 0, y: 0, r: 29 }, 1, 0), false, "the circle is still painted");
});
