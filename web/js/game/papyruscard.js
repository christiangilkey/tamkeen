// An attack's card as a magic playing card (prototype "papyrus_cards"; the owner, 2026-12-28: "a papyrus card look ... and
// they go to your screen like a magic playing card, and when you are answering one a card flies above your creatures head
// and when answered lights up and disappears and gets turned into a move your creature does").
//
//   1  an attack is pressed: its button lifts, and the big card (the docked reviewer's own) is dealt from it
//   2  a small card, back up, flies from the same place to over the creature's head, in the attack's colour
//   3  "Show the word" turns both
//   4  marked, remembered or not all the same: the big card shrinks up into the small one, which lights up and burns away
//      into sparks, and they go into the creature (an attack of several cards: a small fan, the last one lights them all)
//   5  then the attack goes off (battlecard.js tells the engine now). Cancelled: both cards go back into the button.
//
// Only the show is here. The rules of a card stay battlecard.js's and the engine's: while it runs the card still counts as
// open, so the world stands still and nothing can hit the creature; the time a card was looked at ends at the marking. It
// lasts half a second at most and any press skips it. Less movement asked for: the cards fade in and out where they are.

import { CARD_FAST_MS } from "./livebattle.js";

/** How long each part takes (ms). From the marking to the attack: `shrink` + `burn`, never more than 500. */
export const SHOW = { deal: 300, turnOut: 140, turnIn: 260, shrink: 170, burn: 330, back: 180, fade: 150 };
/** The small card's size in game pixels, and how far apart the cards of a fan stand. */
export const SMALL = { w: 13, h: 17, apart: 7, gap: 4 };
/** The art team's pictures for the small card (13 x 17): put their files here ("" = the plain stand-in below). The big
 *  card's are in review.css, `.rp-dock.papyrus`. */
export const PICTURES = { face: "", back: "" };
/** The plain stand-in's colours, until the pictures are in. */
const PAPER = "#e4d2aa", RIM = "#45293f", INK = "#694f62", WAX = ["#c32454", "#831c5d"];
/** Each element's colour and its bright one, as Adventure's effects have them (adventure-draw.js, advfinish-draw.js). */
export const TINT = {
  grove: ["#91db69", "#cddf6c"], ember: ["#fb6b1d", "#f9c22b"], tide: ["#4d9be6", "#8fd3ff"], spark: ["#f9c22b", "#fbff86"],
  stone: ["#ab947a", "#e4d2aa"], dusk: ["#a884f3", "#eaaded"], plain: ["#c7dcd0", "#ffffff"],
};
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
/** How many rows of column `x` are left of a card burning from its foot, `k` of the way (0 whole, 1 gone): the edge is
 *  uneven, the same way each time. */
export function leftOf(x, k) {
  const jag = [2, 0, 3, 1, 4, 2, 0, 3, 1, 3, 0, 2, 4][x % 13];
  return Math.max(0, Math.min(SMALL.h, Math.round((SMALL.h + 5) * (1 - clamp(k))) - (k > 0 ? jag : 0)));
}
/** The sparks of card `i` at `k` of the burning: each leaves the edge as the fire passes it and is in the creature by the
 *  end. `from` the card's middle, `to` the creature's. */
export function sparksAt(i, k, from, to) {
  const list = [];
  for (let s = 0; s < 9; s++) {
    const born = (s / 9) * 0.55, p = (k - born) / (1 - born);
    if (p <= 0 || p >= 1) continue;
    const x0 = from.x + ((s * 5 + i * 3) % SMALL.w) - SMALL.w / 2, y0 = from.y + SMALL.h / 2 - born * SMALL.h * 1.6;
    const pull = p * p, swing = Math.sin(p * Math.PI) * ((s % 2 ? 1 : -1) * (3 + (s % 4)));
    list.push({ x: Math.round(x0 + (to.x - x0) * pull + swing), y: Math.round(y0 + (to.y - y0) * pull - Math.sin(p * Math.PI) * 3), bright: s % 3 === 0 });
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
 *  a wide button deals a card, not a plank), {turn} how far it leans in degrees, its parents' lean with it. Any control will do, a leaning card of a hand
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
  return { x: r.left + r.width / 2, y: r.top + r.height / 2, w: Math.min(el.offsetWidth || r.width, 90), turn };
}

let showing = null;
/** The battle's show, for whoever opens an attack's card (battlecard.js openFightCard); null: none, cards as before. */
export const cardShow = () => showing;
/** Whether a marked card is burning, or cancelled cards are going back: no Cancel then. */
export const cardsBusy = () => !!showing && (showing.marking() || showing.leaving());

/**
 * The show of the battle on screen (livebattle-ui.js makes it, and `close`s it with the battle).
 *   quiz()        the engine's open question, or null
 *   element(q)    the element of its attack ("" none)
 *   button(q)     the attack's button, or null
 *   screenOf(at)  a place in the world on the screen {x, y, px} (client px; `px` a game pixel there); worldOf the other way
 *   calm()        less movement asked for
 *   seals(q)      (prototype cards_seals) the upgrades on its attack: [{img: a picture's file, hits: it does something to whom it hits}]
 *   sealRow(q)    the same as an element for the big card's corner, or null
 *   sound(kind)   game.js sfx
 *   pads(fn)      gamepad.js onPadInput: any button of a controller; returns its own ending
 */
export function newCardShow({ quiz, element, button, screenOf, worldOf, calm, seals = () => [], sealRow = () => null, sound = () => {}, pads = () => () => {}, clock = () => performance.now(), later = (fn, ms) => setTimeout(fn, ms) }) {
  let cards = [];        // the small ones: {at, turned, joined, dealt}
  let origin = null;     // where the attack's button was, and how it leaned (placeOf)
  let from = null;       // the same in the world
  let tint = TINT.plain, lit = -1, back = -1, turnedAt = -1e9;
  let marked = null;     // the card just marked
  let wax = [], struck = null, stamps = []; // the seals on these cards; those broken, waiting for the blow; those showing on whom it hit
  let big = null, dock = null, lifted = null, spot = null, wake = null, skipped = false;
  const moving = new Set();

  const run = (el, frames, ms, easing = "ease-out") => {
    if (!el || !el.animate) return null;
    const a = el.animate(frames, { duration: ms, easing, fill: "forwards" });
    moving.add(a);
    a.finished.catch(() => {}).then(() => moving.delete(a));
    return a;
  };
  /** Wait `ms`, or until a press skips it. */
  const pause = (ms) => (skipped ? Promise.resolve() : new Promise((done) => { wake = done; later(done, ms); }));
  const skip = (e) => {
    if (!marked || skipped) return;
    if (e && e.type === "keydown" && e.repeat) return;
    if (e && e.preventDefault) { e.preventDefault(); e.stopPropagation(); } // (the press skips, and presses nothing else)
    skipped = true;
    if (wake) wake();
  };
  let offPad = null;
  const listen = (on) => {
    if (typeof window === "undefined" || on === !!offPad) return;
    const each = on ? "addEventListener" : "removeEventListener";
    window[each]("pointerdown", skip, true);
    window[each]("keydown", skip, true);
    if (on) offPad = pads(() => skip()); else { offPad(); offPad = null; }
  };
  const drop = () => { if (lifted) lifted.classList.remove("pc-lift"); lifted = null; };
  /** The way from the big card's place to `at` (client px), `w` px wide there. */
  const way = (el, at, w) => {
    const r = el.getBoundingClientRect();
    if (!r.width || !r.height) return null;
    return { x: at.x - (r.left + r.width / 2), y: at.y - (r.top + r.height / 2), sx: w / r.width, sy: (w * SMALL.h) / SMALL.w / r.height };
  };
  const mid = () => { const s = spot || { x: 0, y: 0 }; return { x: s.x, y: s.y - SMALL.h / 2 }; };
  const fly = (on) => { if (dock) dock.classList.toggle("pc-fly", on); };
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
    if (calm()) {
      run(el, [{ opacity: 1 }, { opacity: 0 }], SHOW.fade);
      c.joined = true;
      if (m.last) { lit = clock(); sound("common"); }
      await pause(SHOW.fade);
    } else {
      fly(true);
      if (el) el.classList.add("pc-glow");
      const to = screenOf(mid());
      const w = el && to && way(el, to, SMALL.w * to.px);
      if (w) run(el, [{ transform: at, opacity: 1 }, { opacity: 1, offset: 0.7 }, { transform: `translate(${w.x}px, ${w.y}px) scale(${w.sx}, ${w.sy})`, opacity: 0 }], SHOW.shrink, "cubic-bezier(.5, 0, .8, .4)");
      await pause(SHOW.shrink);
      if (el) el.classList.remove("pc-glow");
      c.joined = true;
      if (m.last) { lit = clock(); sound("common"); await pause(SHOW.burn); } else sound("tick");
    }
    if (m.last) { cards = []; lit = -1; struck = wax.length ? { at: clock(), list: wax.filter((s) => s.hits) } : null; }
  }

  const show = {
    /** An attack was pressed: its button lifts, and its place is remembered (the cards are still to load). */
    open() {
      show.end();
      const q = quiz();
      tint = tintOf(element(q));
      wax = seals(q) || [];
      const b = button(q);
      origin = placeOf(b);
      from = null;
      if (b && !calm()) { lifted = b; b.classList.add("pc-lift"); }
    },
    /** The reviewer is docked in `el`. */
    docked(el) { dock = el; if (el && el.style) el.style.setProperty("--pc-tint", tint[0]); drop(); if (!cards.length) show.small(); },
    /** One more small card on its way to over the creature's head. */
    small() { cards.push({ at: clock(), turned: -1, joined: false, dealt: false }); },
    /** The reviewer lays a card on the table (pages/review.js show): dealt from the attack's button when it is a new one
     *  of this attack; false: laid as always (one taken back with Undo, one marked too quickly). */
    in(card, el = null) {
      big = card;
      if (el) dock = el;
      card.querySelector?.(".pc-seals")?.remove();
      const row = wax.length ? sealRow(quiz()) : null;
      if (row) card.append(row);
      for (const a of moving) a.cancel();
      drop();
      const waits = next();
      if (waits && waits.dealt) { waits.turned = -1; return false; }
      if (!waits) show.small();
      const c = next();
      c.dealt = true;
      c.at = clock();
      sound("tick");
      if (calm()) { const a = run(card, [{ opacity: 0 }, { opacity: 1 }], SHOW.fade); if (a) a.finished.then(() => a.cancel()).catch(() => {}); return true; }
      const w = origin && way(card, origin, origin.w);
      const start = w ? `translate(${w.x}px, ${w.y}px) scale(${w.sx}) rotate(${origin.turn || -12}deg)` : "translateY(60%) scale(.6) rotate(-6deg)";
      fly(true);
      const a = run(card, [{ transform: start }, { transform: `translate(${w ? -w.x * 0.02 : 0}px, ${w ? -w.y * 0.03 : -8}px) scale(1.03) rotate(1.5deg)`, offset: 0.72 }, { transform: "none" }], SHOW.deal, "cubic-bezier(.2, .8, .3, 1)");
      if (a) a.finished.then(() => { a.cancel(); if (!marked && back < 0) fly(false); }).catch(() => {});
      return true;
    },
    /** The word is shown: the small card turns with the big one. */
    turn() {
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
      const ms = clock() - turnedAt;
      const m = { ms, fast: ms < CARD_FAST_MS, last: lastCard(quiz()) };
      m.gone = new Promise((r) => { m.over = () => { if (marked === m) { marked = null; skipped = false; listen(false); fly(false); } r(); }; });
      marked = m;
      skipped = false;
      listen(true);
      m.done = play(m, at);
      return m;
    },
    marking: () => !!marked,
    leaving: () => back >= 0,
    /** Cancelled: both cards go back into the button. */
    async back() {
      if (back >= 0 || marked) return;
      back = clock();
      if (calm()) return;
      const el = table(), w = el && origin && way(el, origin, origin.w);
      if (w) { fly(true); run(el, [{ transform: "none", opacity: 1 }, { transform: `translate(${w.x}px, ${w.y}px) scale(${w.sx}) rotate(${origin.turn || -10}deg)`, opacity: 0.2 }], SHOW.back, "ease-in"); }
      await new Promise((r) => later(r, SHOW.back));
    },
    /** The cards are gone, or the battle closes. */
    end() {
      listen(false);
      drop();
      fly(false);
      if (wake) wake();
      wake = null;
      for (const a of moving) a.cancel();
      moving.clear();
      cards = []; lit = -1; back = -1; marked = null; big = null; dock = null; turnedAt = -1e9; skipped = false;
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
    close() { show.end(); if (showing === show) showing = null; },
    on: () => cards.length > 0,
    /** The small cards on the battle's picture, over the creature's head. `at` {x, top, mid}: its feet's x, the top of its
     *  head, its middle (world); `view` {x, y, w, h}: the part of the world on screen. */
    draw(ctx, at, view, pic = () => null) {
      if (!cards.length) return;
      const now = clock(), still = calm();
      const half = SMALL.w / 2 + 2 + ((cards.length - 1) * SMALL.apart) / 2;
      spot = { x: Math.max(view.x + half, Math.min(view.x + view.w - half, at.x)), y: Math.max(view.y + SMALL.h + 3, at.top - SMALL.gap) }; // (the card's foot)
      if (!from && origin && worldOf) from = worldOf(origin);
      const start = from || { x: at.x, y: view.y + view.h + SMALL.h };
      const burn = lit >= 0 ? clamp((now - lit) / (still ? SHOW.fade : SHOW.burn)) : 0;
      cards.forEach((c, i) => {
        const f = fanSpot(i, cards.length);
        let px = spot.x + f.x, py = spot.y + f.y, alpha = 1;
        if (still) alpha = clamp((now - c.at) / SHOW.fade) * (1 - burn);
        else {
          const k = out((now - c.at) / SHOW.deal);
          if (lit < 0) py += Math.round(Math.sin(now / 420 + i));
          px = start.x + (px - start.x) * k;
          py = start.y + (py - start.y) * k - Math.sin(k * Math.PI) * 10;
        }
        if (back >= 0 && !still) { const k = clamp((now - back) / SHOW.back) ** 2; px += (start.x - px) * k; py += (start.y - py) * k; alpha = 1 - k * 0.8; }
        if (alpha <= 0) return;
        ctx.save();
        ctx.globalAlpha *= alpha;
        const turned = c.turned < 0 ? turnAt(-1) : turnAt(still ? 1e6 : now - c.turned);
        smallCard(ctx, Math.round(px), Math.round(py), turned, still ? 0 : burn, tint, pic);
        if (turned.wide > 0.6) smallSeals(ctx, Math.round(px), Math.round(py), Math.min(SEALS_SEEN, wax.length), still ? 0 : burn);
        ctx.restore();
        if (burn > 0 && !still) for (const s of sparksAt(i, burn, { x: px, y: py - SMALL.h / 2 }, { x: at.x, y: at.mid })) {
          ctx.fillStyle = tint[s.bright ? 1 : 0];
          ctx.fillRect(s.x, s.y, s.bright ? 2 : 1, s.bright ? 2 : 1);
        }
      });
    },
  };
  showing = show;
  return show;
}

/** The seals along the foot of a small card: three pixels of wax each, broken in two as the card burns. */
function smallSeals(ctx, x, y, n, burn) {
  for (let i = 0; i < n; i++) {
    const at = sealAt(i, n, burn);
    if (!at) continue;
    at.forEach((p, half) => {
      ctx.fillStyle = WAX[1]; ctx.fillRect(x + p.x - 1 + half, y - 3 + p.y, 2 - half, 3);
      ctx.fillStyle = WAX[0]; ctx.fillRect(x + p.x - 1 + half, y - 3 + p.y, 1, 2);
    });
  }
}

/** One small card, its foot at (x, y): the picture, or the plain stand-in; burning from its foot when `burn` is over 0. */
function smallCard(ctx, x, y, { wide, face }, burn, tint, pic) {
  const w = Math.max(1, Math.round(SMALL.w * wide)), x0 = x - Math.floor(w / 2), y0 = y - SMALL.h;
  const lit = burn > 0, img = pic(face ? "face" : "back"), alpha = ctx.globalAlpha;
  if (lit) { ctx.fillStyle = tint[1]; ctx.globalAlpha = alpha * 0.35; ctx.fillRect(x0 - 1, y0 - 1, w + 2, leftOf(1, burn) + 1); ctx.globalAlpha = alpha; }
  for (let c = 0; c < w; c++) {
    const sx = Math.min(SMALL.w - 1, Math.floor((c * SMALL.w) / w)), rows = lit ? leftOf(sx, burn) : SMALL.h;
    if (rows <= 0) continue;
    if (img) ctx.drawImage(img, sx, 0, 1, rows, x0 + c, y0, 1, rows);
    else {
      ctx.fillStyle = RIM;
      ctx.fillRect(x0 + c, y0, 1, rows);
      if (c > 0 && c < w - 1 && rows > 2) {
        ctx.fillStyle = face ? PAPER : tint[0];
        ctx.fillRect(x0 + c, y0 + 1, 1, Math.min(rows, SMALL.h - 1) - 1);
        if (face && c > 2 && c < w - 3) { ctx.fillStyle = INK; if (rows > 7) ctx.fillRect(x0 + c, y0 + 6, 1, 2); if (rows > 11) ctx.fillRect(x0 + c, y0 + 11, 1, 1); }
      }
    }
    if (lit) { ctx.fillStyle = tint[1]; ctx.fillRect(x0 + c, y0 + rows - 1, 1, 1); }
  }
}
