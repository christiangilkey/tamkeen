// An attack's card as a magic playing card (prototype "papyrus_cards"; the owner, 2026-12-28: "a papyrus card look ... and
// they go to your screen like a magic playing card, and when you are answering one a card flies above your creatures head
// and when answered lights up and disappears and gets turned into a move your creature does").
//
//   1  an attack is pressed: its button lifts, and the big card (the docked reviewer's own) is dealt from it
//   2  a small card, back up, flies from the same place to over the creature's head, in the attack's colour
//   3  "Show the word" turns both
//   4  marked, remembered or not all the same: the big card flies up into the small one, the hand coming back under it, and
//      the small one lights up and burns away from its foot (an attack of several cards: a small fan, the last lights them all)
//   5  half a second after the marking the attack goes off (battlecard.js tells the engine now), as the last of the card burns
//      up where it is: nothing flies from it, the creature's own attack is what is seen next (the owner, 2026-12-28).
//      Cancelled: both cards go back into the button.
//
// Only the show is here. The rules of a card stay battlecard.js's and the engine's: until 5 the card still counts as open,
// so the world stands still and nothing can hit the creature; the time a card was looked at ends at the marking. What is
// left of the fire then burns over the attack and holds nothing up. Any press skips to 5. Less movement asked for: the
// cards fade in and out where they are.

import { CARD_FAST_MS } from "./livebattle.js";
import { GLOW, PLAIN, frame, part } from "./cardart.js";
import { dressCard } from "./cardpaper.js";
import { strongBorder } from "./cardstrong.js";
import { OVER, drawOver, hasOver, lastsMs } from "./overcard.js";

/** How long each part takes (ms). From the marking to the attack: `wait`, never more than 500. After `shrink` the small card
 *  lights up for `light` and burns up where it is for `burn`: its last frames lie over the attack's first. */
export const SHOW = { deal: 300, turnOut: 140, turnIn: 260, shrink: 220, light: 110, burn: 220, wait: 500, back: 180, fade: 150 };
const BLAZE = SHOW.light + SHOW.burn;
/** The small card's size in its own pixels, and how far apart the cards of a fan stand. */
export const SMALL = { w: 14, h: 20, apart: 8, gap: 4 };
/** How many canvas pixels one of the card's pixels is: about 25 css px to a card's width, whatever the camera's zoom (`zoom`
 *  canvas pixels to a game pixel; the owner, 2026-12-28, missed one of 10 px), and never smaller than the world's own. */
export const artPx = (zoom, dpr = 1) => Math.max(1, Math.round(Math.max(1.75 * dpr, zoom)));
/** Each element's colour and its bright one, for sparks and seals (cardart.js GLOW). */
export const TINT = { ...Object.fromEntries(Object.entries(GLOW).map(([id, c]) => [id, [c[1], c[2]]])), plain: [PLAIN[2], "#ffffff"] };
export const tintOf = (element) => TINT[element] || TINT.plain;

const clamp = (k) => Math.max(0, Math.min(1, k));
const out = (k) => 1 - (1 - clamp(k)) ** 3;
/** Where card `i` of `n` stands in the fan: {x, y} from its middle, in game pixels. */
export function fanSpot(i, n) {
  const m = (n - 1) / 2;
  return { x: Math.round((i - m) * SMALL.apart), y: Math.round(Math.abs(i - m) ** 1.5) };
}
/** How wide a turning card shows at `ms` after it was turned (1 flat, 0 on its edge), and whether its face shows: in the
 *  big card's own time (pages/review.js flip). */
export function turnAt(ms) {
  if (!(ms >= 0)) return { wide: 1, face: false };
  if (ms < SHOW.turnOut) return { wide: Math.cos((ms / SHOW.turnOut) * Math.PI / 2), face: false };
  return { wide: Math.sin(clamp((ms - SHOW.turnOut) / SHOW.turnIn) * Math.PI / 2), face: true };
}
/** Where a small card (`w` x `h` in the world) stands: over the head at (`x`, `foot`), or as little beside it as keeps it off
 *  `off` ([{x, y, w, h}]: heads, the foe's bar) and on the picture `view`. `last`: how far beside it stood before, kept while
 *  that is still free. */
export const besideOf = (x, foot, w, h, view, off = [], last = 0) => freeBeside(x, foot, w, h, view, off, last) ?? 0;
/** The same, lower beside the body where there is no room at the head's height (at the picture's upper edge, under the small
 *  map): {dx, dy}. */
export function clearSpot(x, foot, w, h, view, off = [], last = { dx: 0, dy: 0 }) {
  for (const dy of [last.dy, 0, h / 2, h, h * 1.5]) {
    const dx = foot + dy > view.y + view.h ? null : freeBeside(x, foot + dy, w, h, view, off, dy === last.dy ? last.dx : 0);
    if (dx !== null) return { dx, dy };
  }
  return { dx: 0, dy: 0 };
}
/** Where one of the battlefield's words ("Strong hit!", `w` x `h` around `x`, `y`) goes so it never lies on the small card
 *  (`box`): {dx, dy} beside it, on the side it is nearer to, or the other, or under it. `last`: where it went before, kept
 *  while that is still free, so a word never hops back. */
export const WORD_RISE = 16; // (a word comes from 8 px lower and leaves 16 px higher: app.css lb-float)
const WORD_ASIDE = 6; // (px of the world between it and the card's light)
export function wordSpot(x, y, w, h, box, view, last = { dx: 0, dy: 0 }) {
  if (!box) return last;
  const hits = (s) => x + s.dx - w / 2 < box.x + box.w && x + s.dx + w / 2 > box.x && y + s.dy - h / 2 - WORD_RISE < box.y + box.h && y + s.dy + h / 2 > box.y;
  if (!hits(last)) return last;
  const left = box.x - w / 2 - WORD_ASIDE, right = box.x + box.w + w / 2 + WORD_ASIDE;
  const sides = x < box.x + box.w / 2 ? [left, right] : [right, left];
  const at = sides.find((c) => c - w / 2 >= view.x && c + w / 2 <= view.x + view.w);
  return at !== undefined ? { dx: at - x, dy: 0 } : { dx: 0, dy: box.y + box.h + h / 2 + WORD_RISE + 2 - y };
}
function freeBeside(x, foot, w, h, view, off, last) {
  const inside = (dx) => Math.max(view.x + w / 2 + 2, Math.min(view.x + view.w - w / 2 - 2, x + dx));
  const free = (dx) => { const l = inside(dx) - w / 2, top = foot - h; return !off.some((o) => l < o.x + o.w && l + w > o.x && top < o.y + o.h && foot > o.y); };
  if (free(last)) return last;
  for (let d = 0; d <= 96; d += 4) for (const dx of [-d, d]) if (free(dx)) return dx;
  return null;
}
/** The big card's way in, for `animate`: from the hand's card (`w`: way() to it) up over an arc and down on the table. */
export function dealFrames(w, turn) {
  const list = [], lift = Math.min(150, 70 + Math.hypot(w.x, w.y) * 0.4);
  for (let i = 0; i <= 12; i++) {
    const t = i / 12, e = t * t * (3 - 2 * t), u = 1 - e, up = 2 * u * e;
    const x = u * u * w.x + up * w.x * 0.6, y = u * u * w.y + up * (Math.min(0, w.y) - lift), grow = e ** 1.3;
    list.push({ transform: i === 12 ? "none" : `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) scale(${(w.sx + (1 - w.sx) * grow).toFixed(3)}, ${(w.sy + (1 - w.sy) * grow).toFixed(3)}) rotate(${(turn * u).toFixed(1)}deg)` });
  }
  return list;
}
/** (prototype cards_seals) The upgrades on an attack are wax seals on its card: SEALS_SEEN of them drawn, the rest a number. */
export const SEALS_SEEN = 3;
export const sealsOf = (list) => ({ shown: (list || []).slice(0, SEALS_SEEN), more: Math.max(0, (list || []).length - SEALS_SEEN) });
/** The two halves of small seal `i` of `n` at `k` of the burning: whole until the fire is at them, then apart and down. From
 *  the card's foot, in game pixels: [{x, y}, {x, y}], or null when they have gone. */
export function sealAt(i, n, k) {
  const x = Math.round((i - (n - 1) / 2) * 4), p = clamp((k - 0.1) / 0.6);
  if (p >= 1) return null;
  const off = Math.round(p * 4), fall = Math.round(p * p * 9);
  return [{ x: x - off, y: fall }, { x: x + off, y: fall }];
}
/** How long an upgrade shows on whom the blow hit (ms). */
export const STAMP_MS = 700;
/** Whether the card being marked is the attack's last one (`q`: the engine's open question; a finishing move asks more). */
export const lastCard = (q) => !(q && q.need > (q.got || 0) + 1);

/** Where the pressed control stands on the screen, and how: {x, y} its middle, {w} its width before it is turned (90 at most:
 *  a wide button deals a card, not a plank), {h} the height of one shaped like a card, else 0, {turn} how far it leans in degrees, its parents' lean with it. Any control will do, a leaning card of a hand
 *  as well as a flat button. Null: it isn't shown. */
export function placeOf(el, styleOf = (e) => getComputedStyle(e)) {
  const r = el && el.getBoundingClientRect();
  if (!r || !r.width) return null;
  let turn = 0;
  for (let e = el, i = 0; e && i < 4; e = e.parentElement, i++) {
    const s = styleOf(e), m = /^matrix\(([^)]+)\)/.exec((s && s.transform) || ""), own = parseFloat(s && s.rotate);
    if (m) { const [a, b] = m[1].split(",").map(Number); turn += (Math.atan2(b, a) * 180) / Math.PI; }
    if (Number.isFinite(own)) turn += own;
  }
  return { x: r.left + r.width / 2, y: r.top + r.height / 2, w: Math.min(el.offsetWidth || r.width, 90), h: el.offsetWidth && el.offsetWidth <= 110 ? el.offsetHeight : 0, turn };
}

let showing = null;
/** The battle's show, for whoever opens an attack's card (battlecard.js openFightCard); null: none, cards as before. */
export const cardShow = () => showing;
/** How many world pixels one of a small card's is on this screen: for the other small cards (cardjoin.js) too. */
export const smallSize = () => (showing ? showing.size() : 1);
/** Whether a marked card is burning, or cancelled cards are going back: no Cancel then. */
export const cardsBusy = () => !!showing && (showing.marking() || showing.leaving());

/**
 * The show of the battle on screen (livebattle-ui.js makes it, and `close`s it with the battle).
 *   quiz()        the engine's open question, or null
 *   element(q)    the element of its attack ("" none); glow(q) the one its border shines in (its creature's, for a plain attack)
 *   name(q)       its name, for the card's band
 *   pic(q)        its move's picture (cardart.js pictureFor), for the small card's face as it comes up
 *   strong(q)     (prototype card_words) the living border its card wears (cardstrong.js LOOKS), "" none
 *   button(q)     the attack's button, or null
 *   sizeNow(over) how many world pixels one of a small card's is (artPx), or of one in the creature's own pixels
 *   screenOf(at)  a place in the world on the screen {x, y, px} (client px; `px` a game pixel there); worldOf the other way
 *   calm()        less movement asked for
 *   back()        (prototype cards_backs) the player's own back (cardbacks.js `art`), "" the plain one
 *   seals(q)      (prototype cards_seals) the upgrades on its attack: [{img: a picture's file, dot: its seal's colour, hits: it does something to whom it hits}]
 *   sealRow(q)    the same as an element for the big card's corner, or null
 *   sound(kind)   game.js sfx
 *   morph         (prototype cards_morph) cardmorph-ui.js newMorph(): the hand's card becomes the big one, and back; null: it is dealt
 *   over(element) the artist's small card of that element in the creature's own pixels is there (overcard.js): it is the one drawn
 *   pads(fn)      gamepad.js onPadInput: any button of a controller; returns its own ending
 */
export function newCardShow({ quiz, element, glow = element, pic = () => "", name = () => "", strong = () => "", back: worn = () => "", button, sizeNow = () => 1, screenOf, worldOf, calm, seals = () => [], sealRow = () => null, sound = () => {}, pads = () => () => {}, morph = null, over = hasOver, paint, sheet = undefined, clock = () => performance.now(), later = (fn, ms) => setTimeout(fn, ms) }) {
  let cards = [];        // the small ones: {at, turned, joined, dealt}
  let origin = null;     // where the attack's button was, and how it leaned (placeOf)
  let from = null;       // the same in the world
  let face = "", sort = ""; // its move's picture and own element (`own`: the one it shines in)
  let own = "", kind = "", tint = TINT.plain, back = -1, turnedAt = -1e9;
  let marked = null;     // the card just marked
  let wax = [], struck = null, stamps = []; // the seals on these cards; those broken, waiting for the blow; those showing on whom it hit
  let big = null, dock = null, lifted = null, spot = null, wake = null, skipped = false;
  let built = null;      // (prototype card_drag) the small card is being built from a played card's pixels: {grid, got(i), until}
  let flight = null;     // the big card on its way into the small one: {el, at, from, own}, moved by `draw`
  let blaze = null;      // the lit small cards: {lit, n, quiet, own, kind, tint, wax}; it outlives the cards
  let gone = null;       // the dock taken out of the way: {dock, wrap}
  let border = null, bright = ""; // (card_words) the big card's living border: its stop(), and which one it is
  const unborder = (into) => { if (border) border(into); border = null; };
  /** Once the card has come down, in a frame of its own. */
  const livelier = (card) => {
    unborder(false);
    bright = strong(quiz());
    if (!bright) return;
    const id = setTimeout(() => { if (big === card && !marked && back < 0 && card.isConnected) border = strongBorder(card, bright, { calm: calm() }); }, 240);
    border = () => clearTimeout(id);
  };
  let laid = 0;          // how many cards of this attack have been laid on the table
  let beside = { dx: 0, dy: 0 }, size = 1; // the small card: how far beside the head, and the world pixels in one of its own
  const moving = new Set();

  const run = (el, frames, ms, easing = "ease-out") => {
    if (!el || !el.animate) return null;
    const a = el.animate(frames, { duration: ms, easing, fill: "forwards" });
    moving.add(a); // (kept when it has ended: it still holds the card where it left it, until `still` takes it off)
    return a;
  };
  const still = (a) => { a.cancel(); moving.delete(a); };
  /** Wait `ms`, or until a press skips it. */
  const pause = (ms) => (skipped ? Promise.resolve() : new Promise((done) => { wake = done; later(done, ms); }));
  const skip = (e) => {
    if (!marked || skipped) return;
    if (e && e.type === "keydown" && e.repeat) return;
    if (e && e.preventDefault) { e.preventDefault(); e.stopPropagation(); } // (the press skips, and presses nothing else)
    skipped = true;
    if (wake) wake();
  };
  /** In the next frame (a heavy step kept out of this one); at once where there are no frames. */
  let heavy = 0; // (how many such steps the next frame has: the battle's own picture stands still for it, livebattle-ui.js frameNow)
  const soon = (fn) => { if (typeof requestAnimationFrame !== "function") { fn(); return; } heavy++; requestAnimationFrame(() => { heavy--; fn(); }); };
  let coming = null; // the card that is laid in the next frame
  let offPad = null;
  const listen = (on) => {
    if (typeof window === "undefined" || on === !!offPad) return;
    const each = on ? "addEventListener" : "removeEventListener";
    window[each]("pointerdown", skip, true);
    window[each]("keydown", skip, true);
    if (on) offPad = pads(() => skip()); else { offPad(); offPad = null; }
  };
  const drop = () => { if (lifted) lifted.classList.remove("pc-lift"); lifted = null; };
  const paperOf = (el) => { const p = el.querySelector && el.querySelector(".pc-paper"); return (p && p.offsetHeight && p.getBoundingClientRect()) || el.getBoundingClientRect(); }; // (the whole sheet, down under the buttons)
  /** The way from the big card's place to `at` (client px), `w` px wide there and `h` high (0: as the small card is). */
  const way = (el, at, w, h = 0) => {
    const c = el.getBoundingClientRect(), r = paperOf(el);
    if (!r.width || !r.height) return null;
    if (el.style) el.style.transformOrigin = `50% ${Math.round(r.top + r.height / 2 - c.top)}px`;
    return { x: at.x - (r.left + r.width / 2), y: at.y - (r.top + r.height / 2), sx: w / r.width, sy: (h || (w * SMALL.h) / SMALL.w) / r.height };
  };
  const fine = () => over(blaze ? blaze.own : own);
  const tiny = () => (fine() ? OVER : SMALL);
  const mid = () => { const s = spot || { x: 0, y: 0 }; return { x: s.x, y: s.y - (tiny().h * size) / 2 }; };
  const fly = (on) => { if (dock) dock.classList.toggle("pc-fly", on); };
  const away = (on) => { if (dock) dock.classList.toggle("pc-away", on); }; // (its card has left the table: the buttons with it)
  /** The table is cleared as the last card leaves it: the battle has its screen back, the hand comes up, and the dock hangs
   *  over it where it was, nothing of it to be seen but the flying card (review.css .pc-gone). */
  const clear = (el) => {
    const wrap = dock && dock.parentElement, r = wrap && dock.getBoundingClientRect(), p = r && dock.offsetParent && dock.offsetParent.getBoundingClientRect();
    if (!p || !r.width || !el) return;
    Object.assign(dock.style, { position: "absolute", left: `${r.left - p.left}px`, top: `${r.top - p.top}px`, width: `${r.width}px`, height: `${r.height}px` });
    dock.classList.add("pc-gone");
    el.classList.add("pc-flown");
    wrap.classList.remove("rp-on");
    gone = { dock, wrap, el };
  };
  /** (the reviewer is still there after all: it gets its place again) */
  const unclear = () => {
    if (!gone) return;
    const { dock: d, wrap, el } = gone;
    gone = null;
    el.classList.remove("pc-flown");
    d.classList.remove("pc-gone");
    for (const k of ["position", "left", "top", "width", "height"]) d.style[k] = "";
    if (d.isConnected) wrap.classList.add("rp-on");
  };
  /** The big card where it is, `at` its own transform there (dragged aside): from now on `draw` flies it. */
  const launch = (el, at) => {
    if (!el || !el.style || !el.getBoundingClientRect) return;
    for (const a of [...moving]) still(a);
    el.style.transform = at === "none" ? "" : at;
    const from = paperOf(el);
    el.style.transform = "none";
    const c = el.getBoundingClientRect(), own = paperOf(el);
    if (!own.width || !own.height) return;
    el.style.transformOrigin = `50% ${Math.round(own.top + own.height / 2 - c.top)}px`;
    flight = { el, at: clock(), from: { x: from.left + from.width / 2, y: from.top + from.height / 2, w: from.width, h: from.height }, own: { x: own.left + own.width / 2, y: own.top + own.height / 2, w: own.width, h: own.height } };
    steer();
  };
  const steer = () => {
    const { el, at, from: f, own: o } = flight, to = screenOf(mid());
    if (!to) return;
    const k = clamp((clock() - at) / SHOW.shrink), e = k * k * (3 - 2 * k), g = 1 - (1 - k) ** 1.6, w = tiny().w * size * to.px, h = tiny().h * size * to.px, mix = (a, b, p = e) => a + (b - a) * p; // (small first, then up, and slower as it arrives: it is seen going in)
    el.style.transform = `translate(${(mix(f.x, to.x) - o.x).toFixed(1)}px, ${(mix(f.y, to.y) - o.y).toFixed(1)}px) scale(${(mix(f.w, w, g) / o.w).toFixed(4)}, ${(mix(f.h, h, g) / o.h).toFixed(4)})`;
  };
  /** It has arrived (or was skipped): not to be seen until the reviewer lays a card there again. */
  const land = () => { if (flight) flight.el.style.opacity = "0"; flight = null; };
  const fresh = (el) => { flight = null; if (el && el.style) el.style.transform = el.style.opacity = ""; };
  const next = () => cards.find((c) => !c.joined);
  /** What lies on the table: the reviewer's card, or a practice question's box over it. */
  const table = () => (dock && dock.classList.contains("rp-held") && dock.querySelector(".rp-check")) || big;

  async function play(m, at) {
    const el = table();
    for (const a of moving) a.finish();
    if (m.fast) { // (too quick to count: it goes back under the pile, and the small one shows its back again)
      run(el, [{ transform: at, opacity: 1 }, { transform: calm() ? at : "translateY(14px) scale(.97)", opacity: 0 }], SHOW.fade);
      await pause(SHOW.fade);
      const c = next();
      if (c) c.turned = -1;
      return;
    }
    if (!next()) show.small();
    const c = next();
    const light = (quiet, late = 0) => { blaze = { lit: clock() - late, n: cards.length, quiet, own, kind, tint, wax }; cards = []; sound("common"); };
    if (calm()) {
      run(el, [{ opacity: 1 }, { opacity: 0 }], SHOW.fade);
      c.joined = true;
      if (m.last) light(true);
      await pause(SHOW.fade);
    } else {
      fly(true);
      if (el) el.classList.add("pc-glow");
      launch(el, at);
      if (m.last) soon(() => { if (marked === m) clear(el); }); // (after what it measured, and a frame later: the whole screen is styled anew by it, 50 ms on a phone, beside the marking's own work)
      await pause(SHOW.shrink);
      if (el) el.classList.remove("pc-glow");
      land();
      c.joined = true;
      if (m.last) { light(false, !skipped ? 0 : fine() ? lastsMs("burn") : SHOW.light); await pause(SHOW.wait - SHOW.shrink); } else sound("tick");
    }
    if (m.last) struck = wax.length ? { at: clock(), list: wax.filter((s) => s.hits) } : null;
  }

  const one = (ctx, x, y, k, alpha, paint) => { ctx.save(); ctx.globalAlpha *= alpha; ctx.translate(x, y); ctx.scale(k, k); paint(); ctx.restore(); };
  /** The cards over the head in the creature's own pixels: shooting up, hovering, burning as they are marked, sinking back. */
  function drawOvers(ctx, at, now, edge) {
    const n = blaze ? blaze.n : cards.length, k = size, calmly = calm(), me = { x: at.x, y: at.foot ?? at.mid };
    if (!from && origin && worldOf) from = worldOf(origin);
    const home = from && { x: from.x, y: Math.min(from.y + (OVER.h * k) / 2, edge + OVER.h * k) }; // (the hand lies under the picture: it comes in over its lower edge at once)
    const place = (i) => ({ x: spot.x + (i - (n - 1) / 2) * OVER.apart * k, y: spot.y });
    const one = (c, i, element) => drawOver(ctx, c, now, { at: place(i), k, element, me, calm: calmly, from: home, card: { bright: blaze || back >= 0 ? "" : bright, now, calm: calmly, pic: face, kind: sort, own: blaze ? blaze.kind : kind }, paint, ...(sheet && { sheet }) });
    if (built && (blaze || back >= 0 || now >= built.until)) built = null;
    if (built && cards.length) { // (only what has arrived of it; it hovers from the first)
      const [across, down] = built.grid, w = (OVER.w * k) / across, h = (OVER.h * k) / down, out = 10 * k, x0 = place(0).x - (OVER.w * k) / 2, y0 = spot.y - OVER.h * k;
      for (const c of cards) c.at = now - lastsMs("up");
      ctx.save(); ctx.beginPath();
      for (let i = 0; i < across * down; i++) if (built.got(i)) { const c = i % across, r = Math.floor(i / across), l = c ? 0 : out, u = r ? 0 : out; ctx.rect(x0 + c * w - l, y0 + r * h - u, w + l + (c === across - 1 ? out : 0), h + u + (r === down - 1 ? out : 0)); }
      ctx.clip(); one({ at: cards[0].at, back: 0 }, 0, own); ctx.restore();
      return;
    }
    if (!blaze) { cards.forEach((c, i) => one({ at: c.at, back: Math.max(0, back) }, i, own)); return; }
    let left = false;
    for (let i = 0; i < blaze.n; i++) left = one({ at: 0, lit: blaze.lit }, i, blaze.own) || left;
    if (!left) blaze = null;
  }
  /** The lit cards: brighter and a little larger, then burning up from the foot where they are. */
  function drawBlaze(ctx, now) {
    const z = blaze, t = now - z.lit, k = size;
    if (t >= (z.quiet ? SHOW.fade : BLAZE)) { blaze = null; return; }
    const lit = clamp(t / SHOW.light), burn = clamp((t - SHOW.light) / SHOW.burn), glow = Math.sin((lit * Math.PI) / 2) * (1 - burn);
    if (burn < 1) for (let i = 0; i < z.n; i++) {
      const f = fanSpot(i, z.n);
      one(ctx, spot.x + f.x * k, spot.y + f.y * k, z.quiet ? k : k * (1 + 0.2 * glow), z.quiet ? 1 - t / SHOW.fade : 1, () => {
        if (!z.quiet) halo(ctx, glow, z.tint);
        smallCard(ctx, 0, 0, turnAt(1e6), z.quiet ? 0 : burn, z.own, z.kind);
        if (!z.quiet && !burn) { const a = ctx.globalAlpha; ctx.globalAlpha = a * 0.6 * glow; ctx.fillStyle = "#ffffff"; ctx.fillRect(1 - SMALL.w / 2, 1 - SMALL.h, SMALL.w - 2, SMALL.h - 2); ctx.globalAlpha = a; }
        smallSeals(ctx, 0, 0, z.wax.slice(0, SEALS_SEEN), z.quiet ? 0 : burn);
      });
    }
  }

  const show = {
    morphs: !!morph,
    /** An attack was pressed: its button lifts, and its place is remembered (the cards are still to load). */
    open() {
      show.end();
      const q = quiz();
      own = glow(q);
      bright = strong(q);
      kind = worn();
      face = pic(q) || "";
      sort = element(q) || "";
      tint = tintOf(own);
      wax = seals(q) || [];
      beside = { dx: 0, dy: 0 };
      const b = button(q);
      origin = placeOf(b);
      from = null;
      if (b && !calm()) { lifted = b; b.classList.add("pc-lift"); if (morph) morph.take(b, own); }
    },
    /** The reviewer is docked in `el`. */
    docked(el) { dock = el; if (coming) return; drop(); if (morph) morph.docked(); if (!cards.length) show.small(); },
    /** One more small card on its way to over the creature's head. */
    small() { cards.push({ at: clock(), turned: -1, joined: false, dealt: false }); },
    /** The reviewer lays a card on the table (pages/review.js show): dealt from the attack's button when it is a new one
     *  of this attack; false: laid as always (one taken back with Undo, one marked too quickly). */
    in(card, el = null, reveal = () => {}) {
      big = card;
      unclear();
      fresh(card);
      if (el) dock = el;
      if (dock && dock.classList && dock.classList.contains("rp-prep")) { // (an attack's first card: the reviewer was built in this frame, out of sight; its place, its paper and the way there are the next one's work)
        coming = card;
        show.small();
        next().dealt = true;
        sound("tick");
        soon(() => { if (coming !== card) return; coming = null; reveal(); if (dock && dock.isConnected && !marked) show.lay(card, true); });
        return true;
      }
      reveal();
      return show.lay(card);
    },
    /** An attack's first card may be built out of sight first, the hand still up (reviewplay.js .rp-prep). */
    ahead: () => !!morph && morph.ready() && !laid && !coming && !cards.length && !calm() && typeof requestAnimationFrame === "function",
    /** The card and its reviewer in their place: dressed, and on its way there. `dealt`: it was counted already. */
    lay(card, dealt = false) {
      dock?.parentElement?.stLay?.(); // (battle_stone: the card's place on the slab first, or it is measured where it doesn't lie yet)
      livelier(card);
      dressCard(dock, { element: own, seal: element(quiz()), name: name(quiz()) });
      card.querySelector?.(".pc-seals")?.remove();
      const row = wax.length ? sealRow(quiz()) : null;
      const band = row && card.querySelector(".pc-band");
      if (row) (band ? band.lastChild.before(row) : card.append(row));
      for (const a of [...moving]) still(a);
      drop();
      if (morph) morph.docked();
      const waits = next();
      if (!dealt && waits && waits.dealt) { waits.turned = -1; return false; }
      if (!waits) show.small();
      const c = next();
      c.dealt = true;
      c.at = clock();
      if (!dealt) sound("tick");
      if (calm()) { const a = run(card, [{ opacity: 0 }, { opacity: 1 }], SHOW.fade); if (a) a.finished.then(() => still(a)).catch(() => {}); return true; }
      if (morph && morph.start(dock, card, { seal: element(quiz()), first: !laid++ })) return true;
      const w = origin && way(card, origin, origin.w, origin.h);
      fly(true);
      const a = run(card, dealFrames(w || { x: 0, y: 200, sx: 0.4, sy: 0.4 }, (origin && origin.turn) || -12), SHOW.deal, "linear");
      if (a) a.finished.then(() => { still(a); if (!marked && back < 0) fly(false); }).catch(() => {});
      return true;
    },
    /** The word is shown: the small card turns with the big one. */
    turn() {
      if (morph) morph.skip();
      turnedAt = clock();
      const c = next();
      if (c) c.turned = turnedAt;
      for (const a of moving) a.finish();
    },
    /** The card is marked (asked by the reviewer as it takes it off the table, and by battlecard.js): the show starts,
     *  the same whatever the mark. {ms: how long the word was looked at, fast, last, done: when the attack may go off,
     *  gone: when battlecard.js has told the engine, over(): it has}. */
    mark(at = "none") {
      if (marked) return marked;
      unborder(true);
      if (morph) morph.skip();
      const ms = clock() - turnedAt;
      const m = { ms, fast: ms < CARD_FAST_MS, last: lastCard(quiz()) };
      m.gone = new Promise((r) => { m.over = () => { if (marked === m) { marked = null; skipped = false; listen(false); fly(false); away(false); unclear(); } r(); }; });
      marked = m;
      skipped = false;
      listen(true);
      away(true);
      m.done = play(m, at);
      return m;
    },
    size: () => sizeNow(false),
    /** (prototype card_drag) The next small card is built up from the pixels of the card just played (cardpixels.js). */
    build(b) { built = b; },
    marking: () => !!marked,
    /** The word card isn't there yet (cards_morph): a press only skips to it. */
    waits: () => !!coming || (!!morph && morph.waits()),
    leaving: () => back >= 0,
    /** This frame lays the table or clears it: that is its work, and the battle's picture is drawn again with its new size. */
    laying: () => heavy > 0,
    /** Cancelled: both cards go back into the button. */
    async back() {
      if (back >= 0 || marked) return;
      back = clock();
      unborder(true);
      if (calm()) return;
      const home = morph && table() === big && morph.back(big, { seal: element(quiz()) });
      if (home && await home) return;
      const el = table(), w = el && origin && way(el, origin, origin.w);
      if (w) { fly(true); run(el, [{ transform: "none", opacity: 1 }, { transform: `translate(${w.x}px, ${w.y}px) scale(${w.sx}) rotate(${origin.turn || -10}deg)`, opacity: 0.2 }], SHOW.back, "ease-in"); }
      await new Promise((r) => later(r, SHOW.back));
    },
    /** The cards are gone, or the battle closes. */
    end() {
      listen(false);
      drop();
      fly(false);
      away(false);
      if (wake) wake();
      wake = null;
      for (const a of [...moving]) still(a);
      if (morph) morph.end();
      laid = 0;
      unborder(false);
      flight = null; gone = null; // (the dock goes with the reviewer)
      cards = []; back = -1; marked = null; coming = null; big = null; dock = null; turnedAt = -1e9; skipped = false;
    },
    /** The attack's first blow landed at (x, y): the broken seals show there what was in them. */
    hit(x, y) {
      if (struck && clock() - struck.at < 3000) stamps = struck.list.slice(0, SEALS_SEEN).map((s, i, l) => ({ img: s.img, x: Math.round(x + (i - (l.length - 1) / 2) * 18), y, at: clock() }));
      struck = null;
    },
    /** ...drawn: each upgrade's own picture, rising a little and fading (less movement: in its place). */
    stamps(ctx, want) {
      const now = clock();
      stamps = stamps.filter((s) => now - s.at < STAMP_MS);
      for (const s of stamps) {
        const k = (now - s.at) / STAMP_MS, img = want(s.img);
        if (!img) continue;
        ctx.save();
        ctx.globalAlpha *= Math.min(1, (1 - k) * 2);
        ctx.drawImage(img, s.x - 8, Math.round(s.y - 8 - (calm() ? 0 : out(k) * 10)), 16, 16);
        ctx.restore();
      }
    },
    close() { show.end(); blaze = null; if (showing === show) showing = null; },
    on: () => cards.length > 0 || !!blaze,
    /** Where the small cards stood as last drawn {x, y, w, h}, or null. */
    box: () => spot && spot.box,
    /** The small cards on the battle's picture, over the creature's head. `at` {x, top, mid}: its feet's x, the top of its
     *  head, its middle (world), `head` the x of its head's topmost pixels, where a card in the creature's own pixels stands; `view` {x, y, w, h, off}: the part of the world on screen, and what the
     *  card keeps clear of. */
    draw(ctx, at, view) {
      if (!show.on()) return;
      const now = clock(), quiet = calm(), x = fine() ? at.head ?? at.x : at.x, n = blaze ? Math.max(1, blaze.n) : cards.length, tiny_ = tiny();
      const k = size = sizeNow(fine()), wide = (tiny_.w + (n - 1) * tiny_.apart) * k, high = tiny_.h * k;
      const foot = Math.max(view.y + high + 4 * k, at.top - tiny_.gap * k);
      if (!blaze) beside = clearSpot(x, foot, wide + 2 * k, high + 2 * k, view, view.off, beside); // (lit, it stays where it is)
      spot = { x: Math.max(view.x + wide / 2 + k, Math.min(view.x + view.w - wide / 2 - k, x + beside.dx)), y: foot + beside.dy }; // (the card's foot)
      spot.box = { x: spot.x - wide / 2 - 3 * k, y: spot.y - high - 3 * k, w: wide + 6 * k, h: high + 6 * k };
      if (fine()) { drawOvers(ctx, at, now, view.y + view.h); if (flight) steer(); return; }
      if (blaze) drawBlaze(ctx, now);
      if (flight) steer();
      if (!from && origin && worldOf) from = worldOf(origin);
      const start = from || { x: at.x, y: view.y + view.h + high };
      cards.forEach((c, i) => {
        const f = fanSpot(i, cards.length);
        let px = spot.x + f.x * k, py = spot.y + f.y * k, alpha = 1;
        if (quiet) alpha = clamp((now - c.at) / SHOW.fade);
        else {
          const p = out((now - c.at) / SHOW.deal);
          py += Math.sin(now / 420 + i) * 1.5 * k;
          px = start.x + (px - start.x) * p;
          py = start.y + (py - start.y) * p - Math.sin(p * Math.PI) * 10 * k;
        }
        if (back >= 0 && !quiet) { const p = clamp((now - back) / SHOW.back) ** 2; px += (start.x - px) * p; py += (start.y - py) * p; alpha = 1 - p * 0.8; }
        if (alpha <= 0) return;
        const turned = c.turned < 0 ? turnAt(-1) : turnAt(quiet ? 1e6 : now - c.turned);
        one(ctx, px, py, k, alpha, () => {
          rim(ctx, turned.wide, tint);
          smallCard(ctx, 0, 0, turned, 0, own, kind);
          if (turned.wide > 0.6) smallSeals(ctx, 0, 0, wax.slice(0, SEALS_SEEN), 0);
        });
      });
    },
  };
  showing = show;
  return show;
}

const cut = (ctx, r, w) => { ctx.fillRect(-w / 2 - r, -SMALL.h - r + 1, w + 2 * r, SMALL.h + 2 * r - 2); ctx.fillRect(-w / 2 - r + 1, -SMALL.h - r, w + 2 * r - 2, SMALL.h + 2 * r); };
/** Round a small card `wide` (0..1) open: a dark edge, and a thin line of its element's outside it, so it is read on any ground. */
function rim(ctx, wide, tint) {
  const w = Math.max(2, Math.round(SMALL.w * wide)), a = ctx.globalAlpha;
  ctx.globalAlpha = a * 0.55; ctx.fillStyle = tint[0]; cut(ctx, 2, w);
  ctx.globalAlpha = a; ctx.fillStyle = "#2e222f"; cut(ctx, 1, w);
}
/** Its light, `k` 0..1, in three steps of its element's colours. */
function halo(ctx, k, tint) {
  const a = ctx.globalAlpha;
  [[5, 0.25, 0], [3, 0.5, 0], [1, 1, 1]].forEach(([r, share, c]) => { ctx.globalAlpha = a * share * k; ctx.fillStyle = tint[c]; cut(ctx, r, SMALL.w); });
  for (const [x, y, w, h] of [[-0.5, -SMALL.h - 11, 1, 4], [-0.5, 7, 1, 4], [-SMALL.w / 2 - 11, -SMALL.h / 2, 4, 1], [SMALL.w / 2 + 7, -SMALL.h / 2, 4, 1]]) { ctx.globalAlpha = a * k; ctx.fillStyle = tint[1]; ctx.fillRect(x, y, w, h); }
  ctx.globalAlpha = a;
}

/** The seals along the foot of a small card, broken in two as the card burns. */
function smallSeals(ctx, x, y, list, burn) {
  list.forEach((s, i) => {
    const at = sealAt(i, list.length, burn), dot = at && part(`waxdot_${s.dot}`);
    if (!dot) return;
    ctx.drawImage(dot, 0, 0, 3, 5, x + at[0].x - 2, y - 6 + at[0].y, 3, 5);
    ctx.drawImage(dot, 3, 0, 2, 5, x + at[1].x + 1, y - 6 + at[1].y, 2, 5);
  });
}

/** Which frame of a strip shows a card turning: 0 its back, 1 narrow, 2 on its edge, 3 the front narrow, 4 the front whole. */
export const turnFrame = ({ wide, face }) => (wide > 0.8 ? (face ? 4 : 0) : wide < 0.3 ? 2 : face ? 3 : 1);
/** One small card, its foot at (x, y), in the element's colours; burning away when `burn` is over 0. `kind`: the player's own
 *  back (prototype cards_backs). */
function smallCard(ctx, x, y, turned, burn, element, kind = "") {
  const x0 = x - SMALL.w / 2, y0 = y - SMALL.h, f = turnFrame(turned);
  const ok = burn > 0 ? frame(ctx, "small_burn", element, Math.floor(burn * 8), 22, x0 - 4, y0 - 8)
    : f === 4 ? frame(ctx, "small_front", element, 0, SMALL.w, x0, y0)
      : f === 0 && kind ? frame(ctx, `small_back_${kind}`, element, 0, SMALL.w, x0, y0)
        : frame(ctx, "small_flip", element, f, SMALL.w, x0, y0);
  if (!ok && !(burn > 0)) { ctx.fillStyle = tintOf(element)[0]; ctx.fillRect(x0, y0, SMALL.w, SMALL.h); } // (its picture still on the way)
}
