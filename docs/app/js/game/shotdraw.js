// Every shot in the air, drawn one way (prototype shot_looks; Chris, 2026-12-30, of a Cinder newt's fire shot, flat orange
// circles inside each other: "I don't like this projectile look"). DRAWING ONLY: where a shot is and whom it hits is advbattle.js'.
//
// The pictures (PixelLab, in the 68 colours): adventure/fx/shot_<element>.png, 8 cells of 32 x 32: four of the shot as it flies
// to the right, four of its burst. A shot is turned toward its flight in steps of 45 degrees, always in whole pixels; flying
// left it is mirrored, so the light stays on top. Added here: a tail that wavers and sheds a few loose pixels, stones and seeds
// that roll over in quarter turns, a shadow on the ground, and, where the ground is about as bright as the shot, a line of one
// pixel round it, so that nobody is hit by something unseen: light in its element's tone, dark round the pale ones.
// Whose it is (Chris's hub, 2026-12-30: friend from foe at a glance): only a foe's wears that line; mine and my helpers' draw
// a thin teal trail behind them, teal being the good colour, and never a line.
import { calm } from "./daylight-ui.js";

export const SHOT = { cell: 32, flies: 4, bursts: 4, wide: 24, each: 90, burst: 60, roll: 150, bits: 3 }; // (`wide`: how much of a cell the drawing fills, so a shot is as wide as what strikes, about r 12; ms)
export const SHOT_ELEMENTS = ["ember", "tide", "grove", "spark", "stone", "dusk"];
export const shotFile = (el) => (SHOT_ELEMENTS.includes(el) ? `adventure/fx/shot_${el}.png` : null);
export const SHOT_FILES = SHOT_ELEMENTS.map(shotFile);
/** Its loose pixels' colours; a head that rolls: {x, y, r} in its cell; `lum`: how bright its drawing is, 0 to 255 (darkrim.js lumOf); `rim`: its line. */
const INK = "#2e222f", abgr = (h) => (0xff000000 | (parseInt(h.slice(5, 7), 16) << 16) | (parseInt(h.slice(3, 5), 16) << 8) | parseInt(h.slice(1, 3), 16)) >>> 0; // (a colour as a canvas keeps it)
/** So close in brightness is hard to see; once its line is on, it stays a little longer: it must not blink. */
export const CLOSE = 45, APART = 60;
export const hardToSee = (el, lum, on = false) => Math.abs(LOOK[el].lum - lum) < (on ? APART : CLOSE);
const LOOK = {
  ember: { lum: 126, rim: "#fbb954", bits: ["#f9c22b", "#f79617", "#ea4f36"] }, tide: { lum: 205, rim: INK, bits: ["#ffffff", "#8fd3ff", "#4d9be6"] }, grove: { lum: 111, rim: "#cddf6c", bits: ["#91db69", "#1ebc73", "#239063"], head: { x: 21.5, y: 15.5, r: 6.5 } },
  spark: { lum: 212, rim: INK, bits: ["#ffffff", "#fbff86", "#d5e04b"] }, stone: { lum: 144, rim: "#c7dcd0", bits: ["#fdcbb0", "#ab947a", "#7f708a"], head: { x: 21.5, y: 15.5, r: 6.5 } }, dusk: { lum: 109, rim: "#eaaded", bits: ["#a884f3", "#905ea9", "#6b3e75"] },
};
/** The teal trail: how many places it remembers, how long it is (px; an orb's: longer), its colours from the shot outward. */
export const TRAIL = { long: 34, orb: 50, cols: ["#8ff8e2", "#30e1b9", "#0eaf9b"] };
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

/** A battle's shots. `want(file)`: its picture or null; `lumAt(x, y)`: how bright the ground is there; `canvas(w, h)`. */
export function shotDrawer({ want, lumAt = () => 0, canvas = (w, h) => Object.assign(document.createElement("canvas"), { width: w, height: h }) }) {
  const made = new Map(), cells = new Map(), flying = new Map(); let bursts = [], tick = 0;
  function cell(el, k) {
    const key = `${el}${k}`; if (cells.has(key)) return cells.get(key); const img = want(shotFile(el)); if (!img) return null;
    const N = SHOT.cell, c = canvas(N, N), g = c.getContext("2d", { willReadFrequently: true }); g.drawImage(img, k * N, 0, N, N, 0, 0, N, N);
    const px = new Uint32Array(g.getImageData(0, 0, N, N).data.buffer.slice(0)); cells.set(key, px); return px;
  }
  function picture(el, k, way, roll, lined) {
    const key = [el, k, way.turn, way.left, roll, lined].join(); let c = made.get(key); if (c) return c;
    const px = cell(el, k); if (!px) return null; const N = SHOT.cell, out = turned(px, way, { roll, head: LOOK[el].head, line: lined ? abgr(LOOK[el].rim) : 0 });
    c = canvas(N, N); const g = c.getContext("2d"), im = g.createImageData(N, N); new Uint32Array(im.data.buffer).set(out); g.putImageData(im, 0, 0); made.set(key, c); return c;
  }
  /** Along the way it came, from behind its drawing outward: two pixels thick, then one, paler and paler. */
  function trail(ctx, x, y, path, long) {
    let px = x, py = y, gone = 0; const was = ctx.globalAlpha;
    for (const p of path) {
      const d = Math.hypot(p.x - px, p.y - py), n = Math.ceil(d);
      for (let k = 1; k <= n; k++) { const s = gone + (d * k) / n; if (s < 8 || s > long) continue; const u = (s - 8) / (long - 8), w = u < 0.55 ? 2 : 1; ctx.globalAlpha = was * (1 - u * 0.7); ctx.fillStyle = TRAIL.cols[Math.min(2, Math.floor(u * 3))]; ctx.fillRect(Math.round(px + ((p.x - px) * k) / n), Math.round(py + ((p.y - py) * k) / n), w, w); }
      gone += d; px = p.x; py = p.y; if (gone > long) break;
    }
    ctx.globalAlpha = was;
  }
  const put = (ctx, c, x, y) => ctx.drawImage(c, Math.round(x) - SHOT.cell / 2, Math.round(y) - SHOT.cell / 2);
  return {
    /** Its picture is there: then this draws it. */
    has: (el) => { const f = shotFile(el); return !!(f && want(f)); },
    /** One shot in this frame: `x`, `y` its middle, `dx`, `dy` where it is going, `up` how high it flies over the ground.
     * `friend`: mine or a helper's; `big`: an energy orb, with a longer trail and more loose pixels. */
    shot(ctx, { id, element: el, x, y, dx = 1, dy = 0, up = 16, friend = false, big = false }, now) {
      const still = calm(), f = flying.get(id), born = f ? f.born : now, way = wayOf(dx, dy), k = still ? 0 : Math.floor((now - born) / SHOT.each) % SHOT.flies, look = LOOK[el], lined = !friend && hardToSee(el, lumAt(x, y + up), !!(f && f.lined));
      const roll = look.head && !still ? Math.floor((now - born) / SHOT.roll) % 4 : 0, c = picture(el, k, way, roll, lined); if (!c) return false;
      const path = friend ? (f && f.path) || [] : null; if (path && (!path.length || Math.hypot(path[0].x - x, path[0].y - y) >= 2)) { path.unshift({ x, y }); if (path.length > 40) path.pop(); }
      flying.set(id, { el, x, y, up, born, tick, lined, path });
      ctx.fillStyle = "rgba(46, 34, 47, 0.3)"; const X = Math.round(x), Y = Math.round(y + up); ctx.fillRect(X - 6, Y - 1, 12, 3); ctx.fillRect(X - 8, Y, 16, 1);
      if (friend) trail(ctx, x, y, path, big ? TRAIL.orb : TRAIL.long);
      if (!still) { // the tail: loose pixels that fall behind and waver
        const n = Math.hypot(dx, dy) || 1, ux = dx / n, uy = dy / n;
        const bits = big ? SHOT.bits + 2 : SHOT.bits; for (let i = 0; i < bits; i++) { const u = ((now - born) / 420 + i / bits) % 1, back = 11 + u * 11, side = Math.sin(now / 130 + i * 2.1) * (2 + u * 3), s = u < 0.45 ? 2 : 1; ctx.fillStyle = look.bits[i % 3]; ctx.fillRect(Math.round(x - ux * back - uy * side), Math.round(y - uy * back + ux * side), s, s); }
      }
      put(ctx, c, x, y); return true;
    },
    /** After a frame's shots: those that are gone burst where they were. */
    rest(ctx, now) {
      for (const [id, f] of flying) if (f.tick !== tick) { flying.delete(id); bursts.push({ ...f, at: now }); }
      tick++; bursts = bursts.filter((b) => now - b.at < SHOT.burst * SHOT.bursts);
      for (const b of bursts) { const c = picture(b.el, SHOT.flies + (calm() ? 2 : Math.floor((now - b.at) / SHOT.burst)), { turn: 0, left: false }, 0, b.lined); if (c) put(ctx, c, b.x, b.y); }
    },
    get bursts() { return bursts.length; },
  };
}
