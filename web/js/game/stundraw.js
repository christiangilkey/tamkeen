// How a stunned boss looks beside its own pictures (advstun.js): the stars round its head, the ring round its skull that
// says how much of its time is left, the white of the blow, the shake as it gets up, and, for one with no picture of its own
// for it, its usual picture sunk and hanging its head: whole rows moved by whole pixels, so its pixels stay as they are.
import { STUN, lowOf, shakes, sunk } from "./advstun.js";

const R = Math.round, INK = "#2e222f", GOLD = "#f9c22b", BONE = "#ffffff", DARK = "#45293f";
/** fx/dizzy_star.png (PixelLab, 2026-12-29): two cells of 16 x 16, the near star and the far one. */
export const STAR = { file: "adventure/fx/dizzy_star.png", cell: 16 };
export const RING = 13; // px from the middle of the skull to the ring of its time
const BAND = 12, WIDE = 130, DEEP = 0.2; // the rows moved together; how far to each side they reach; how much lower its top comes

export function stunDrawer({ ctx, want, still }) {
  const FILTERS = "filter" in ctx;
  return {
    /** Stars going round a head at (x, y), `rx` px to each side; `far` them behind it are small and are drawn first. */
    stars(x, y, now, { rx = 26, n = 5 } = {}) {
      const img = want(STAR.file); if (!img) return;
      const turn = still() ? 0.5 : now / 520, all = Array.from({ length: n }, (_, i) => { const a = turn + (i * Math.PI * 2) / n; return { x: Math.cos(a) * rx, y: Math.sin(a) * rx * 0.32 }; }).sort((p, q) => p.y - q.y);
      for (const s of all) { const near = s.y > (rx > 16 ? 0 : 99) ? 0 : 1; ctx.drawImage(img, near * 16, 0, 16, 16, R(x + s.x) - 8, R(y + s.y) - 8, 16, 16); }
    },
    /** The time it has left, `k` 1 to 0, as a ring round (x, y) that runs out clockwise. `blink`: nearly over. */
    ring(x, y, k, blink = false) {
      const N = 32, lit = Math.ceil(k * N);
      for (const [size, dark] of [[4, true], [2, false]]) for (let i = 0; i < N; i++) {
        const a = -Math.PI / 2 + ((i + 0.5) / N) * Math.PI * 2, px = R(x + Math.cos(a) * RING), py = R(y + Math.sin(a) * RING);
        ctx.fillStyle = dark ? INK : i >= N - lit ? (blink ? BONE : GOLD) : DARK; ctx.fillRect(px - size / 2, py - size / 2, size, size);
      }
    },
    /** Round whatever draws it, its foot at (x, y): white as it is struck down, shaking as it gets up; `sink`: it has no picture of
     * its own for lying there, so it sinks where it stands. Gives back what `draw` gives. */
    around(f, now, x, y, sink, draw) {
      const fin = f.fin, calm = still(); if (!fin || f.leaving || (fin.worn == null && fin.up == null)) return draw();
      const white = !calm && FILTERS && fin.worn != null && fin.down < STUN.flash, dx = shakes(fin, now, calm), q = sink ? sunk(fin, now, calm) : { k: 0, lean: 0 };
      ctx.save(); if (white) ctx.filter = "brightness(4) saturate(0)"; if (dx) ctx.translate(dx, 0);
      let r = null;
      const L = sink ? null : lowOf(f), out = L && L.breath && !calm && fin.worn != null && fin.down >= STUN.fall && Math.floor(now / 900) % 2 ? R(y - L.breath) : null;
      if (out != null) for (const [top, tall, by] of [[out - 300, 301, 1], [out + 1, 400, 0]]) { ctx.save(); ctx.beginPath(); ctx.rect(x - 200, top, 400, tall); ctx.clip(); ctx.translate(0, by); r = draw(); ctx.restore(); } // (breathes out: its upper part a dot lower)
      else if (q.k <= 0) r = draw(); else {
        for (let top = 168; top > -24; top -= BAND) { // from its head down, each lower one over the one above
          const at = top - BAND, up = Math.max(0, at), down = R(up * DEEP * q.k), lean = R(q.lean * Math.max(0, up - 40) * 0.05);
          ctx.save(); ctx.beginPath(); ctx.rect(x - WIDE, y - top + down, WIDE * 2, top > 0 && at < 0 ? 40 : BAND + 3); ctx.clip(); ctx.translate(lean, down); const got = draw(); ctx.restore();
          if (typeof got === "number") r = R(got * (1 - DEEP * q.k));
        }
      }
      ctx.restore(); return r;
    },
  };
}
