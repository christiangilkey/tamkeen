// Run with: node --test tests/js/carddrag.test.mjs
// A move card dragged into the fight (prototype card_drag: cardhand.js, carddrag.js, cardpixels.js).
import { ON } from "./fixtures/before-new-year.mjs";
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { DRAG_PX, FLICK_MS, handFingers } from "../../web/js/game/cardhand.js";
import { PIXELS, curve, leavesAt, wayOf } from "../../web/js/game/cardpixels.js";
import { TEACH_FROM, riseOf } from "../../web/js/game/carddrag.js";
import { PROTOTYPES } from "../../web/js/prototype.js";
const LIVE = readFileSync(new URL("../../web/js/game/livebattle-ui.js", import.meta.url), "utf8");

/** A hand on a phone 360 wide, the fight over y 400. */
function hand({ stays = [] } = {}) {
  const strips = [0, 1, 2, 3].map((i) => ({ left: 8 + i * 86, right: 8 + (i + 1) * 86, top: 500, bottom: 620 })), log = [], y = new Map();
  const drag = { start: (i, id, x, at) => { if (stays.includes(i)) return false; log.push(`lift ${i}`); y.set(id, at); return true; }, move: (id, x, at) => y.set(id, at), over: (id) => y.get(id) < 400, home: () => log.push("home") };
  const f = handFingers({ strips: () => strips, hold: (i) => log.push(`hold ${i}`), drop: () => log.push("drop"), play: (i, id, far) => log.push(`play ${i}${far ? " far" : ""}`), drag });
  return { f, log, take: () => log.splice(0) };
}

test("a tap and a hold are what they were", () => {
  const { f, take } = hand();
  f.down(1, 130, 560, 0); f.move(1, 134, 560 - DRAG_PX + 1, 40); f.up(1, 134, 549, 80);
  assert.deepEqual(take(), ["hold 1", "play 1"]);
  f.down(1, 130, 560, 1000); f.up(1, 130, 560, 1900);
  assert.deepEqual(take(), ["hold 1", "play 1"]);
});
test("up and more up than sideways lifts the card; let go over the fight it is played, once", () => {
  const { f, take } = hand();
  f.down(1, 130, 560, 0); f.move(1, 130 + DRAG_PX + 3, 560 - DRAG_PX, 60);
  assert.deepEqual(take().filter((x) => /lift/.test(x)), [], "more sideways than up: it stays in the hand");
  f.move(1, 136, 540, 90); f.move(1, 180, 380, 600); f.up(1, 180, 380, 700); f.up(1, 180, 380, 710);
  assert.deepEqual(take(), ["lift 1", "play 1 far"], "and it never changes to the card it passes over");
});
test("dragged back, or let go below the fight, nothing is used", () => {
  const { f, take } = hand();
  f.down(1, 130, 560, 0); f.move(1, 130, 500, 200); f.move(1, 130, 350, 500); f.move(1, 130, 470, 900); f.up(1, 130, 470, 1000);
  assert.deepEqual(take(), ["hold 1", "lift 1", "drop", "home"]);
});
test("a press plays its card however the finger rolls: up, down and sideways, quick or slow", () => {
  const { f, take } = hand();
  let at = 0;
  for (const up of [0, 8, 15, 30, 50, 60, -8, -15, -25]) for (const side of [0, 8, 15, -15, -20]) for (const ms of [40, 90, 200, 340, 700, 1200]) {
    at += 5000;
    f.down(1, 137, 560, at);
    for (let k = 1; k <= 4; k++) f.move(1, 137 + (side * k) / 4, 560 - (up * k) / 4, at + (ms * k) / 5);
    f.up(1, 137 + side, 560 - up, at + ms);
    const got = take().filter((x) => !/^(hold|lift)/.test(x));
    assert.equal(got.length, 1, `${up} up, ${side} sideways, ${ms} ms: ${got}`); assert.match(got[0], /^play 1/);
  }
});
test("slid onto the next card and let go low it plays; only brought down it goes back", () => {
  const { f, take } = hand();
  f.down(1, 80, 600, 0); f.move(1, 130, 602, 200); f.up(1, 130, 602, 500); assert.equal(take().at(-1), "play 1");
  f.down(1, 80, 560, 0); f.move(1, 130, 565, 200); f.up(1, 130, 600, 500); assert.equal(take().at(-1), "drop");
});
test("a finger whose letting go was never told doesn't lock the hand", () => {
  const { f, take } = hand();
  f.down(1, 130, 560, 0); take(); assert.equal(f.down(1, 220, 560, 900), true); f.up(1, 220, 560, 950);
  assert.deepEqual(take(), ["drop", "hold 2", "play 2"]);
});
test("a press a moment too early is remembered, one that can't go says so", () => {
  const use = LIVE.slice(LIVE.indexOf("  function use(slot, heavy = false"), LIVE.indexOf("  const onKey = (e)"));
  assert.match(use, /if \(early\(\)\) \{ wish = /, "after an answer, after a window");
  assert.match(use, /s\.left <= SOON_S && PASSES\.includes\(s\.why\)\) \{ wish = /);
  assert.match(use, /\{ cannot\(id, s\); return; \}/);
  assert.match(LIVE, /if \(wish\) wishTick\(now\);/);
  for (const line of use.split("\n").filter((x) => /return;/.test(x) && !/b\.over|b\.quiz|b\.aiming|!id/.test(x))) assert.match(line, /wish|cannot/, `silent: ${line}`);
});
test("a quick flick still plays, wherever it is let go", () => {
  const { f, take } = hand();
  f.down(1, 130, 560, 0); f.move(1, 130, 510, 90); f.up(1, 130, 505, FLICK_MS - 50);
  assert.deepEqual(take(), ["hold 1", "lift 1", "play 1 far"]);
});
test("taken away (a call, a box, the end of the fight): home, nothing used", () => {
  const { f, take } = hand();
  f.down(1, 130, 560, 0); f.move(1, 130, 350, 500); f.cancel(1); f.up(1, 130, 350, 600);
  assert.deepEqual(take(), ["hold 1", "lift 1", "drop", "home"]);
  f.down(1, 130, 560, 0); f.move(1, 130, 350, 500); f.down(2, 300, 560, 510); take(); f.clear();
  assert.deepEqual(take(), ["drop", "home", "drop"], "the dragged one flies home, the pressed one is only let go");
});
test("two fingers are each their own", () => {
  const { f, take } = hand();
  f.down(1, 40, 560, 0); f.move(1, 40, 350, 400); f.down(2, 300, 560, 420); f.up(2, 300, 560, 480); f.up(1, 40, 350, 500);
  assert.deepEqual(take(), ["hold 0", "lift 0", "hold 3", "play 3", "play 0 far"]);
});
test("a card that has gone off already isn't lifted", () => {
  const { f, take } = hand({ stays: [1] });
  f.down(1, 130, 560, 0); f.move(1, 130, 500, 900); f.move(1, 130, 350, 950); f.up(1, 130, 350, 1000);
  assert.deepEqual(take(), ["hold 1", "play 1"], "as it was before (the page plays nothing twice)");
});
test("off, a flick goes off as the finger moves, as before", () => {
  const log = [], f = handFingers({ strips: () => [{ left: 0, right: 90, top: 500, bottom: 620 }], hold() {}, drop() {}, play: (i) => log.push(i) });
  f.down(1, 30, 560, 0); f.move(1, 30, 520, 100); assert.deepEqual(log, [0]);
});
test("the pixels: at most 120, all there before the time is up, the card's foot over the finger", () => {
  for (const { grid, ms } of Object.values(PIXELS)) {
    const n = grid[0] * grid[1];
    assert.ok(n <= 120 && ms <= 450);
    for (let i = 0; i < n; i++) { assert.ok(leavesAt(i, grid) >= 0); assert.equal(wayOf(i, 0, grid), 0); assert.equal(wayOf(i, 0.9, grid), 1); }
  }
  assert.deepEqual(curve({ x: 0, y: 9 }, { x: 4, y: 1 }, 0), { x: 0, y: 9 }); assert.deepEqual(curve({ x: 0, y: 9 }, { x: 4, y: 1 }, 1), { x: 4, y: 1 });
  assert.equal(riseOf(0, 70), 0); assert.equal(riseOf(500, 70), 70); assert.equal(riseOf(-30, 70), 0);
});
test("hidden, never taught in the first fights, and stopped with the fight", () => {
  assert.equal(ON.card_drag, true);
  assert.ok(TEACH_FROM >= 3);
  assert.match(LIVE, /DRAG\.on\(\) && \(\(paused\(\) && !resting\(\)\) \|\| b\.quiz \|\| b\.over/);
});
