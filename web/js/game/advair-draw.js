// Adventure mode: each area's air (advareas.js AREAS[id].air): the spray, gull shadows and lamp glow on the shore,
// embers over Ember springs, rain on Stormwatch tarn, wisps in Mistmere, dust in the mines, snow on the Lost Steps.
// The areas team's file. Only the drawing: nothing here touches the battle. Willow falls draws its own (adventure-draw).
//   const air = airDrawer({ ctx, want, map })   once per battle screen; `map` the dressed arena (map.area its area)
//   air.draw(now, calm)                         over the props and creatures, before the light; `calm`: reduce motion
//                                               (everything still, nothing flashes)
// Nothing is kept from frame to frame: each mote's place comes from its number and the time, so nothing piles up.
// Art (game/adventure-areas-art-brief.md, "Air"): adventure/fx/<id>.png; until a picture exists, a plain shape in the
// game's palette in the same place.
import { AREAS, openSea } from "./advareas.js";
import { airOn } from "./advlight.js";
import { onStairs } from "./advstairs.js";

const TILE = 16;
const C = { ink: "#2e222f", gold: "#f9c22b", orange: "#fb6b1d", amber: "#e6904e", pale: "#c7dcd0", grey: "#9babb2", stone: "#625565",
  sky: "#8fd3ff", foam: "#ffffff", violet: "#a884f3", teal: "#30e1b9", tealPale: "#8ff8e2" };
const rgba = (hex, a) => `rgba(${parseInt(hex.slice(1, 3), 16)}, ${parseInt(hex.slice(3, 5), 16)}, ${parseInt(hex.slice(5, 7), 16)}, ${a})`;
/** A steady number in [0, 1) for mote `i` (the same every frame). */
const hash = (i) => { const s = Math.sin(i * 12.9898 + 78.233) * 43758.5453; return s - Math.floor(s); };
export const FAR_GLOW = { s: 2.6, a: 0.16, r: 70 }; // (the far storm: how long, how bright at most, how wide in px)
const FRAME = 120; // ms a frame, as the other fx strips
/** How fast a gull's shadow glides north up the screen, px a second (about 8 s across a phone's view). */
export const GULL_SPEED = 65;

/** Where each kind of air gathers on this map: lamps, crystals, jars, hot ground, the water's edge, wall tops. */
function anchors(map) {
  const out = { lamps: [], crystals: [], jars: [], hot: [], edge: [], walls: [], steam: [] };
  const { cols, rows } = map;
  const tiles = map.advTiles || map.tiles || [];
  for (const p of map.props || []) {
    const x = (p.x + (p.w || 1) / 2) * TILE, y = (p.y + 1) * TILE;
    if (p.id === "hook_lantern") out.lamps.push({ x: x + (p.flip ? -4 : 4), y: y - 19 }); // (its own picture: the lantern hangs low, to one side)
    else if (p.id === "lamp_post" || p.adv === "hook_lantern") out.lamps.push({ x, y: y - 40 });
    else if (/crystal/.test(p.id) || p.adv === "singing_crystal" || p.adv === "geode" || p.adv === "glow_thread") out.crystals.push({ x, y: y - 20 });
    else if (p.adv === "word_jar" || p.adv === "jar_stack") out.jars.push({ x, y: y - 24 });
  }
  const water = (id) => /deep_water|shallows|rock_pool|tarn_shallows|black_water/.test(id || "");
  const sea = openSea(tiles, cols, rows, (g) => g === "deep_water" || g === "shallows"); // (spray on the open sea's shore only)
  for (let i = 0; i < tiles.length; i++) {
    const id = tiles[i], x = (i % cols) * TILE + TILE / 2, y = Math.floor(i / cols) * TILE + TILE / 2;
    if (/lava|coals/.test(id) || id === "cooled_crust") out.hot.push({ x, y });
    if (id === "mineral_pool") out.steam.push({ x, y });
    if (sea[i]) { // (spray where the open sea meets land: never round an inland pool)
      const ny = Math.floor(i / cols), nx = i % cols;
      const land = [[0, -1], [0, 1], [-1, 0], [1, 0]].some(([dx, dy]) => {
        const xx = nx + dx, yy = ny + dy;
        return xx >= 0 && yy >= 0 && xx < cols && yy < rows && !water(tiles[yy * cols + xx]);
      });
      if (land) out.edge.push({ x, y });
    }
    if (/fort_wall|wall/.test(map.tiles[i] || "") && i + cols < tiles.length && !/wall/.test(map.tiles[i + cols] || "")) out.walls.push({ x, y: y + 2 });
  }
  // (a few of each, spread out: picked by number, the same every frame)
  const thin = (list, n) => (list.length <= n ? list : Array.from({ length: n }, (_, k) => list[Math.floor(hash(k + list.length) * list.length)]));
  out.edge = thin(out.edge, 24); out.hot = thin(out.hot, 30); out.walls = thin(out.walls, 14); out.steam = thin(out.steam, 8);
  return out;
}

/** The drawing helpers for one battle screen: `ctx` its canvas (in world pixels), `want(file)` its picture loader. */
export function airDrawer({ ctx, want, map, look = null }) {
  const area = map && AREAS[map.area];
  const all = area && !area.built ? area.air || [] : []; // (Willow falls: adventure-draw's own)
  const air = look ? all.filter((id) => airOn(map.area, id, look)) : all; // (prototype adv_light: the air that is weather, only in a look with that weather)
  const fx = (n) => want(`adventure/fx/${n}.png`);
  const ART = { spray: "spray", gull_shadow: "gull_shadow", lamp_glow: "lamp_glow", lantern_swing: "lamp_glow", embers: "embers",
    heat_shimmer: "heat_shimmer", steam_column: "steam_column", mist: "mist", drips: "drips", crystal_glint: "crystal_glint",
    wisps: "wisps", slow_wisps: "wisps", dust: "dust", dust_motes: "dust", flags: "flag_flutter", ash: "ash", jar_dust: "jar_dust" };
  for (const id of air) if (ART[id]) fx(ART[id]);
  if (air.includes("floating_letters")) want("adventure/letters.png");
  const at = map ? anchors(map) : null;

  /** The part of the world on screen, from the canvas's own transform. */
  const view = () => {
    const t = ctx.getTransform ? ctx.getTransform() : { a: 1, d: 1, e: 0, f: 0 };
    const w = ((ctx.canvas && ctx.canvas.width) || 480) / (t.a || 1), h = ((ctx.canvas && ctx.canvas.height) || 300) / (t.d || 1);
    return { x: -t.e / (t.a || 1), y: -t.f / (t.d || 1), w, h };
  };
  const onScreen = (v, p, pad = 32) => p.x > v.x - pad && p.x < v.x + v.w + pad && p.y > v.y - pad && p.y < v.y + v.h + pad;
  /** Frame `i` of a strip of square-ish cells `w` wide. */
  const cell = (img, i, w, h, x, y, alpha = 1) => {
    const n = Math.max(1, Math.round(img.width / w));
    if (alpha < 1) ctx.globalAlpha = alpha;
    ctx.drawImage(img, (i % n) * w, 0, w, h, Math.round(x), Math.round(y), w, h);
    if (alpha < 1) ctx.globalAlpha = 1;
  };
  /** A mote drifting through the view: wraps round its edges; `vx`, `vy` px a second. */
  const drift = (v, i, t, vx, vy, sway = 0) => {
    const px = hash(i) * (v.w + 32), py = hash(i + 97) * (v.h + 32);
    let x = (px + vx * t + Math.sin(t * 0.9 + i) * sway) % (v.w + 32), y = (py + vy * t) % (v.h + 32);
    if (x < 0) x += v.w + 32;
    if (y < 0) y += v.h + 32;
    return { x: v.x - 16 + x, y: v.y - 16 + y };
  };
  const dot = (x, y, col, a, s = 1) => { ctx.fillStyle = rgba(col, a); ctx.fillRect(Math.round(x), Math.round(y), s, s); };
  const glow = (x, y, r, col, a) => {
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, rgba(col, a)); g.addColorStop(1, rgba(col, 0));
    ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2);
  };

  const DRAW = {
    spray(v, t, f) {
      const img = fx("spray");
      at.edge.forEach((p, i) => {
        if (!onScreen(v, p)) return;
        if (img) cell(img, f + i, 32, 32, p.x - 16, p.y - 22, 0.8);
        else for (let k = 0; k < 3; k++) dot(p.x - 4 + k * 4, p.y - 6 - ((t * 20 + i * 7 + k * 5) % 10), C.foam, 0.6);
      });
    },
    gull_shadow(v, t) { // gulls' shadows flying north: each glides up the screen from below the view to above it at
      // GULL_SPEED (the owner 2026-12-12: "visibly fly forward"), with a slight sway, wings tilting into it; then a
      // while with none before the next comes in from the bottom. Three, out of step. (calm: t = 0, all still)
      const img = fx("gull_shadow");
      const span = v.h + 60, fly = span / GULL_SPEED;
      for (let i = 0; i < 3; i++) {
        const every = fly + 4 + i * 3.1; // (each gull's round: its flight, then a gap)
        const u = t + i * 5.3, c = Math.floor(u / every), s = u - c * every;
        if (s > fly) continue;
        const sway = Math.sin(s * 1.1 + i) * 8;
        const x = v.x + v.w * (0.15 + 0.7 * hash(c * 7 + i * 31 + 3)) + sway, y = v.y + v.h + 30 - s * GULL_SPEED;
        ctx.save();
        ctx.translate(Math.round(x), Math.round(y));
        ctx.rotate(Math.cos(s * 1.1 + i) * 0.12); // (banking with the sway)
        if (img) cell(img, 0, 32, 16, -16, -8, 0.3);
        else { ctx.fillStyle = rgba(C.ink, 0.3); ctx.beginPath(); ctx.ellipse(0, 0, 10, 3, 0, 0, Math.PI * 2); ctx.fill(); }
        ctx.restore();
      }
    },
    lamp_glow(v, t, f) {
      const img = fx("lamp_glow");
      at.lamps.forEach((p, i) => {
        if (!onScreen(v, p)) return;
        if (img) cell(img, Math.floor(f / 2) + i, 32, 32, p.x - 16, p.y - 16, 0.9);
        else glow(p.x, p.y, 14 + Math.sin(t * 3 + i) * 1.5, C.gold, 0.35);
      });
    },
    embers(v, t, f) { this._rise(v, t, f, "embers", [C.gold, C.orange], -14, at.hot); },
    ash(v, t, f) { this._rise(v, t, f, "ash", [C.grey, C.stone], 9, null); },
    _rise(v, t, f, art, cols, vy, from) {
      const img = fx(art);
      for (let i = 0; i < 18; i++) {
        let p;
        if (from && from.length) { // (from the hot ground, rising and fading)
          const o = from[i % from.length], k = ((t * 0.4 + hash(i)) % 1);
          p = { x: o.x + Math.sin(t + i) * 4, y: o.y + vy * k * 4 };
          if (!onScreen(v, p, 0)) continue;
        } else p = drift(v, i, t, 6, vy, 6);
        if (img) cell(img, f + i, 4, 4, p.x - 2, p.y - 2);
        else dot(p.x, p.y, cols[i % 2], 0.85, 1);
      }
    },
    heat_shimmer(v, t, f) {
      const img = fx("heat_shimmer");
      at.hot.forEach((p, i) => {
        if (i % 3 || !onScreen(v, p)) return; // (over every third hot tile: enough to read as heat)
        if (img) cell(img, f + i, 32, 32, p.x - 16, p.y - 24, 0.35);
        else { ctx.strokeStyle = rgba(C.pale, 0.12); ctx.beginPath(); for (let k = 0; k < 3; k++) { const y = p.y - 6 - k * 5; ctx.moveTo(p.x - 6, y + Math.sin(t * 4 + k) * 1.5); ctx.lineTo(p.x + 6, y - Math.sin(t * 4 + k) * 1.5); } ctx.stroke(); }
      });
    },
    steam_column(v, t, f) {
      const img = fx("steam_column");
      at.steam.forEach((p, i) => {
        if (!onScreen(v, p)) return;
        if (img) cell(img, f + i, 16, 48, p.x - 8, p.y - 44, 0.5);
        else for (let k = 0; k < 4; k++) glow(p.x + Math.sin(t + k) * 2, p.y - 6 - ((t * 10 + k * 9) % 36), 5 + k, C.pale, 0.18);
      });
    },
    slanting_rain(v, t, f, calm) {
      ctx.strokeStyle = rgba(C.sky, 0.35); ctx.lineWidth = 1; ctx.beginPath();
      for (let i = 0; i < (calm ? 20 : 46); i++) { const p = drift(v, i, t, -60, 260); ctx.moveTo(Math.round(p.x), Math.round(p.y)); ctx.lineTo(Math.round(p.x - 3), Math.round(p.y + 9)); }
      ctx.stroke();
    },
    mist(v, t) {
      const img = fx("mist");
      for (let i = 0; i < 4; i++) {
        const p = drift(v, i + 40, t, 5, 0);
        if (img) cell(img, 0, 64, 32, p.x - 32, p.y - 16, 0.35);
        else glow(p.x, p.y, 28, C.grey, 0.16);
      }
    },
    flash(v, t, f, calm) { // the far storm: every 11 s or so a cloud past the picture's top edge glows, once, slowly up and down (the owner: never a flash of the whole picture; none with reduce motion)
      const k = (t % 11.3) / FAR_GLOW.s, a = calm || k >= 1 ? 0 : FAR_GLOW.a * Math.sin(Math.PI * k) ** 2;
      if (a > 0.005) glow(v.x + (0.2 + 0.6 * hash(Math.floor(t / 11.3) + 500)) * v.w, v.y, Math.min(FAR_GLOW.r, v.h * 0.3), C.foam, a);
    },
    drips(v, t, f) {
      const img = fx("drips");
      for (let i = 0; i < 8; i++) {
        const p = { x: v.x + hash(i + 300) * v.w, y: v.y + hash(i + 400) * v.h };
        if (map.flights && onStairs(map.flights, p.x, p.y)) continue; // (prototype walk_stairs: under their own roof)
        const k = ((t / 1.6 + hash(i)) % 1);
        if (img) cell(img, Math.floor(k * 4), 8, 16, p.x - 4, p.y - 12);
        else dot(p.x, p.y - 12 + k * 12, C.sky, 0.7, k > 0.85 ? 2 : 1);
      }
    },
    crystal_glint(v, t, f) {
      const img = fx("crystal_glint");
      at.crystals.forEach((p, i) => {
        if (!onScreen(v, p)) return;
        const k = ((t / 2.4 + hash(i)) % 1); // (a glint now and then, not all at once)
        if (k > 0.25) return;
        const fr = Math.floor((k / 0.25) * 4);
        if (img) cell(img, fr, 8, 8, p.x - 4 + 3, p.y - 4);
        else { dot(p.x + 3, p.y - 2, C.foam, 0.9); dot(p.x + 2, p.y - 1, C.foam, 0.5, 3); }
      });
    },
    fog_bank() {}, // (Mistmere's fog is its hazard: advhazards-draw draws the banks)
    torch_flicker() {}, // (the wall torches are battlemap's ornaments, already lit)
    wisps(v, t, f) { this._wisps(v, t, f, 1); },
    slow_wisps(v, t, f) { this._wisps(v, t, f, 0.45); },
    _wisps(v, t, f, pace) {
      const img = fx("wisps");
      for (let i = 0; i < 5; i++) {
        const p = drift(v, i + 60, t * pace, 7, -3, 10);
        p.y += Math.sin(t * 1.3 * pace + i) * 4;
        if (img) cell(img, f + i, 16, 16, p.x - 8, p.y - 8);
        else { glow(p.x, p.y, 7, i % 2 ? C.violet : C.teal, 0.35); dot(p.x - 1, p.y - 1, C.tealPale, 0.9, 2); }
      }
    },
    moon_glow(v) { glow(v.x + v.w * 0.85, v.y + v.h * 0.1, Math.max(v.w, v.h) * 0.6, C.pale, 0.1); },
    dust(v, t, f) { this._motes(v, t, f); },
    dust_motes(v, t, f) { this._motes(v, t, f); },
    _motes(v, t, f) {
      const img = fx("dust");
      for (let i = 0; i < 16; i++) {
        const p = drift(v, i + 80, t, 3, -2, 5);
        if (img) cell(img, f + i, 4, 4, p.x - 2, p.y - 2, 0.8);
        else dot(p.x, p.y, C.pale, 0.45);
      }
    },
    flags(v, t, f) {
      const img = fx("flag_flutter");
      at.walls.forEach((p, i) => {
        if (!onScreen(v, p)) return;
        if (img) cell(img, f + i, 16, 16, p.x - 8, p.y - 18);
        else { ctx.fillStyle = rgba(C.violet, 0.9); ctx.beginPath(); ctx.moveTo(p.x - 4, p.y - 14); ctx.lineTo(p.x + 5 + Math.sin(t * 6 + i), p.y - 11); ctx.lineTo(p.x - 4, p.y - 8); ctx.fill(); }
      });
    },
    lantern_swing() {}, // (the hook lanterns glow with lamp_glow, below)
    floating_letters(v, t, f) {
      const img = want("adventure/letters.png");
      for (let i = 0; i < 7; i++) {
        const p = drift(v, i + 120, t, 2, -6, 8);
        if (img) cell(img, i, 12, 12, p.x - 6, p.y - 6, 0.55);
        else dot(p.x, p.y, C.pale, 0.5, 2);
      }
    },
    jar_dust(v, t, f) {
      const img = fx("jar_dust");
      at.jars.forEach((p, i) => {
        if (!onScreen(v, p)) return;
        const k = ((t / 1.8 + hash(i + 7)) % 1);
        if (img) cell(img, Math.floor(k * 4), 8, 8, p.x - 4, p.y - 4 - k * 8, 0.8);
        else dot(p.x + Math.sin(i) * 3, p.y - k * 8, C.pale, 0.8 * (1 - k));
      });
    },
    snowfall(v, t, f, calm) {
      const sheet = map.area === "pass" ? fx("pass_snow") : null; // (High pass's own wind-driven snow, prototype adv_level_art: a tiling sheet, slanting one way)
      if (sheet) {
        const x0 = Math.floor((v.x + t * 46) / 64) * 64 - t * 46, y0 = Math.floor((v.y - t * 30) / 64) * 64 + t * 30;
        for (let y = y0; y < v.y + v.h; y += 64) for (let x = x0; x < v.x + v.w; x += 64) cell(sheet, f, 64, 64, x, y, 0.8);
        return;
      }
      for (let i = 0; i < (calm ? 20 : 40); i++) { const p = drift(v, i + 160, t, 4, 18, 8); dot(p.x, p.y, C.foam, 0.8, i % 3 ? 1 : 2); }
    },
  };
  const draws = air.map((id) => (id === "lantern_swing" ? "lamp_glow" : id)).filter((id, k, all) => DRAW[id] && all.indexOf(id) === k);

  return {
    /** The ids this area draws (for the tests). */
    ids: draws,
    /** Over the props and creatures: the area's air, in the part of the map on screen. */
    draw(now, calm = false) {
      if (!draws.length || !at) return;
      const v = view();
      const t = calm ? 0 : now / 1000, f = calm ? 0 : Math.floor(now / FRAME);
      ctx.save();
      for (const id of draws) DRAW[id](v, t, f, calm);
      ctx.restore();
    },
  };
}
