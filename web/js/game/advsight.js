// Can the player see it there? For a boss's trick that is found out by looking (prototype "adv_boss_ideas"; the hub,
// 2026-12-24: "never place either of the two where a tree or a tall prop hides it, or where the message box or the
// mini-map covers it"). No screen code: the screen tells where its window is and what lies over it (`a.seeing`, set by
// adventure-ui.js); without a screen (the sims, the tests) only what stands on the ground is looked at.
import { PROPS, TILE } from "./battlemap.js";

/** Do two boxes {x0, y0, x1, y1} overlap? */
export const over = (p, q) => p.x0 < q.x1 && p.x1 > q.x0 && p.y0 < q.y1 && p.y1 > q.y0;
/** The room a creature takes up with its feet at (x, y): its body, and the ground at its feet, where the tell is. */
export const bodyAt = (x, y) => ({ x0: x - 13, y0: y - 26, x1: x + 13, y1: y + 6 });
/** A prop's picture, as the screen places it: its foot on its tile, as tall as it is drawn. */
export function propBox(p) {
  const [w, h] = (PROPS[p.id] && PROPS[p.id].size) || [16, 16], cx = p.x * TILE + ((p.w || 1) * TILE) / 2, foot = (p.y + 1) * TILE;
  return { x0: cx - w / 2, y0: foot - h, x1: cx + w / 2, y1: foot };
}
/** Whether something standing in front hides a creature there: a tree, a tall prop, the Waystone. */
export function hiddenAt(a, x, y) {
  const b = bodyAt(x, y);
  for (const p of a.map.props || []) { const q = propBox(p); if (q.y1 >= y - 2 && over(q, b)) return true; }
  for (const t of a.things || []) if (t.kind === "waystone" && t.y >= y - 2 && over({ x0: t.x - 18, y0: t.y - 60, x1: t.x + 18, y1: t.y }, b)) return true;
  return false;
}
/** Whether the screen shows a creature there: inside the window, with nothing of the screen's own over it. */
export function shownAt(a, x, y) {
  const s = a.seeing ? a.seeing() : null, b = bodyAt(x, y);
  if (!s) return true;
  return b.x0 >= s.x0 && b.x1 <= s.x1 && b.y0 >= s.y0 && b.y1 <= s.y1 && !(s.under || []).some((q) => over(q, b));
}
/** `a.seeing` for a screen: `w` {x, y, w, h} what the window shows, `canvas` its element, `covers` the buttons and the map
 * that may lie over it; the top 96 screen px are the message box's two lines. Null while nothing is shown. */
export function seeingOf(w, canvas, covers = []) {
  if (!w || !canvas || !canvas.offsetWidth) return null;
  const c = canvas.getBoundingClientRect(), k = w.w / canvas.offsetWidth, k2 = w.w / c.width, under = [];
  for (const b of covers) {
    if (!b || b.hidden || !b.offsetWidth) continue;
    const r = b.getBoundingClientRect();
    under.push({ x0: w.x + (r.left - c.left) * k2, y0: w.y + (r.top - c.top) * k2, x1: w.x + (r.right - c.left) * k2, y1: w.y + (r.bottom - c.top) * k2 });
  }
  under.push({ x0: w.x, y0: w.y, x1: w.x + w.w, y1: w.y + 96 * k });
  return { x0: w.x, y0: w.y, x1: w.x + w.w, y1: w.y + w.h, under };
}
