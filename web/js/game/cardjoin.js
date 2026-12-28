// Two cards that join (prototype "cards_join"; the owner, 2026-12-28): the show of Adventure's chain effects
// (advcombo.js, prototype adv_combos). As long as a coat is on a foe, the glowing half of a card stands over it; the attack
// that sets it off sends the other half there, the two close to one card in both colours, and that burns as the effect.
//
// Only the show. Which coats meet, how long one lasts, what the effect is called and does stay advcombo.js's: a half stands
// there exactly while the foe's coat does, whoever left it, and the halves close only when the engine says a chain went off
// (never at the press: an attack can miss). A flashcard holds the world still, and with it the coat's time.

import { CHAINS, COATS } from "./advcombo.js";
import { SMALL, TINT, leftOf, sparksAt } from "./papyruscard.js";

/** ms: the second half's flight, the two closing, the burning. The effect itself is there from the first moment. */
export const JOIN = { fly: 110, close: 60, burn: 300 };
const LONG = JOIN.fly + JOIN.close + JOIN.burn;
const RIM = "#45293f", PAPER = "#e4d2aa";
/** Where the card is torn: how many of its columns the left half has in each row. */
const TEAR = [6, 7, 6, 5, 6, 7, 8, 7, 6, 5, 6, 7, 6, 7, 8, 7, 6];

/** The colours of a chain event's two halves [left, right], {colour, hi} each: the coat that was there and what met it (a
 *  plain attack, for Splash). Null: not a chain to show (one that another set off, or an unknown one). */
export function halvesOf(ev) {
  const C = ev && CHAINS[ev.chain];
  if (!C || ev.more) return null;
  const of = Array.isArray(C.of) ? C.of : [ev.coat, null];
  if (of[0] && !COATS[of[0]]) return null;
  return of.map((id) => (COATS[id] ? { colour: COATS[id].colour, hi: COATS[id].hi } : { colour: TINT.plain[0], hi: TINT.plain[1] }));
}

/** One half (side 0 left, 1 right) of a card whose foot is at (x, y), in `tint`; `rows(column)`: how much of it is left. */
export function half(ctx, x, y, side, tint, rows = () => SMALL.h) {
  const x0 = Math.round(x) - 6, y0 = Math.round(y) - SMALL.h;
  for (let r = 0; r < SMALL.h; r++) {
    const a = side ? TEAR[r] : 0, z = side ? SMALL.w : TEAR[r];
    for (let c = a; c < z; c++) {
      if (r >= rows(c)) continue;
      const rim = r === 0 || r === SMALL.h - 1 || c === 0 || c === SMALL.w - 1, torn = side ? c === a : c === z - 1;
      ctx.fillStyle = rim ? RIM : torn ? tint.hi : r === 1 || r === SMALL.h - 2 || c === 1 || c === SMALL.w - 2 ? tint.colour : PAPER;
      ctx.fillRect(x0 + c, y0 + r, 1, 1);
    }
  }
}

/** The half that waits over a foe, its coat's mark on it: `mark(x, y)` draws that (adventure-draw.js coatMark). */
export function waitingHalf(ctx, x, y, coat, now, calm, mark) {
  const C = COATS[coat];
  if (!C) return;
  const glow = calm ? 0.35 : 0.3 + 0.15 * Math.sin(now / 380), X = Math.round(x), Y = Math.round(y);
  ctx.save();
  ctx.globalAlpha *= glow;
  ctx.fillStyle = C.hi;
  ctx.fillRect(X - 8, Y - SMALL.h - 1, 10, SMALL.h + 2);
  ctx.restore();
  half(ctx, X, Y, 0, C);
  mark(X - 3, Y - 8);
}

/** The joins going on. `at()`: where the creature's head is now (world), for the second half's flight. */
export function newJoins({ clock = () => performance.now(), calm = () => false } = {}) {
  let list = [];
  return {
    /** A chain effect went off (`ev`, advcombo.js); `from` {x, y}: the creature's head. */
    met(ev, from) {
      const two = halvesOf(ev);
      if (two) list.push({ two, x: ev.x, y: ev.y - 40, from: from || { x: ev.x, y: ev.y - 60 }, at: clock() });
      if (list.length > 6) list.shift();
      return !!two;
    },
    on: () => list.length > 0,
    draw(ctx) {
      const now = clock(), still = calm();
      list = list.filter((j) => now - j.at < LONG);
      for (const j of list) {
        const t = now - j.at, [l, r] = j.two;
        if (still) { ctx.save(); ctx.globalAlpha *= 1 - t / LONG; half(ctx, j.x, j.y, 0, l); half(ctx, j.x, j.y, 1, r); ctx.restore(); continue; }
        if (t < JOIN.fly) {
          const k = (t / JOIN.fly) ** 2;
          half(ctx, j.x - 2, j.y, 0, l);
          half(ctx, j.from.x + (j.x + 2 - j.from.x) * k, j.from.y + (j.y - j.from.y) * k - Math.sin(k * Math.PI) * 8, 1, r);
          continue;
        }
        const gap = t < JOIN.fly + JOIN.close ? 2 : 0, burn = Math.max(0, (t - JOIN.fly - JOIN.close) / JOIN.burn);
        const rows = burn > 0 ? (c) => leftOf(c, burn) : undefined;
        half(ctx, j.x - gap, j.y, 0, l, rows);
        half(ctx, j.x + gap, j.y, 1, r, rows);
        if (burn > 0) sparksAt(1, burn, { x: j.x, y: j.y - SMALL.h / 2 }, { x: j.x, y: j.y + 24 }).forEach((s, i) => { const c = i % 2 ? l : r; ctx.fillStyle = s.bright ? c.hi : c.colour; ctx.fillRect(s.x, s.y, s.bright ? 2 : 1, s.bright ? 2 : 1); });
      }
    },
  };
}
