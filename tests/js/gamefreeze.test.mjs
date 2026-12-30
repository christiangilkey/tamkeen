// Run with: node --test tests/js/
// "We need an optimization update, my game keeps getting all frozen" (the owner, Android phone, 2026-12-04).
//
// 1. The game stopped on the page's "hidden" and waited for "shown". A phone that never says "shown" again (the
//    flashcards' timer froze the same way, cf9e19dc4) left a live battle standing still with the app in front, the
//    farm's and pond's spot-check clocks stopped, no study time counted and the moving colourings still. Reproduced in
//    headless Edge (side-session notes game-freeze/soak_cases.py case_stuck): before, the battle's clock stayed at
//    3.02 s for 3 s with the page saying "hidden"; after, it ran on (3.55 -> 5.2 s).
// 2. A scene loop that booked its next frame last stopped for good on one frame's error (the battle, the farm).
// 3. cue-ui.js kept every closed farm and pond, whole, for the rest of the session (+137 nodes and +18 listeners a
//    farm visit, +87 / +12 a pond visit, measured after garbage collection).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { awayWatch, HERE_MS, FRAME_MS } from "../../web/js/game/away.js";

const src = (f) => readFileSync(new URL(`../../web/js/${f}`, import.meta.url), "utf8");

test("a phone stuck on \"hidden\": the app counts as in front again once a frame is drawn or the player taps", () => {
  const doc = { hidden: false };
  let now = 0;
  const w = awayWatch(doc, { now: () => now });
  assert.equal(w.away, false, "shown");
  doc.hidden = true; w.hid(); // (the phone shows another app)
  now = 5000;
  assert.equal(w.away, true, "really away: no frames, no taps");
  // the app comes back but the phone never says "shown" (the owner's freeze): before, everything stayed stopped here
  w.drew(); // (a scene draws: a hidden page is given no frames)
  assert.equal(w.away, false, "a frame drawn: in front");
  now += FRAME_MS - 1; assert.equal(w.away, false);
  now += 1; assert.equal(w.away, true, "no frame for a while and no tap: away again");
  w.acted(); // (a tap)
  now += HERE_MS - 1; assert.equal(w.away, false, "a tap: in front for a minute");
  now += 1; assert.equal(w.away, true);
  w.acted(); w.drew();
  w.hid(); // (the page says "hidden" anew: the trust ends at once)
  assert.equal(w.away, true);
  doc.hidden = false;
  assert.equal(w.away, false, "the page saying shown is believed at once");
});

test("no scene's frame loop asks the page whether it is hidden; only away.js and the moment of hiding do", () => {
  const dir = new URL("../../web/js/game/", import.meta.url);
  const allowed = [
    /document\.addEventListener\("visibilitychange", \(\) => \{\n {4}if \(document\.hidden\) \{ hiddenAt = Date\.now\(\); return; \}/, // game.js: a new study session after a long time away
    /document\.addEventListener\("visibilitychange", \(\) => \{ if \(document\.hidden && saveTimer\) store\(\); \}\)/, // game.js: save as the app goes
    /const onHide = \(\) => \{ if \(document\.hidden && card && !card\.done\) choose\(null\); \};/, // fishing-ui.js: an open card counts as too slow
    /const onHide = \(\) => \{ if \(document\.hidden && b\.quiz && quizShown\) settle\(E\.answer\(b, null\), null\); \};/, // livebattle-ui.js: the same
    /document\.addEventListener\("visibilitychange", \(\) => \{ if \(document\.visibilityState === "visible"\) healArt\(\); \}\);/, // render.js: missing pictures asked for again on return
    /const away = \(e\) => \{ if \(e\.type === "pagehide" \|\| document\.hidden\) K\.save\(\); \};/, // advkeep.js: an Adventure run saved as the app goes (prototype adv_resume)
  ];
  for (const f of readdirSync(dir).filter((x) => x.endsWith(".js") && x !== "away.js")) {
    let js = readFileSync(new URL(f, dir), "utf8");
    for (const a of allowed) js = js.replace(a, "");
    assert.doesNotMatch(js, /document\.hidden|visibilityState/, `${f} asks document.hidden outside the moment of hiding (use away.js appAway)`);
  }
  assert.match(src("game/livebattle-ui.js"), /const paused = \(\) => pausedBy > 0 \|\| still;/, "the battle is held only by its own boxes and by a window over it (safewindow.js)");
});

test("the clocks and the keys ask away.js afresh", () => {
  assert.match(src("game/reviewplay.js"), /const covered = \(\) => appAway\(\) \|\| \[\.\.\.document\.querySelectorAll\(COVERS\)\]\.some\(\(box\) => box\.getClientRects\(\)\.length > 0\);/,
    "the spot check's clock: and a box only while it is on screen");
  assert.match(src("game/game.js"), /if \(appAway\(\) \|\| !active\(\)\) return;/, "study time");
  assert.match(src("game/render.js"), /if \(appAway\(\)\) continue;/, "the moving colourings");
  assert.match(src("game/habitat.js"), /!canvas\.getClientRects\(\)\.length \|\| appAway\(\)\) return false;/, "walking with the keys");
  // the village's slow timer stands in when the frames have stopped, not on the page's word
  assert.match(src("game/habitat.js"), /timer = setInterval\(\(\) => \{ const now = performance\.now\(\); if \(now - last0 > 900\) \{ tick\(0\.1, now\); last0 = now; \} \}, 1000\);/);
});

/** The whole of function `name` in `js`, to the line indented as far that closes it. */
function body(js, name) {
  const at = js.indexOf(`function ${name}(`);
  assert.ok(at >= 0, name);
  const indent = js.slice(js.lastIndexOf("\n", at) + 1, at).match(/^\s*/)[0];
  return js.slice(at, js.indexOf(`\n${indent}}\n`, at));
}
/** The first lines of function `name` in `js`. */
function head(js, name, lines = 9) {
  const at = js.indexOf(`function ${name}(`);
  assert.ok(at >= 0, name);
  return js.slice(at).split("\n").slice(0, lines).join("\n");
}

test("every scene loop books its next frame before drawing, so one frame's error can't stop it for good", () => {
  const loops = [["game/habitat.js", "loop"], ["game/fishing-ui.js", "loop"], ["game/tavern.js", "loop"], ["game/aquarium.js", "frame"],
    ["game/livebattle-ui.js", "frame"], ["game/farmpage.js", "draw"], ["game/farm-ui.js", "draw"]];
  for (const [f, name] of loops) {
    const top = head(src(f), name);
    assert.match(top, /requestAnimationFrame\((loop|frame|draw)\)/, `${f} ${name}`);
  }
  const lb = src("game/livebattle-ui.js"), farm = src("game/farmpage.js");
  assert.match(lb, /try \{ frameNow\(now\); \} catch \(err\) \{ if \(!frameFailed\) \{ frameFailed = true; console\.error\("Battle frame failed:", err\); \} \}/);
  assert.match(farm, /try \{ drawNow\(at\); if \(at < now\) framePrev = 0; \} catch \(err\) \{ if \(!drawFailed\) \{ drawFailed = true; console\.error\("Farm frame failed:", err\); \} \}/);
  assert.doesNotMatch(body(lb, "frameNow"), /requestAnimationFrame\(frame\)/, "booked once a frame, not twice");
  assert.doesNotMatch(body(farm, "drawNow"), /requestAnimationFrame\(draw\)/);
  // a farm whose screen was taken away (a live battle opening over it removes it) stops instead of drawing for ever
  assert.match(head(farm, "draw"), /if \(!wrap\.isConnected\) \{ close\(\); return; \}/);
});

test("the controller's ring list lets a closed screen go (it held every farm and pond, whole)", () => {
  const cue = src("game/cue-ui.js");
  const code = cue.slice(cue.indexOf("const rings = new Map();"), cue.indexOf("function liveRings()"));
  const { rings, ringsFor } = new Function(`${code.replace("export function", "function")}; return { rings, ringsFor };`)();
  const farm = { isConnected: true }, pond = { isConnected: true };
  ringsFor(farm, [{ key: "a" }]);
  ringsFor(pond, [{ key: "b" }]);
  assert.equal(rings.size, 2);
  farm.isConnected = false; // (the farm closed)
  ringsFor(pond, [{ key: "c" }]);
  assert.deepEqual([...rings.keys()], [pond], "the closed farm is let go at the next call");
  ringsFor(pond, []);
  assert.equal(rings.size, 0, "no rings: nothing kept");
});
