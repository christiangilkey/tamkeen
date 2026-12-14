// The word, then the sentence, as a review card turns, with the time bar waiting for both
// (web/js/review/flipaudio.js, prototype flip_audio_sequence). A fake clock stands in for setTimeout.
import { test } from "node:test";
import assert from "node:assert/strict";
import { flipAudioSequence, GAP_MS, CLIP_ROOM_MS } from "../../web/js/review/flipaudio.js";
import { shouldHold } from "../../web/js/review/speedstreak.js";

/** A clock moved by hand: wait(ms) as flipAudioSequence takes it, and tick(ms) to let time pass. */
function fakeClock() {
  let now = 0;
  const waits = new Set();
  const wait = (ms) => {
    let resolve;
    const w = { at: now + ms, promise: new Promise((r) => { resolve = r; }) };
    w.fire = resolve;
    w.clear = () => waits.delete(w);
    waits.add(w);
    return w;
  };
  const flush = async () => { for (let i = 0; i < 20; i++) await Promise.resolve(); };
  async function tick(ms) {
    const end = now + ms;
    for (;;) {
      await flush();
      const next = [...waits].filter((w) => w.at <= end).sort((a, b) => a.at - b.at)[0];
      if (!next) break;
      now = next.at;
      waits.delete(next);
      next.fire();
    }
    now = end;
    await flush();
  }
  return { wait, tick, now: () => now, flush };
}

/** A player whose clips end when told to: say(part) logs the start; end(part) ends it. */
function fakePlayer(clock, { fail = [], neverEnds = [] } = {}) {
  const log = [];
  const enders = {};
  let stops = 0;
  const say = (part) => {
    log.push(`${part}@${clock.now()}`);
    if (fail.includes(part)) return Promise.reject(new Error("couldn't load"));
    const ended = new Promise((r) => { enders[part] = r; });
    return Promise.resolve(neverEnds.includes(part) ? { ended: new Promise(() => {}) } : { ended });
  };
  return { log, say, end: (part) => enders[part](), stop: () => { stops++; }, stops: () => stops };
}

const BOTH = [{ part: "word", seconds: 1 }, { part: "sentence", seconds: 3 }];

test("the word plays, then the sentence about 300 ms after it ends; the timer starts after the last clip", async () => {
  const clock = fakeClock();
  const p = fakePlayer(clock);
  const done = [];
  const run = flipAudioSequence({ parts: BOTH, say: p.say, stop: p.stop, onDone: (how) => done.push(`${how}@${clock.now()}`), wait: clock.wait });
  await clock.tick(0);
  assert.deepEqual(p.log, ["word@0"]);
  await clock.tick(900);
  p.end("word");                       // the word ends at 900 ms
  await clock.tick(GAP_MS - 1);
  assert.deepEqual(p.log, ["word@0"], "the sentence waits for the gap");
  await clock.tick(1);
  assert.deepEqual(p.log, ["word@0", `sentence@${900 + GAP_MS}`]);
  assert.equal(run.live(), true, "the timer is still held while the sentence plays");
  assert.deepEqual(done, []);
  await clock.tick(2500);
  p.end("sentence");
  await clock.tick(0);
  assert.deepEqual(done, [`finished@${900 + GAP_MS + 2500}`]);
  assert.equal(run.live(), false);
  assert.equal(await run.done, "finished");
  assert.equal(p.stops(), 0);
});

test("a card without word audio plays only the sentence, at once", async () => {
  const clock = fakeClock();
  const p = fakePlayer(clock);
  let finished = false;
  flipAudioSequence({ parts: [BOTH[1]], say: p.say, onDone: () => { finished = true; }, wait: clock.wait });
  await clock.tick(0);
  assert.deepEqual(p.log, ["sentence@0"]);
  p.end("sentence");
  await clock.tick(0);
  assert.equal(finished, true);
});

test("a clip that fails to load is skipped: the next plays, and the timer then starts", async () => {
  const clock = fakeClock();
  const p = fakePlayer(clock, { fail: ["word"] });
  let finished = false;
  flipAudioSequence({ parts: BOTH, say: p.say, onDone: () => { finished = true; }, wait: clock.wait });
  await clock.tick(GAP_MS);
  assert.deepEqual(p.log, ["word@0", `sentence@${GAP_MS}`]);
  p.end("sentence");
  await clock.tick(0);
  assert.equal(finished, true);
});

test("both failing: the timer starts at once (after the short gap), never stuck", async () => {
  const clock = fakeClock();
  const p = fakePlayer(clock, { fail: ["word", "sentence"] });
  let at = null;
  flipAudioSequence({ parts: BOTH, say: p.say, onDone: () => { at = clock.now(); }, wait: clock.wait });
  await clock.tick(1000);
  assert.equal(at, GAP_MS);
});

test("a say that throws at once is skipped too", async () => {
  const clock = fakeClock();
  let at = null;
  flipAudioSequence({ parts: [BOTH[0]], say: () => { throw new Error("no"); }, onDone: () => { at = clock.now(); }, wait: clock.wait });
  await clock.tick(0);
  assert.equal(at, 0);
});

test("a clip that never says it ended lets the timer go after its length plus some room", async () => {
  const clock = fakeClock();
  const p = fakePlayer(clock, { neverEnds: ["word"] });
  let at = null;
  flipAudioSequence({ parts: [BOTH[0]], say: p.say, onDone: () => { at = clock.now(); }, wait: clock.wait });
  await clock.tick(1000 + CLIP_ROOM_MS - 1);
  assert.equal(at, null);
  await clock.tick(1);
  assert.equal(at, 1000 + CLIP_ROOM_MS);
});

test("a say that never answers (a voice that hangs) also lets the timer go", async () => {
  const clock = fakeClock();
  let at = null;
  flipAudioSequence({ parts: [BOTH[0]], say: () => new Promise(() => {}), onDone: () => { at = clock.now(); }, wait: clock.wait });
  await clock.tick(60000);
  assert.equal(at, 1000 + CLIP_ROOM_MS);
});

test("leaving the card mid-word: the audio is stopped, the sentence never plays", async () => {
  const clock = fakeClock();
  const p = fakePlayer(clock);
  const done = [];
  const run = flipAudioSequence({ parts: BOTH, say: p.say, stop: p.stop, onDone: (how) => done.push(how), wait: clock.wait });
  await clock.tick(400);
  run.cancel(true);                   // answered / skipped / closed
  assert.equal(p.stops(), 1);
  assert.deepEqual(done, ["cancelled"]);
  p.end("word");
  await clock.tick(60000);
  assert.deepEqual(p.log, ["word@0"], "nothing plays over the next card");
  assert.deepEqual(done, ["cancelled"], "onDone only once");
  assert.equal(await run.done, "cancelled");
});

test("leaving during the gap: the sentence never starts", async () => {
  const clock = fakeClock();
  const p = fakePlayer(clock);
  const run = flipAudioSequence({ parts: BOTH, say: p.say, stop: p.stop, wait: clock.wait });
  await clock.tick(500);
  p.end("word");
  await clock.tick(100);
  run.cancel(true);
  await clock.tick(60000);
  assert.deepEqual(p.log, ["word@0"]);
});

test("left while the word was still loading: it is stopped again once it starts", async () => {
  const clock = fakeClock();
  let started;
  const loading = new Promise((r) => { started = r; });
  let stops = 0;
  const run = flipAudioSequence({ parts: BOTH, say: () => loading, stop: () => { stops++; }, wait: clock.wait });
  await clock.tick(0);
  run.cancel(true);
  assert.equal(stops, 1);
  started({ ended: new Promise(() => {}) });  // the load finishes and the word starts playing
  await clock.tick(0);
  assert.equal(stops, 2, "the late-starting word is silenced too");
});

test("a speaker button mid-sequence: the sequence ends without stopping the clip asked for", async () => {
  const clock = fakeClock();
  const p = fakePlayer(clock);
  const done = [];
  const run = flipAudioSequence({ parts: BOTH, say: p.say, stop: p.stop, onDone: (how) => done.push(how), wait: clock.wait });
  await clock.tick(200);
  run.cancel(false);
  assert.equal(p.stops(), 0);
  assert.deepEqual(done, ["cancelled"]);
  p.end("word");
  await clock.tick(60000);
  assert.deepEqual(p.log, ["word@0"]);
});

test("the countdown and the card's clock hold while the word and sentence play", () => {
  const facts = { overlay: false, editing: false, typing: false, flipped: true, toolOpen: false, scrollTop: 0, lineTop: Infinity, viewHeight: 500, atEnd: false };
  assert.equal(shouldHold({ ...facts, listening: true }), true);
  assert.equal(shouldHold({ ...facts, listening: false }), false);
  assert.equal(shouldHold(facts), false, "pages that don't say (older callers) are unchanged");
});
