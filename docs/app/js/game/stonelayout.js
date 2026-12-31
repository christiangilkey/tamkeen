// Where everything lies on the stone and bronze battle screen (prototype battle_stone; the owner, 2026-12-28), in
// steps: one is 3 px of the screen, or the nearest size that is whole on this screen (stepOf). One screen for every kind of
// battle: stonelook.js paints the wall by it, css/stone.css puts the page's own buttons and words on it. Pure: no page here.
//
// The owner's rules: at least GAP between any two parts (8 px of quiet stone); one row while fighting, Jump and the 48 px
// Auto aim; one row over an open card; the vine frieze whole or not at all. The numbers are the artist's
// (battle-ui NOTES.md), made to follow the screen's size.

/** How many px of the screen one pixel of the pieces has: the only place that says so. The positions below are in steps of UNIT
 *  px whatever this is, so pieces drawn finer (2) need only this number and the new sheet: see inArt. */
export const ART = 2;
export const UNIT = 3;
export const GAP = 3;           // 9 px
export const FRIEZE = { w: 69, h: 14 };
export const TOP = 22;          // the frame's first row: the names and the bars are above it
const PIC = 27;                 // the picture's first row
export const CARD = { w: 50, h: 69 }; // a card of the hand, in pixels of the pieces

/** The screen's size of `px`, whole on this screen whatever its density. */
export const stepOf = (dpr = 1, px = UNIT) => Math.max(1, Math.round(px * dpr)) / dpr;
/** Is the picture beside the buttons (a computer, a phone on its side) or over them? As app.css's own rules say it. */
export const isWide = (w, h) => w >= 900 || (w > h && h <= 560);

const box = (x, y, w, h) => ({ x, y, w, h });
export const flip = (r, W) => (r ? { ...r, x: W - r.x - r.w } : r);

/** `W` by `H` game pixels, `step` px each. `now`: "fight", "page" (a page of the run), "card" (one of the player's own is open) or "choice" (four answers in its
 *  place). `jump`, `aim`: are there these buttons; `pause`; `boss`: the foe's bar is the long one; `turn`: "foe" when the other
 *  side attacks; `hints`: the question has buttons of its own. Left to right; see `mirrored`. */
export function layoutOf(W, H, { now = "fight", jump = true, aim = true, pause = true, boss = false, wide = false, turn = "me", hints = false, count = true, step = 3, crew = 0 } = {}) {
  const roomy = wide && H >= 187; // (a computer; a phone on its side has no room to spare)
  // the column beside the picture
  let cw = W;
  if (wide) {
    const half = Math.floor(W / 2);
    // (the four cards stand free of each other; everything has the same pixels as on a phone)
    cw = roomy ? Math.min(half, 143) : now === "fight" ? Math.min(118, half + 10) : Math.min(128, half + 14);
  }
  const X = wide ? W - cw : 0, Wl = wide ? X - GAP : W; // (the column's left edge; the picture side's width)
  const L = { W, H, wide, now, X, cw, pic: null, frieze: null, hand: null };
  const row = now === "fight" ? fight(L, { jump, aim, roomy, crew }) : now === "page" ? page(L, { jump, aim, roomy }) : now === "card" ? card(L, { roomy, count }) : choice(L, { roomy, turn, hints });
  const last = wide ? H - 7 : row;
  L.last = last;
  // the top: two names, two bars, the pause between them, the close at the end
  const mid = boss ? (Wl > 170 ? 56 : 35) : Math.floor(Wl / 2) - 16, bar = Math.min(41, mid - 5);
  L.me = box(2, 2, mid + 9, 6); // (its team's dots end over the pause, which hangs a pixel lower than the artist's for them)
  L.meBar = box(2, 10, bar, 6);
  L.pause = pause ? box(mid, 9, 11, 9) : null;
  L.foeBar = boss ? box(mid + 14, 10, Wl - 17 - mid - 14, 6) : box(Wl - 23 - bar, 10, bar, 6);
  L.foe = box(mid + 14, 2, Wl - 17 - mid - 14, 6);
  L.notches = boss ? [1, 2].map((n) => L.foeBar.x + Math.floor(((L.foeBar.w - 1) * n) / 3)) : [];
  L.exit = box(Wl - 13, 7, 11, 9);
  L.frame = box(0, TOP, Wl, last + 1 - TOP);
  L.pic = box(5, PIC, Wl - 10, last - 4 - PIC);
  L.step = step;
  return L;
}
/** From one card to the next, px, where the hand has `room` px and a pixel of a card is `px`: a little over one another on a
 *  phone, free of each other where there is room. */
export const handStep = (px, room = 1e9) => Math.min(Math.round(53 * px), Math.floor((room - CARD.w * px) / 3));

/** The hand, one row over it, the line under it. */
function fight(L, { jump, aim, roomy, crew = 0 }) {
  const { X, cw, H, wide, W } = L;
  const high = Math.ceil((CARD.h * ART) / UNIT) + 4; // (its outer cards lie 8 px lower)
  // Jump and Auto aim in one row; a battle without a jump has the vine there instead, and nothing twice
  const rowH = 16, all = rowH + GAP + (jump ? FRIEZE.h + GAP : 0) + high + GAP + 12;
  // (the carved panel over and under them where both fit; else one over them, and they stand lower for it)
  const one = roomy && H - all < 2 * 76 && H - all >= 64 + 2 * 10 + 6;
  let y;
  if (one) y = H - Math.max(6, Math.floor((H - all - 84) / 2)) - all;
  else if (wide) y = Math.max(6, Math.floor((H - all) / 2));
  else y = H - all;
  const row = y, w = cw - 4 - (aim ? 16 + GAP : 0), x = X + 2;
  const cr = jump && crew ? crew * 14 + (crew - 1) * 2 : 0; // (a face for each Muffle walking with you, between Jump and Auto aim)
  if (cr) L.crew = box(x + w - cr, y, cr, rowH);
  if (jump) L.jump = box(x, y, w - (cr ? cr + GAP : 0), rowH);
  else L.frieze = box(x, y + 1, w, FRIEZE.h);
  if (aim) L.aim = box(X + cw - 18, y, 16, 16);
  y += rowH + GAP;
  if (jump) { L.frieze = box(x, y, cw - 4, FRIEZE.h); y += FRIEZE.h + GAP; }
  L.hand = box(x, y, cw - 4, high);
  y += high + GAP;
  L.status = box(x, y, cw - 4, 12);
  L.lamp = box(X + 4, L.hand.y - 1, cw - 8, high);
  L.pool = wide ? box(X, row - 4, cw, all + 8) : box(0, row - 7, W, H - row + 7);
  if (roomy) L.reliefs = (one ? [row - 74] : [row - 74, y + 22]).filter((t) => t >= 2 && t + 64 <= H).map((t) => box(X + Math.floor((cw - 104) / 2), t, 104, 64));
  return row - 8;
}

/** A page of the run (its items): the picture stays where it is in a fight, and in place of the hand and its row lie the page's
 *  name, a slab to read and one button to go on playing. */
function page(L, o) {
  const last = fight(L, o), { X, cw } = L, y = (L.jump || L.frieze).y, end = L.status.y + L.status.h;
  for (const k of ["jump", "aim", "frieze", "hand", "status"]) delete L[k];
  L.head = box(X + 2, y, cw - 4, 11);
  L.shut = box(X + 2, end - 20, cw - 4, 17); // (clear of the edge of the screen)
  L.slab = box(X + 2, y + 11 + GAP, cw - 4, L.shut.y - y - 11 - 2 * GAP);
  L.lamp = box(X + 4, L.slab.y, cw - 8, L.slab.h);
  return last;
}

/** An open card, one row over it. */
function card(L, { roomy, count = true }) {
  const { X, cw, H, wide, W } = L;
  const ch = wide ? Math.min(H - 14 - 4, roomy ? Math.round(cw * 1.25) : 112) : Math.max(Math.min(112, H - 88), Math.floor(H * 0.398));
  const cy = wide ? Math.max(16, Math.floor((H - ch - 14) / 2) + 14) : H - 4 - ch;
  const r0 = cy - (!wide && H >= 260 ? 18 : 14);
  const end = X + cw;
  L.card = box(X + 4 - (wide ? 1 : 0), cy, cw - 8 + (wide ? 2 : 0), ch);
  if (count) L.prog = box(X + 2, r0, cw - 84, 11); // (`count`: the cards open a thing that takes several; a move is one card and has no bar: Chris, 2026-12-29)
  L.clock = box(end - 79, r0, 47, 11);
  L.undo = box(end - 29, r0, 12, 11);
  L.gear = box(end - 14, r0, 12, 11);
  L.dock = box(X, r0, cw, H - r0);
  L.lamp = L.card;
  L.pool = wide ? box(X, r0 - 4, cw, ch + 22) : box(0, r0 - (H >= 260 ? 12 : 7), W, H);
  return r0 - (!wide && H >= 260 ? 13 : 8);
}

/** Four answers on a slab where the card would be; who attacks, the attack and the seconds in the row over it. */
function choice(L, { roomy, turn, hints }) {
  const { X, cw, H, wide, W } = L;
  const vine = !hints && (wide ? H >= 160 : H >= 250); // (whole or not at all; a question's own buttons take its place)
  const rows = vine ? FRIEZE.h + GAP : hints ? 16 + GAP : 0;
  const sh = wide ? Math.min(H - 11 - GAP - rows - 6, roomy ? 190 : 110) : Math.max(101, Math.round(H * 0.39));
  const all = 11 + GAP + rows + sh, y = wide ? Math.max(3, Math.floor((H - all) / 2)) : H - GAP - all;
  const end = X + cw;
  if (turn === "foe") L.turn = box(X + 2, y, cw - 23, 11); // ("... attacks: defend!" says it all: no move's name)
  else { L.turn = box(X + 2, y, 44, 11); L.match = box(X + 49, y, cw - 70, 11); }
  L.secs = box(end - 18, y, 16, 11);
  if (vine) L.frieze = box(X + 2, y + 14, cw - 4, FRIEZE.h);
  if (hints) L.hints = box(X + 2, y + 14, cw - 4, 16);
  const sy = y + 11 + GAP + rows;
  L.slab = box(X + 2, sy, cw - 4, sh);
  L.time = box(X + 8, sy + 5, cw - 16, 4);
  const aw = Math.floor((cw - 16 - 4) / 2);
  const ah = roomy ? 30 : 22; // (a computer has the height for larger ones)
  L.answers = [0, 1, 2, 3].map((i) => box(X + 8 + (i % 2) * (cw - 16 - aw), sy + sh - 2 * ah - 13 + (i > 1 ? ah + 4 : 0), aw, ah));
  L.dock = box(X, y, cw, H - y);
  L.lamp = box(X + 4, sy, cw - 8, sh);
  L.pool = wide ? box(X, y - 4, cw, all + 8) : box(0, y - 7, W, H);
  return y - 8;
}

const RECTS = ["me", "foe", "meBar", "foeBar", "pause", "exit", "frame", "pic", "jump", "crew", "aim", "frieze", "hand", "status", "card", "prog", "clock", "undo", "gear", "dock", "turn", "match", "secs", "hints", "slab", "time", "head", "shut"];
/** The same for a language written from the right: the whole screen turned round (the cards of the hand keep their order). */
export function mirrored(L) {
  const M = { ...L };
  for (const k of RECTS) if (L[k]) M[k] = flip(L[k], L.W);
  if (L.answers) M.answers = L.answers.map((r) => flip(r, L.W));
  return M;
}
/** The same in pixels of the pieces, `k` of them to a step (1 if both are 3 px): every edge on a whole one. */
export function inArt(L, k) {
  const at = (r) => { const x = Math.round(r.x * k), y = Math.round(r.y * k); return { ...r, x, y, w: Math.round((r.x + r.w) * k) - x, h: Math.round((r.y + r.h) * k) - y }; };
  const M = { ...L, k, W: Math.round(L.W * k), H: Math.round(L.H * k) };
  for (const n of [...RECTS, "lamp", "pool"]) if (L[n]) M[n] = at(L[n]);
  for (const n of ["answers", "reliefs"]) if (L[n]) M[n] = L[n].map(at);
  return M;
}
/** The parts one sees, for the gaps between them: those of the wall, not what lies on the picture or on a slab. */
export function partsOf(L) {
  const top = [["me", { ...L.me, y: 3, h: 3 }], ["meBar", { ...L.meBar, y: 2, h: 14 }], ["foe", { x: Math.min(L.foe.x, L.foeBar.x), y: 2, w: Math.max(L.foe.w, L.foeBar.w), h: 14 }]];
  return [...top, ...["pause", "exit", "frame", "jump", "crew", "aim", "frieze", "hand", "status", "card", "prog", "clock", "undo", "gear", "turn", "match", "secs", "hints", "slab"].filter((k) => L[k]).map((k) => [k, L[k]])]; // (a name and its bar are one part)
}
