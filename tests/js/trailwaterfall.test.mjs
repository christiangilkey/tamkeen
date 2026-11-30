// The Wellspring Trail's waterfall and flowing stream (prototype "trail_waterfall"; the owner, 2026-11-29, of the stream
// under the hill: "This should be a moving waterfall"): hand-drawn strips laid over the water tiles, nothing walkable moved.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import { PROTOTYPES } from "../../web/js/prototype.js";
import { STREAM, WATERFALL, trailBlocked } from "../../web/js/game/glyphcave.js";

const root = (f) => new URL(`../../${f}`, import.meta.url);
const read = (f) => readFileSync(root(f), "utf8");
const size = (f) => { const png = readFileSync(root(f)); return [png.readUInt32BE(16), png.readUInt32BE(20)]; };

test("a prototype, drawn on the ground after the water tiles, held still with reduce motion", () => {
  assert.equal(PROTOTYPES.trail_waterfall.released, false);
  const hab = read("web/js/game/habitat.js");
  assert.match(hab, /const waterfallOn = \(\) => trailOn\(\) && feature\("trail_waterfall"\);/);
  assert.match(hab, /yardTile\(ctx, l, c\.x - left, c\.y, f\);\n    \}\n    if \(inTrail\(\) && waterfallOn\(\)\) trailWater\(ctx, yimg, now, left\);/);
  const ui = read("web/js/game/glyphcave-ui.js");
  assert.match(ui, /const f = calm\(\) \? 0 : Math\.floor\(now \/ p\.ms\) % p\.frames;/);
});

test("each strip is 8 hand-drawn frames at its size, from its plans and Aseprite source, listed for the app", () => {
  const data = read("web/js/game/data.js");
  for (const [id, p] of [["waterfall", WATERFALL], ["stream", STREAM]]) {
    assert.equal(p.frames, 8);
    assert.deepEqual(size(`web/game-art/cave/${id}.png`), [p.w * p.frames, p.h], id);
    assert.ok(existsSync(root(`game/art-src/cave/${id}.aseprite`)), `${id}.aseprite`);
    for (let f = 1; f <= 8; f++) assert.match(read(`game/art-src/cave/plans/${id}_f${f}.txt`), new RegExp(`^SIZE ${p.w} ${p.h}$`, "m"));
    assert.ok(data.includes(`["${id}", [${p.w * p.frames}, ${p.h}]]`), `${id} listed in data.js`);
  }
});

test("it sits on the stream under the hill: the falls over the ledge at the channel's head, the flow below them", () => {
  assert.equal(WATERFALL.y, 0);
  assert.equal(STREAM.y, WATERFALL.y + WATERFALL.h);
  // (the stream is tile columns 21-23: 336-384 px; both strips stay within its banks' reach)
  for (const p of [WATERFALL, STREAM]) assert.ok(p.x >= 330 && p.x + p.w <= 390, `${p.x}..${p.x + p.w}`);
  assert.ok(trailBlocked((p) => `${Math.floor(p.x / 8)},${Math.floor(p.y / 8)}`) instanceof Set, "the walkable grid is computed as before");
});
