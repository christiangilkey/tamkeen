// How the Marid is drawn while the prototype "adv_boss_ideas" is on (the fight:
// advboss-marid.js). It joins advboss-dress.js's table, with its hooks. The Marid wears
// his own finished pictures, the rods are the level's own; the rest is painted by
// code here, and is a STAND-IN for the art chat (side-session-notes boss-art-needed.md lists every one).
import { calm as wantsCalm } from "./daylight-ui.js";

const R = Math.round, clamp = (v) => Math.max(0, Math.min(1, v)), TURN = Math.PI * 2;
const INK = "#2e222f", PALE = "#ffffff", SKY = "#8fd3ff", IRON = "#7f708a", STEEL = "#c7dcd0", GOLD = "#f9c22b"; // (Resurrect 64)

/** `cut(file, i)`: one frame of a strip; `want(file)`: a picture, or null till it is in; `puff`: a soft round. */
export function dressMore({ ctx, cut, want, puff }) {
  function jag(x0, y0, x1, y1, now, wide = 2) { // a bolt between two points: a dark edge, a pale one, a white middle
    const n = 7, dx = x1 - x0, dy = y1 - y0, len = Math.hypot(dx, dy) || 1, k = wantsCalm() ? 0 : Math.floor(now / 60);
    for (const [col, w] of wide > 1 ? [[INK, wide + 4], [SKY, wide + 2], [PALE, wide]] : [[SKY, 3], [PALE, 1]]) {
      ctx.strokeStyle = col; ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(x0, y0);
      for (let q = 1; q < n; q++) { const o = (((q * 7 + k * 3) % 5) - 2) * (wide > 1 ? 4 : 1.5); ctx.lineTo(x0 + (dx * q) / n - (dy / len) * o, y0 + (dy * q) / n + (dx / len) * o); }
      ctx.lineTo(x1, y1); ctx.stroke();
    }
  }
  // ---------- the rods ----------
  function pole(x, y, lean, lit) { // the level's own iron rod, once its picture is in; else a pole with a ball
    const img = want("adventure/things/iron_rod.png");
    ctx.save(); ctx.translate(R(x), R(y)); if (lean) ctx.rotate(lean);
    if (img) ctx.drawImage(img, lit ? 16 : 0, 0, 16, 48, -8, -44, 16, 48);
    else { ctx.fillStyle = INK; ctx.fillRect(-3, -38, 6, 38); ctx.fillStyle = IRON; ctx.fillRect(-1, -37, 3, 37); ctx.fillStyle = INK; ctx.fillRect(-5, -44, 10, 9); ctx.fillStyle = STEEL; ctx.fillRect(-4, -43, 8, 7); }
    ctx.restore();
  }
  function rod(r, now, T) {
    if (r.state === "bent") { // used: bent right over, nothing round it; it creeps up again at the end
      const up = clamp(1 - (r.until - T) / 0.7);
      ctx.fillStyle = "rgba(20, 10, 38, .35)"; ctx.beginPath(); ctx.ellipse(R(r.x) + 12 * (1 - up), R(r.y), 18, 4, 0, 0, TURN); ctx.fill();
      pole(r.x, r.y, 1.25 * (1 - up), false); return;
    }
    ctx.fillStyle = "rgba(20, 10, 38, .4)"; ctx.beginPath(); ctx.ellipse(R(r.x), R(r.y), 9, 4, 0, 0, TURN); ctx.fill();
    pole(r.x, r.y, r.state === "stuck" ? 0.3 : 0, r.state === "up");
    if (r.state !== "up") return;
    // ready: it stands up straight and wears a crown of three spikes; they shoot out, gold, when his bolt is on its way to it
    const flick = wantsCalm() ? 0 : Math.floor(now / 160) % 2, y = R(r.y) - 40, long = r.called ? 15 : 8 + flick;
    for (const [col, w] of [[INK, 5], [r.called ? GOLD : PALE, 2]]) for (const a of [-2.5, -Math.PI / 2, -0.64]) { ctx.strokeStyle = col; ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(r.x + Math.cos(a) * 6, y + Math.sin(a) * 6); ctx.lineTo(r.x + Math.cos(a) * (6 + long), y + Math.sin(a) * (6 + long)); ctx.stroke(); }
  }
  return {
    storm: {
      frame(f, now) { const s = f.show; return s.storm === "out" ? cut("boss/marid/faint.png", s.t < 0.05 ? 1 : s.t < 0.1 ? 2 : s.t > 0.93 ? 2 : wantsCalm() ? 3 : 3 + (Math.floor(now / 460) % 2)) : null; },
      things(f) { return f.leaving ? [] : f.show.rods.map((r) => ({ kind: "storm_rod", x: r.x, y: r.y, r, now: f.show.now })); },
      ground(f, now, v) { // the level's own strike mark on his called lightning
        const mark = want("adventure/fx/strike_mark.png");
        for (const z of v.zones || []) if (mark && mark.width === 224 && z.move === "marid_call" && !z.landed) ctx.drawImage(mark, Math.min(3, Math.floor(z.warnT * 4)) * 56, 0, 56, 56, R(z.x) - 28, R(z.y) - 28, 56, 56);
      },
      over(f, now) {
        const s = f.show, T = s.now || 0;
        if (s.back) { const b = s.back; jag(b.x0, b.y0, f.x, f.y - 40, now, T - b.at < 0.2 ? 3 : 1); puff(f.x, f.y - 40, 20 * (1 - (T - b.at) / 0.45), PALE, 0.7); }
        if (s.storm === "out") for (let q = 0; q < 5; q++) { const t = wantsCalm() ? 0.4 : (T * 1.3 + q / 5) % 1, a = q * 1.3 + Math.floor(T * 5); if (t < 0.5) jag(f.x + Math.cos(a) * 14, f.y - 26 + Math.sin(a) * 10, f.x + Math.cos(a) * 32, f.y - 26 + Math.sin(a) * 20, now, 1); }
        if (s.snap) { const t = clamp((T - s.snap.at) / 0.6); for (let q = 0; q < 6; q++) { ctx.save(); ctx.globalAlpha = 1 - t; ctx.translate(R(s.snap.x + (q - 2.5) * 11 * t * 2), R(s.snap.y - 8 - q * 5 - 30 * Math.sin(Math.PI * t))); ctx.rotate(q + t * 5); ctx.fillStyle = INK; ctx.fillRect(-2, -5, 5, 10); ctx.fillStyle = IRON; ctx.fillRect(-1, -4, 3, 8); ctx.restore(); } }
        const hx = f.x + (f.face > 0 ? 34 : -34), hy = f.y - 62;
        if (s.pull) { const t = clamp((T - s.pull.at) / 1.1), e = t * t; for (const r of s.pull.rods) pole(r.x + (hx - r.x) * e, r.y + (hy + 24 - r.y) * e - 34 * Math.sin(Math.PI * t), t * 5, false); }
        else if (s.holds && s.storm !== "out") pole(hx, hy + 22, f.face > 0 ? 0.5 : -0.5, false);
      },
    },
    /** What stands on the ground, sorted in with the creatures: a rod. */
    thing(t, now) {
      if (t.kind === "storm_rod") { rod(t.r, now, t.now); return true; }
      return false;
    },
  };
}
