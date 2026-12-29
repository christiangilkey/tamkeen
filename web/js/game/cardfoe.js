// The foe's card (prototype "cards_foe"; the owner, 2026-12-28): a guardian, a mini boss or a strong foe (one with a crown)
// holds a small dark card beside its bar: its back while it walks, turned over the moment its warning starts, showing what
// kind of attack is coming (near, far, all round, a charge) and of which element, the kind by its shape. It
// burns as the attack lands, and the next one is drawn face down.
//
// It adds to the warning on the ground, which alone says where: the card is drawn under every warning (livebattle-ui.js),
// turns no sooner than the warning, and says nothing of how hard the attack hits. What isn't an attack (a banner, a call for
// help, a heal) leaves it face down.

import { FOES, foeMove } from "./advfoes.js";
import { bossMove } from "./raid.js";
import { SMALL, smallSize, turnFrame } from "./papyruscard.js";
import { frame } from "./cardart.js";

/** ms: turning over, burning, and the next card coming after it. */
export const FOE_CARD = { turn: 160, burn: 300, next: 450 };

/** Who holds one: a guardian, a mini boss, a foe with a crown. `f`: a foe as the screen has it (advbattle.js foeView). */
export const holdsCard = (f) => !!f && !f.hidden && !f.leaving && !!(f.boss || f.elite || (FOES[f.kind] || {}).mini);

const NOT_ATTACK = new Set(["heal", "banner", "summon", "jars"]);
/** Where a foe's card stands: beside its bar (`h` {x, y, mid}: the place right of it, and the bar's middle), and on the other
 *  side of it when the player's creature (`me`) is there, so it never hides its face. `k`: smallSize. */
export function foeCardAt(h, me, k = 1) {
  const off = h.x - h.mid + ((k - 1) * SMALL.w) / 2, near = me && me.x > h.mid && me.x - h.mid < off + 40 && Math.abs(me.y - 30 - h.y) < 60;
  return { x: near ? h.mid - off - 14 : h.mid + off, y: h.y + ((k - 1) * SMALL.h) / 2 }; // (14: the foe's element and its coat stand left of the bar)
}

/** What kind of attack a foe's move is: "near", "far", "round" or "charge"; null for one that is no attack, or unknown. */
export function kindOfMove(m) {
  const z = m && m.zone;
  if (!z || NOT_ATTACK.has(m.after)) return null;
  if (z.kind === "line" && /dash|roll|charge|hoop|rush|leap|half/.test(`${m.after || ""} ${m.id}`)) return "charge";
  if (z.kind === "ring" || z.kind === "safe" || (z.kind === "circle" && (z.at === "self" || z.at === "sides"))) return "round";
  if ((z.kind === "circle" && z.at === "front") || ((z.kind === "cone" || z.kind === "line") && (z.r || z.len || 0) <= 100)) return "near";
  return "far";
}

/**
 * The cards of the foes on the screen.
 *   moveOf(id)  a foe's move (advfoes.js or raid.js)
 */
export function newFoeCards({ clock = () => performance.now(), calm = () => false, moveOf = (id) => foeMove(id) || bossMove(id) } = {}) {
  const held = new Map(); // foe id -> {move, at: turned over, lit: when it caught fire, seen}
  /** What foe `f`'s card shows now: {face, wide, burn, kind, element}, or null for none (just burnt). */
  function look(f) {
    const now = clock();
    let c = held.get(f.id);
    if (!c) held.set(f.id, c = { move: null, at: 0, lit: 0, seen: now });
    c.seen = now;
    const act = f.act, warning = act && act.t < (act.warnEnd || 0.8), mv = act && act.move ? moveOf(act.move) : null, kind = kindOfMove(mv);
    if (warning && kind && (c.move !== act.move || c.lit)) Object.assign(c, { move: act.move, at: now, lit: 0, kind, element: mv.element || "" });
    if (c.move && !c.lit && !warning) { if (act && act.move === c.move) c.lit = now; else c.move = null; } // (landed: it burns. Broken off, stunned: it turns back)
    if (c.lit) {
      const t = now - c.lit;
      if (t < FOE_CARD.burn) return { face: true, wide: 1, burn: t / FOE_CARD.burn, kind: c.kind, element: c.element };
      if (t < FOE_CARD.next) return null;
      if (!warning) { c.move = null; c.lit = 0; }
    }
    if (!c.move) return { face: false, wide: 1, burn: 0, kind: null, element: "" };
    const k = calm() ? 1 : Math.min(1, (now - c.at) / FOE_CARD.turn);
    return { face: k >= 0.5, wide: Math.max(0.1, Math.abs(1 - 2 * k)), burn: 0, kind: c.kind, element: c.element };
  }
  return {
    look,
    /** All of them: `foes` as the screen has them, `placeOf(f)` {x, y} the card's foot in the world, or null. */
    draw(ctx, foes, placeOf) {
      const now = clock();
      for (const f of foes || []) {
        if (!holdsCard(f)) continue;
        const at = placeOf(f), l = at && look(f);
        if (l) foeCard(ctx, Math.round(at.x), Math.round(at.y), l, calm(), f.face > 0);
      }
      for (const [id, c] of held) if (now - c.seen > 3000) held.delete(id);
    },
  };
}

/** One card, its foot at (x, y): its back in no element's colours while the foe walks (nothing told before the warning), then
 *  turning over in the attack's; `mirror`: a foe that faces right (the shot and the rush are drawn pointing left). */
function foeCard(ctx, x, y, l, calm, mirror) {
  const f = turnFrame(l), x0 = -SMALL.w / 2, y0 = -SMALL.h;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(smallSize(), smallSize());
  if (mirror && l.kind) ctx.scale(-1, 1);
  if (l.burn && calm) ctx.globalAlpha *= 1 - l.burn;
  if (!l.kind) frame(ctx, "foe_back", "", 0, SMALL.w, x0, y0);
  else if (l.burn && !calm) frame(ctx, `foe_burn_${l.kind}`, l.element, Math.floor(l.burn * 8), 22, x0 - 4, y0 - 8);
  else if (f === 4) frame(ctx, `foe_${l.kind}`, l.element, 0, SMALL.w, x0, y0);
  else frame(ctx, `foe_flip_${l.kind}`, l.element, f, SMALL.w, x0, y0);
  ctx.restore();
}
