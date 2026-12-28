// Drawing the lighting and atmosphere over an outdoor scene (prototype "hd_lighting"; the rules and the owner's picks:
// lighting.js). habitat.js calls `lightMap` where the night's flat shade used to fall (after everything standing in the
// scene, before the lights), the halos through daylight-ui.js `glows`, then `finish` over the whole view.
//
// How each effect moves when the camera pans is as in 2.5D / HD-2D games (lighting-plan.md, "How the effects move"):
// light rays stand in the world (they land on fixed spots of ground and lean out from the middle of the view, so they
// tilt as they cross it); the sun is far away (it drifts at a tenth of the ground's speed); the lens's glints lie on the
// line from the sun through the middle of the screen, mirrored, so they slide the other way; the colour fringe belongs to
// the lens (radial from the middle of the screen, a little stronger while the camera pans); leaf shadows move with the
// ground; the dust sits at two depths, the fireflies (night only, a few at a time) in the world. Haze, vignette and the soft
// top edge belong to the camera.
//
// "simple" keeps the light map, the colour, the halos, the vignette and the fireflies; "full" adds the rest. With
// "reduce motion" nothing drifts, sways or blinks (no dust or fireflies; shafts, shadows and glints hold still).

import { dayOf, fireflyShare, firefliesAt, goldenOf, gradeAt, middayOf, morningOf, rainyGrade } from "./lighting.js";

const lerp = (a, b, t) => a + (b - a) * t;
const canvases = {};
/** A scratch canvas kept between frames (made once, resized when asked). */
function canvasOf(key, w, h) {
  let c = canvases[key];
  if (!c) { c = canvases[key] = document.createElement("canvas"); c.ctx = c.getContext("2d"); }
  if (c.width !== w || c.height !== h) { c.width = w; c.height = h; }
  return c;
}
let level = "full"; // (the level this frame is drawn at: lightMap sets it, the halos read it)
// (performance, the owner, 2026-11-30: "I have a really beefy phone and I feel like I should be able to run the full
// setting". Nothing here changes the look: gradients are made once and kept while their numbers stay the same, the
// light map is put together again only when its lights, the hour or the view move, the leaf shadows come from a strip
// made once, and the sun's glow is filled only where it reaches.)
const gradients = new WeakMap(); // (a context -> its gradients, by the numbers they were made from)
/** A gradient made by `make` the first time its `key` (every number it is made from) is asked for, then kept. */
function grad(g, key, make) {
  let m = gradients.get(g);
  if (!m) gradients.set(g, (m = new Map()));
  let gr = m.get(key);
  if (!gr) { if (m.size > 120) m.clear(); gr = make(); m.set(key, gr); }
  return gr;
}

let dapple = null, dappleAll = null;
/** The leaf shadows: a 96 x 72 tile of soft cool patches, made once (a fixed seed, so it is the same every time).
 * `both`: wrapped top to bottom as well as side to side (to cover a battle seen from above without a seam). */
function dapplePattern(both = false) {
  if (both ? dappleAll : dapple) return both ? dappleAll : dapple;
  const c = document.createElement("canvas");
  c.width = 96; c.height = 72;
  const g = c.getContext("2d");
  g.fillStyle = "#fff"; g.fillRect(0, 0, 96, 72);
  let s = 7;
  const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < 26; i++) {
    const x = rnd() * 96, y = rnd() * 60, r = 6 + rnd() * 12;
    for (const dx of [-96, 0, 96]) for (const dy of both ? [-72, 0, 72] : [0]) { // (wrapped, so the tile repeats without a seam)
      const gr = g.createRadialGradient(x + dx, y + dy, 0, x + dx, y + dy, r);
      gr.addColorStop(0, "rgba(118, 132, 190, 0.8)"); gr.addColorStop(0.6, "rgba(140, 152, 200, 0.5)"); gr.addColorStop(1, "rgba(200, 205, 230, 0)");
      g.fillStyle = gr; g.fillRect(x + dx - r, y + dy - r, r * 2, r * 2);
    }
  }
  return both ? (dappleAll = c) : (dapple = c);
}
/** The leaf shadows ready to lay on a `w` x `h` light map: the tile repeated one tile wider than the map, fading out
 * by the middle, made once a size (laid at the breeze's offset, it is what the tiles and the fade drawn each time were). */
function leafStrip(w, h) {
  const pat = dapplePattern(), t = canvasOf(`leaves${w}x${h}`, w + pat.width, h), tg = t.ctx;
  if (t.made) return t;
  tg.globalCompositeOperation = "source-over";
  tg.fillStyle = "#fff"; tg.fillRect(0, 0, t.width, h);
  for (let x = 0; x < t.width; x += pat.width) tg.drawImage(pat, x, 0);
  const fade = tg.createLinearGradient(0, 0, 0, h * 0.62); // (along the top, fading out by the middle)
  fade.addColorStop(0, "rgba(255,255,255,0)"); fade.addColorStop(1, "rgba(255,255,255,1)");
  tg.fillStyle = fade; tg.fillRect(0, 0, t.width, h);
  t.made = true;
  return t;
}
/** The leaf shadows all over a battle seen from above: the tile (wrapped both ways) repeated one tile wider and taller
 * than the view, made once a size. */
function leafField(w, h) {
  const pat = dapplePattern(true), t = canvasOf(`leafall${w}x${h}`, w + pat.width, h + pat.height), tg = t.ctx;
  if (t.made) return t;
  tg.globalCompositeOperation = "source-over";
  tg.fillStyle = "#fff"; tg.fillRect(0, 0, t.width, t.height);
  for (let y = 0; y < t.height; y += pat.height) for (let x = 0; x < t.width; x += pat.width) tg.drawImage(pat, x, y);
  t.made = true;
  return t;
}

/** The scene multiplied by its light: a light map at the art's own pixels (`w` x `h`) of the time of day's colour, the
 * leaf shadows by day (full) and the warm light round each light ([x, y, r, a, groundY?] in world pixels, `a` already as
 * far up as the evening is; a light with a ground line also throws a pool of light on the ground), drawn up with no
 * smoothing so each art pixel is lit as one. Then the colour: the scene laid lightly over itself (richer colour), warm
 * soft light from the sun's side (the top left, where the art is lit from) and cool on the far side. `cam`: the view's
 * left edge in the world; `share`: daylight.js nightShare. */
export function lightMap(ctx, { w, h, cam, camY = 0, hour, lights = [], share = 0, rain = false, now = 0, calm = false, lv = "full", ambient = null, leafMode = "strip", pop = true }) {
  level = lv;
  const g0 = rain ? rainyGrade(gradeAt(hour)) : gradeAt(hour);
  const g = ambient ? { ...g0, amb: ambient } : g0; // (`ambient`: a scene's own colour in place of the hour's, a cave's darkness)
  const c = canvasOf(`map${w}x${h}`, w, h), m = c.ctx; // (one a size: the village and the pond each keep theirs)
  const amb = `rgb(${g.amb.map(Math.round).join(",")})`, dk = dayOf(g, share);
  // (`leafMode`: "strip", the leaf shadows along the top of a side view; "all", all over a battle seen from above; "none")
  const leaves = lv === "full" && dk > 0.02 && !rain && leafMode !== "none", pw = dapplePattern().width, ph = dapplePattern().height;
  const ox = leaves ? Math.round(((-cam - (calm ? 0 : now / 900)) % pw + pw) % pw) : 0;
  const oy = leaves && leafMode === "all" ? Math.round(((-camY) % ph + ph) % ph) : 0;
  // (what the map is made of: when none of it has moved since the last frame, the map drawn then is used again)
  let sig = `${amb}|${leaves ? `${leafMode},${ox},${oy},${Math.min(1, dk * 1.1)}` : "-"}|${lights.length ? `${cam},${camY}` : 0}`;
  for (const l of lights) sig += `|${l}`;
  if (c.sig !== sig) { c.sig = sig; drawMap(m, w, h, cam, camY, amb, leaves && leafMode, ox, oy, dk, lights); }
  const W = ctx.canvas.width, H = ctx.canvas.height;
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.imageSmoothingEnabled = false;
  ctx.globalCompositeOperation = "multiply";
  ctx.drawImage(c, 0, 0, W, H);
  // (`pop`: false in a battle, drawn at the screen's own pixels there: a whole pass saved)
  if (pop && g.pop > 0.01) { ctx.globalCompositeOperation = "overlay"; ctx.globalAlpha = g.pop; ctx.drawImage(ctx.canvas, 0, 0); ctx.globalAlpha = 1; }
  ctx.globalCompositeOperation = "soft-light";
  const sy = lerp(H * 0.6, -H * 0.3, g.sun);
  for (const [[r, gg, b, a], warm] of [[g.wash, true], [g.cool, false]]) {
    if (!(a > 0.005)) continue;
    ctx.fillStyle = grad(ctx, `${warm ? "wash" : "cool"},${W},${H},${sy},${r},${gg},${b},${a}`, () => {
      const gr = warm ? ctx.createLinearGradient(0, sy, W * 0.9, H * 1.1) : ctx.createLinearGradient(W, H, W * 0.1, sy);
      gr.addColorStop(0, `rgba(${r}, ${gg}, ${b}, ${a})`);
      gr.addColorStop(1, `rgba(${r}, ${gg}, ${b}, 0)`);
      return gr;
    });
    ctx.fillRect(0, 0, W, H);
  }
  ctx.restore();
}
/** The light map itself (lightMap): the hour's colour, the leaf shadows, the light round each light. */
function drawMap(m, w, h, cam, camY, amb, leaves, ox, oy, dk, lights) {
  m.globalCompositeOperation = "source-over";
  m.fillStyle = amb;
  m.fillRect(0, 0, w, h);
  if (leaves) { // leaf shadows, as if from trees just out of view (on the ground: they move with it, and a breeze)
    m.globalCompositeOperation = "multiply";
    m.globalAlpha = Math.min(1, dk * (leaves === "all" ? 0.7 : 1.1)); // (lighter all over a battle than along the top of a view)
    if (leaves === "all") m.drawImage(leafField(w, h), ox - dapplePattern().width, oy - dapplePattern().height);
    else m.drawImage(leafStrip(w, h), ox - dapplePattern().width, 0);
    m.globalAlpha = 1;
  }
  if (lights.length) {
    m.globalCompositeOperation = "lighter";
    for (const [x0, y, r, a, gy, rgb] of lights) { // (`rgb`: the light's own colour, a waystone's blue, a crystal's pink; none: warm)
      const x = x0 - cam, yv = y - camY; // (in the view)
      if (x < -r * 3 || x > w + r * 3 || yv < -r * 3 || yv > h + r * 3) continue;
      const R = r * (gy != null ? 1.15 : 0.9), s = Math.min(1, a * 1.5);
      const [c0, c1, c2] = rgb ? [rgb, rgb.map((v) => Math.round(v * 0.94)), rgb.map((v) => Math.round(v * 0.8))] : [[255, 214, 150], [240, 160, 110], [200, 120, 90]];
      const gr = m.createRadialGradient(x, yv, 0, x, yv, R);
      gr.addColorStop(0, `rgba(${c0}, ${s})`);
      gr.addColorStop(0.5, `rgba(${c1}, ${s * 0.45})`);
      gr.addColorStop(1, `rgba(${c2}, 0)`);
      m.fillStyle = gr;
      m.fillRect(x - R, yv - R, R * 2, R * 2);
      if (gy != null) pool(m, x, gy - camY, r * 1.4, s * 0.8, rgb);
    }
  }
  m.globalCompositeOperation = "source-over";
}
/** A flat ellipse of light on the ground under a lamp or in front of a lit window. */
function pool(m, x, y, r, s, rgb = null) {
  m.save();
  m.translate(x, y);
  m.scale(1, 0.42);
  const gr = m.createRadialGradient(0, 0, 0, 0, 0, r);
  gr.addColorStop(0, `rgba(${rgb || [255, 200, 130]}, ${s})`);
  gr.addColorStop(1, `rgba(${rgb ? rgb.map((v) => Math.round(v * 0.85)) : [255, 170, 110]}, 0)`);
  m.fillStyle = gr;
  m.fillRect(-r, -r, r * 2, r * 2);
  m.restore();
}

/** The air round each light (its bloom): a soft halo over the lit scene, in place of daylight-ui.js's plain glow.
 * `k`: how far up the lights are (0..1); `rgb`: the light's colour. */
export function halos(ctx, lights, k, col = [255, 210, 130]) {
  if (!(k > 0)) return;
  const full = level === "full";
  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  for (const [x, y, r, a, , own] of lights) {
    const R = r * (full ? 1.4 : 1), s = a * k * (full ? 0.85 : 0.6), rgb = own || col; // (a light's own colour first)
    ctx.fillStyle = grad(ctx, `halo,${x},${y},${R},${s},${rgb}`, () => {
      const g = ctx.createRadialGradient(x, y, 0, x, y, R);
      g.addColorStop(0, `rgba(255, 246, 220, ${s})`);
      g.addColorStop(0.18, `rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, ${s * 0.6})`);
      g.addColorStop(1, `rgba(${rgb[0]}, ${Math.max(0, rgb[1] - 50)}, ${Math.max(0, rgb[2] - 60)}, 0)`);
      return g;
    });
    ctx.fillRect(x - R, y - R, R * 2, R * 2);
  }
  ctx.restore();
}

const motion = { cam: null, t: 0, mot: 0 }; // (how fast the camera pans: the fringe swells a little while it does)
/** The finish over the whole view, in screen pixels: the bright-pass glow, the haze and the light shafts, the soft top
 * edge, the lens's fringe and the sun's glints (by day), the vignette, then dust by day and fireflies at night (whole art
 * pixels). `cam`: the view's left edge in the world; `share`: daylight.js nightShare. */
export function finish(ctx, { hour, share = 0, cam = 0, camY = 0, now = 0, calm = false, rain = false, lv = "full", particles = true, px: pxIn = null, lens = true, worldH = null, glow = true, haze = 1 }) {
  // (px: screen pixels per art pixel, the village's 320 art pixels across unless given; VW and AH: the view in art pixels;
  // `lens`: false leaves out the fringe and the soft top edge, which could blur a creature at the edge of a battle;
  // `worldH`: a world taller than the view, as a battle's arena: the fireflies spread over all of it, `camY` its top)
  const C = ctx.canvas, W = C.width, H = C.height, px = pxIn || W / 320, VW = W / px, AH = H / px;
  const full = lv === "full";
  const g = gradeAt(hour), golden = goldenOf(hour), morning = morningOf(hour), dk = dayOf(g, share);
  const dtm = Math.max(1, now - (motion.t || now - 16));
  const v = motion.cam == null ? 0 : (Math.abs(cam - motion.cam) / dtm) * 1000;
  if (now !== motion.t) motion.mot += (Math.min(1, v / 110) - motion.mot) * Math.min(1, dtm / 250);
  motion.cam = cam; motion.t = now;
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  // The glow: the scene shrunk (a blur for free), its brights pulled out by multiplying it by itself, grown, screened.
  const bloomK = full && glow ? share * 0.55 + golden * 0.25 : 0; // (`glow`: false in a battle, as `pop`)
  if (bloomK > 0.02) {
    const b = canvasOf("bloom", 64, Math.round((64 * H) / W)), bg = b.ctx;
    bg.globalCompositeOperation = "source-over";
    bg.imageSmoothingEnabled = true;
    bg.drawImage(C, 0, 0, b.width, b.height);
    bg.globalCompositeOperation = "multiply";
    bg.drawImage(b, 0, 0); bg.drawImage(b, 0, 0);
    ctx.globalCompositeOperation = "screen";
    ctx.globalAlpha = Math.min(1, bloomK);
    ctx.imageSmoothingEnabled = true;
    ctx.drawImage(b, 0, 0, W, H);
    ctx.globalAlpha = 1;
  }
  // The haze: the far (top) part a touch paler and bluer by day, as distance does.
  if (full && dk > 0.02) {
    ctx.fillStyle = grad(ctx, `haze,${H},${dk},${haze}`, () => {
      const gr = ctx.createLinearGradient(0, 0, 0, H * 0.45);
      gr.addColorStop(0, `rgba(205, 225, 255, ${0.2 * dk * haze})`); gr.addColorStop(1, "rgba(205, 225, 255, 0)");
      return gr;
    });
    ctx.globalCompositeOperation = "screen"; ctx.fillRect(0, 0, W, H * 0.45);
  }
  // The light shafts, morning, midday and late afternoon: columns of light standing in the world.
  const mid = middayOf(g, share);
  const shaftK = full && !rain ? Math.max(golden, morning * 0.8, mid) : 0;
  if (shaftK > 0.02) {
    ctx.globalCompositeOperation = "screen";
    const sway = calm ? 0 : Math.sin(now / 4200) * 2;
    const col = mid > Math.max(golden, morning) ? [255, 248, 222] : golden >= morning ? [255, 200, 120] : [255, 214, 180];
    const lean = AH * lerp(0.55, 0.26, Math.max(0, Math.min(1, (g.sun - 0.35) / 0.65))); // (art px: a low sun, a long lean)
    const span = 130, hash = (k, n) => { const x = Math.sin(k * 127.1 + n * 311.7) * 43758.5453; return x - Math.floor(x); };
    for (let k = Math.floor((cam - 80) / span) - 1; k <= Math.floor((cam + VW + lean) / span) + 1; k++) {
      const wid = 10 + hash(k, 1) * 24, a = 0.12 + hash(k, 2) * 0.12, gx = k * span + hash(k, 3) * 70;
      const bx = gx - cam + sway;                 // where it meets the ground, on the screen (art px)
      const tx = bx - lean + (bx - VW / 2) * 0.14;   // its top: toward the sun, and out from the middle of the view
      const al = a * shaftK * (calm ? 1 : 0.75 + 0.25 * Math.sin(now / 2300 + k * 1.7));
      const gr = ctx.createLinearGradient(tx * px, 0, bx * px, H);
      gr.addColorStop(0, `rgba(${col}, ${al})`); gr.addColorStop(0.75, `rgba(${col}, ${al * 0.35})`); gr.addColorStop(1, `rgba(${col}, 0)`);
      ctx.fillStyle = gr;
      ctx.beginPath();
      ctx.moveTo(tx * px, 0); ctx.lineTo((tx + wid) * px, 0); ctx.lineTo((bx + wid * 1.1) * px, H); ctx.lineTo((bx - wid * 0.1) * px, H);
      ctx.closePath(); ctx.fill();
    }
  }
  // Depth: the top fifth softly out of focus (the scene shrunk and grown, faded in from the top).
  if (full && lens) {
    const bh = Math.round(H * 0.2);
    const s = canvasOf("topS", Math.round(W / 4), Math.round(bh / 4)), sg = s.ctx;
    sg.globalCompositeOperation = "source-over";
    sg.imageSmoothingEnabled = true;
    sg.drawImage(C, 0, 0, W, bh, 0, 0, s.width, s.height);
    const t = canvasOf("topT", W, bh), tg = t.ctx;
    tg.globalCompositeOperation = "copy"; // (in place of what was there: no clearing first)
    tg.imageSmoothingEnabled = true;
    tg.drawImage(s, 0, 0, W, bh);
    tg.globalCompositeOperation = "destination-in";
    tg.fillStyle = grad(tg, `top,${bh}`, () => {
      const gr = tg.createLinearGradient(0, 0, 0, bh);
      gr.addColorStop(0, "rgba(0,0,0,0.85)"); gr.addColorStop(1, "rgba(0,0,0,0)");
      return gr;
    });
    tg.fillRect(0, 0, W, bh);
    ctx.globalCompositeOperation = "source-over";
    ctx.drawImage(t, 0, 0);
  }
  if (full && dk > 0.02) {
    // The lens's fringe: red drawn a hair larger and blue-green a hair smaller, both about the middle of the screen, so it
    // is nothing in the middle and grows toward the edges. Only the two side strips are worked on: within 0.6 of the
    // height from the middle there is nothing to see.
    const fR = 1 + (1.3 + 1.4 * motion.mot) / (W / 2), fB = 2 - fR;
    const bw = Math.ceil(W / 2 - H * 0.6) + 4, cx = W / 2, cy = H / 2;
    const r = canvasOf("fringeB", bw, H), rg = r.ctx, o = canvasOf("fringe", bw, H), og = o.ctx;
    for (const x0 of lens ? [0, W - bw] : []) {
      const from = (f) => [cx + (x0 - cx) / f, cy - cy / f, bw / f, H / f, 0, 0, bw, H]; // (the strip, scaled f about the middle)
      og.globalCompositeOperation = "copy"; og.imageSmoothingEnabled = false;
      og.drawImage(C, ...from(fR)); og.globalCompositeOperation = "multiply"; og.fillStyle = "#f00"; og.fillRect(0, 0, bw, H);
      rg.globalCompositeOperation = "copy"; rg.imageSmoothingEnabled = false;
      rg.drawImage(C, ...from(fB)); rg.globalCompositeOperation = "multiply"; rg.fillStyle = "#0ff"; rg.fillRect(0, 0, bw, H);
      og.globalCompositeOperation = "lighter"; og.drawImage(r, 0, 0);
      og.globalCompositeOperation = "destination-in";
      og.fillStyle = grad(og, `fringe,${x0},${W},${H},${dk}`, () => {
        const mk = og.createRadialGradient(cx - x0, cy, H * 0.6, cx - x0, cy, W * 0.6);
        mk.addColorStop(0, "rgba(0,0,0,0)"); mk.addColorStop(1, `rgba(0,0,0,${0.75 * dk})`);
        return mk;
      });
      og.fillRect(0, 0, bw, H);
      ctx.globalCompositeOperation = "source-over"; ctx.drawImage(o, x0, 0);
    }
    // The sun's glow and the lens's glints. The sun is far away above the top left: it drifts at a tenth of the ground's
    // speed and fades as it slides off the screen. The glints lie on the line from it through the middle, mirrored.
    const sx = (16 - cam * 0.1) * px, sy = -H * 0.12;
    const vis = Math.max(0, Math.min(1, (sx + W * 0.16) / (W * 0.18))) * dk;
    if (vis > 0.01) {
      ctx.globalCompositeOperation = "screen";
      const SR = H * 0.8;
      ctx.fillStyle = grad(ctx, `sun,${sx},${sy},${SR},${vis}`, () => {
        const sun = ctx.createRadialGradient(sx, sy, 0, sx, sy, SR);
        sun.addColorStop(0, `rgba(255, 244, 210, ${0.32 * vis})`); sun.addColorStop(1, "rgba(255, 244, 210, 0)");
        return sun;
      });
      const x1 = Math.max(0, Math.floor(sx - SR)), x2 = Math.min(W, Math.ceil(sx + SR)); // (only where it reaches)
      if (x2 > x1) ctx.fillRect(x1, 0, x2 - x1, Math.min(H, Math.ceil(sy + SR)));
      for (const [k, rr, col] of [[0.5, 5, [255, 230, 170]], [-0.22, 8, [255, 170, 210]], [-0.42, 4, [170, 255, 200]], [-0.78, 15, [150, 200, 255]], [-1.05, 6, [255, 220, 150]]]) {
        const x = cx + (sx - cx) * k, y = cy + (sy - cy) * k, R = rr * px;
        ctx.fillStyle = grad(ctx, `ghost,${x},${y},${R},${col},${vis}`, () => {
          const gh = ctx.createRadialGradient(x, y, 0, x, y, R);
          gh.addColorStop(0, `rgba(${col}, ${0.05 * vis})`); gh.addColorStop(0.8, `rgba(${col}, ${0.14 * vis})`); gh.addColorStop(1, `rgba(${col}, 0)`);
          return gh;
        });
        ctx.fillRect(x - R, y - R, R * 2, R * 2);
      }
    }
  }
  // The vignette: the corners a little darker (warmer by day, bluer at night). White inside the circle of `vin` round
  // the middle, the edge colour by `vout`: on the short and the long side of the view, so it is the same turned on its
  // side. (It was H * 0.45 and W * 0.62, which on a tall screen, a phone held upright, made the inner circle the larger:
  // the gradient then ran the other way, dark in the middle and clear at the corners. A wide view is as before.)
  const vin = Math.min(W, H) * 0.45, vout = Math.max(W, H) * 0.62;
  const vk = 0.22 + share * 0.2;
  const edge = (share > 0.5 ? [40, 40, 90] : [90, 60, 50]).map((c) => Math.round(255 - (255 - c) * vk)).join(",");
  ctx.globalCompositeOperation = "multiply";
  ctx.fillStyle = grad(ctx, `vignette,${W},${H},${edge}`, () => {
    const vg = ctx.createRadialGradient(W / 2, H * 0.55, vin, W / 2, H * 0.55, vout);
    vg.addColorStop(0, "rgb(255,255,255)");
    vg.addColorStop(1, `rgb(${edge})`);
    return vg;
  });
  // (filled round the gradient's inner circle only: inside it the gradient is white, and multiplying by white changes
  // nothing, so half the screen's pixels were worked on for nothing every frame; the hole is 2 px smaller than the
  // circle, so its soft edge falls where the gradient is still white too)
  const vr = vin - 2;
  ctx.beginPath(); ctx.rect(0, 0, W, H);
  if (vr > 0) { ctx.moveTo(W / 2 + vr, H * 0.55); ctx.arc(W / 2, H * 0.55, vr, 0, Math.PI * 2); }
  ctx.fill("evenodd");
  // Dust by day (full) and fireflies at night: whole art pixels on the scene's grid; none with reduce motion, in the rain,
  // or where the scene asks for none (`particles: false`, a cave).
  const t = now / 1000, still = calm || rain || !particles;
  // the dust: a few faint, slow specks drifting in the light, at two depths; no glow and no blinking (nothing like a firefly)
  const dust = still || !full ? 0 : Math.round(10 * (1 - Math.min(1, share * 2)));
  for (let i = 0; i < dust; i++) {
    const sx0 = (i * 97.3) % 1, sy0 = (i * 57.9) % 1;
    const span = VW + 40;
    let x = sx0 * span + Math.sin(t * 0.3 + i) * 14 + t * 4 - cam * (i % 2 ? 1.2 : 0.9);
    x = Math.round((((x % span) + span) % span) - 20);
    const y = Math.round(14 + sy0 * (AH - 28) + Math.sin(t * 0.25 + i * 1.7) * 5);
    ctx.globalCompositeOperation = "screen";
    ctx.fillStyle = `rgba(255, 240, 214, ${(0.12 + 0.12 * Math.sin(t * 0.4 + i * 2.1)) * (0.6 + golden * 0.5 + morning * 0.3)})`;
    ctx.fillRect(x * px, y * px, px, px);
  }
  // the fireflies: only at night, a few at a time, each in its own stretch of the world (lighting.js firefliesAt)
  const ff = still ? 0 : fireflyShare(share);
  if (ff > 0.01) {
    ctx.globalCompositeOperation = "lighter";
    for (const f of firefliesAt(now, cam, VW, worldH || AH)) {
      if (worldH && (f.y < camY - 8 || f.y > camY + AH + 8)) continue; // (an arena: only those in the view)
      const a = f.a * ff, X = Math.round(f.x - cam) * px, Y = Math.round(f.y - (worldH ? camY : 0)) * px, c = X + px / 2, cy = Y + px / 2;
      const gr = ctx.createRadialGradient(c, cy, 0, c, cy, px * 5);
      gr.addColorStop(0, `rgba(210, 255, 130, ${0.3 * a})`); gr.addColorStop(1, "rgba(210, 255, 130, 0)");
      ctx.fillStyle = gr; ctx.fillRect(c - px * 5, cy - px * 5, px * 10, px * 10);
      ctx.fillStyle = `rgba(235, 255, 170, ${Math.min(1, 0.9 * a)})`;
      ctx.fillRect(X, Y, px, px);
    }
  }
  ctx.restore();
}
