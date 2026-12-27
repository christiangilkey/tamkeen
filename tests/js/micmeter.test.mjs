// The microphone meter of a voice call (web/js/micmeter.js; prototype call_mic_meter): the bars move with sound and with
// nothing else, and a microphone that gives nothing is told from a learner who is quiet.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

import { BARS, WAIT_MS, height, micMeter } from "../../web/js/micmeter.js";
import { PROTOTYPES } from "../../web/js/prototype.js";

const read = (p) => readFileSync(new URL(`../../${p}`, import.meta.url), "utf8");
const feed = (m, rms, pieces) => { for (let i = 0; i < pieces; i++) m.push(rms); };
/** `ms` of the call go by, looked at every 200 ms, with a piece of `rms` before each look (null: no piece at all). */
function pass(m, clock, ms, rms, o) {
  let out = false;
  for (let i = 0; i < ms / 200; i++) { if (rms !== null) m.push(rms); out = m.unheard(clock.now += 200, o); }
  return out;
}

test("a hidden prototype, in every version", () => {
  assert.equal(PROTOTYPES.call_mic_meter.released, false);
  assert.match(read("mobile/scripts/build-www.mjs"), /"js\/micmeter\.js"/);
});

test("speech stands high, a quiet room lies flat", () => {
  assert.equal(height(0), 0);
  assert.equal(height(NaN), 0);
  assert.equal(height(0.002), 0, "a quiet room");
  assert.ok(height(0.03) > 0.4 && height(0.03) < 0.7, "normal speech");
  assert.ok(height(0.1) > 0.75, "a loud vowel");
  assert.equal(height(1), 1);
});

test("the bars are what was heard, newest last, and nothing else moves them", () => {
  const m = micMeter();
  assert.deepEqual(m.bars, Array(BARS).fill(0));
  feed(m, 0.05, 2);
  assert.equal(m.bars.at(-1), height(0.05));
  assert.equal(m.bars.at(-2), 0);
  feed(m, 0, BARS * 2);
  assert.deepEqual(m.bars, Array(BARS).fill(0));
  assert.equal(m.push(0), false);
  assert.equal(m.push(0), false, "flat stays flat: nothing to draw");
  const calm = micMeter({ calm: true });
  feed(calm, 0.05, 5);
  assert.equal(calm.bars.at(-1), 0, "less motion: slower steps");
  feed(calm, 0.05, 1);
  assert.equal(calm.bars.at(-1), height(0.05), "... but the same sound");
});

test("a microphone that never gives a sound is told after some seconds of the learner's turn", () => {
  const m = micMeter(), c = { now: 1000 };
  assert.equal(pass(m, c, WAIT_MS.never - 200, 0), false);
  assert.equal(pass(m, c, 600, 0), true);
  assert.equal(pass(m, c, 200, 0.002), false, "one sound, even a quiet one, and it is over");
  const none = micMeter(), d = { now: 1000 };
  assert.equal(pass(none, d, WAIT_MS.never + 400, null), true, "nor when no piece comes at all");
});

test("a quiet learner isn't a dead microphone", () => {
  const m = micMeter(), c = { now: 1000 };
  assert.equal(pass(m, c, 60000, 0.0008), false, "the hiss of a room");
  assert.equal(pass(m, c, WAIT_MS.never + 2000, 0), false, "heard before: some phones send nothing between words");
  assert.equal(pass(m, c, WAIT_MS.heard, 0), true);
});

test("the AI's turn and being muted don't count, and the device's own word is quicker", () => {
  const m = micMeter(), c = { now: 1000 };
  assert.equal(pass(m, c, 30000, 0, { yours: false }), false);
  assert.equal(pass(m, c, 30000, 0, { muted: true }), false);
  assert.equal(pass(m, c, WAIT_MS.off + 200, 0, { off: true }), true);
  m.clear({ mic: true });
  assert.equal(pass(m, c, 1000, 0, { off: true }), false, "another microphone: from the start");
});

test("a page that slept doesn't count its sleep", () => {
  const m = micMeter(), c = { now: 1000 };
  pass(m, c, 1000, 0);
  c.now += 3600e3;
  assert.equal(m.unheard(c.now, {}), false);
});

test("the call's own microphone is measured, no second one is asked for", () => {
  assert.ok(!/getUserMedia|AudioContext|setInterval|requestAnimationFrame/.test(read("web/js/micmeter.js").replace(/\/\/.*/g, "")));
  assert.match(read("web/js/components/voicecall.js"), /onLevel: \(n\) => \(full && full\.meter\)/);
});
