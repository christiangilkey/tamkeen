// The arrow to the boss's way in, drawn (wayarrow.js has its rules): the teal pixel arrow with the boss's own horned face beside it,
// never the red arrow of an enemy with its element. In the art's own pixels: turned in eight steps only, so it stays crisp and
// doesn't tremble. Where the way in can be seen it hangs over it and points down.
const DIRS = 8, EDGE = 17, APART = 52, RIM = "#cffff0";
const rims = new Map(); // (a picture with a light edge of one pixel, so that it stands out by night and on dark ground: made once)
function rimmed(img, w) {
  const key = img.src || img; let c = rims.get(key); if (c) return c;
  c = document.createElement("canvas"); c.width = c.height = w + 2; const g = c.getContext("2d"); g.imageSmoothingEnabled = false;
  for (const [x, y] of [[0, 1], [2, 1], [1, 0], [1, 2]]) g.drawImage(img, x, y, w, w); g.globalCompositeOperation = "source-in"; g.fillStyle = RIM; g.fillRect(0, 0, w + 2, w + 2);
  g.globalCompositeOperation = "source-over"; g.drawImage(img, 1, 1, w, w); rims.set(key, c); return c;
}
export const SIGN = { boss: "icon/raid.png", calm: "icon/star.png", arrow: "icon/arrow.png" };
/** Which of the eight ways, held till one has turned well past it. */
export function turnTo(ang, was) {
  const step = (Math.PI * 2) / DIRS, off = (k) => Math.abs(Math.atan2(Math.sin(ang - k * step), Math.cos(ang - k * step)));
  if (was != null && off(was) < step * 0.72) return was;
  return ((Math.round(ang / step) % DIRS) + DIRS) % DIRS;
}
/** Where on the picture's edge it stands: {x, y}, clear of the small map (`box`, in shares of the picture) and of the enemy's arrow. */
export function edgeAt(ang, view, { box = null, other = null } = {}) {
  const cx = view.w / 2, cy = view.h / 2, dx = Math.cos(ang), dy = Math.sin(ang), k = Math.min((cx - EDGE) / Math.max(1e-6, Math.abs(dx)), (cy - EDGE) / Math.max(1e-6, Math.abs(dy)));
  let x = Math.round(cx + dx * k), y = Math.round(cy + dy * k);
  if (box) { const l = box.x * view.w - EDGE, r = (box.x + box.w) * view.w + EDGE, t = box.y * view.h - EDGE, b = (box.y + box.h) * view.h + EDGE; if (x > l && x < r && y > t && y < b) { if (Math.abs(dy) > Math.abs(dx)) x = Math.round(Math.max(EDGE, l)); else y = Math.round(b); } }
  const apart = (q) => !other || Math.hypot(other.x - q.x, other.y - q.y) >= APART, inside = (q) => q.x >= EDGE && q.y >= EDGE && q.x <= view.w - EDGE && q.y <= view.h - EDGE;
  if (!apart({ x, y })) { const side = Math.abs(x - cx) / cx > Math.abs(y - cy) / cy, all = [1, -1].flatMap((s) => Array.from({ length: 8 }, (_, n) => (n + 1) * 10 * s)).sort((m, n) => Math.abs(m) - Math.abs(n)).map((d) => (side ? { x, y: y + d } : { x: x + d, y })), to = all.find((q) => apart(q) && inside(q)); if (to) ({ x, y } = to); }
  return { x, y };
}
const held = { k: null };
/** `s` the view's sign; `at` the creature; `win` the window {x, y, w, h} in the world; ctx in the window's own art px. */
export function drawWay(ctx, want, s, at, win, { now = 0, calm = false, box = null, other = null } = {}) {
  if (!s || !s.on || !s.to) { held.k = null; return; }
  const arrow = want(SIGN.arrow), sign = want(s.boss ? SIGN.boss : SIGN.calm); if (!arrow || !sign) return;
  const bob = calm ? 0 : Math.floor(now / 320) % 2, wx = s.way.x - win.x, wy = s.way.y - win.y, seen = wx > 14 && wx < win.w - 14 && wy > 20 && wy < win.h + 6;
  const put = (x, y, k) => { ctx.save(); ctx.imageSmoothingEnabled = false; ctx.translate(x, y); ctx.rotate((k * Math.PI * 2) / DIRS); ctx.drawImage(rimmed(arrow, 16), -9, -9); ctx.restore(); };
  if (seen && s.out) { held.k = null; return; } // (the way out speaks for itself once it is in the picture)
  if (seen) { const y = Math.max(48, Math.round(wy - 62)) + bob; ctx.drawImage(rimmed(sign, 32), Math.round(wx) - 17, y - 43); put(Math.round(wx), y, 2); held.k = null; return; }
  const k = (held.k = turnTo(Math.atan2(s.to.y - at.y, s.to.x - at.x), held.k)), ang = (k * Math.PI * 2) / DIRS, p = edgeAt(ang, win, { box, other }), dx = Math.cos(ang), dy = Math.sin(ang);
  ctx.drawImage(rimmed(sign, 32), Math.round(p.x - dx * 25 - 17), Math.round(p.y - dy * 25 - 17)); put(p.x + Math.round(dx * bob), p.y + Math.round(dy * bob), k);
}
/** On the small map, and so on the big one, which is the same picture: the sign itself, in a dark setting; it blinks while the arrow is up. */
export function markWay(g, want, s, k, now = 0, calm = false) {
  const sign = want(s.boss ? SIGN.boss : SIGN.calm), x = Math.round(s.way.x * k), y = Math.round(s.way.y * k); if (!sign) return;
  g.fillStyle = "#1b1420"; g.fillRect(x - 9, y - 9, 18, 18); g.fillStyle = s.on && !calm && Math.floor(now / 500) % 2 ? "#ffffff" : "#30e1b9"; g.fillRect(x - 8, y - 8, 16, 16); g.fillStyle = "#1b1420"; g.fillRect(x - 7, y - 7, 14, 14);
  g.drawImage(sign, x - 8, y - 8, 16, 16);
}
