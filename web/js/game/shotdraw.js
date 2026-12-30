// Every shot in the air, drawn one way (prototype shot_looks; Chris, 2026-12-30, of a Cinder newt's fire shot, flat orange
// circles inside each other: "I don't like this projectile look"). DRAWING ONLY: where a shot is and whom it hits is advbattle.js'.
//
// The pictures (PixelLab, in the 68 colours): adventure/fx/shot_<element>.png, 8 cells of 32 x 32: four of the shot as it flies
// to the right, four of its burst. A shot is turned toward its flight in steps of 45 degrees, always in whole pixels; flying
// left it is mirrored, so the light stays on top. Added here: a tail that wavers and sheds a few loose pixels, stones and seeds
// that roll over in quarter turns, a shadow on the ground, and on snow a dark line round the pale ones.
import { calm } from "./daylight-ui.js";

export const SHOT = { cell: 32, flies: 4, bursts: 4, wide: 24, each: 90, burst: 60, roll: 150, bits: 3 }; // (`wide`: how much of a cell the drawing fills, so a shot is as wide as what strikes, about r 12; ms)
export const SHOT_ELEMENTS = ["ember", "tide", "grove", "spark", "stone", "dusk"];
export const shotFile = (el) => (SHOT_ELEMENTS.includes(el) ? `adventure/fx/shot_${el}.png` : null);
export const SHOT_FILES = SHOT_ELEMENTS.map(shotFile);
/** Its loose pixels' colours; a head that rolls: {x, y, r} in its cell; pale ones wear a line on snow. */
const LOOK = {
  ember: { bits: ["#f9c22b", "#f79617", "#ea4f36"] }, tide: { bits: ["#ffffff", "#8fd3ff", "#4d9be6"], pale: true }, grove: { bits: ["#91db69", "#1ebc73", "#239063"], head: { x: 21.5, y: 15.5, r: 6.5 } },
  spark: { bits: ["#ffffff", "#fbff86", "#d5e04b"], pale: true }, stone: { bits: ["#fdcbb0", "#ab947a", "#7f708a"], head: { x: 21.5, y: 15.5, r: 6.5 } }, dusk: { bits: ["#a884f3", "#905ea9", "#6b3e75"] },
};
/** Which way: {turn: 0 right, 1 down and right, 2 down, -1 up and right, -2 up; left: mirrored}. */
export function wayOf(dx, dy) {
  const left = dx < -1e-6, a = Math.atan2(dy, Math.abs(dx)); return { turn: Math.max(-2, Math.min(2, Math.round(a / (Math.PI / 4)))) || 0, left };
}
/** One cell turned: `px` 32 x 32 colours (Uint32), each pixel of the result one pixel of the drawing. `roll`: quarter turns of its head. */
export function turned(px, { turn = 0, left = false } = {}, { roll = 0, head = null, line = 0 } = {}) {
  const N = SHOT.cell, src = new Uint32Array(px), c = (N - 1) / 2;
  if (head && roll % 4) for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const u = x - head.x, w = y - head.y; if (u * u + w * w > head.r * head.r) continue;
    let a = u, b = w; for (let k = 0; k < roll % 4; k++) [a, b] = [b, -a];
    src[y * N + x] = px[Math.round(b + head.y) * N + Math.round(a + head.x)];
  }
  const out = new Uint32Array(N * N), g = (turn * Math.PI) / 4, C = Math.cos(g), S = Math.sin(g);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const u = (left ? N - 1 - x : x) - c, w = y - c, a = Math.round(u * C + w * S + c), b = Math.round(-u * S + w * C + c);
    if (a >= 0 && b >= 0 && a < N && b < N) out[y * N + x] = src[b * N + a];
  }
  if (line) { const was = out.slice(), solid = (x, y) => x >= 0 && y >= 0 && x < N && y < N && was[y * N + x] >>> 24 > 127; for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if (!solid(x, y) && (solid(x - 1, y) || solid(x + 1, y) || solid(x, y - 1) || solid(x, y + 1))) out[y * N + x] = line; }
  return out;
}
const INK = 0xff2f222e; // (#2e222f, as a canvas keeps it)

/** A battle's shots. `want(file)`: its picture or null; `snowy(x, y)`: is there snow at that spot; `canvas(w, h)`. */
export function shotDrawer({ want, snowy = () => false, canvas = (w, h) => Object.assign(document.createElement("canvas"), { width: w, height: h }) }) {
  const made = new Map(), cells = new Map(), flying = new Map(); let bursts = [], tick = 0;
  function cell(el, k) {
    const key = `${el}${k}`; if (cells.has(key)) return cells.get(key); const img = want(shotFile(el)); if (!img) return null;
    const N = SHOT.cell, c = canvas(N, N), g = c.getContext("2d", { willReadFrequently: true }); g.drawImage(img, k * N, 0, N, N, 0, 0, N, N);
    const px = new Uint32Array(g.getImageData(0, 0, N, N).data.buffer.slice(0)); cells.set(key, px); return px;
  }
  function picture(el, k, way, roll, lined) {
    const key = [el, k, way.turn, way.left, roll, lined].join(); let c = made.get(key); if (c) return c;
    const px = cell(el, k); if (!px) return null; const N = SHOT.cell, out = turned(px, way, { roll, head: LOOK[el].head, line: lined ? INK : 0 });
    c = canvas(N, N); const g = c.getContext("2d"), im = g.createImageData(N, N); new Uint32Array(im.data.buffer).set(out); g.putImageData(im, 0, 0); made.set(key, c); return c;
  }
  const put = (ctx, c, x, y) => ctx.drawImage(c, Math.round(x) - SHOT.cell / 2, Math.round(y) - SHOT.cell / 2);
  return {
    /** Its picture is there: then this draws it. */
    has: (el) => { const f = shotFile(el); return !!(f && want(f)); },
    /** One shot in this frame: `x`, `y` its middle, `dx`, `dy` where it is going, `up` how high it flies over the ground. */
    shot(ctx, { id, element: el, x, y, dx = 1, dy = 0, up = 16 }, now) {
      const still = calm(), f = flying.get(id), born = f ? f.born : now, way = wayOf(dx, dy), k = still ? 0 : Math.floor((now - born) / SHOT.each) % SHOT.flies, look = LOOK[el], snow = snowy(x, y + up);
      const roll = look.head && !still ? Math.floor((now - born) / SHOT.roll) % 4 : 0, c = picture(el, k, way, roll, !!look.pale && snow); if (!c) return false;
      flying.set(id, { el, x, y, up, born, tick });
      ctx.fillStyle = "rgba(46, 34, 47, 0.3)"; const X = Math.round(x), Y = Math.round(y + up); ctx.fillRect(X - 6, Y - 1, 12, 3); ctx.fillRect(X - 8, Y, 16, 1);
      if (!still) { // the tail: loose pixels that fall behind and waver
        const n = Math.hypot(dx, dy) || 1, ux = dx / n, uy = dy / n;
        for (let i = 0; i < SHOT.bits; i++) { const u = ((now - born) / 420 + i / SHOT.bits) % 1, back = 11 + u * 11, side = Math.sin(now / 130 + i * 2.1) * (2 + u * 3), s = u < 0.45 ? 2 : 1; ctx.fillStyle = look.bits[i]; ctx.fillRect(Math.round(x - ux * back - uy * side), Math.round(y - uy * back + ux * side), s, s); }
      }
      put(ctx, c, x, y); return true;
    },
    /** After a frame's shots: those that are gone burst where they were. */
    rest(ctx, now) {
      for (const [id, f] of flying) if (f.tick !== tick) { flying.delete(id); bursts.push({ ...f, at: now }); }
      tick++; bursts = bursts.filter((b) => now - b.at < SHOT.burst * SHOT.bursts);
      for (const b of bursts) { const c = picture(b.el, SHOT.flies + (calm() ? 2 : Math.floor((now - b.at) / SHOT.burst)), { turn: 0, left: false }, 0, !!LOOK[b.el].pale && snowy(b.x, b.y + b.up)); if (c) put(ctx, c, b.x, b.y); }
    },
    get bursts() { return bursts.length; },
  };
}
