// The card over a creature's head in the creature's own pixels (prototype "papyrus_cards"; the owner, 2026-12-28, of the one
// before it: "chunky pixels in comparison to the rest of the game ... it should be smaller and, like, glowing ... it shoots up
// magical and then burns up, then commences an attack"; as large as before, and nothing flying from it to the foe). Four strips
// of each element by the artist, one after the other as the fight says:
//
//   over_up      the card is opened: it comes up to over the creature
//   over_hover   it is open: it hovers there
//   over_burn    answered: it burns up, its last frames as the attack begins (papyruscard.js SHOW.wait: no later than before)
//   over_back    cancelled: it goes home
// Since 2026-12-29 it is the hand's own card turned over that does this (cardtop.js); of the strips only the fire is painted.
//
// Every frame of a strip is as large as the others, the card in the middle of it, its foot `low` rows over the lower edge, in
// the element's own colours (over_up_ember ... over_back_plain). They come in with tools/game_art/pack_cards.py; an element
// whose four aren't in the sheet yet keeps the card as it was (papyruscard.js smallCard). Only pictures here: no rule of the fight.

import { paintTop } from "./cardtop.js";
import { SHEET } from "./cardsheet.js";

/** Of each strip: how many frames, and ms for one. The card itself is `w` x `h` creature pixels, `glow` round it. */
export const OVER = {
  up: { n: 4, ms: 62 }, hover: { n: 6, ms: 130 }, burn: { n: 8, ms: 40 }, back: { n: 4, ms: 45 },
  w: 33, h: 45, low: 9, apart: 19, gap: 7, glow: 3, fade: 150,
};
const STAGES = ["up", "hover", "burn", "back"];
const OF = ["ember", "tide", "grove", "stone", "spark", "dusk", "plain"];
export const overName = (stage, element) => `over_${stage}_${OF.includes(element) ? element : "plain"}`;
export const lastsMs = (stage) => OVER[stage].n * OVER[stage].ms;
/** Whether the artist's strips are there for `element` ("" none); hasEvery: for them all. */
export const hasOver = (element, sheet = SHEET) => STAGES.every((s) => sheet[overName(s, element)]);
export const hasEvery = (sheet = SHEET) => OF.every((e) => hasOver(e, sheet));

/** What a card shows `now`: {stage, i: which frame}, or null when it has gone. `c`: {at: opened, lit:
 *  when it caught fire, back: when it was cancelled} (0 or none: not yet). */
export function overAt(c, now) {
  const run = (stage, t) => ({ stage, i: Math.min(OVER[stage].n - 1, Math.max(0, Math.floor(t / OVER[stage].ms))) });
  if (c.lit) return now - c.lit < lastsMs("burn") ? run("burn", now - c.lit) : null;
  if (c.back) return now - c.back < lastsMs("back") ? run("back", now - c.back) : null;
  const t = now - c.at, up = lastsMs("up");
  return t < up ? run("up", t) : { stage: "hover", i: Math.floor((t - up) / OVER.hover.ms) % OVER.hover.n };
}
/** Less movement asked for: it stands there and only its light changes. {alpha} of its first hovering picture, or null. */
export function calmAt(c, now) {
  const out = c.lit || c.back, a = out ? 1 - (now - out) / OVER.fade : (now - c.at) / OVER.fade;
  return out && a <= 0 ? null : { alpha: Math.max(0, Math.min(1, a)) };
}

/** Where its foot stands: `x`, `y` moved to whole pixels of the creature, which stands at (`cx`, `cy`) and is drawn at `k`. */
export const onGrid = (x, y, cx, cy, k) => ({ x: Math.round(cx) + Math.round((x - Math.round(cx)) / k) * k, y: Math.round(cy) + Math.round((y - Math.round(cy)) / k) * k });

/** How far on its way, 0..1: up to its place, or home again. */
export const wayAt = (c, now) => (c.lit ? 1 : Math.max(0, Math.min(1, c.back ? (now - c.back) / lastsMs("back") : (now - c.at) / lastsMs("up"))));
/** Where its foot is then, `from` where it comes from and goes (world; null: it turns where it stands), `at` its place. */
export function flownTo(c, now, from, at) {
  const p = wayAt(c, now), k = c.back ? 1 - p * p : 1 - (1 - p) ** 2;
  return !from || k >= 1 ? at : { x: from.x + (at.x - from.x) * k, y: from.y + (at.y - from.y) * k };
}

/** One card, its foot at `at` {x, y}, `k` world pixels to one of its own, for a creature at `me` {x, y}; `from`: where the hand's card lies, `card`: what it shows (cardtop.js). */
export function drawOver(ctx, c, now, { at, k, element, me = at, calm = false, paint = paintTop, sheet = SHEET, from = null, card = null }) {
  const still = calm && calmAt(c, now), s = calm ? still && { stage: "hover", i: 0 } : overAt(c, now);
  if (!s) return false;
  const name = overName(s.stage, element), [, , wide, high] = sheet[name], w = Math.round(wide / OVER[s.stage].n), foot = calm ? at : flownTo(c, now, from, at), p = onGrid(foot.x, foot.y, me.x, me.y, k), up = s.stage === "hover" && !still && s.i > 2 ? -1 : 0; // (it hovers: a pixel up, a pixel down)
  ctx.save();
  if (still) ctx.globalAlpha *= still.alpha;
  ctx.translate(p.x, p.y);
  ctx.scale(k, k);
  if (up) ctx.translate(0, up);
  paint(ctx, name, "", s.i, w, -Math.floor(w / 2), OVER.low - high, "", { ...card, element, stage: s.stage, p: wayAt(c, now), frames: OVER[s.stage].n });
  ctx.restore();
  return true;
}

/**
 * The cards of the creatures whose cards this device doesn't deal: a team's others in a group raid, both sides of a match
 * between players. `who` each frame: [{id, open: its card is open now, acts: it attacks now, element, place(): where its foot
 * stands, me: the creature's feet}].
 */
export function newOvers({ clock = () => performance.now(), calm = () => false, paint = paintTop, sheet = SHEET } = {}) {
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
        if (!drawOver(ctx, c, now, { at: w.place(), k, element: c.element, me: w.me, calm: calm(), paint, sheet })) held.delete(w.id);
      }
      for (const id of [...held.keys()]) if (!seen.has(id)) held.delete(id); // (fainted, or gone from the picture)
    },
    on: () => held.size > 0,
  };
}
