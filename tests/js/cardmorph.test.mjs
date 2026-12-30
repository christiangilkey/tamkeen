// The hand's card becomes the word card (prototype "cards_morph"; web/js/game/cardmorph.js draws it, cardmorph-ui.js stages
// it, papyruscard.js says when): that it ends on the page's own card, that a press or an ending leaves nothing behind, and
// that it is one time long whatever the word.
import { ON } from "./fixtures/before-new-year.mjs";
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { MORPH, MORPH_MS, morphFrame, planMorph, readsLeft, runMorph } from "../../web/js/game/cardmorph.js";
import { newCardShow } from "../../web/js/game/papyruscard.js";
import { PROTOTYPES } from "../../web/js/prototype.js";

const read = (p) => readFileSync(new URL(`../../${p}`, import.meta.url), "utf8");
/** A picture `w` x `h` whose pixels are `at(x, y)`: [r, g, b, a]. */
const picture = (w, h, at) => {
  const data = new Uint8ClampedArray(w * h * 4);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) data.set(at(x, y), (y * w + x) * 4);
  return { width: w, height: h, getContext: () => ({ getImageData: () => ({ data }) }) };
};
const S = 3, W = 122, H = 112;
/** A word of `n` letters, `lines` lines of them, each a block of ink; `rtl`: its first letter at the right. */
function word(n, { lines = 1, rtl = false } = {}) {
  const per = Math.ceil(n / lines), w = per * 24, h = lines * 40, letters = [];
  for (let i = 0; i < n; i++) { const c = i % per, x = (rtl ? per - 1 - c : c) * 24, y = Math.floor(i / per) * 40; letters.push({ x0: 30 + x, x1: 30 + x + 20, y0: 60 + y, y1: 60 + y + 30 }); }
  return { pic: picture(w, h, (x, y) => [46, 34, 47, x % 24 < 20 && y % 40 < 30 && Math.floor(y / 40) * per + Math.floor(x / 24) < n ? 255 : 0]), x: 30, y: 60, w, h, k: 1, letters };
}
const art = picture(25, 14, (x, y) => ((x + y) % 3 ? [250, 200, 120, 255] : [40, 40, 60, 255]));
const fromHand = { x: 300, y: 500, s: 3, turn: 5, leans: [5, 0].map((deg) => ({ deg, pic: { width: 60, height: 70, deg }, w: 150, h: 180 })), pic: art };
const planFor = (w) => planMorph(fromHand, { w: W, h: H, s: S, paper: { width: W, height: H }, word: w, rtl: !!w && readsLeft(w.letters) }, { colours: ["#111111", "#222222", "#333333"] });
/** Paper that remembers which of the word card's cells are covered. */
function cover() {
  const on = new Set(), each = (x, y, w, h, fn) => { for (let j = Math.max(0, y); j < Math.min(H, y + h); j++) for (let i = Math.max(0, x); i < Math.min(W, x + w); i++) fn(i + j * W); };
  const seen = [];
  return { on, seen, pen: { wipe() { on.clear(); seen.length = 0; }, rect(x, y, w, h) { each(x, y, w, h, (n) => on.add(n)); }, hole(x, y, w, h) { each(x, y, w, h, (n) => on.delete(n)); }, img(im, a, b, c, d, x, y, w, h) { seen.push(im); each(Math.round(x), Math.round(y), Math.round(w), Math.round(h), (n) => on.add(n)); } } };
}

test("the switch is off, and it needs the hand and the papyrus cards", () => {
  assert.equal(ON.cards_morph, true);
  const live = read("web/js/game/livebattle-ui.js");
  assert.match(live, /morph: HAND && feature\("cards_morph"\) \? newMorph\(/);
  assert.match(live, /const HAND = feature\("cards_hand"\) && feature\("papyrus_cards"\)/);
});

test("it begins as the hand's card where it stood, and ends as the page's own card with nothing over it", () => {
  const p = planFor(word(5)), { on, seen, pen } = cover();
  assert.equal(morphFrame(0, p, pen).real, false);
  assert.deepEqual(seen.map((x) => x.deg), [5], "leaning as it did, and nothing else");
  assert.equal(morphFrame(MORPH.grown - 1, p, pen).real, false, "the real card isn't seen while the sheet still grows");
  assert.equal(morphFrame(MORPH.grown, p, pen).real, true);
  assert.equal(on.size, W * H, "it lies under a whole sheet the moment it is there");
  assert.deepEqual(morphFrame(MORPH.end, p, pen), { real: true, bits: 0 });
  assert.equal(on.size, 0);
});

for (const [say, w] of [["a short word", word(5)], ["one letter", word(1)], ["right to left", word(6, { rtl: true })], ["a long sentence", word(96, { lines: 8 })], ["no text at all", null]]) {
  test(`${say}: the letters stand open by the time it can be read, and it is as long as any other`, () => {
    const p = planFor(w), { on, pen } = cover();
    morphFrame(MORPH.read, p, pen);
    if (w) for (const l of w.letters) {
      const cx = Math.round((l.x0 + l.x1) / 2 / S), cy = Math.round((l.y0 + l.y1) / 2 / S);
      if (cx < W && cy < H) assert.ok(!on.has(cx + cy * W), `a letter at ${cx}, ${cy} is still covered`);
    }
    assert.ok(p.bits.length <= 500, `${p.bits.length} pixels at once`);
    let last = null;
    for (let t = 0; t < MORPH.end; t += 16) last = morphFrame(t, p, pen);
    assert.equal(last.bits, 0, "none still on its way as it ends");
  });
}

test("a picture of another size, in smaller pixels, opens as large and is whole until it breaks", () => {
  const p = planMorph({ ...fromHand, px: 2, pic: picture(38, 26, (x, y) => ((x + y) % 3 ? [250, 200, 120, 255] : [40, 40, 60, 255])) }, { w: 183, h: 168, s: 2, paper: { width: 183, height: 168 }, word: word(5) }, { colours: ["#111111", "#222222", "#333333"] });
  assert.deepEqual([p.at.w * 2, p.at.h * 2], [38 * 2 * 2, 26 * 2 * 2], "twice its size in the hand, in px");
  assert.equal(p.stays.length, 38 * 26);
  assert.ok(p.bits.length <= 500);
  const { pen } = cover();
  assert.equal(morphFrame(MORPH.read + 100, p, pen).bits, 0);
});

test("nothing on the word card can be pressed before it is there: the reviewer waits, as under a spot check", () => {
  assert.match(read("web/js/game/battlecard.js"), /wait: show\.waits \}/);
  assert.match(read("web/js/game/reviewplay.js"), /hold: \(\) => [^\n]*moves\.wait\(\)/);
  assert.match(read("web/js/game/livebattle-ui.js"), /if \(SHOWS && SHOWS\.morphs && b\.quiz && b\.quiz\.card\) return;/);
});

test("which way a text runs is seen from its letters, one line of them", () => {
  assert.equal(readsLeft(word(6).letters), false);
  assert.equal(readsLeft(word(6, { rtl: true }).letters), true);
  assert.equal(readsLeft(word(9, { lines: 3 }).letters), false);
  assert.equal(readsLeft([]), false);
});

/** It on a clock of its own. */
function running(more = {}) {
  let now = 0, asked = null;
  const log = [], ctx = { canvas: { width: 390, height: 844 }, clearRect(...a) { if (a[2] === 390) log.push("wipe"); }, fillRect() {}, drawImage() { log.push("draw"); } };
  const run = runMorph({ canvas: { width: 390, clientWidth: 390, getContext: () => ctx }, at: { x: 0, y: 0 }, from: fromHand, to: { w: W, h: H, s: S, paper: { width: W, height: H }, word: word(5) }, colours: ["#111111", "#222222", "#333333"],
    real: (on) => log.push(`real ${on}`), done: (way) => log.push(`done ${way}`), clock: () => now, next: (fn) => { asked = fn; return 1; }, stop: () => { asked = null; }, ...more });
  const go = (ms) => { const end = now + ms; while (asked && now < end) { now = Math.min(end, now + 16); const fn = asked; asked = null; fn(); } now = end; };
  return { run, go, log, ended: () => log.filter((x) => x.startsWith("done")), asked: () => !!asked };
}

test("one number is its whole length", () => {
  const a = running();
  a.go(MORPH_MS - 20); assert.ok(a.run.on());
  a.go(40); assert.ok(!a.run.on()); assert.deepEqual(a.ended(), ["done 1"]);
  assert.match(read("web/js/game/cardmorph.js"), /speed = MORPH\.end \/ MORPH_MS/);
});

test("a press on the way: the card is there at once, told once, and a second press changes nothing", () => {
  const a = running();
  a.go(100); a.run.skip(); a.run.skip();
  assert.deepEqual(a.ended(), ["done 1"]);
  assert.equal(a.log.filter((x) => x.startsWith("real")).pop(), "real true");
  const n = a.log.length; a.go(1000); assert.equal(a.log.length, n);
});

test("cancelled in the middle it goes back from there, and from its end the whole way, in a fifth of a second", () => {
  const a = running();
  a.go(290); a.run.back(); a.go(MORPH.back);
  assert.deepEqual(a.ended(), ["done -1"]);
  assert.equal(a.log[a.log.length - 2], "draw", "the hand's card is still drawn: the page's own comes back in the same moment");
  const b = running({ way: -1 });
  b.go(MORPH.back - 30); assert.deepEqual(b.ended(), []);
  b.go(60); assert.deepEqual(b.ended(), ["done -1"]);
});

test("the fight over while it runs: nothing more is drawn or told", () => {
  const a = running();
  a.go(150); a.run.close();
  const n = a.log.length; a.go(1000);
  assert.equal(a.log.length, n); assert.ok(!a.asked()); assert.deepEqual(a.ended(), []);
});

/** The battle's show with a stage that only writes down what it is told. */
function show({ calm = false, can = true } = {}) {
  let tick = 0;
  const log = [], flown = [], place = { left: 0, top: 0, width: 90, height: 130 };
  const button = { offsetWidth: 90, offsetHeight: 130, getBoundingClientRect: () => place, classList: { add() {}, remove() {} } };
  const morph = { take: (b, glow) => log.push(`take ${b === button} ${glow}`), docked: () => log.push("docked"), start: (d, c, o) => { log.push(`start ${o.first}`); return can; }, back: async () => { log.push("back"); return true; }, skip: () => log.push("skip"), end: () => log.push("end"), on: () => false };
  globalThis.getComputedStyle = () => ({ transform: "none", rotate: "none" });
  const s = newCardShow({ over: () => false, quiz: () => ({ move: "m", need: 2, got: 0 }), element: () => "tide", button: () => button, screenOf: () => null, worldOf: () => null, calm: () => calm, morph, clock: () => (tick += 2000), later: (fn) => setImmediate(fn) });
  const card = { classList: { add() {}, remove() {} }, style: {}, animate: (f) => { flown.push(f); return { finished: new Promise(() => {}), cancel() {}, finish() {} }; }, getBoundingClientRect: () => place, querySelector: () => null };
  return { s, card, log, flown };
}

test("it takes the place of the dealing: the first card out of the hand, a move's next one from its picture", async () => {
  const { s, card, log, flown } = show();
  s.open(); s.in(card); s.docked(null); s.turn();
  assert.ok(log.includes("take true tide"));
  assert.ok(log.includes("start true"));
  assert.equal(flown.length, 0, "no dealing in an arc as well");
  const m = s.mark(); await m.done; m.over();
  s.in(card);
  assert.ok(log.includes("start false"));
  await s.back(); assert.ok(log.includes("back"));
  s.end(); assert.equal(log[log.length - 1], "end");
  s.open(); s.in(card); assert.equal(log.filter((x) => x === "start true").length, 2, "the next attack starts from the hand again");
  s.close();
});

test("less movement: a plain fade, as before; and where it can't run the card is dealt", () => {
  const a = show({ calm: true }); a.s.open(); a.s.in(a.card);
  assert.ok(!a.log.some((x) => /take|start/.test(x))); assert.equal(a.flown.length, 1); a.s.close();
  const b = show({ can: false }); b.s.open(); b.s.in(b.card);
  assert.equal(b.flown.length, 1); b.s.close();
});

test("while it runs a press skips and does nothing else; Cancel and Esc are heard; all of it goes with the card", () => {
  const ui = read("web/js/game/cardmorph-ui.js");
  assert.match(ui, /e\.key === "Escape"/);
  assert.match(ui, /closest\("\.card-cancel"\)/);
  assert.match(ui, /for \(const type of \["pointerdown", "keydown", "click"\]\)/);
  assert.match(ui, /end\(\) \{\s+if \(run\) run\.close\(\);\s+run = null;\s+wipe\(\); let_go\(\); hear\(false\);/);
  assert.match(read("web/css/review.css"), /\.pc-morph \{[^}]*pointer-events: none/);
});
