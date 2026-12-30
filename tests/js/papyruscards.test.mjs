// An attack's card as a magic papyrus card (prototype "papyrus_cards"; web/js/game/papyruscard.js): the show's times and
// shapes, that it is the same whatever the mark, that the fight's own timing is untouched, and that the Vocab screen's
// reviewer isn't.
import { ON } from "./fixtures/before-new-year.mjs";
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { SHOW, SMALL, TINT, cardShow, cardsBusy, artPx, besideOf, dealFrames, fanSpot, lastCard, newCardShow, placeOf, tintOf, turnAt, turnFrame, WORD_RISE, wordSpot } from "../../web/js/game/papyruscard.js";
import { SHEET } from "../../web/js/game/cardsheet.js";
import { GLOW, swapOf, tornAt } from "../../web/js/game/cardart.js";
import { scaleOf, sheetOf } from "../../web/js/game/cardpaper.js";
import { PROTOTYPES } from "../../web/js/prototype.js";
import { CARD_FAST_MS } from "../../web/js/game/livebattle.js";

const read = (f) => readFileSync(fileURLToPath(new URL(`../../${f}`, import.meta.url)), "utf8");
const REVIEW = read("web/js/pages/review.js"), CARD = read("web/js/game/battlecard.js"), LIVE = read("web/js/game/livebattle-ui.js"), CSS = read("web/css/review.css");

/** A show on a clock of its own: `go(ms)` lets the time pass. */
function stage({ calm = false, quiz = { move: "m", card: true } } = {}) {
  let now = 1000;
  const due = [], heard = [], drawn = [];
  const s = { quiz };
  const show = newCardShow({ over: () => false, quiz: () => s.quiz, element: () => "ember", button: () => null, screenOf: () => null, worldOf: () => null, calm: () => calm, sound: (k) => heard.push(k),
    clock: () => now, later: (fn, ms) => due.push({ at: now + ms, fn }) });
  const go = async (ms) => {
    const end = now + ms;
    for (;;) {
      await new Promise((r) => setImmediate(r));
      const next = due.filter((d) => d.at <= end).sort((a, b) => a.at - b.at)[0];
      if (!next) break;
      due.splice(due.indexOf(next), 1); now = Math.max(now, next.at); next.fn();
    }
    now = end;
    await new Promise((r) => setImmediate(r));
  };
  const ctx = { globalAlpha: 1, save() {}, restore() {}, translate(...p) { drawn.push(p.map(Math.round).join("/")); }, scale() {}, drawImage() {}, set fillStyle(c) { drawn.push(c); }, get fillStyle() { return ""; }, fillRect(...r) { drawn.push(r.join()); } };
  const paint = () => { drawn.length = 0; ctx.globalAlpha = 1; show.draw(ctx, { x: 100, top: 60, mid: 90 }, { x: 0, y: 0, w: 200, h: 200 }); return drawn.join("|"); };
  return { show, go, paint, heard, set: (q) => { s.quiz = q; }, now: () => now };
}
const card = () => ({ classList: { add() {}, remove() {} } });
const settled = async (p) => { let done = false; p.then(() => { done = true; }); await new Promise((r) => setImmediate(r)); return done; };

test("the switch is off, and without it a battle makes no show and no look", () => {
  assert.equal(ON.papyrus_cards, true);
  assert.match(LIVE, /const SHOWS = feature\("papyrus_cards"\) && \(CARDS \|\| ADV\) \? newCardShow\(/);
  assert.match(CARD, /look: feature\("papyrus_cards"\) \? "papyrus" : "",/);
  assert.equal(cardShow(), null);
  assert.equal(cardsBusy(), false);
});

test("from the marking to the attack: half a second at most, and exactly the show's own time", async () => {
  assert.ok(SHOW.wait <= 500);
  assert.ok(SHOW.wait >= SHOW.shrink + SHOW.light + SHOW.burn / 3, "lit, and the fire well on its way, before the attack starts");
  const { show, go } = stage();
  show.open(); show.docked(null); show.in(card());
  await go(2000); show.turn(); await go(1500);
  const m = show.mark();
  assert.equal(m.fast, false);
  assert.equal(m.last, true);
  await go(SHOW.wait - 20);
  assert.equal(await settled(m.done), false, "still burning");
  await go(20);
  assert.equal(await settled(m.done), true);
  show.close();
});

test("the time a word was looked at ends at the marking: the show never makes a quick answer count", async () => {
  const { show, go } = stage();
  show.open(); show.docked(null); show.in(card()); await go(500); show.turn(); await go(CARD_FAST_MS - 100);
  const m = show.mark();
  assert.equal(m.ms, CARD_FAST_MS - 100);
  assert.equal(m.fast, true);
  await go(SHOW.fade);
  assert.equal(await settled(m.done), true);
  assert.equal(show.on(), true, "the small card waits for the next one");
  m.over(); show.close();
  assert.match(CARD, /answer\(\{ remembered: !!ans\.remembered, word: ans\.word, ms: m\.ms \}\)/);
});

test("the attack goes off only after the show, once, and not when the cards are gone meanwhile", () => {
  assert.match(CARD, /await m\.done;\n\s+if \(gone \|\| !answer\(/);
  assert.match(CARD, /if \(show\) return told\(ans, show\.mark\(\)\);/);
  assert.match(CARD, /ended: \(\) => \{ gone = true;/);
});

test("the reviewer and the battle share one marking, and a new card starts a new one", async () => {
  const { show, go } = stage({ quiz: { card: true, need: 2, got: 0 } });
  show.open(); show.docked(null); show.in(card()); show.turn(); await go(3000);
  const m = show.mark("none");
  assert.equal(show.mark(), m);
  assert.equal(m.last, false);
  assert.equal(cardsBusy(), true);
  await go(SHOW.shrink); m.over();
  assert.equal(cardsBusy(), false);
  show.in(card()); show.turn(); await go(3000);
  assert.notEqual(show.mark(), m);
  show.close();
});

test("remembered and forgotten: nothing in the show knows the mark, and the reviewer adds nothing of its own", () => {
  const src = read("web/js/game/papyruscard.js").replace(/\/\/.*|\/\*[\s\S]*?\*\//g, "");
  assert.doesNotMatch(src, /remembered|rating|correct/);
  assert.equal((REVIEW.match(/if \(cardMoves\) buzz\("tick"\); else cheer\(/g) || []).length, 3, "no cheer or sigh, in the day's cards, a reading check and a practice round");
  assert.equal((REVIEW.match(/if \(remembered && !cardMoves\)/g) || []).length, 2, "no bump of the progress line for one of them");
  assert.match(REVIEW, /if \(cardMoves\) await gameTakes\(from\);\n    else \{\n      const dir = remembered/);
  assert.match(REVIEW, /if \(cardMoves\) \{ await gameTakes\(from\);/);
});

test("the Vocab screen, the pond and the farm: no card moves and no look are given, so the reviewer is as it was", () => {
  assert.match(REVIEW, /first = "", cardMoves = null,\s*keepGoing = null, leaveTo = null, pickFolder = null \}\) \{/);
  assert.doesNotMatch(read("web/js/pages/vocab.js"), /cardMoves|papyrus/);
  for (const f of ["web/js/game/fishing-ui.js", "web/js/game/farm-ui.js"]) { let s = ""; try { s = read(f); } catch { continue; } assert.doesNotMatch(s, /papyrus/); }
  const block = CSS.slice(CSS.indexOf("an attack's card as a papyrus card")).replace(/\/\*[\s\S]*?\*\//g, "").replace(/^[^\n]*\*\//, "");
  for (const m of block.matchAll(/([^{}]+)\{[^{}]*\}/g)) for (const one of m[1].split(","))
    if (one.trim()) assert.match(m[1], /\.papyrus|\.pc-fly|\.pc-lift|\.pc-morph/, m[1].trim());
});

test("a finishing move's cards: a fan that grows, and only the last one lights them", async () => {
  const st = stage({ quiz: { card: true, need: 3, got: 0 } }), { show, go } = st;
  show.open(); show.docked(null);
  for (let got = 0; got < 3; got++) {
    st.set({ card: true, need: 3, got });
    show.in(card()); await go(1000); show.turn(); await go(2000);
    const m = show.mark();
    assert.equal(m.last, got === 2);
    await go(SHOW.shrink + (m.last ? 100 : 0));
    const lit = st.paint().includes("#ffffff");
    assert.equal(lit, m.last, `card ${got + 1}`);
    if (m.last) await go(SHOW.wait);
    m.over();
  }
  show.end(); // (the reviewer has gone; what is left of the fire burns on over the attack, then nothing is drawn)
  assert.equal(show.on(), true);
  await go(SHOW.light + SHOW.burn); st.paint();
  assert.equal(show.on(), false);
  assert.deepEqual([0, 1, 2].map((i) => fanSpot(i, 3).x), [-SMALL.apart, 0, SMALL.apart]);
  assert.equal(lastCard({ need: 3, got: 1 }), false);
  assert.equal(lastCard({ need: 3, got: 2 }), true);
  assert.equal(lastCard({ card: true }), true);
  show.close();
});

test("the small card turns in the big card's time", () => {
  assert.match(REVIEW, /rotateY\(90deg\)" \}\], \{ duration: 140,/);
  assert.match(REVIEW, /rotateY\(0deg\)" \}\], \{ duration: 260,/);
  assert.equal(SHOW.turnOut, 140);
  assert.equal(SHOW.turnIn, 260);
  assert.deepEqual(turnAt(-1), { wide: 1, face: false });
  assert.equal(turnAt(139).face, false);
  assert.ok(turnAt(139).wide < 0.05);
  assert.equal(turnAt(141).face, true);
  assert.equal(turnAt(400).wide, 1);
});

test("it burns away in the artist's eight frames", () => {
  assert.deepEqual(SHEET.small_burn.slice(2), [8 * 22, 32]);
  assert.deepEqual(SHEET.small_flip.slice(2), [4 * SMALL.w, SMALL.h]);
  assert.deepEqual([turnFrame(turnAt(-1)), turnFrame({ wide: 0.5, face: false }), turnFrame({ wide: 0.1, face: false }), turnFrame({ wide: 0.5, face: true }), turnFrame(turnAt(1000))], [0, 1, 2, 3, 4]);
});

test("cancelled: the cards go back and nothing burns", async () => {
  const st = stage(), { show, go } = st;
  show.open(); show.docked(null); show.in(card()); await go(1000);
  const p = show.back();
  assert.equal(cardsBusy(), true);
  st.heard.length = 0;
  await go(SHOW.back);
  assert.equal(await settled(p), true);
  assert.deepEqual(st.heard, []);
  assert.ok(!st.paint().includes("#ffffff"));
  show.end();
  assert.equal(show.on(), false);
  show.close();
  assert.match(CARD, /dock\.cover\(away\);/);
});

test("less movement: no flying, no sparks, and it is over sooner", async () => {
  const st = stage({ calm: true }), { show, go } = st;
  show.open(); show.docked(null); show.in(card()); await go(400);
  const a = st.paint(); await go(700);
  assert.equal(st.paint(), a, "it stands still");
  show.turn(); await go(2000);
  const m = show.mark(); await go(60);
  assert.ok(!st.paint().includes("#ffffff"), "no light, no embers");
  await go(SHOW.fade - 60);
  assert.equal(await settled(m.done), true);
  show.close();
});

test("the battlefield's words keep beside the small card, or under it, never on it", () => {
  const view = { x: 0, w: 260 }, box = { x: 110, y: 40, w: 39, h: 51 };
  const lies = (x, y, w, h, s) => x + s.dx - w / 2 < box.x + box.w && x + s.dx + w / 2 > box.x && y + s.dy - h / 2 - WORD_RISE < box.y + box.h && y + s.dy + h / 2 > box.y;
  for (const w of [40, 90, 180]) for (let x = 60; x <= 200; x += 10) for (let y = 30; y <= 120; y += 10) assert.ok(!lies(x, y, w, 14, wordSpot(x, y, w, 14, box, view)), `${w} ${x} ${y}`);
  assert.deepEqual(wordSpot(30, 60, 40, 14, box, view), { dx: 0, dy: 0 }); // (a word clear of it stays where it is)
  assert.ok(wordSpot(125, 60, 60, 14, box, view).dx < 0 && wordSpot(135, 60, 60, 14, box, view).dx > 0); // (the nearer side)
  assert.ok(wordSpot(130, 60, 200, 14, box, view).dy > 0); // (no room at either side: under it)
  const went = wordSpot(125, 60, 60, 14, box, view);
  assert.equal(wordSpot(125, 60, 60, 14, box, view, went), went); // (no hopping about)
  assert.equal(wordSpot(125, 60, 60, 14, null, view, went), went); // (nor back once the card is gone)
  assert.match(LIVE, /f\.off = wordSpot\(/);
});

test("the small card stays on the picture, and goes under every warning", () => {
  const { show, paint } = stage();
  show.open(); show.docked(null);
  assert.ok(paint().length > 0);
  show.close();
  const under = LIVE.indexOf("if (cardUnder) smallCards();"), over = LIVE.indexOf("if (SHOWS && SHOWS.on() && !cardUnder) smallCards();");
  assert.ok(under > 0 && under < LIVE.indexOf('if (BELOW) drawZones(now, "under");'));
  assert.ok(under < LIVE.indexOf("if (!litNow) drawMarks(now);"));
  assert.ok(over < LIVE.indexOf("if (litNow) drawMarks(now);"));
  assert.match(LIVE, /const cardUnder = !!SHOWS && SHOWS\.on\(\) && warned\(\) && overWarning\(SHOWS\.box\(\)\);/); // (one far from it leaves it in its own light)
  assert.match(LIVE, /const warned = \(\) => \(v\.zones \|\| \[\]\)/);
});

test("the papyrus: every ink on both sheets at 7 to 1 or more", () => {
  const app = read("web/css/app.css");
  const colour = (n) => new RegExp(`--${n}: (#[0-9a-f]{6});`).exec(app)[1];
  const lum = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255).map((x) => (x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4)).reduce((s, x, i) => s + x * [0.2126, 0.7152, 0.0722][i], 0);
  const ratio = (a, b) => { const [hi, lo] = [lum(a), lum(b)].sort((p, q) => q - p); return (hi + 0.05) / (lo + 0.05); };
  for (const sheet of ["papyrus", "papyrus-2"]) for (const ink of ["papyrus-ink", "papyrus-teal", "papyrus-red"])
    assert.ok(ratio(colour(ink), colour(sheet)) >= 7, `${ink} on ${sheet}: ${ratio(colour(ink), colour(sheet)).toFixed(2)}`);
  assert.ok(ratio(colour("papyrus-name"), colour("papyrus-ink-2")) >= 7, "the band");
  assert.doesNotMatch(CSS + app, /[^-]color: var\(--papyrus-ink-2\)/, "the rim's colour is no ink");
  assert.deepEqual(tintOf("no such"), TINT.plain);
});

test("the artist's sheet: every picture asked for is in it, its three greys become each element's colours, and a card of any size is whole", () => {
  const png = readFileSync(new URL("../../web/game-art/cards/sheet.png", import.meta.url)), W = png.readUInt32BE(16), H = png.readUInt32BE(20);
  for (const [n, [x, y, w, h]] of Object.entries(SHEET)) assert.ok(x >= 0 && y >= 0 && x + w <= W && y + h <= H, n);
  for (const f of ["papyruscard", "cardart", "cardpaper", "cardjoin"]) for (const m of read(`web/js/game/${f}.js`).matchAll(/"((?:small|frame_front|name_band|button|joined|foe)_[a-z_]*[a-z])"/g)) assert.ok(SHEET[m[1]] || m[1] === "frame_front", `${f}: ${m[1]}`);
  for (const e of Object.keys(GLOW)) { assert.ok(SHEET[`seal_${e}`] && SHEET[`miniseal_${e}`]); assert.equal(swapOf(e).size, 3); }
  assert.equal(swapOf("").size, 0);
  assert.equal(swapOf("tide", "plain").size, 6, "the other half of a joined card is never left red");
  for (const n of [5, 8, 20]) for (const k of [0.25, 0.5, 0.68]) assert.ok(tornAt(n, k) >= 2 && tornAt(n, k) <= n - 3);
  assert.equal(tornAt(4, 0.5), -1);
  assert.equal(scaleOf(390, 440), 3); assert.equal(scaleOf(360, 320), 2); assert.equal(scaleOf(422, 390), 3);
  assert.deepEqual(sheetOf(368, 250, 80, 3), { w: 122, h: 110 });
});

test("the cards start from any control as it stands: a flat button, or a leaning card of a hand", () => {
  const el = (style, over = {}) => ({ style, offsetWidth: 160, parentElement: null, getBoundingClientRect: () => ({ left: 20, top: 600, width: 170, height: 70 }), ...over });
  const styleOf = (e) => e.style;
  assert.deepEqual(placeOf(el({ transform: "none" }), styleOf), { x: 105, y: 635, w: 90, h: 0, turn: 0 });
  assert.equal(placeOf(el({ transform: "none" }, { offsetWidth: 76 }), styleOf).w, 76, "its width before it is turned");
  const lean = (deg) => { const a = (deg * Math.PI) / 180; return `matrix(${Math.cos(a)}, ${Math.sin(a)}, ${-Math.sin(a)}, ${Math.cos(a)}, 0, 4)`; };
  assert.ok(Math.abs(placeOf(el({ transform: lean(8) }), styleOf).turn - 8) < 1e-6);
  assert.ok(Math.abs(placeOf(el({ transform: "none", rotate: "-6deg" }, { parentElement: { style: { transform: lean(2) }, parentElement: null } }), styleOf).turn + 4) < 1e-6);
  assert.equal(placeOf(null), null);
  assert.equal(placeOf(el({}, { getBoundingClientRect: () => ({ width: 0 }) }), styleOf), null);
});

test("a card laid down again is there to be seen: nothing of the last one's going stays on it", async () => {
  const st = stage({ quiz: { card: true, need: 2, got: 0 } }), { show, go } = st, held = new Set();
  // (an animation that ends stays on the element, `fill: forwards`, until it is cancelled: as browsers do)
  const el = { ...card(), getBoundingClientRect: () => ({ left: 0, top: 400, width: 300, height: 300 }), style: {}, querySelector: () => null,
    animate(frames, o) { assert.equal(o.fill, "forwards"); let end; const a = { frames, finished: new Promise((r) => { end = r; }), finish: () => end(), cancel: () => { held.delete(a); } }; held.add(a); return a; } };
  const unseen = () => el.style.opacity === "0" || [...held].some((a) => a.frames[a.frames.length - 1].opacity === 0);
  show.open(); show.docked(null); show.in(el); await go(1000); show.turn(); await go(100);
  const fast = show.mark(); assert.ok(fast.fast); for (const a of held) a.finish(); await go(600); await settled(fast.done); assert.ok(unseen()); fast.over();
  show.in(el); assert.equal(unseen(), false, "marked too quickly: the next card");
  await go(500); show.turn(); await go(2000); const m = show.mark(); for (const a of held) a.finish(); await go(600); await settled(m.done); m.over();
  st.set({ card: true, need: 2, got: 1 }); show.in(el); assert.equal(unseen(), false, "a finishing move's next card");
  show.end(); assert.equal(held.size, 0); show.close();
});

test("an answer's words get smaller before they go on two lines, and are never cut", async () => {
  const { fitLabel } = await import("../../web/js/game/cardpaper.js");
  // (a word as wide as its letters: `w` px at 16 px)
  const word = (w, room, localName = "span") => { const x = { localName, dataset: {}, style: {}, textContent: "w" + w, parentElement: { clientWidth: room + 16 } };
    for (const k of ["scrollWidth", "offsetWidth"]) Object.defineProperty(x, k, { get: () => (w * parseFloat(x.style.fontSize)) / 16 }); fitLabel(x); return x.style; };
  assert.deepEqual([word(120, 130).fontSize, word(145, 130).fontSize, word(160, 130).fontSize], ["16px", "14px", "12px"]);
  assert.equal(word(160, 130).whiteSpace, "nowrap");
  assert.deepEqual(word(200, 130), { whiteSpace: "normal", fontSize: "12px" });
  assert.deepEqual(word(200, 130, "small"), { whiteSpace: "normal", fontSize: "12px" });
});

test("the small card is about 25 px wide on every screen, in whole pixels, clear of heads and of the foe's bar", () => {
  for (const [zoom, dpr] of [[1, 1], [2, 2], [3, 3], [4, 2.625], [2, 1]]) {
    const a = artPx(zoom, dpr), css = (a * SMALL.w) / dpr;
    assert.ok(Number.isInteger(a) && css >= 23 && css <= 29, `${zoom} at ${dpr}: ${css}`);
  }
  const view = { x: 0, y: 0, w: 220, h: 160 }, over = (l, o) => l.x < o.x + o.w && l.x + l.w > o.x && l.y < o.y + o.h && l.y + l.h > o.y;
  assert.equal(besideOf(100, 60, 28, 40, view, [{ x: 88, y: 64, w: 24, h: 24 }]), 0, "nothing in its way: over the head");
  for (const foe of [{ x: 104, y: 30, w: 60, h: 40 }, { x: 40, y: 30, w: 60, h: 40 }]) {
    const dx = besideOf(100, 60, 28, 40, view, [foe]);
    assert.ok(dx !== 0 && Math.abs(dx) < 40 && !over({ x: 100 + dx - 14, y: 20, w: 28, h: 40 }, foe), String(dx));
    assert.equal(besideOf(100, 60, 28, 40, view, [foe], dx), dx, "and it stays there");
  }
  const head = { x: 88, y: 10, w: 24, h: 24 }; // (no room over it: the card stands beside it)
  assert.ok(Math.abs(besideOf(100, 44, 28, 40, view, [head])) >= 26);
});

test("the big card comes in over an arc: slowly off, rising, and flat on the table at the end", () => {
  const f = dealFrames({ x: -120, y: 60, sx: 0.25, sy: 0.4 }, -6).map((k) => k.transform), at = (i) => /translate\((-?[\d.]+)px, (-?[\d.]+)px\) scale\(([\d.]+)/.exec(f[i]).slice(1).map(Number);
  assert.equal(f[f.length - 1], "none");
  assert.deepEqual(at(0), [-120, 60, 0.25]);
  assert.ok(Math.abs(at(1)[0] + 120) < 12, "a soft start: it is seen leaving the hand");
  assert.ok(Math.min(...f.slice(0, -1).map((_, i) => at(i)[1])) < -30, "over the table before it comes down");
});

test("an attack's first card is built out of sight in one frame and laid in the next, never without the morph's hand", () => {
  const src = read("web/js/game/papyruscard.js"), dock = read("web/js/game/reviewplay.js"), css = read("web/css/review.css");
  assert.match(src, /classList\.contains\("rp-prep"\)\) \{[^\n]*\n\s+coming = card;/);
  assert.match(src, /waits: \(\) => !!coming \|\|/, "nothing on it can be pressed meanwhile");
  assert.match(src, /ahead: \(\) => !!morph && morph\.ready\(\) && !laid/);
  assert.match(dock, /if \(ahead && !\(moves\.wait && moves\.wait\(\)\)\) reveal\(\);/, "all cards done: the dock is shown all the same");
  assert.match(css, /\.rp-dock\.rp-prep \{[^}]*opacity: 0;/, "(not hidden: the reviewer takes the keyboard as it opens)");
});

test("the last card leaves: the battle has its screen back at once, and the dock its place again when it stays after all", () => {
  const src = read("web/js/game/papyruscard.js");
  assert.match(src, /launch\(el, at\);\n\s+if \(m\.last\) soon\(\(\) => \{ if \(marked === m\) clear\(el\); \}\);/, "not for a card of several, which the next one follows");
  assert.match(src, /wrap\.classList\.remove\("rp-on"\);/);
  assert.match(src, /if \(d\.isConnected\) wrap\.classList\.add\("rp-on"\);/);
  assert.match(src, /away\(false\); unclear\(\); \} r\(\);/, "once the engine has been told");
  assert.match(CSS, /\.rp-dock\.papyrus\.pc-gone, \.rp-dock\.papyrus\.pc-gone \* \{ visibility: hidden; \}/);
});
