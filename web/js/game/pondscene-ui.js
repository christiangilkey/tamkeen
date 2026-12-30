// A fishing spot drawn (prototype "pond_rework"; what a spot is: pondscenes.js). fishing-ui.js asks for a scene when it
// opens a pond or changes to another, draws it under the fish and the dock each frame, and calls its weather over them.
//
// The ground (the battle terrain's tiles, as the village draws them) and everything that stands still are painted once
// into a 320 x 180 picture, again when a picture arrives; the water is then given the spot's own colour, pixel by pixel.
// Only what moves (the waterfall) or changes after dark (lit windows, the lighthouse's lamp) is drawn each frame.

import { artReady, loadImage } from "./render.js";
import { SHEETS, TERRAIN, TILE, drawCorners } from "./battlemap.js";
import { snowSpot, snowSpotMap } from "./pondsnow.js";
import { drawPiece } from "./newprops.js";
import { dressed, newLookAt, pondLook } from "./pondwater.js";
import { cleanSnow, snowOf } from "./snowmap.js";
import { snowSprite } from "./theme-ui.js";
import { SPOT_COLS, SPOT_H, SPOT_LIFT, SPOT_ROWS, SPOT_W, isWater, spotArt, spotMap, tintPixel } from "./pondscenes.js";

const SNOW_RGB = new Set([0xe6eef8, 0xcad8ec, 0xa8bedc, 0x7e94c0]); // (the snow's own blues, which are not the water's)
const WATER_TOP = 98; // (the waterline is y 104; the bank's wet edge starts a little above it)
const hash = (i, s) => { let n = (Math.imul(i, 374761393) + Math.imul(s, 668265263)) >>> 0; n = Math.imul(n ^ (n >>> 13), 1274126177) >>> 0; return ((n ^ (n >>> 16)) & 0xffff) / 65536; };

/** A scene for spot `id` (pondscenes.js SPOTS): {spot, draw, glow, weather, drop}. `gone()`: true once the pond has
 * closed or moved on (pictures still arriving are then dropped). `snow`: with the winter's snow lying on it (pondsnow.js). */
export function makeScene(id, plain, gone = () => false, snow = false) {
  const bare = snow ? snowSpot(plain) : plain, spot = newLookAt(id) ? dressed(bare, snow) : bare;
  const map = snow ? snowSpotMap(id) : spotMap(id);
  const img = {};
  const LOOK = pondLook(id, map, spot); // (prototype "fish_new_look": Adventure's new ground and water, pondwater.js; null: as it was)
  let dirty = true, ground = null, over = null; // (`over`: with the new look, what stands there apart from the ground, for the water runs between them)
  const want = new Set(spotArt(spot));
  for (const l of new Set(map.tiles)) for (const t of chainOf(l)) { want.add(SHEETS[t].edges); want.add(SHEETS[t].fill); }
  want.add(SHEETS[map.base].fill);
  if (snow) for (const f of [...want]) if (snowOf(f)) want.add(snowOf(f)); // (the snow on what stands there)
  if (LOOK) for (const f of LOOK.files) want.add(f);
  for (const q of spot.props) if (q.cap) want.add(q.cap);
  if (spot.weather && spot.weather.fog) want.add("glyph/fog_wisps.png");
  for (const file of want) loadImage(file).then((pic) => { if (pic && !gone()) { img[file] = pic; dirty = true; } });
  const moving = spot.props.filter((q) => q.anim || q.lit);
  const still = spot.props.filter((q) => !q.anim && !q.lit).sort((a, b) => a.y - b.y);

  function tile(g, l, x, y) {
    const sh = SHEETS[l.terrain];
    const full = l.mask === 15;
    const pic = sh && img[full ? sh.fill : sh.edges];
    if (!pic) return;
    if (full) g.drawImage(pic, ((l.terrain === "snow" ? cleanSnow(l.fill) : l.fill) % Math.max(1, Math.round(pic.width / TILE))) * TILE, 0, TILE, TILE, x, y, TILE, TILE);
    else g.drawImage(pic, (l.mask % 4) * TILE, Math.floor(l.mask / 4) * TILE, TILE, TILE, x, y, TILE, TILE);
  }
  /** One prop: the middle of its foot at (x, y); `frame` of a strip. */
  function prop(g, q, frame = q.frame || 0) {
    const pic = snow ? snowSprite(q.art, img[q.art], (f) => img[f]) : img[q.art];
    if (!pic) return;
    const [sx, sy, sw, sh] = q.crop ? [q.crop[0], q.crop[1], q.crop[2] - q.crop[0], q.crop[3] - q.crop[1]] : q.fw ? [q.fw * frame, 0, q.fw, pic.height] : [0, 0, pic.width, pic.height];
    const dx = q.x - Math.floor(sw / 2), dy = q.y - sh;
    if (q.shade) { drawPiece(g, pic, { shade: q.shade, under: 0 }, q.x, q.y, { flip: q.flip, cap: q.cap && img[q.cap] }); return; } // (an approved rock: newprops.js rockOf)
    if (!q.flip) { g.drawImage(pic, sx, sy, sw, sh, dx, dy, sw, sh); return; }
    g.save(); g.translate(dx + sw, dy); g.scale(-1, 1); g.drawImage(pic, sx, sy, sw, sh, 0, 0, sw, sh); g.restore();
  }
  function paint() {
    dirty = false;
    if (!ground) { ground = document.createElement("canvas"); ground.width = SPOT_W; ground.height = SPOT_H; }
    const g = ground.getContext("2d", { willReadFrequently: true });
    g.imageSmoothingEnabled = false;
    g.clearRect(0, 0, SPOT_W, SPOT_H);
    over = null;
    if (LOOK && LOOK.ground(g, img)) {
      for (let cy = 0; cy <= SPOT_ROWS; cy++) for (let cx = 0; cx <= SPOT_COLS; cx++) for (const l of LOOK.plan.kept(cx, cy)) tile(g, l, cx * TILE - TILE / 2, cy * TILE - TILE / 2 - SPOT_LIFT); // (what is built there keeps its own tiles)
      over = document.createElement("canvas"); over.width = SPOT_W; over.height = SPOT_H;
      const o = over.getContext("2d"); o.imageSmoothingEnabled = false;
      for (const q of spot.flat || []) prop(o, q);
      for (const q of still) prop(o, q);
      return;
    }
    for (let cy = 0; cy <= SPOT_ROWS; cy++) for (let cx = 0; cx <= SPOT_COLS; cx++) {
      for (const l of drawCorners(map, cx, cy)) tile(g, l, cx * TILE - TILE / 2, cy * TILE - TILE / 2 - SPOT_LIFT);
    }
    if (spot.tint) { // the water in this spot's own colour
      const data = g.getImageData(0, WATER_TOP, SPOT_W, SPOT_H - WATER_TOP), d = data.data;
      for (let k = 0; k < d.length; k += 4) {
        if (!d[k + 3] || (snow && SNOW_RGB.has((d[k] << 16) | (d[k + 1] << 8) | d[k + 2])) || !isWater(d[k], d[k + 1], d[k + 2])) continue;
        const [r, gg, b] = tintPixel(d[k], d[k + 1], d[k + 2], spot.tint);
        d[k] = r; d[k + 1] = gg; d[k + 2] = b;
      }
      g.putImageData(data, 0, WATER_TOP);
    }
    for (const q of spot.flat || []) prop(g, q);
    for (const q of still) prop(g, q);
  }

  /** The scene under the fish: its ground and still things, then what moves or is lit. `night`: after dark. `calm`:
   * "reduce motion" (the waterfall holds still). */
  function draw(ctx, now, { night = false, calm = false, rain = false } = {}) {
    if (dirty) paint();
    ctx.drawImage(ground, 0, 0);
    if (over) { LOOK.water(ctx, now, { still: calm, rain }); ctx.drawImage(over, 0, 0); }
    for (const q of moving) prop(ctx, q, q.anim ? (calm ? 0 : Math.floor(now / q.anim.ms) % q.anim.frames) : night ? 1 : 0);
  }

  /** The spot's coloured lights (crystals, the blue caps) added over the lit scene: as strong as the night is far on
   * (`k`, 0..1), always in the grotto. Scene pixels. */
  function glow(ctx, k) {
    const s = spot.dark ? 1 : k;
    if (!(s > 0) || !spot.glows) return;
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    for (const [x, y, r, a, rgb] of spot.glows) {
      const gr = ctx.createRadialGradient(x, y, 1, x, y, r);
      gr.addColorStop(0, `rgba(${rgb.join(",")},${a * s})`);
      gr.addColorStop(0.5, `rgba(${rgb.join(",")},${a * s * 0.35})`);
      gr.addColorStop(1, `rgba(${rgb.join(",")},0)`);
      ctx.fillStyle = gr;
      ctx.fillRect(x - r, y - r, r * 2, r * 2);
    }
    ctx.restore();
  }

  /** The spot's own weather over the scene (the rain itself is daylight-ui.js rainDrops, drawn by the pond): mist lying
   * on the water, The Forgetting's fog and its wisps, lightning, drips from the grotto's roof, steam where lava meets
 * water. `w`: pondscenes.js
   * spotWeather. With "reduce motion" nothing drifts, nothing flashes, nothing falls. */
  function weather(ctx, now, w, calm = false) {
    if (w.mist || w.fog) {
      const rgb = w.fog ? "170,120,200" : "220,230,240";
      for (let i = 0; i < 9; i++) {
        const span = SPOT_W + 180, wide = 70 + hash(i, 7) * 90;
        const x = ((hash(i, 5) * span + (calm ? 0 : now / (900 + i * 130))) % span) - 90, y = 92 + hash(i, 3) * 40;
        const a = (w.fog ? 0.16 : 0.2) * (0.5 + hash(i, 9));
        const gr = ctx.createRadialGradient(x, y, 1, x, y, wide / 2);
        gr.addColorStop(0, `rgba(${rgb},${a})`); gr.addColorStop(1, `rgba(${rgb},0)`);
        ctx.save(); ctx.translate(x, y); ctx.scale(1, 0.16); ctx.translate(-x, -y);
        ctx.fillStyle = gr; ctx.fillRect(x - wide / 2, y - wide / 2, wide, wide);
        ctx.restore();
      }
    }
    const wisps = w.fog && img["glyph/fog_wisps.png"];
    if (wisps) { // (the trail's wisps: three shapes of three frames, 48 x 16 each, drifting left)
      for (let i = 0; i < 6; i++) {
        const span = SPOT_W + 96;
        const x = Math.round(span - ((hash(i, 11) * span + (calm ? 0 : now / (55 + i * 9))) % span) - 48), y = Math.round(24 + hash(i, 13) * 120);
        const frame = calm ? 0 : Math.floor(now / 420 + i) % 3;
        ctx.globalAlpha = 0.75;
        ctx.drawImage(wisps, frame * 48, (i % 3) * 16, 48, 16, x, y, 48, 16);
      }
      ctx.globalAlpha = 1;
    }
    if (w.lightning && !calm) { // a bolt beyond the trees every eleven seconds or so, the sky flickering twice
      const t = now % 11000, n = Math.floor(now / 11000);
      if (t < 110 || (t > 190 && t < 260)) {
        ctx.fillStyle = "rgba(214,226,255,0.1)"; ctx.fillRect(0, 0, SPOT_W, SPOT_H);
        ctx.fillStyle = "rgba(236,242,255,0.95)";
        let x = [236, 52, 150][n % 3], y = 0;
        for (let i = 0; i < 18; i++) { ctx.fillRect(x, y, 1, 2); y += 2; x += [1, 0, -1, 1, 1, -1, 0, 1, -1][(i + n) % 9]; if (i === 9) { ctx.fillRect(x - 3, y, 3, 1); ctx.fillRect(x - 5, y + 1, 2, 2); } }
      }
    }
    if (w.steam) { // (Ember springs, the owner: "steam coming off from where the lava touches the water") a column of
      // pale puffs from each foot, rising, widening, swaying and thinning out; whole pixels. Held still with "reduce motion".
      for (const [px, py] of w.steam) for (let i = 0; i < 16; i++) {
        const up = ((hash(i + px, 41) + (calm ? 0 : now / (5200 + hash(i + px, 53) * 2600))) % 1) * 52;
        const sway = Math.round(Math.sin(up / 9 + px) * 3 + (hash(i + px, 43) - 0.5) * 8 + up * 0.12);
        const x = Math.round(px + sway), y = Math.round(py - up), wide = 3 + Math.round(up / 9 + hash(i, 47) * 3);
        ctx.fillStyle = `rgba(244,248,246,${(0.5 * Math.min(1, up / 5) * (1 - up / 56)).toFixed(3)})`;
        ctx.fillRect(x - (wide >> 1), y, wide, 2);
        ctx.fillRect(x - (wide >> 1) + 1, y - 1, Math.max(1, wide - 2), 1);
        ctx.fillRect(x - (wide >> 1) + 1, y + 2, Math.max(1, wide - 2), 1);
      }
    }
    if (w.drips && !calm) { // a drop from a stalactite's tip now and then; where it lands is the pond's to ring (drop)
      const every = 3400, t = now % every, at = w.drips[Math.floor(now / every) % w.drips.length];
      const fall = t / 520;
      if (fall < 1) { ctx.fillStyle = "#b4ecff"; ctx.fillRect(at[0], Math.round(36 + at[1] + (112 - 36 - at[1]) * fall * fall), 1, 2); }
    }
  }
  /** Where a drip lands this moment, once per drip: {x, y} or null (the pond adds its ring). */
  let lastDrip = -1;
  function drop(now, w, calm = false) {
    if (!w.drips || calm) return null;
    const every = 3400, n = Math.floor(now / every);
    if (now % every < 520 || n === lastDrip) return null;
    lastDrip = n;
    return { x: w.drips[n % w.drips.length][0], y: 113 };
  }
  /** With the new look: the water's light and the fishes' rims over the dark (`front(g)`: the dock). */
  const moon = (ctx, share, front) => { if (over) LOOK.after(ctx, share, (g) => { g.drawImage(over, 0, 0); for (const q of moving) prop(g, q, 0); return !dirty && front(g); }); };
  const files = [...want];
  /** True once every picture of the spot is in (or given up on): the pond shows the spot only then. */
  const ready = () => artReady(files);
  return { spot, draw, glow, weather, drop, ready, moon, get look() { return over ? LOOK : null; } };
}

/** A terrain and what lies under it (a deep-water tile draws its shallows too). */
function chainOf(id) {
  const out = [];
  for (let t = id; t && TERRAIN[t] && !out.includes(t); t = TERRAIN[t].under) out.push(t);
  return out.filter((t) => SHEETS[t]);
}
