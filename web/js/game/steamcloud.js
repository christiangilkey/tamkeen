// The steam chain effect (prototype adv_combos, advcombo.js: water and fire meet): a bank of small round puffs in four of the
// game's 68 colours, lit from the top left like everything else. Every pixel is a whole one, there or not there: the puffs
// stand close together round the rim, and towards the middle they break up into single flecks (the ordered pattern the
// game's other see-through things have), so the foe it muddles can always be found. Drawn once for each of its FRAMES
// pictures and kept.
//
//   cloudPixels(r, i)          picture `i` as numbers (no screen: the tests look at it)
//   drawSteam(ctx, m, now, calm)   the cloud `m` {n, x, y, r, k: 0..1 as it comes and goes}

export const FRAMES = 8, FRAME_MS = 170;
/** Light, middle, shade, and the line under each puff. */
export const STEAM = ["#ffffff", "#c7dcd0", "#9babb2", "#7f708a"];
/** Which pixels go first as it thins: 0..15 over each 4 by 4. */
const ORDER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];

/** The puffs, back to front: two rings of them, uneven in size and place, each breathing in its own time. */
const PUFFS = (() => {
  const out = [], wob = (n, k) => { const v = Math.sin(n * 12.9898 + k * 78.233) * 43758.5453; return v - Math.floor(v) - 0.5; };
  for (let n = 0; n < 15; n++) { const a = (n / 15) * Math.PI * 2 + wob(n, 1) * 0.2; out.push({ x: Math.cos(a) * (0.8 + wob(n, 2) * 0.12), y: Math.sin(a) * (0.55 + wob(n, 3) * 0.1), s: 0.19 + wob(n, 4) * 0.09, n }); }
  for (let n = 15; n < 26; n++) { const a = ((n - 15) / 11) * Math.PI * 2 + wob(n, 1) * 0.3; out.push({ x: Math.cos(a) * (0.55 + wob(n, 2) * 0.1), y: Math.sin(a) * (0.36 + wob(n, 3) * 0.08), s: 0.17 + wob(n, 4) * 0.07, n }); }
  return out.sort((a, b) => a.y - b.y);
})();

export function cloudPixels(r, i) {
  const w = 2 * Math.ceil(r * 1.2), h = 2 * Math.ceil(r * 0.95), shade = new Uint8Array(w * h); // (0 nothing, 1..4 a colour of STEAM)
  const turn = (i / FRAMES) * Math.PI * 2;
  for (const p of PUFFS) {
    const cx = Math.round(w / 2 + (p.x + 0.03 * Math.sin(turn + p.n * 1.9)) * r), cy = Math.round(h / 2 + (p.y - 0.04 * Math.sin(turn + p.n * 2.6)) * r), s = Math.max(3, Math.round((p.s + 0.018 * Math.cos(turn + p.n)) * r)) + 0.5;
    const near = (x, y, dx, dy, k) => Math.hypot(x - cx - dx * s, y - cy - dy * s) <= k * s; // (rounds inside the round: the light one up and to the left, the middle one a little)
    for (let y = Math.max(0, Math.floor(cy - s)); y <= Math.min(h - 1, cy + s); y++) for (let x = Math.max(0, Math.floor(cx - s)); x <= Math.min(w - 1, cx + s); x++) {
      if (Math.hypot(x - cx, y - cy) > s) continue;
      shade[y * w + x] = near(x, y, -0.36, -0.42, 0.34) ? 1 : near(x, y, -0.2, -0.26, 0.7) ? 2 : near(x, y, -0.05, -0.08, 0.95) ? 3 : 4;
    }
  }
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { // the middle opens: thinner and thinner towards the foe
    const d = Math.hypot((x - w / 2) / r, (y - h / 2) / (r * 0.7)), full = Math.max(0.1, Math.min(1, (d - 0.3) / 0.5));
    if (ORDER[(y % 4) * 4 + (x % 4)] >= full * 16) shade[y * w + x] = 0;
  }
  return { w, h, shade };
}

const made = new Map();
function picture(r, i) {
  const key = `${r}/${i}`;
  if (made.has(key)) return made.get(key);
  const { w, h, shade } = cloudPixels(r, i), c = Object.assign(document.createElement("canvas"), { width: w, height: h }), g = c.getContext("2d"), d = g.createImageData(w, h);
  for (let k = 0; k < shade.length; k++) {
    if (!shade[k]) continue;
    const n = parseInt(STEAM[shade[k] - 1].slice(1), 16);
    d.data.set([n >> 16, (n >> 8) & 255, n & 255, 255], k * 4);
  }
  g.putImageData(d, 0, 0);
  made.set(key, c);
  return c;
}

export function drawSteam(ctx, m, now, calm = false) {
  const i = calm ? 0 : (Math.floor(now / FRAME_MS) + m.n * 3) % FRAMES, c = picture(Math.round(m.r), i);
  ctx.save();
  ctx.globalAlpha *= m.k;
  ctx.drawImage(c, Math.round(m.x) - c.width / 2, Math.round(m.y - 12) - c.height / 2);
  ctx.restore();
}
