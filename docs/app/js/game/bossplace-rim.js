// The outer edge of a boss's drawn room (Chris, 2026-12-30: "there seems to be a clear line where the colors change between the
// background and the new arena"). The wall and the ground are drawn pictures, and a picture ends in a straight cut against the
// map's own rock. In plain words: that cut is made ragged, like broken stone, and one soft shadow lies over both sides of it.
// The join between wall and ground is left alone: only the outline of the two together counts. Each picture is cut once.

/** How deep the ragged edge reaches in, px; how far the shadow reaches to each side, and how dark it is on the line itself. */
export const RIM = { deep: 14, shade: 26, dark: 0.75 };
const INK = "27, 20, 32", hash = (x, y) => { let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
/** Smooth noise, 0 .. 1, in lumps of `n` px. */
const lumps = (x, y, n) => { const X = Math.floor(x / n), Y = Math.floor(y / n), s = (k) => k * k * (3 - 2 * k), u = s(x / n - X), v = s(y / n - Y), a = hash(X, Y), b = hash(X + 1, Y), c = hash(X, Y + 1), d = hash(X + 1, Y + 1); return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v; };
/** The room's two boxes, counted from the foot of the steps: {wall, ground} as [x0, y0, x1, y1]; no ground of its own: null.
 * `sides`: px of plain dark at the left and right of the wall's picture, where nothing is drawn: the rock is seen there instead.
 * `above`: so much more is drawn over the wall's picture (a dome). */
export function boxesOf(H) {
  const [l, r] = H.sides || [0, 0], wall = [l - H.at[0], -H.at[1] - (H.above || 0), H.w - r - H.at[0], H.h - H.at[1]], G = H.ground, open = !H.above; if (!G) return { wall, ground: null, open };
  const q = G.pieces, X = (f, k) => f(...q.map((p) => p.at[0] + (k ? p.w : 0))), Y = (f, k) => f(...q.map((p) => p.at[1] + (k ? p.h : 0)));
  return { wall, open, ground: [G.at[0] + X(Math.min, 0) + (G.sides || [0, 0])[0], G.at[1] + Y(Math.min, 0), G.at[0] + X(Math.max, 1) - (G.sides || [0, 0])[1], G.at[1] + Y(Math.max, 1)] };
}
/** How far (x, y), inside the room, is from what is outside it. The way out itself (its middle, at the wall's top) has no edge. */
export function insideBy({ wall: w, ground: g, open }, x, y) {
  const walled = y < w[3] && x >= w[0] && x <= w[2] ? Math.min(x - w[0], w[2] - x, open && Math.abs(x) < 60 ? 999 : y - w[1]) : -1;
  if (g && y >= g[1]) {
    const up = y - g[1], side = Math.max(w[0] - x, x - w[2], 0) ? 0 : Math.min(x - w[0], w[2] - x);
    return Math.max(walled, Math.min(x - g[0], g[2] - x, g[3] - y, Math.hypot(up, side)));
  }
  return walled;
}
/** Whether a pixel of the drawn room stays: always further in, raggedly at its edge. */
export const stays = (B, x, y, foot = 1e9) => { const d = Math.min(insideBy(B, x, y), foot - y); return d >= RIM.deep || d > RIM.deep * Math.max(0, Math.min(1, 0.5 + 1.8 * (0.7 * lumps(x, y, 9) + 0.3 * lumps(x + 90, y, 3) - 0.5))); };
const cuts = new WeakMap(), rims = new WeakMap();
/** Picture `img` of the room `H` with its upper left corner at (x, y), cut along the room's edge; itself where nothing can be made. */
export function cutOut(H, img, x, y, foot = undefined) { // (`foot`: a wall that ends under a round floor laid over it is ragged there too)
  if (typeof document === "undefined" || !img || !img.width || H.back) return img; // (`back`: it fades into plain dark by itself)
  let c = cuts.get(img); if (c) return c;
  const B = boxesOf(H), g = (c = Object.assign(document.createElement("canvas"), { width: img.width, height: img.height })).getContext("2d");
  g.drawImage(img, 0, 0);
  for (let j = 0; j < c.height; j++) for (let i = 0, from = -1; i <= c.width; i++) { // (what goes, in runs)
    const goes = i < c.width && !stays(B, x + i, y + j, foot);
    if (goes && from < 0) from = i; else if (!goes && from >= 0) { g.clearRect(from, j, i - from, 1); from = -1; }
  }
  cuts.set(img, c); return c;
}
/** The shadow over the edge, the room's side and the rock's alike. `x`, `y`: the foot of the steps. */
export function rimShade(g, H, x, y) {
  if (typeof document === "undefined" || H.back) return;
  const B = boxesOf(H), S = RIM.shade, n = 2, all = B.ground ? [B.wall, B.ground] : [B.wall], x0 = Math.min(...all.map((b) => b[0])) - S, y0 = B.wall[1] - S, x1 = Math.max(...all.map((b) => b[2])) + S, y1 = B.ground ? B.ground[3] + S : B.wall[3];
  let c = rims.get(H);
  if (!c) {
    c = Object.assign(document.createElement("canvas"), { width: Math.ceil((x1 - x0) / n), height: Math.ceil((y1 - y0) / n) }); const d = c.getContext("2d"), im = d.createImageData(c.width, c.height), [r, gr, b] = INK.split(",").map(Number);
    const box = (b, x, y) => Math.hypot(Math.max(b[0] - x, 0, x - b[2]), Math.max(b[1] - y, 0, y - b[3]));
    for (let j = 0; j < c.height; j++) for (let i = 0; i < c.width; i++) {
      const u = x0 + i * n, v = y0 + j * n, out = Math.min(...all.map((q) => box(q, u, v))), away = out > 0 ? out : insideBy(B, u, v), k = Math.max(0, 1 - away / S), top = B.open && Math.abs(u) < 60 + S && v < B.wall[1] + S ? Math.max(0, (Math.abs(u) - 60) / S) : 1; // (never over the way out)
      const o = (j * c.width + i) * 4; im.data[o] = r; im.data[o + 1] = gr; im.data[o + 2] = b; im.data[o + 3] = 255 * RIM.dark * k * k * (3 - 2 * k) * top;
    }
    d.putImageData(im, 0, 0); rims.set(H, c);
  }
  const was = g.imageSmoothingEnabled; g.imageSmoothingEnabled = true; g.drawImage(c, Math.round(x) + x0, Math.round(y) + y0, c.width * n, c.height * n); g.imageSmoothingEnabled = was;
}
