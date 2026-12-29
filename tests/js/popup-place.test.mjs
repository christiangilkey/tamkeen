// Run with: node --test tests/js/
// Where the word popup stands (web/js/popupplace.js). The owner, 2026-12-28, on the computer: a long answer's popup ran past
// the bottom of the window, so "I have no way of like actually clicking save". It must stay inside whatever the word's place,
// the window's height and the length of the answer.
import { test } from "node:test";
import assert from "node:assert/strict";
import { GOOD, TALLEST, placePopup, popupRoom, tallest } from "../../web/js/popupplace.js";

const at = (x, y, w = 60, h = 30) => ({ left: x, top: y, right: x + w, bottom: y + h });
const screenOf = (w, h) => ({ left: 0, top: 0, right: w, bottom: h });

test("wherever the word is and however long the answer, the whole popup is inside", () => {
  for (const [W, H] of [[1366, 768], [1280, 600], [1000, 450], [1093, 614], [911, 512], [667, 300], [740, 360]]) {
    const room = screenOf(W, H), cap = tallest(H);
    for (const natural of [90, 220, 400, 700, 1500]) for (let x = 0; x < W; x += 97) for (let y = 0; y < H; y += 23) for (const side of ["", "below", "above"]) {
      const word = at(x, y), p = placePopup({ word, room, width: 420, natural, cap, side });
      const why = JSON.stringify({ W, H, natural, word, side, p });
      assert.ok(p.top >= 0 && p.top + p.height <= H && p.left >= 0 && p.left + 420 <= W, why);
      assert.ok(p.height >= Math.min(natural, cap, GOOD, H - 16) - 0.001, `room for the buttons and some of the answer: ${why}`);
      if (p.side === "below") assert.ok(p.top >= word.bottom, `not over its word: ${why}`);
      if (p.side === "above") assert.ok(p.top + p.height <= word.top, `not over its word: ${why}`);
    }
  }
});

test("the owner's picture: a word low in a window with a long answer, too tall for either side", () => {
  // (before, it was put under the word at its full height: 330 + 460 > 700)
  const p = placePopup({ word: at(200, 330), room: screenOf(1200, 700), width: 420, natural: 640, cap: tallest(700) });
  assert.equal(p.side, "below");
  assert.equal(p.top + p.height, 692);
});

test("it stays on its side as its answer comes in, unless that side is too low for it", () => {
  const room = screenOf(1200, 900), word = at(300, 500), cap = tallest(900);
  assert.equal(placePopup({ word, room, width: 420, natural: 90, cap }).side, "below");
  assert.equal(placePopup({ word, room, width: 420, natural: 450, cap, side: "below" }).side, "above", "whole above, cut short below");
  assert.equal(placePopup({ word: at(300, 300), room, width: 420, natural: 200, cap, side: "above" }).side, "above");
});

test("its limit: most of a low window, never more than it was in a high one", () => {
  assert.equal(tallest(1200), TALLEST);
  assert.equal(tallest(450), GOOD);
  assert.equal(tallest(768), 768 * 0.6);
});

test("it keeps to its own box where it fits, then to what is seen, then to the whole window", () => {
  const screen = screenOf(1000, 700), host = { left: 0, top: 80, right: 1000, bottom: 560 };
  assert.deepEqual(popupRoom({ screen, host, want: 400 }), { room: host, over: false }, "the player's controls stay free");
  const low = { left: 0, top: 80, right: 1000, bottom: 280 };
  assert.deepEqual(popupRoom({ screen, host: low, want: 400 }), { room: screen, over: false }, "past a low box that cuts nothing off");
  assert.deepEqual(popupRoom({ screen, host: low, clips: [low], want: 400 }), { room: screen, over: true }, "laid over the page when its box would cut it off");
  const beside = { left: 560, top: 80, right: 1000, bottom: 280 };
  assert.deepEqual(popupRoom({ screen, host: beside, clips: [beside], want: 400 }), { room: { ...screen, left: 560 }, over: true }, "never over the video beside a transcript");
  assert.deepEqual(popupRoom({ screen, host: low, clips: [low], want: 100 }), { room: low, over: false }, "a short one still fits");
});
