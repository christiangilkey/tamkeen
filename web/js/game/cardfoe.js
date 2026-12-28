// The foe's card (prototype "cards_foe"; the owner, 2026-12-28): a guardian, a mini boss or a strong foe (one with a crown)
// holds a small dark card beside its bar: its back while it walks, turned over the moment its warning starts, showing what
// kind of attack is coming (near, far, all round, a charge) and of which element, each by a shape as well as a colour. It
// burns as the attack lands, and the next one is drawn face down.
//
// It adds to the warning on the ground, which alone says where: the card is drawn under every warning (livebattle-ui.js),
// turns no sooner than the warning, and says nothing of how hard the attack hits. What isn't an attack (a banner, a call for
// help, a heal) leaves it face down.

import { FOES, foeMove } from "./advfoes.js";
import { bossMove } from "./raid.js";
import { SMALL, TINT, leftOf, tintOf } from "./papyruscard.js";

/** ms: turning over, burning, and the next card coming after it. */
export const FOE_CARD = { turn: 160, burn: 300, next: 450 };
const RIM = "#694f62", DARK = "#2e222f", EDGE = "#45293f";

/** Who holds one: a guardian, a mini boss, a foe with a crown. `f`: a foe as the screen has it (advbattle.js foeView). */
export const holdsCard = (f) => !!f && !f.hidden && !f.leaving && !!(f.boss || f.elite || (FOES[f.kind] || {}).mini);

const NOT_ATTACK = new Set(["heal", "banner", "summon", "jars"]);
/** What kind of attack a foe's move is: "near", "far", "round" or "charge"; null for one that is no attack, or unknown. */
export function kindOfMove(m) {
  const z = m && m.zone;
  if (!z || NOT_ATTACK.has(m.after)) return null;
  if (z.kind === "line" && /dash|roll|charge|hoop|rush|leap|half/.test(`${m.after || ""} ${m.id}`)) return "charge";
  if (z.kind === "ring" || z.kind === "safe" || (z.kind === "circle" && (z.at === "self" || z.at === "sides"))) return "round";
  if ((z.kind === "circle" && z.at === "front") || ((z.kind === "cone" || z.kind === "line") && (z.r || z.len || 0) <= 100)) return "near";
  return "far";
}

/** The kinds' signs, 7 x 7, and the elements', 5 x 5 (stand-ins until the art team's; the same shapes as the coats'). */
export const KIND_SIGN = {
  near: ["#..#..#", "#..#..#", "#..#..#", ".#..#..", ".#..#..", "..#..#.", "......."],
  far: ["...####", ".....##", "....#.#", "...#..#", "..#....", ".#.....", "#......"],
  round: ["..###..", ".#...#.", "#.....#", "#..#..#", "#.....#", ".#...#.", "..###.."],
  charge: ["#..#...", ".#..#..", "..#..#.", "...#..#", "..#..#.", ".#..#..", "#..#..."],
};
export const ELEMENT_SIGN = {
  ember: ["..#..", ".##..", ".###.", "#####", ".###."], tide: ["..#..", "..#..", ".###.", "#####", ".###."],
  grove: ["#...#", ".#.#.", "..#..", ".###.", "#.#.#"], spark: ["..##.", ".##..", "####.", "..##.", ".##.."],
  stone: [".#.#.", "#...#", "..#..", "#...#", ".#.#."], dusk: [".###.", "#####", "#####", "#####", ".###."],
  gale: [".##..", "...#.", "####.", ".....", "####."], // (the wind of two mini bosses: no element of ours, in the plain pale colours)
};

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
        if (l) foeCard(ctx, Math.round(at.x), Math.round(at.y), l, calm());
      }
      for (const [id, c] of held) if (now - c.seen > 3000) held.delete(id);
    },
  };
}

function foeCard(ctx, x, y, { face, wide, burn, kind, element }, calm) {
  const w = Math.max(1, Math.round(SMALL.w * wide)), x0 = x - Math.floor(w / 2), y0 = y - SMALL.h, tint = element ? tintOf(element) : TINT.plain;
  ctx.save();
  if (burn && calm) ctx.globalAlpha *= 1 - burn;
  const k = calm ? 0 : burn;
  for (let c = 0; c < w; c++) {
    const sx = Math.min(SMALL.w - 1, Math.floor((c * SMALL.w) / w)), rows = k ? leftOf(sx, k) : SMALL.h;
    if (rows <= 0) continue;
    ctx.fillStyle = face ? tint[0] : RIM;
    ctx.fillRect(x0 + c, y0, 1, rows);
    if (c > 0 && c < w - 1 && rows > 2) { ctx.fillStyle = face ? DARK : EDGE; ctx.fillRect(x0 + c, y0 + 1, 1, Math.min(rows, SMALL.h - 1) - 1); }
    if (k) { ctx.fillStyle = tint[1]; ctx.fillRect(x0 + c, y0 + rows - 1, 1, 1); }
  }
  if (face && w === SMALL.w) {
    const sign = (rows, sx, sy, colour) => rows && rows.forEach((row, j) => { for (let i = 0; i < row.length; i++) if (row[i] === "#" && (!k || sy + j < leftOf(sx + i, k) - 1)) { ctx.fillStyle = colour; ctx.fillRect(x0 + sx + i, y0 + sy + j, 1, 1); } });
    sign(KIND_SIGN[kind], 3, 2, "#ffffff");
    sign(ELEMENT_SIGN[element], 4, 10, tint[1]);
  }
  ctx.restore();
}
