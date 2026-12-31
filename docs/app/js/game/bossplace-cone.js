// The light that falls out of a boss's opened door, over the steps and on across the floor, as the game's own light and not as a
// drawn patch (the Marid's lamp, bossplace-exits.js `look.cone`). In plain words: one soft cone, made once as a small picture, is
// laid over whatever is drawn there; a second, thinner time it brightens what is already bright, so rivets and edges catch it.
//   cone: { up, down, from, to }   px over the steps' foot where it begins and under it where it ends; its half width there and there
const clamp = (v) => Math.max(0, Math.min(1, v)), soft = (k) => k * k * (3 - 2 * k), rgb = (s) => s.split(",").map(Number);
/** How strong it is at (`v`: 0 its middle .. 1 its side; `u`: 0 its head .. 1 its end), 0 .. 1: no edge anywhere. */
export const coneAt = (u, v) => (u <= 0 || u >= 1 || v >= 1 ? 0 : soft(clamp(1 - v)) * soft(clamp(u / 0.12)) * (1 - u) ** 0.8);
/** How far the door has let it out at `t` seconds of the scene, 0 .. 1: from the first moment there is a gap (`from`) to all of it. */
export const coneOpen = (t, from, whole) => soft(clamp((t - from) / Math.max(0.1, whole + 0.4 - from)));
const made = new WeakMap();
function sheet(L) {
  let c = made.get(L); if (c) return c; const C = L.cone, w = 2 * C.to, h = C.up + C.down, a = rgb(L.beam), b = rgb(L.warm);
  c = Object.assign(document.createElement("canvas"), { width: w, height: h }); const g = c.getContext("2d"), im = g.createImageData(w, h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const u = (y + 0.5) / h, half = C.from + (C.to - C.from) * u, k = coneAt(u, Math.abs(x + 0.5 - C.to) / half), o = (y * w + x) * 4; for (let q = 0; q < 3; q++) im.data[o + q] = a[q] + (b[q] - a[q]) * Math.min(1, u * 1.6); im.data[o + 3] = 255 * k; }
  g.putImageData(im, 0, 0); made.set(L, c); return c;
}
/** `x`, `y`: the foot of the steps; `k` 0 .. 1 how far it is out; `now`: null: it stands still. */
export function drawCone(g, L, x, y, k, now = null) {
  if (k <= 0 || typeof document === "undefined") return;
  const C = L.cone, c = sheet(L), w = Math.round(c.width * (0.6 + 0.4 * k)), h = Math.round(c.height * (0.45 + 0.55 * k)), X = Math.round(x - w / 2), Y = Math.round(y) - C.up, b = now == null ? 1 : 0.95 + 0.05 * Math.sin(now / 900), was = g.globalAlpha, op = g.globalCompositeOperation;
  g.globalAlpha = was * k * b * 0.55; g.drawImage(c, X, Y, w, h);
  g.globalCompositeOperation = "color-dodge"; g.globalAlpha = was * k * b * 0.4; g.drawImage(c, X, Y, w, h);
  g.globalCompositeOperation = op; g.globalAlpha = was;
}
