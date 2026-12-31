// The way to the boss, drawn (wayarrow.js has its rules): each zone's own mark, a small picture of its way in (the bell in Lantern bay,
// the willow, the volcano), on both maps at all times and, after a while, at the edge of the screen with one small arrow (Chris,
// 2026-12-30, of the horned head before it: "too big. And like that isn't related to anything. It's kinda like too clean").
// Brought down from the ways' own drawings, in the 68 colours. Pixels stay whole: the arrow has two pictures and quarter turns.
const DIRS = 8, EDGE = 19, APART = 46, SEEN = 0.9, SMALL = 9;
// (behind the mark a dark, see-through round with a teal rim that breathes: High pass's white cleft was lost on its snow)
const ROUND = { r: 15, dark: "#2e222f", rim: "#30e1b9", see: 0.75 };
function round(ctx, x, y, r) { for (let j = -r; j < r; j++) { const w = Math.round(Math.sqrt(r * r - (j + 0.5) * (j + 0.5))); ctx.fillRect(x - w, y + j, w * 2, 1); } }
export const MARKS = { file: "adventure/things/way_marks.png", order: ["fort", "archive", "dungeon", "storm", "pass", "mines", "willow", "ember", "mistmere", "grotto", "shore", "wells", "market", "steps"], big: 24, small: 16, out: "icon/star.png" };
/** Which of the eight ways, held till one has turned well past it. */
export function turnTo(ang, was) {
  const step = (Math.PI * 2) / DIRS, off = (k) => Math.abs(Math.atan2(Math.sin(ang - k * step), Math.cos(ang - k * step)));
  if (was != null && off(was) < step * 0.72) return was;
  return ((Math.round(ang / step) % DIRS) + DIRS) % DIRS;
}
/** Where on the picture's edge it stands: {x, y}, the middle of mark and arrow together, clear of the small map (`box`, in shares of the
 * picture) and of `others`, creatures and foes in the picture's px. */
export function edgeAt(ang, view, { box = null, others = [] } = {}) {
  const cx = view.w / 2, cy = view.h / 2, dx = Math.cos(ang), dy = Math.sin(ang), k = Math.min((cx - EDGE) / Math.max(1e-6, Math.abs(dx)), (cy - EDGE) / Math.max(1e-6, Math.abs(dy)));
  const x0 = Math.round(cx + dx * k), y0 = Math.round(cy + dy * k), side = Math.abs(x0 - cx) / cx > Math.abs(y0 - cy) / cy;
  const inside = (q) => q.x >= EDGE && q.y >= EDGE && q.x <= view.w - EDGE && q.y <= view.h - EDGE, off = (q) => !box || q.x < box.x * view.w - EDGE || q.x > (box.x + box.w) * view.w + EDGE || q.y < box.y * view.h - EDGE || q.y > (box.y + box.h) * view.h + EDGE;
  const all = [0, ...[1, -1].flatMap((s) => Array.from({ length: 16 }, (_, n) => (n + 1) * 8 * s))].sort((m, n) => Math.abs(m) - Math.abs(n)).map((d) => (side ? { x: x0, y: y0 + d } : { x: x0 + d, y: y0 })).filter(inside).filter(off);
  return all.find((q) => others.every((o) => Math.hypot(o.x - q.x, o.y - q.y) >= APART)) || all[0] || { x: x0, y: y0 };
}
/** The picture `mark` at (x, y), its middle, from the sheet: `size` MARKS.big or MARKS.small, `k` canvas px to one of its own. */
function put(g, img, mark, x, y, size, k = 1, wide = size * k) { const i = MARKS.order.indexOf(mark); if (i >= 0) g.drawImage(img, i * MARKS.big, size === MARKS.big ? 0 : MARKS.big, size, size, Math.round(x - wide / 2), Math.round(y - wide / 2), wide, wide); }
const held = { k: null };
/** `s` the view's sign; `at` the creature; `win` the window {x, y, w, h} in the world; ctx in the window's own art px. At most 32 px high. */
export function drawWay(ctx, want, s, at, win, { now = 0, calm = false, box = null, others = [] } = {}) {
  if (!s || !s.on || !s.to) { held.k = null; return null; }
  const sheet = want(MARKS.file), star = s.out ? want(MARKS.out) : null; if (!sheet || (s.out && !star)) return null;
  const wx = s.way.x - win.x, wy = s.way.y - win.y; if (wx > -20 && wx < win.w + 20 && wy > 0 && wy < win.h + 50) { held.k = null; return null; } // (it can be seen: it speaks for itself)
  const k = (held.k = turnTo(Math.atan2(s.to.y - at.y, s.to.x - at.x), held.k)), p = edgeAt((k * Math.PI * 2) / DIRS, win, { box, others }), dx = Math.sign(Math.round(Math.cos((k * Math.PI) / 4) * 2)), dy = Math.sign(Math.round(Math.sin((k * Math.PI) / 4) * 2)), bob = calm ? 0 : Math.floor(now / 420) % 2;
  ctx.save(); ctx.imageSmoothingEnabled = false;
  const mx = Math.round(p.x - dx * 4), my = Math.round(p.y - dy * 4), far = 16;
  const rim = calm ? 0.8 : 0.75 + 0.2 * Math.sin(now / 480);
  ctx.globalAlpha = rim; ctx.fillStyle = ROUND.rim; round(ctx, mx, my, ROUND.r);
  ctx.globalAlpha = ROUND.see; ctx.fillStyle = ROUND.dark; round(ctx, mx, my, ROUND.r - 1); ctx.globalAlpha = SEEN;
  if (s.out) ctx.drawImage(star, mx - 8, my - 8, 16, 16); else put(ctx, sheet, s.mark, mx, my, MARKS.big);
  const slant = k % 2; ctx.translate(mx + dx * (slant ? far - 3 : far) + dx * bob, my + dy * (slant ? far - 3 : far) + dy * bob); ctx.rotate((Math.floor(k / 2) * Math.PI) / 2); ctx.drawImage(sheet, 14 * MARKS.big, slant ? 12 : 0, SMALL, SMALL, -4, -4, SMALL, SMALL);
  ctx.restore(); return p;
}
/** s between two pulses on the map, and how long one takes. */
const PULSE = { every: 4, s: 0.7 };
/** On a map: the mark over everything else, whole inside the picture (`w` x `h`), at its edge if the place lies outside. `k`: the map's px to a
 * world px, `size`: how large one of the mark's own pixels is there. A quiet ring runs out from it now and then. */
export function markWay(g, want, s, k, { w, h, y0 = 0, size = 1, now = 0, calm = false }) {
  const sheet = want(MARKS.file); if (!sheet || !s.mark) return null;
  const half = (MARKS.small * size) / 2, x = Math.round(Math.max(half, Math.min(w - half, s.way.x * k))), y = Math.round(Math.max(half, Math.min(h - half, s.way.y * k - y0))), t = ((now / 1000) % PULSE.every) / PULSE.s;
  if (!calm && t < 1) { const r = half + Math.round(t * 4) * size; g.save(); g.globalAlpha = 1 - t; g.strokeStyle = "#8ff8e2"; g.lineWidth = size; g.strokeRect(x - r, y - r, r * 2, r * 2); g.restore(); }
  put(g, sheet, s.mark, x, y, MARKS.small, size); return { x, y };
}
