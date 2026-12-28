// Two cards that join (prototype "cards_join"; the owner, 2026-12-28): the show of Adventure's chain effects
// (advcombo.js, prototype adv_combos). As long as a coat is on a foe, the glowing half of a card stands over it; the attack
// that sets it off sends the other half there, the two close to one card in both colours, and that burns as the effect.
//
// Only the show. Which coats meet, how long one lasts, what the effect is called and does stay advcombo.js's: a half stands
// there exactly while the foe's coat does, whoever left it, and the halves close only when the engine says a chain went off
// (never at the press: an attack can miss). A flashcard holds the world still, and with it the coat's time.

import { CHAINS, COATS } from "./advcombo.js";
import { SMALL, smallSize, sparksAt, tintOf } from "./papyruscard.js";
import { frame } from "./cardart.js";

/** ms: the second half's flight, the two closing, the burning. The effect itself is there from the first moment. */
export const JOIN = { fly: 110, close: 90, burn: 300 };
const LONG = JOIN.fly + JOIN.close + JOIN.burn;

/** The elements of a chain event's two halves [left, right]: the coat that was there and what met it ("plain": an ordinary
 *  attack, for Splash). Null: not a chain to show (one that another set off, or an unknown one). */
export function halvesOf(ev) {
  const C = ev && CHAINS[ev.chain];
  if (!C || ev.more) return null;
  const of = Array.isArray(C.of) ? C.of : [ev.coat, null];
  if (of[0] && !COATS[of[0]]) return null;
  return of.map((id) => (COATS[id] ? COATS[id].element : "plain"));
}

/** The half that waits over a foe, its coat's mark on it: `mark(x, y)` draws that (adventure-draw.js coatMark). */
export function waitingHalf(ctx, x, y, coat, now, calm, mark) {
  const C = COATS[coat];
  if (!C) return;
  ctx.save();
  ctx.globalAlpha *= calm ? 0.9 : 0.82 + 0.18 * Math.sin(now / 380);
  ctx.translate(Math.round(x), Math.round(y));
  ctx.scale(smallSize(), smallSize());
  frame(ctx, "joined_ghost_left", C.element, 0, SMALL.w, -SMALL.w / 2, -SMALL.h);
  ctx.restore();
  mark(Math.round(x - 3 * smallSize()), Math.round(y - 9 * smallSize()));
}

/** The joins going on. */
export function newJoins({ clock = () => performance.now(), calm = () => false } = {}) {
  let list = [];
  return {
    /** A chain effect went off (`ev`, advcombo.js); `from` {x, y}: the creature's head, where the second half comes from. */
    met(ev, from) {
      const two = halvesOf(ev);
      if (two) list.push({ two, x: ev.x, y: ev.y - 40, from: from || { x: ev.x, y: ev.y - 60 }, at: clock() });
      if (list.length > 6) list.shift();
      return !!two;
    },
    on: () => list.length > 0,
    draw(ctx) {
      const now = clock(), still = calm(), w = SMALL.w / 2, h = SMALL.h;
      list = list.filter((j) => now - j.at < LONG);
      const k = smallSize();
      for (const one of list) { // (in the card's own pixels, round the place it joins at)
        const t = now - one.at, [l, r] = one.two, j = { x: 0, y: 0, from: { x: (one.from.x - one.x) / k, y: (one.from.y - one.y) / k } };
        ctx.save();
        ctx.translate(one.x, one.y);
        ctx.scale(k, k);
        if (still) { ctx.save(); ctx.globalAlpha *= 1 - t / LONG; frame(ctx, "joined_join", l, 3, 24, j.x - 12, j.y - h, r); ctx.restore(); ctx.restore(); continue; }
        if (t < JOIN.fly) {
          const k = (t / JOIN.fly) ** 2;
          frame(ctx, "joined_half_left", l, 0, SMALL.w, j.x - w - 4, j.y - h);
          frame(ctx, "joined_half_right", "", 0, SMALL.w, j.from.x + (j.x + 4 - j.from.x) * k - w, j.from.y + (j.y - j.from.y) * k - Math.sin(k * Math.PI) * 8 - h, r);
        } else if (t < JOIN.fly + JOIN.close) frame(ctx, "joined_join", l, Math.floor(((t - JOIN.fly) / JOIN.close) * 4), 24, j.x - 12, j.y - h, r);
        else {
          const burn = (t - JOIN.fly - JOIN.close) / JOIN.burn;
          frame(ctx, "joined_burn", l, Math.floor(burn * 8), 22, j.x - 11, j.y - h - 8, r);
          sparksAt(1, burn, { x: j.x, y: j.y - h / 2 }, { x: j.x, y: j.y + 24 }).forEach((s, i) => { ctx.fillStyle = tintOf(i % 2 ? l : r)[s.bright ? 1 : 0]; ctx.fillRect(s.x, s.y, s.bright ? 2 : 1, s.bright ? 2 : 1); });
        }
        ctx.restore();
      }
    },
  };
}
