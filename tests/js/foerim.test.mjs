// The thin light-blue rim of the dark enemies on dark ground (web/js/game/foerim.js): who wears it, where.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { pngPixels } from "./pngpixels.mjs";

const R = await import("../../web/js/game/foerim.js");
const { lumOf, GROUND_LUM, RIM } = await import("../../web/js/game/darkrim.js");
const { FOE_ART } = await import("../../web/js/game/advfoeart.js");
const ART = new URL("../../web/game-art/", import.meta.url), read = (f) => pngPixels(fs.readFileSync(new URL(f, ART)));
const mean = (px, w, h, w0 = w) => { let s = 0, n = 0; for (let y = 0; y < h; y++) for (let x = 0; x < w0; x++) { const i = (y * w + x) * 4; if (px[i + 3]) { s += lumOf(px[i], px[i + 1], px[i + 2]); n++; } } return s / n; };

test("who: every enemy darker than the line on average, measured from its standing picture; the mites always", () => {
  for (const k of Object.keys(FOE_ART)) { const { w, h, px } = read(`adventure/foes/${k}/idle.png`), m = mean(px, w, h, h); assert.equal(R.RIMMED.has(k), m < R.RIM_UNDER, `${k}: ${m.toFixed(0)}`); }
  assert.deepEqual([...R.ALWAYS], ["index_mites"]);
  assert.deepEqual(RIM, [143, 211, 255]);
});
test("where: dark ground only; the Adventure's grounds are as light as their tiles", () => {
  for (const [id, lum] of Object.entries(R.MORE_LUM)) { const { w, h, px } = read(`battle/terrain/${id}_fill.png`); assert.ok(Math.abs(mean(px, w, h) - lum) <= 1, id); assert.ok(!(id in GROUND_LUM), id); }
  const on = (id, o) => R.darkGround(() => id, 100, 100, o);
  assert.ok(on("cave_floor") && on("cave_floor_low") && !on("grass") && !on("cobbles") && !on("sand"));
  assert.ok(on("grass", { night: 1 }) && !on("sand", { night: 1 }) && on("stone_floor", { light: "dark" }) && !on("cobbles", { light: "dusk" }));
  assert.ok(R.darkGround((x, y) => (y >= 6 ? "cave_floor" : "high"), 100, 100), "the floor it stands on counts, not the wall behind its head");
  assert.ok(on("sand", { veil: true }), "under a cave's dark everything is");
});
