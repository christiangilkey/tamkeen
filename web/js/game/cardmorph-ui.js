// The hand's card becomes the word card (prototype cards_morph; the picture itself: cardmorph.js), for the battle's show
// (papyruscard.js), which says when: take() as an attack is pressed, start() as its word card is laid on the table, back() as
// it is cancelled, end() as the cards go.
//
// One canvas lies over the whole battle while it runs, and nothing on it can be pressed. The first picture is the hand as it
// stood: the pressed card and, going down, the other three. (The reviewer has taken the hand's room by then.)
//
// Until it is over a press only skips it, and does nothing else: not what lies under the finger, nor what a key or a button of
// a controller stands for. Cancel and Esc are heard: they cancel.

import { INK, MORPH, linesOf, paintLines, readsLeft, runMorph, wordPicture } from "./cardmorph.js";
import { CHECK, COPPER, GLOW, HAND_ART, PLAIN, paper, part, partUrl, picIn, pxOf } from "./cardart.js";
import { scaleOf } from "./cardpaper.js";

const CARD = HAND_ART, AIR = 12; // (room round a card for its lean, in its own pixels)
/** A press by a controller is heard twice: here, and as what it stands for, at once after or as it is let go (gamepad.js). */
const PAD_MS = 250;
const dprOf = () => window.devicePixelRatio || 1;
/** Lean, size and middle of a card as it stands on the screen. */
export function standing(card, css) {
  const r = card.getBoundingClientRect(), m = /^matrix\(([^)]+)\)/.exec(css.transform || ""), [a, b] = m ? m[1].split(",").map(Number) : [1, 0];
  return { x: r.left + r.width / 2, y: r.top + r.height / 2, turn: (Math.atan2(b, a) * 180) / Math.PI, grown: Math.hypot(a, b) || 1, shown: r.width > 0 };
}

/** A card of the hand (`art`: the names of its pictures, livebattle-ui.js dressHand) as pictures at the leans `degs`. Read off
 *  the card as the page laid it, so its name and its numbers stand where they stood, in their own letters. */
function faces(card, art, degs) {
  const st = card.style, css = getComputedStyle(card), at = standing(card, css), was = [st.transform, st.transition, st.animation];
  if (!at.shown) return null;
  const lit = css.backgroundImage === partUrl(...art.lit), dull = css.filter && css.filter !== "none" ? css.filter : "", resting = !!card.closest(".resting");
  st.transition = "none"; st.animation = "none"; st.transform = "none"; // (measured straight; nothing of this is painted)
  const r = card.getBoundingClientRect(), px = r.width / CARD.w, cx = r.left + r.width / 2, cy = r.top + r.height / 2, all = [];
  const pics = [[part(...(resting ? art.back : lit ? art.lit : art.face)), r.left, r.top, CARD.w, CARD.h]];
  if (!resting) {
    const pic = part(...art.pic), p = CARD.pic, at = pic && picIn(pic, pxOf(art.pic[0]));
    if (pic) pics.push([null, r.left + p.x * px, r.top + p.y * px, p.w, p.h], [pic, r.left + (p.x + (p.w - at.w) / 2) * px, r.top + (p.y + (p.h - at.h) / 2) * px, at.w, at.h]);
    pics.push([part(...art.seal), r.left, r.top, CARD.seal, CARD.seal]);
    for (const [name, el] of [[!card.closest(".says") && art.sign, card.querySelector(".lb-cd")], [art.wait, card.querySelector(".lh-rest")]]) {
      const b = name && el && el.textContent && el.getBoundingClientRect();
      if (b && b.width) pics.push([part(name), b.left, b.top + b.height / 2 - (CARD.sign / 2) * px, CARD.sign, CARD.sign]);
    }
    for (const d of card.querySelectorAll(".pc-dot")) { const b = d.getBoundingClientRect(); if (d.dataset.part && b.width) pics.push([part(d.dataset.part), b.left, b.top, CARD.sign, CARD.sign]); }
  }
  for (const el of card.querySelectorAll("strong, .lb-cd, .lh-rest, .pc-more")) { const l = linesOf(el).lines; if (l.length) all.push(...l.map((x) => ({ ...x, css: { fontStyle: x.css.fontStyle, fontWeight: x.css.fontWeight, fontSize: x.css.fontSize, fontFamily: x.css.fontFamily, direction: x.css.direction, color: x.css.color, letterSpacing: x.css.letterSpacing } }))); }
  [st.transform, st.animation] = [was[0], was[2]];
  void getComputedStyle(card).transform; // (back without a movement of its own)
  st.transition = was[1];
  const k = dprOf(), s = px * at.grown, w = (CARD.w + 2 * AIR) * s, h = (CARD.h + 2 * AIR) * s;
  return { ...at, s, faces: degs(at.turn).map((deg) => {
    const pic = Object.assign(document.createElement("canvas"), { width: Math.round(w * k), height: Math.round(h * k) }), g = pic.getContext("2d");
    if (dull && "filter" in g) g.filter = dull;
    g.translate(pic.width / 2, pic.height / 2); g.rotate((deg * Math.PI) / 180); g.scale(k * at.grown, k * at.grown);
    g.imageSmoothingEnabled = false;
    for (const [im, x, y, a, b] of pics) if (im) g.drawImage(im, x - cx, y - cy, a * px, b * px); else if (im === null) { g.fillStyle = INK; g.fillRect(x - cx, y - cy, a * px, b * px); } // (null: the dark window)
    paintLines(g, all, cx, cy);
    return { deg, pic, w, h };
  }) };
}

export function newMorph({ clock = () => performance.now(), pads = () => () => {} } = {}) {
  let hand = null;     // the hand as it stood when the attack was pressed: {card, art, glow, me, others}
  let held = null;     // the pressed card, kept still until the reviewer has the hand's room: {card, transform, transition}
  let run = null, canvas = null, dock = null, offPad = null, ears = false, home = false;
  let quiet = 0, click = false; // (after a press that skipped: until when a controller's own is not heard; that a click is still to come)

  const on = () => !!run && run.on();
  const eat = (e) => { e.preventDefault(); e.stopPropagation(); };
  const lets = (e) => (e.type === "keydown" ? e.key === "Escape" : !!(e.target && e.target.closest && e.target.closest(".card-cancel")));
  function press(e) {
    if (e.type === "pointerdown") click = false;
    if (lets(e)) return;
    if (e.type === "click") { if (click || on() || clock() < quiet) { click = false; eat(e); } return; }
    if (!on()) { if (clock() < quiet) eat(e); return; }
    eat(e);
    if (e.repeat) return; // (a key still down from the attack itself)
    click = e.type === "pointerdown";
    run.skip();
  }
  function hear(yes) {
    if (yes === ears || typeof window === "undefined") return;
    ears = yes;
    for (const type of ["pointerdown", "keydown", "click"]) window[yes ? "addEventListener" : "removeEventListener"](type, press, true);
    if (yes) { window.addEventListener("resize", turned); offPad = pads(() => { if (on()) { quiet = clock() + PAD_MS; run.skip(); } }); } else { window.removeEventListener("resize", turned); offPad(); offPad = null; click = false; quiet = 0; }
  }
  const turned = () => { if (on()) run.skip(); }; // (the phone turned: everything lies elsewhere now)
  const let_go = () => { if (held) { Object.assign(held.card.style, { transform: held.transform, transition: held.transition }); held = null; } };
  const wipe = () => { if (canvas) canvas.remove(); canvas = null; };
  const real = (yes) => { if (dock) dock.classList.toggle("pc-wait", !yes); };

  /** The word card's own side of it, measured as it lies there now; null: it isn't there. */
  function table(card, { glow, seal }) {
    const sheet = card && card.querySelector(".pc-paper"), wrap = dock && dock.parentElement, box = sheet && sheet.getBoundingClientRect();
    if (!wrap || !box || !box.width) return null;
    const s = scaleOf(dock.clientWidth, dock.clientHeight), w = Math.round(box.width / s), h = Math.round(box.height / s), k = dprOf();
    const check = card.classList.contains("rv-checking"), pic = paper(w, h, check ? CHECK : glow, { seal, rtl: getComputedStyle(dock).direction === "rtl" });
    if (!pic) return null;
    const big = card.querySelector(".rv-back .rv-word, .rv-front .rv-meaning, .rc-in .rc-meaning, .rc-in .rc-sentence b"), word = big && wordPicture(big, box, k);
    wipe();
    canvas = Object.assign(document.createElement("canvas"), { className: "pc-morph" });
    canvas.setAttribute("aria-hidden", "true");
    wrap.append(canvas);
    const c = canvas.getBoundingClientRect();
    canvas.width = Math.round(c.width * k); canvas.height = Math.round(c.height * k);
    return { box, c, k, at: { x: box.left - c.left, y: box.top - c.top }, to: { w, h, s, paper: pic, word, rtl: !!word && readsLeft(word.letters), ...(check ? { ink: COPPER[2], colours: COPPER } : {}) } };
  }
  /** The other three, going down behind it (or, cancelled, coming up). */
  const others = (c, k) => (t) => {
    if (t >= MORPH.sink || !canvas || !hand) return;
    const g = canvas.getContext("2d"), down = (t / MORPH.sink) ** 2;
    g.save();
    g.globalCompositeOperation = "destination-over";
    for (const o of hand.others) { const f = o.faces[0]; g.drawImage(f.pic, Math.round((o.x - c.left - f.w / 2) * k), Math.round((o.y - c.top - f.h / 2 + down * (c.bottom - o.y + f.h / 2)) * k)); }
    g.restore();
  };
  const go = (t, more) => {
    const { box, c, k, at, to } = t, me = hand.me;
    run = runMorph({ canvas, at, to, colours: to.colours || GLOW[hand.glow] || PLAIN, real, clock, from: { x: me.x - box.left, y: me.y - box.top, s: me.s, turn: me.turn, leans: me.faces, pic: part(...hand.art.pic), px: pxOf(hand.art.pic[0]) }, each: others(c, k), ...more });
  };

  return {
    on,
    /** Nothing on the word card may be pressed yet. */
    /** An attack's card is in hand, for the word card to come from. */
    ready: () => !!hand,
    waits: () => on() || clock() < quiet,
    /** An attack was pressed: `card` is its card in the hand. It stands still from now on, until its word card is there. */
    take(card, glow) {
      this.end();
      hand = null;
      const art = card && card.pcArt;
      if (!art) return false;
      const css = getComputedStyle(card);
      held = { card, transform: card.style.transform, transition: card.style.transition };
      card.style.transform = css.transform;
      card.style.transition = "none";
      const me = faces(card, art, (deg) => [1, 0.75, 0.5, 0.25, 0].map((p) => deg * p));
      if (!me) { let_go(); return false; }
      const box = card.closest(".lb-moves"), rest = box ? [...box.querySelectorAll(".lh-card")].filter((x) => x !== card && x.pcArt) : [];
      hand = { card, art, glow, me, all: [card, ...rest], others: rest.map((x) => faces(x, x.pcArt, (deg) => [deg])).filter(Boolean) };
      return true;
    },
    /** The reviewer is there, or didn't come: the hand's cards are the page's again. */
    docked() { let_go(); if (hand) for (const c of hand.all) c.style.animation = ""; },
    /** The word card lies on the table of `el`. `first`: out of the hand; a move's next card has only its picture to come from. */
    start(el, card, { seal = "", first = true }) {
      dock = el;
      const t = hand && table(card, { glow: hand.glow, seal });
      if (!t) return false;
      const done = () => { wipe(); };
      hear(true);
      if (first) go(t, { done });
      else {
        const f = hand.me, straight = f.faces[f.faces.length - 1];
        const keep = hand;
        hand = { ...keep, others: [], me: { ...f, x: t.box.left + t.box.width / 2, y: t.box.top + t.box.height * 0.55, turn: 0, faces: [straight] } };
        go(t, { done, begin: MORPH.lift });
        hand = keep;
      }
      return true;
    },
    /** Cancelled: the same way back into the hand. Resolves when it is there; null: it can't (nothing to go back to). */
    back(card, { seal = "" } = {}) {
      if (!hand || !dock) return null;
      return new Promise((resolve) => {
        const done = () => resolve(true);
        const face = card && card.querySelector(".rv-scroll");
        if (face) face.scrollTop = 0; // (its big word is what goes)
        const t = table(card, { glow: hand.glow, seal });
        if (!t) { resolve(false); return; }
        const from = on() ? run.time() : 0;
        if (run) run.close();
        go(t, { done, way: -1, begin: from || MORPH.end });
        for (const c of hand.all) c.style.animation = "none"; // (they are up already as the page shows them again)
        home = true;
      });
    },
    skip() { if (on()) run.skip(); },
    /** The cards are gone, however. */
    end() {
      if (run) run.close();
      run = null;
      wipe(); let_go(); hear(false);
      if (dock) dock.classList.remove("pc-wait");
      if (home && hand.card.animate) hand.card.animate([{ translate: "0 -16px" }, { translate: "0 0" }], { duration: 120, easing: "ease-out" }); // (it stood lifted: down among the others)
      home = false;
      dock = null;
    },
  };
}
