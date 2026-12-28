// The card over a creature's head in the creature's own pixels (prototype "papyrus_cards"; the owner, 2026-12-28, of the one
// before it: "chunky pixels in comparison to the rest of the game ... it should be smaller and, like, glowing ... it shoots up
// magical and then burns up, then commences an attack"). Five strips by the artist, one after the other as the fight says:
//
//   over_up      the card is opened: it shoots up out of the creature
//   over_hover   it is open: it hovers there, round and round
//   over_burn    answered: it burns up, over as the attack begins (papyruscard.js SHOW.wait: no later than before)
//   over_embers  the attack begins: what is left of it goes over to whom it is aimed at, over the attack, holding nothing up
//   over_back    cancelled: it sinks back into the creature
//
// Every frame of the five is as large as the others, the card's foot in the middle of its lower edge, the neutral greys where
// the element's colours go (cardart.js), the embers flying to the right. They come in with tools/game_art/pack_cards.py; until
// all five are in the sheet the card is today's (papyruscard.js smallCard). Only pictures here: no rule of the fight.

import { frame } from "./cardart.js";
import { SHEET } from "./cardsheet.js";

/** Of each strip: how many frames, and ms for one. The card itself is `w` x `h` creature pixels, `glow` round it. */
export const OVER = {
  up: { n: 4, ms: 45 }, hover: { n: 6, ms: 110 }, burn: { n: 8, ms: 35 }, embers: { n: 5, ms: 56 }, back: { n: 4, ms: 45 },
  w: 11, h: 15, apart: 8, gap: 3, glow: 2, fade: 150,
};
const STAGES = ["up", "hover", "burn", "embers", "back"];
export const lastsMs = (stage) => OVER[stage].n * OVER[stage].ms;
/** Whether the artist's five strips are there. */
export const hasOver = (sheet = SHEET) => STAGES.every((s) => sheet[`over_${s}`]);

/** What a card shows `now`: {stage, i: which frame, k: how far through it}, or null when it has gone. `c`: {at: opened, lit:
 *  when it caught fire, back: when it was cancelled} (0 or none: not yet). */
export function overAt(c, now) {
  const run = (stage, t) => ({ stage, i: Math.min(OVER[stage].n - 1, Math.max(0, Math.floor(t / OVER[stage].ms))), k: Math.min(1, Math.max(0, t / lastsMs(stage))) });
  if (c.lit) {
    const t = now - c.lit, burn = lastsMs("burn");
    return t < burn ? run("burn", t) : t < burn + lastsMs("embers") ? run("embers", t - burn) : null;
  }
  if (c.back) return now - c.back < lastsMs("back") ? run("back", now - c.back) : null;
  const t = now - c.at, up = lastsMs("up");
  return t < up ? run("up", t) : { stage: "hover", i: Math.floor((t - up) / OVER.hover.ms) % OVER.hover.n, k: 0 };
}
/** Less movement asked for: it stands there and only its light changes. {alpha} of its first hovering picture, or null. */
export function calmAt(c, now) {
  const out = c.lit || c.back, a = out ? 1 - (now - out) / OVER.fade : (now - c.at) / OVER.fade;
  return out && a <= 0 ? null : { alpha: Math.max(0, Math.min(1, a)) };
}

/** Where its foot stands: `x`, `y` moved to whole pixels of the creature, which stands at (`cx`, `cy`) and is drawn at `k`. */
export const onGrid = (x, y, cx, cy, k) => ({ x: Math.round(cx) + Math.round((x - Math.round(cx)) / k) * k, y: Math.round(cy) + Math.round((y - Math.round(cy)) / k) * k });

/** One card, its foot at `at` {x, y}, `k` world pixels to one of its own, for a creature at `me` {x, y}. `to` {x, y}: whom it is
 *  aimed at (its embers go there), or null. */
export function drawOver(ctx, c, now, { at, k, element, me = at, to = null, calm = false, paint = frame, sheet = SHEET }) {
  const still = calm && calmAt(c, now), s = calm ? still && { stage: "hover", i: 0 } : overAt(c, now);
  if (!s) return false;
  const [, , wide, high] = sheet[`over_${s.stage}`], w = Math.round(wide / OVER[s.stage].n);
  let { x, y } = at;
  const left = !!to && to.x < at.x;
  if (s.stage === "embers" && to) { const go = s.k * 0.8; x += (to.x - at.x) * go; y += (to.y + (OVER.h * k) / 2 - at.y) * go; }
  const p = onGrid(x, y, me.x, me.y, k);
  ctx.save();
  if (still) ctx.globalAlpha *= still.alpha;
  ctx.translate(p.x, p.y);
  ctx.scale(s.stage === "embers" && left ? -k : k, k);
  paint(ctx, `over_${s.stage}`, element, s.i, w, -Math.floor(w / 2), -high);
  ctx.restore();
  return true;
}

/**
 * The cards of the creatures whose cards this device doesn't deal: a team's others in a group raid, both sides of a match
 * between players. `who` each frame: [{id, open: its card is open now, acts: it attacks now, element, place(): where its foot
 * stands, me: the creature's feet, to: whom it is up against}].
 */
export function newOvers({ clock = () => performance.now(), calm = () => false, paint = frame, sheet = SHEET } = {}) {
  const held = new Map();
  return {
    draw(ctx, who, k) {
      const now = clock(), seen = new Set();
      for (const w of who) {
        seen.add(w.id);
        let c = held.get(w.id);
        if (w.open && (!c || c.lit || c.back)) held.set(w.id, c = { at: now, element: w.element });
        if (!c) continue;
        if (!w.open && !c.lit && !c.back) c[w.acts ? "lit" : "back"] = now; // (its card has gone: into the attack, or away)
        if (!drawOver(ctx, c, now, { at: w.place(), k, element: c.element, me: w.me, to: w.to, calm: calm(), paint, sheet })) held.delete(w.id);
      }
      for (const id of [...held.keys()]) if (!seen.has(id)) held.delete(id); // (fainted, or gone from the picture)
    },
    on: () => held.size > 0,
  };
}
