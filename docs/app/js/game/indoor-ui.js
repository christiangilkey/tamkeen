// Drawing light inside buildings (prototype "indoor_lighting"; the rules: indoorlight.js). Called once everything in the
// room is drawn (the walls, the furniture, the Muffles, the creature), it lights them all alike: a light map at the
// art's own pixels (the room's own light, each fire's and candle's glow with a pool on the floor, the sun's patch under
// each window) multiplied over the room with no smoothing, so each art pixel stays one sharp block; then the air round
// each flame, a soft glow (Full), the window's beam with dust in it and sparks over a fire (when picked), the corners
// a little darker. With "reduce motion" nothing flickers, drifts or rises.

import { PLACES, STYLE, indoorAmbient, placeLights, windowLight } from "./indoorlight.js";

const canvases = {};
function canvasOf(key, w, h) {
  let c = canvases[key];
  if (!c) { c = canvases[key] = document.createElement("canvas"); c.ctx = c.getContext("2d"); }
  if (c.width !== w || c.height !== h) { c.width = w; c.height = h; }
  return c;
}
const hash = (k, n) => { const x = Math.sin(k * 127.1 + n * 311.7) * 43758.5453; return x - Math.floor(x); };

/** The sun's patch on the floor under each window (indoorlight.js windowLight), drawn on the floor before the furniture,
 * the Muffles and the creature (the owner, 2026-11-30: "the light is shown in front of the creature"): whatever stands
 * in it is drawn over it, as on a real floor. In the art's own pixels, in `ctx`'s current transform. Each pane's light
 * brightest at the foot of the wall, fading as it reaches into the room, with a soft rim. */
export function floorLight(ctx, { place, hour, share = 0, lv = "full", style = STYLE }) {
  if (lv === "off") return;
  const patches = windowLight(place, hour, share, style);
  if (!patches.length) return;
  ctx.save();
  for (const p of patches) {
    const ys = p.quad.map(([, y]) => y), near = Math.min(...ys), far = Math.max(...ys);
    const gr = ctx.createLinearGradient(0, near, 0, far + 1);
    gr.addColorStop(0, `rgba(${p.rgb}, ${Math.min(1, p.a * 1.6)})`); gr.addColorStop(1, `rgba(${p.rgb}, ${Math.min(1, p.a * 0.8)})`);
    ctx.fillStyle = gr;
    const shape = (grow) => {
      const cx = p.quad.reduce((t, [x]) => t + x, 0) / 4, cy = p.quad.reduce((t, [, y]) => t + y, 0) / 4;
      ctx.beginPath();
      p.quad.forEach(([x, y], i) => { const X = x + Math.sign(x - cx) * grow, Y = y + Math.sign(y - cy) * grow * 0.6; if (i) ctx.lineTo(X, Y); else ctx.moveTo(X, Y); });
      ctx.closePath();
    };
    for (const [grow, op, k] of [[1.5, "soft-light", 0.45], [0, "soft-light", 1], [0, "screen", 0.3]]) { ctx.globalCompositeOperation = op; ctx.globalAlpha = k; shape(grow); ctx.fill(); }
  }
  ctx.restore();
}

/** Light `ctx`'s whole canvas as the room `place` (indoorlight.js PLACES) at `hour`. `w` x `h`: the room in art pixels
 * (the canvas may be drawn bigger: each art pixel lit as one). `lv`: "full" or "simple". `extra`: more lights
 * ([x, y, r, a, groundY?, rgb], a lamp put down in Decorate). */
export function indoorLight(ctx, { place, w, h, hour, share = 0, now = 0, calm = false, lv = "full", style = STYLE, champion = false, extra = [] }) {
  const full = lv === "full";
  const amb = indoorAmbient(hour, share, PLACES[place] ? PLACES[place].open : 0.3, style);
  const lights = [...placeLights(place, { now, share, style, calm, champion }), ...extra];
  const patches = windowLight(place, hour, share, style);
  // the light map
  const c = canvasOf(`in${w}x${h}`, w, h), m = c.ctx;
  m.globalCompositeOperation = "source-over";
  m.fillStyle = `rgb(${amb.join(",")})`;
  m.fillRect(0, 0, w, h);
  const { air, pane } = PLACES[place] || {};
  if (air) {
    m.fillStyle = `rgb(${amb.map((v, i) => Math.round(Math.min(255, v * air[i]))).join(",")})`; m.fillRect(0, 0, w, h);
    if (pane) { m.fillStyle = `rgb(${amb.join(",")})`; m.beginPath(); m.arc(pane.x, pane.y, pane.r, 0, Math.PI * 2); m.fill(); }
  }
  m.globalCompositeOperation = "lighter";
  for (const [x, y, r, a, gy, rgb] of lights) {
    const s = Math.min(1, a * 1.5), R = r;
    const gr = m.createRadialGradient(x, y, 0, x, y, R);
    gr.addColorStop(0, `rgba(${rgb}, ${s})`);
    gr.addColorStop(0.45, `rgba(${rgb.map((v) => Math.round(v * 0.92))}, ${s * 0.45})`);
    gr.addColorStop(1, `rgba(${rgb.map((v) => Math.round(v * 0.8))}, 0)`);
    m.fillStyle = gr; m.fillRect(x - R, y - R, R * 2, R * 2);
    if (gy != null) { // its pool of light on the floor
      m.save(); m.translate(x, gy); m.scale(1, 0.4);
      const pr = r * 1.2, pg = m.createRadialGradient(0, 0, 0, 0, 0, pr);
      pg.addColorStop(0, `rgba(${rgb}, ${s * 0.7})`); pg.addColorStop(1, `rgba(${rgb}, 0)`);
      m.fillStyle = pg; m.fillRect(-pr, -pr, pr * 2, pr * 2);
      m.restore();
    }
  }
  m.globalCompositeOperation = "source-over";
  const W = ctx.canvas.width, H = ctx.canvas.height, px = W / w;
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.imageSmoothingEnabled = false;
  ctx.globalCompositeOperation = "multiply";
  ctx.drawImage(c, 0, 0, W, H);
  ctx.globalCompositeOperation = "overlay"; ctx.globalAlpha = 0.12; ctx.drawImage(ctx.canvas, 0, 0); ctx.globalAlpha = 1; // (richer colour)
  // the air round each flame
  ctx.globalCompositeOperation = "lighter";
  const night = Math.min(1, share);
  for (const [x, y, r, a, , rgb] of lights) {
    const R = r * px * (full ? 0.75 : 0.55), s = a * (0.25 + 0.45 * night) * (full ? 1 : 0.7);
    const g = ctx.createRadialGradient(x * px, y * px, 0, x * px, y * px, R);
    g.addColorStop(0, `rgba(255, 240, 210, ${s})`); g.addColorStop(0.2, `rgba(${rgb}, ${s * 0.55})`); g.addColorStop(1, `rgba(${rgb}, 0)`);
    ctx.fillStyle = g; ctx.fillRect(x * px - R, y * px - R, R * 2, R * 2);
  }
  // the window's beam and the dust drifting in it (decision 3, C)
  for (const p of patches) {
    if (!p.beam || !full) continue;
    const f = p.from, q = p.quad;
    ctx.globalCompositeOperation = "screen";
    const gr = ctx.createLinearGradient(0, f.y0 * px, 0, q[3][1] * px);
    gr.addColorStop(0, `rgba(${p.rgb}, ${p.a * 0.7})`); gr.addColorStop(1, `rgba(${p.rgb}, 0)`);
    ctx.fillStyle = gr;
    ctx.beginPath(); ctx.moveTo(f.x0 * px, f.y0 * px); ctx.lineTo(f.x1 * px, f.y0 * px); ctx.lineTo(q[2][0] * px, q[2][1] * px); ctx.lineTo(q[3][0] * px, q[3][1] * px); ctx.closePath(); ctx.fill();
    if (!calm) for (let i = 0; i < 9; i++) { // dust: whole art pixels, drifting slowly down the beam
      const t = ((now / 9000 + hash(i, 1)) % 1), lx = hash(i, 2);
      const yy = f.y0 + (q[3][1] - f.y0) * t, x0 = f.x0 + (q[3][0] - f.x0) * t, x1 = f.x1 + (q[2][0] - f.x1) * t;
      const xx = Math.round(x0 + (x1 - x0) * lx + Math.sin(now / 1300 + i) * 2);
      ctx.fillStyle = `rgba(255, 246, 220, ${0.35 * Math.sin(t * Math.PI) * p.a * 2})`;
      ctx.fillRect(xx * px, Math.round(yy) * px, px, px);
    }
  }
  // sparks over a fire (decision 2, C): a few embers rising and going out
  if (style.fire === "C" && full && !calm) {
    ctx.globalCompositeOperation = "lighter";
    for (const [x, y, , , gy] of lights) {
      if (gy == null) continue; // (fires only: they stand on the floor)
      for (let i = 0; i < 4; i++) {
        const t = ((now / 1600 + hash(x + i, 3)) % 1), ex = Math.round(x + (hash(x + i, 4) - 0.5) * 10 + Math.sin(now / 300 + i) * 2), ey = Math.round(y - 4 - t * 22);
        ctx.fillStyle = `rgba(255, 190, 90, ${0.9 * (1 - t)})`;
        ctx.fillRect(ex * px, ey * px, px, px);
      }
    }
  }
  // a soft glow on the brightest bits (Full): the room shrunk, its brights pulled out, grown, screened
  if (full) {
    const b = canvasOf("inBloom", 64, Math.max(1, Math.round((64 * H) / W))), bg = b.ctx;
    bg.globalCompositeOperation = "source-over"; bg.imageSmoothingEnabled = true;
    bg.drawImage(ctx.canvas, 0, 0, b.width, b.height);
    bg.globalCompositeOperation = "multiply"; bg.drawImage(b, 0, 0); bg.drawImage(b, 0, 0);
    ctx.globalCompositeOperation = "screen"; ctx.globalAlpha = 0.25 + 0.25 * night; ctx.imageSmoothingEnabled = true;
    ctx.drawImage(b, 0, 0, W, H); ctx.globalAlpha = 1;
  }
  // the corners a little darker (more so at night)
  const vk = 0.3 + 0.2 * night;
  const vg = ctx.createRadialGradient(W / 2, H * 0.55, H * 0.4, W / 2, H * 0.55, W * 0.6);
  vg.addColorStop(0, "rgb(255,255,255)");
  vg.addColorStop(1, `rgb(${[70, 50, 50].map((v) => Math.round(255 - (255 - v) * vk)).join(",")})`);
  ctx.globalCompositeOperation = "multiply"; ctx.fillStyle = vg; ctx.fillRect(0, 0, W, H);
  ctx.restore();
}
