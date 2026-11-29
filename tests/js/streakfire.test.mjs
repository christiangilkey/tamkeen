// The streak flame (review/fire.js; the owner, 2026-11-28): six hand-drawn stages growing to 30 days, animated, still
// under "reduce motion", paused while the page is hidden, on the Games badge and beside friends' names.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fireClass, fireStage, FIRE_STAGES } from "../../web/js/review/fire.js";

const root = new URL("../../", import.meta.url);
const read = (p) => readFileSync(new URL(p, root), "utf8");

test("the stage grows at 1, 3, 7, 14, 21 and 30 days and stays at the top after 30", () => {
  assert.deepEqual(FIRE_STAGES, [1, 3, 7, 14, 21, 30]);
  const want = { 0: 0, 1: 1, 2: 1, 3: 2, 6: 2, 7: 3, 13: 3, 14: 4, 20: 4, 21: 5, 29: 5, 30: 6, 31: 6, 400: 6 };
  for (const [days, stage] of Object.entries(want)) assert.equal(fireStage(Number(days)), stage, `${days} days`);
  assert.equal(fireStage(undefined), 0);
  assert.equal(fireStage(-3), 0);
});

test("no streak is a grey still flame; today's cards still to do is a still one", () => {
  assert.equal(fireClass(0), "streak-fire s1 cold");
  assert.equal(fireClass(14), "streak-fire s4");
  assert.equal(fireClass(14, { still: true }), "streak-fire s4 still");
  assert.equal(fireClass(0, { still: true }), "streak-fire s1 cold");
});

test("each stage has its 4-frame sheet (12x12 frames side by side) and its hand-drawn source", () => {
  for (let s = 1; s <= 6; s++) {
    const png = readFileSync(new URL(`web/game-art/ui/streak/streak_${s}.png`, root));
    assert.equal(png.readUInt32BE(16), 48, `stage ${s} width`);
    assert.equal(png.readUInt32BE(20), 12, `stage ${s} height`);
    readFileSync(new URL(`game/art-src/ui/streak/streak_${s}.aseprite`, root));
  }
  // the 30+ stage is the white-gold core (the owner's pick, 2026-11-28), no longer the blue one
  for (let f = 1; f <= 4; f++) {
    const plan = read(`game/art-src/ui/streak/plans/streak_6_f${f}.txt`);
    assert.match(plan, /^H=#ffffff$/m, `frame ${f} has the white-hot heart`);
    assert.doesNotMatch(plan, /#3a86e0|#9ad6ff/i, `frame ${f} has no blue`);
  }
});

test("the flicker stops under reduce motion and while the page is hidden; the badge keeps its size", () => {
  const css = read("web/css/app.css");
  assert.match(css, /@media \(prefers-reduced-motion: reduce\) \{ \.streak-fire::before \{ animation: none; \} \}/);
  assert.match(css, /\.page-hidden \.streak-fire::before \{ animation-play-state: paused; \}/);
  assert.match(css, /\.streak-fire\.cold::before, \.streak-fire\.still::before \{ animation: none; \}/);
  for (let s = 2; s <= 6; s++) assert.match(css, new RegExp(`\\.streak-fire\\.s${s}::before \\{ background-image: url\\("\\.\\./game-art/ui/streak/streak_${s}\\.png"\\)`));
  // the box keeps the line's height; the 24px flame overflows it evenly instead of making the pill taller
  assert.match(css, /\.streak-fire \{ --sf-box: 20px;[^}]*height: var\(--sf-box\)/);
  assert.match(read("web/js/review/fire.js"), /visibilitychange/);
});

test("the Games badge, the friends list and the friend bar all show it", () => {
  // (the number has its own slot: writing it into the badge's first <span> put it inside the flame, v0.79.3)
  const home = read("web/js/pages/home.js");
  // the number first, then the flame to its right (the owner, 2026-11-28), in every place
  assert.ok(home.includes('<span class="hero-streak-n"></span>${fireHtml(0)}'), "the number first, then the flame");
  assert.ok(home.includes('el.querySelector(".hero-streak-n").textContent = String(n)'), "the number goes in its slot");
  assert.ok(!home.includes('querySelector("span")'), "nothing picks the badge's first span");
  assert.match(read("web/js/pages/home.js"), /setFire\(el\.querySelector\("\.streak-fire"\), n, \{ still: result\.today === "open" \}\)/);
  assert.match(read("web/js/pages/friends.js"), /class="name-streak[^`]*<b><\/b>\$\{fireHtml\(n\)\}/);
  assert.match(read("web/js/game/friend-bar.js"), /flame\.innerHTML = `<b><\/b>\$\{fireHtml\(n,/);
  // an even pill: 8px from the number, and each stage's box only as wide as its drawing (no empty columns at the end)
  const css = read("web/css/app.css");
  assert.match(css, /\.streak-fire \{[^}]*width: var\(--sf-w\);[^}]*margin-inline-start: var\(--s-4\);/);
  assert.match(css, /@keyframes sf-flicker \{ from \{ background-position-x: var\(--sf-x\); \} to \{ background-position-x: calc\(var\(--sf-x\) - 96px\); \} \}/);
  for (const [s, w, x, y] of [[2, 14, -6, 3], [3, 18, -4, 1], [4, 20, -4, 0]]) assert.match(css, new RegExp(`\\.streak-fire\\.s${s} \\{ --sf-w: ${w}px; --sf-x: ${x}px; --sf-y: ${y}px; \\}`));
});

test("each flame is centred on the number's digits, not sitting low (the owner, 2026-11-28)", () => {
  const css = read("web/css/app.css");
  // the small flames are drawn at the foot of their frame: each stage is lifted by --sf-y (stage 1 by 5px, the default)
  assert.match(css, /\.streak-fire \{[^}]*--sf-y: 5px;/);
  assert.match(css, /\.streak-fire::before \{[^}]*top: calc\(\(var\(--sf-box\) - 24px\) \/ 2 - var\(--sf-y\) \+ var\(--sf-dy, 0px\)\);/);
  assert.match(css, /\.streak-fire\.s5, \.streak-fire\.s6 \{[^}]*--sf-y: 0px; \}/);
  // the game bar follows its digits' middle, 1px below the line's; the friend chip's screen-sized pixel digits sit on the line's
  assert.match(css, /\.name-streak \.streak-fire, \.gb-flame \.streak-fire \{ --sf-box: 16px; \}/);
  assert.match(css, /\.gb-flame \.streak-fire \{ --sf-dy: 1px; \}/);
});

test("a friend's streak number is sharp: the pixel font's plain weight, sized to the screen (the owner, 2026-11-28)", async () => {
  const { pixelNumberSize } = await import("../../web/js/textsize.js");
  // each of the font's pixels (11 to the em) covers a whole number of screen pixels, near 15 css px
  for (const [dpr, size] of [[1, 11], [1.5, 44 / 3], [2, 16.5], [2.625, 44 / 2.625], [3, 44 / 3], [3.5, 55 / 3.5]]) {
    assert.ok(Math.abs(pixelNumberSize(dpr) - size) < 1e-9, `${dpr}x`);
    const per = (pixelNumberSize(dpr) / 11) * dpr;
    assert.ok(Math.abs(per - Math.round(per)) < 1e-9, `${dpr}x: whole screen pixels`);
  }
  assert.equal(pixelNumberSize(undefined), 11);
  const css = read("web/css/app.css");
  assert.match(css, /\.name-streak \{[^}]*font-size: var\(--pixel-num-size\); font-weight: 400;/);
  assert.match(css, /:root \{[^}]*--pixel-num-size: 16\.5px;/); // (a 2x screen's size until the script sets it)
  assert.match(css, /\.name-streak b \{ font-weight: 400; \}/); // (a <b> is bold by default)
  assert.match(read("web/js/app.js"), /applyPixelNumberSize\(\);/);
});
