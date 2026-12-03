// The farm and the battles lagging on Safari (DLI students, 2026-12-02: "farming lags and slows down a lot", battles
// with "some jitters", the farm open next to a review in the web app). What was found and fixed, so it stays fixed.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const src = (p) => readFileSync(new URL(`../../web/${p}`, import.meta.url), "utf8");

test("the review's two soft lights are gradients drawn once, not a blur filter redrawn on every frame of the turning", () => {
  const css = src("css/review.css");
  const rule = css.slice(css.indexOf(".rv-bg::before, .rv-bg::after {"), css.indexOf("@keyframes rv-orbit"));
  assert.ok(rule.length > 100);
  assert.doesNotMatch(rule, /filter:\s*blur/, "no blur filter on the turning lights");
  assert.match(rule, /radial-gradient\(closest-side, rgb\(var\(--blob\)\) calc\(30vmax - 210px\)/, "the blurred edge as a gradient");
  assert.match(rule, /rgba\(var\(--blob\), \.5\) 30vmax/, "half strength on the circle's own edge, as the blur had");
  assert.match(rule, /width: calc\(60vmax \+ 420px\)/, "the box 3 blurs bigger all round");
  assert.match(css, /\.rv\.golden \.rv-bg::before \{ --blob: 255, 177, 31; \}/, "a Golden hour still turns them gold");
});

test("the farm page draws at the screen's own pixels (up to 3 to an art pixel), and works out its plots once a frame", () => {
  const p = src("js/game/farmpage.js");
  assert.match(p, /PX = Math\.min\(3, Math\.round\(k \* dpr\)\);\n    canvas\.width = sceneW\(\) \* PX; canvas\.height = sceneH\(\) \* PX;/);
  assert.match(p, /ctx\.setTransform\(PX, 0, 0, PX, 0, 0\);/);
  assert.match(p, /px: PX, lens: false/, "the finish's dust and fireflies on the same grid");
  assert.doesNotMatch(p, /sceneW\(\) \* 3|setTransform\(3,/);
  const draw = p.slice(p.indexOf("  function draw(now) {"), p.indexOf("  // ----- a plot tapped"));
  assert.doesNotMatch(draw, /keys\(\)|moments\.find\(|y < sceneH\(\)/, "no new lists or functions for every plot of every frame");
});

test("the village under a sheet (the farm, the pond, a battle) is drawn without its lighting", () => {
  const h = src("js/game/habitat.js");
  assert.match(h, /if \(under && now - last0 < 500\) return;\n    underSheet = under;/);
  assert.match(h, /!inCave\(\) && !underSheet \? lightLevel\(now\) : "off"/);
});

test("a battle no longer fills the whole window before the ground, nor copies each frame once the arena is in", () => {
  const lb = src("js/game/livebattle-ui.js");
  const draw = lb.slice(lb.indexOf("  function draw(now, dt) {"), lb.indexOf("  /** The marks on the ground"));
  assert.doesNotMatch(draw, /ctx\.fillRect\(0, 0, viewport\.w, viewport\.h\)/, "only the strips beyond the arena's edges");
  assert.match(lb, /g\.clearRect\(0, 0, W, H\);\n[^\n]*\n[^\n]*\n    g\.fillStyle = BEYOND;\n    g\.fillRect\(0, 0, W, H\);/, "the ground has that colour under it");
  assert.match(lb, /const gated = !arenaIn \|\| !gate\.settled;/);
  assert.match(src("js/game/render.js"), /get settled\(\) \{ return scene !== null && shown === scene && !fade; \}/);
  assert.match(lb, /const ta = terrainOf\(layer\.terrain\);/, "a terrain's pictures worked out once");
  assert.doesNotMatch(lb, /draw: \(\) => draw(Prop|Creature|Flying)/, "no new function for each thing of each frame");
});

test("the vignette is filled only round its white middle, where multiplying changes nothing", () => {
  const ui = src("js/game/lighting-ui.js");
  assert.match(ui, /const vr = vin - 2;/);
  assert.match(ui, /ctx\.fill\("evenodd"\);/);
});

test("the vignette darkens the corners on a tall screen too, not the middle (a phone held upright)", () => {
  const ui = src("js/game/lighting-ui.js");
  assert.match(ui, /const vin = Math\.min\(W, H\) \* 0\.45, vout = Math\.max\(W, H\) \* 0\.62;/, "the inner circle always the smaller");
  assert.match(ui, /createRadialGradient\(W \/ 2, H \* 0\.55, vin, W \/ 2, H \* 0\.55, vout\)/);
  assert.doesNotMatch(ui, /createRadialGradient\(W \/ 2, H \* 0\.55, H \* 0\.45, W \/ 2, H \* 0\.55, W \* 0\.62\)/);
  // on a wide view (W >= H) the circles are what they were: H * 0.45 and W * 0.62
  for (const [W, H] of [[320, 144], [1764, 1408], [600, 600]]) {
    assert.equal(Math.min(W, H) * 0.45, H * 0.45);
    assert.equal(Math.max(W, H) * 0.62, W * 0.62);
  }
});
