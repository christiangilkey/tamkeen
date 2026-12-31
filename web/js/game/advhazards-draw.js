// Adventure mode: drawing each area's hazard (advhazards.js hazardView) on the battle screen's canvas. The areas team's
// file; adventure-draw.js calls it at two moments, as it does its own layers:
//   const hz = hazardDrawer({ ctx, want });
//   hz.ground(view.hazard, now)            with the ground, before anything that stands: floods, vents, gates, slits,
//                                          rods, cracks, and the tide's foam before it comes in
//   hz.warnings(view.hazard, now)          every other warning (the owner's rule: a hazard always shows what it will do
//                                          at least a second before; the mark fills as the moment nears), and a rolling
//                                          cart's lane. Called with the foes' own marks, after the area's light, and
//                                          again over the dark and the fog, so nothing ever hides a warning
//   hz.covers(view.hazard)                 whether this area has a dark or a fog that would lie over the marks
//   hz.over(view.hazard, now, { me })      over the world: the dark round the player in the Crystal grotto, the fog
//                                          banks in Mistmere, the lightning bolt, the steam, the ink wave's crest
// Art (game/adventure-areas-art-brief.md): fx/tide_foam, steam_column, strike_mark, bolt, rail_spark, rockfall,
// ink_wave, falling_books, crossbow_bolt, fog_tile; things/steam_vent, iron_rod, water_gate, arrow_slit, runaway_cart.
// Until a picture exists, a plain stand-in shape in the same place, so every hazard can be played and seen.

import { feature } from "../prototype.js";
import { drawCorners, SHEETS } from "./battlemap.js";
import { SOFT } from "./softground.js";
import { HURT_PAD } from "./advhazards.js";
import { dangerPath } from "./hurtshape.js";

const TILE = 16;
// Resurrect 64 (the stand-ins keep to the game's palette)
const C = { ink: "#2e222f", night: "#45293f", violet: "#a884f3", red: "#e83b3b", orange: "#fb6b1d", gold: "#f9c22b", foam: "#ffffff",
  steam: "#c7dcd0", grey: "#9babb2", iron: "#625565", wood: "#9e4539", inkPool: "#6b3e75", fog: "#c7dcd0", sky: "#8fd3ff" };
const rgba = (hex, a) => `rgba(${parseInt(hex.slice(1, 3), 16)}, ${parseInt(hex.slice(3, 5), 16)}, ${parseInt(hex.slice(5, 7), 16)}, ${a})`;
/** How many frames each of these pictures holds, side by side. A frame's size is read off the picture itself, so the old
 * ones (32 x 32) and the redrawn, larger ones (the strike mark 56 x 56, the rockfall 48 x 48) both draw whole. */
const FRAMES = { strike_mark: 4, rockfall: 4, rail_spark: 3 };
const HURTS = new Set(["burst", "strike", "bolts", "cart", "rock", "topple", "gate-shut"]);

// ---------- the tide's water (Lantern bay) ----------
// The owner, 2026-12-18: "the corners of some of the tiles ... don't fill with the water". High tide was a see-through
// square over each low tile, so the pools' dry banks and the sand in their rounded corners showed through it, and its
// edge went in square steps. Now the low ground is drawn as the sea's own shallow water, by the same corner pieces as
// any other ground: rounded at the dry sand, and one sheet of water with the sea. Drawing only: the map never changes.
const FLOOD = "shallows", FLOOD_MS = 200; // (a frame of the moving water: the battles' pace)

/** The dual-grid cells the tide covers: [{cx, cy, layers, rim}], `layers` from the water up (drawCorners' own), `rim`
 * the water's corners there (15: water all over, no edge to foam). `low`: the low tiles (advhazards.js). */
export function floodCells(map, low) {
  const tiles = [...map.tiles], under = map.under ? [...map.under] : null;
  for (const i of low) { tiles[i] = FLOOD; if (under) under[i] = null; }
  const wet = { ...map, tiles, under }, w = map.cols + 1, seen = new Set();
  for (const i of low) { const x = i % map.cols, y = Math.floor(i / map.cols); for (const c of [0, 1, w, w + 1]) seen.add(y * w + x + c); }
  return [...seen].sort((a, b) => a - b).map((c) => {
    const cx = c % w, cy = Math.floor(c / w), all = drawCorners(wet, cx, cy);
    const k = all.findIndex((l) => l.terrain === FLOOD);
    return { cx, cy, layers: all.slice(k), rim: all[k].mask };
  });
}

/** The foam bent round the water's outline. `edge` = the water's edge sheet (64 x 64, 16 corner pieces), `foam` =
 * tide_foam (16 x 16 frames, the land along the top), both {data, width}. Gives 64 x 64 pixels per foam frame, side by
 * side: each water pixel near the outline takes the foam's row at that distance from it. The open water's
 * colour is laid under the foam in every frame but the first (which shows on dry sand, before the tide comes in). */
export function foamRim(edge, foam, deep = 7) {
  const n = Math.max(1, Math.floor(foam.width / TILE)), W = 64 * n, out = new Uint8ClampedArray(W * 64 * 4);
  const solid = (m, x, y) => { // (beyond the piece its edge pixels run on: the next piece carries the outline on)
    const px = (m % 4) * TILE + Math.max(0, Math.min(TILE - 1, x)), py = Math.floor(m / 4) * TILE + Math.max(0, Math.min(TILE - 1, y));
    return edge.data[(py * edge.width + px) * 4 + 3] > 0;
  };
  const mid = ((3 * TILE + 8) * edge.width + 3 * TILE + 8) * 4, base = [edge.data[mid], edge.data[mid + 1], edge.data[mid + 2]];
  for (let m = 1; m < 15; m++) for (let y = 0; y < TILE; y++) for (let x = 0; x < TILE; x++) {
    if (!solid(m, x, y)) continue;
    let d = Infinity;
    for (let oy = -deep; oy <= deep; oy++) for (let ox = -deep; ox <= deep; ox++) {
      const q = Math.hypot(ox, oy);
      if (q < d && !solid(m, x + ox, y + oy)) d = q;
    }
    const row = Math.round(d) - 1;
    if (row >= deep) continue;
    for (let f = 0; f < n; f++) {
      const a = (row * foam.width + f * TILE + ((x + y) % TILE)) * 4, al = foam.data[a + 3] / 255;
      const o = ((Math.floor(m / 4) * TILE + y) * W + f * 64 + (m % 4) * TILE + x) * 4;
      for (let k = 0; k < 3; k++) out[o + k] = f ? foam.data[a + k] * al + base[k] * (1 - al) : foam.data[a + k];
      out[o + 3] = f ? 255 : foam.data[a + 3];
    }
  }
  return { data: out, width: W, height: 64 };
}

/** The drawing helpers for one battle screen: `ctx` its canvas (in world pixels), `want(file)` its picture loader. */
export function hazardDrawer({ ctx, want }) {
  const fx = (n) => want(`adventure/fx/${n}.png`);
  const RIM = feature("new_ground");
  const thing = (n) => want(`adventure/things/${n}.png`);
  const frame = (img, i, w, h, x, y) => { const n = Math.max(1, Math.round(img.width / w)); ctx.drawImage(img, (i % n) * w, 0, w, h, Math.round(x), Math.round(y), w, h); };
  /** Frame `i` of one of FRAMES' pictures, its middle on (x, y); false when the picture isn't in. */
  const centred = (name, i, x, y) => { const img = fx(name); if (!img) return false; const w = Math.floor(img.width / FRAMES[name]), h = img.height; frame(img, i, w, h, x - w / 2, y - h / 2); return true; };
  for (const n of ["tide_foam", "steam_column", "strike_mark", "bolt", "rail_spark", "rockfall", "ink_wave", "falling_books", "crossbow_bolt", "fog_tile"]) fx(n);

  /** The coloured line of the path at hand; with the new grounds over a thin dark rim, as every warning's (sand and red rock swallowed it). */
  const rimmed = () => { if (RIM) { ctx.save(); ctx.lineWidth = 3; ctx.strokeStyle = "rgba(46, 34, 47, 0.75)"; ctx.stroke(); ctx.restore(); } ctx.stroke(); };
  /** A warning: the ground that will hurt (hurtshape.js: the shape and a creature's own size round it), outlined and
   * filling as the moment nears (`k`, 0 to 1); red when it will hurt. A picture lies on it, never instead of it. */
  function warning(c, now, still = false) {
    const s = c.shape, k = c.k, hurt = HURTS.has(c.what);
    const col = hurt ? C.red : C.violet;
    const blink = still ? k : 0.55 + 0.45 * Math.abs(Math.sin(now / (k > 0.7 ? 90 : 180)));
    ctx.save();
    ctx.lineWidth = 1;
    ctx.strokeStyle = rgba(col, 0.9 * blink);
    ctx.fillStyle = rgba(col, 0.18 + 0.3 * k);
    if (s.kind === "circle") {
      ctx.beginPath(); dangerPath(ctx, s, HURT_PAD); ctx.fill(); rimmed();
      const mark = c.part === "lightning" ? "strike_mark" : c.part === "rock" ? "rockfall" : null;
      if (mark === "rockfall") centred(mark, Math.min(1, Math.floor(k * 2)), s.x, s.y); // (its shadow grows; the stone itself is the landing's: acting)
      else if (mark) centred(mark, Math.min(3, Math.floor(k * 4)), s.x, s.y);
      if (c.part === "carts" && s.line) { // the rails shake along the whole line
        const upright = Math.abs(s.line.dy) > Math.abs(s.line.dx);
        for (let d = -TILE; d <= s.line.len + TILE; d += TILE) { // (a tile past each end: a cart there still reaches 20 px on)
          const x = s.line.x + s.line.dx * d, y = s.line.y + s.line.dy * d;
          const f = Math.floor(now / 90) + d / TILE + 1;
          if (upright && fx("rail_spark")) { ctx.save(); ctx.translate(Math.round(x), Math.round(y)); ctx.rotate(Math.PI / 2); centred("rail_spark", f, 0, 0); ctx.restore(); }
          else if (!centred("rail_spark", f, x, y) && (Math.floor(now / 120) + d / TILE) % 2 === 0) ctx.fillRect(x - 3, y - 3, 6, 6);
        }
      }
    } else if (s.kind === "line") {
      ctx.beginPath(); dangerPath(ctx, s, HURT_PAD); rimmed();
      ctx.beginPath(); dangerPath(ctx, { ...s, len: s.len * k }, HURT_PAD); ctx.fill();
    } else if (s.kind === "band") {
      // the ink tide: the floor darkens along the band's starting edge
      const W = 4000;
      if (s.axis === "x") { ctx.fillRect(s.at - s.w / 2, 0, s.w, W); ctx.strokeRect(s.at - s.w / 2, 0, s.w, W); }
      else { ctx.fillRect(0, s.at - s.w / 2, W, s.w); ctx.strokeRect(0, s.at - s.w / 2, W, s.w); }
    } else if (s.kind === "tiles" && s.set) {
      if (c.part === "tide") tide({ map: s.map, low: s.set }, now, 0.4 + 0.6 * blink, false);
      else for (const i of s.set) { const x = (i % s.cols) * TILE, y = Math.floor(i / s.cols) * TILE; ctx.strokeRect(x + 0.5, y + 0.5, TILE - 1, TILE - 1); ctx.fillRect(x, y, TILE, TILE * k); }
    }
    ctx.restore();
  }

  // the tide's cells, worked out once for each map's low ground; its foam, made once its two pictures are in
  let rim = null; const cellsBy = new WeakMap(); // (by the set itself: the Tide leviathan's foam and its water are two)
  const tideCells = (t) => { let c = cellsBy.get(t.low); if (!c) cellsBy.set(t.low, (c = floodCells(t.map, t.low))); return c; };
  function foamSheet() {
    if (rim) return rim;
    const edge = want(SHEETS[FLOOD].edges), foam = fx("tide_foam");
    if (!edge || !foam || typeof document === "undefined") return null;
    const read = (img, w, h) => { const c = document.createElement("canvas"); c.width = w; c.height = h; const g = c.getContext("2d", { willReadFrequently: true }); g.drawImage(img, 0, 0); return g.getImageData(0, 0, w, h); };
    const r = foamRim(read(edge, 64, 64), read(foam, foam.width, TILE));
    rim = document.createElement("canvas"); rim.width = r.width; rim.height = r.height;
    rim.getContext("2d").putImageData(new ImageData(r.data, r.width, r.height), 0, 0);
    return rim;
  }
  /** One piece of ground, as the battle screen draws it (livebattle-ui drawLayer, battle/terrain/README.md). */
  function piece(l, x, y, now) {
    const sh = SHEETS[l.terrain], full = l.mask === 15, file = full ? sh.fill : sh.edges, f = Math.floor(now / FLOOD_MS) % 4;
    const mv = sh.anim && want(file.replace(".png", "_anim.png")), img = mv || want(file);
    if (!img) return;
    const across = Math.max(1, Math.round(img.width / TILE)), down = Math.max(1, Math.round(img.height / TILE));
    const sx = full ? (mv ? f : (sh.anim ? f : l.fill) % across) : (mv ? f * 4 : 0) + (l.mask % 4);
    const sy = full ? (mv ? l.fill % down : 0) : Math.floor(l.mask / 4);
    ctx.drawImage(img, sx * TILE, sy * TILE, TILE, TILE, x, y, TILE, TILE);
  }
  /** The tide: its water (`water`), and foam along its outline on the dry side only (the owner 2026-12-12: never on
   * the side facing the sea, and an inland pool keeps its plain bank). Before it comes in: the foam alone, blinking. */
  function tide(t, now, alpha, water) {
    const soft = SOFT.get(t.map); if (soft && soft.tide(ctx, t, now, alpha, water, view())) return; // (prototype adv_soft_ground: the tide in the ground's own hand)
    const sheet = foamSheet(), n = sheet ? sheet.width / 64 : 1, s = view(); // (only what is in the window)
    ctx.save();
    ctx.globalAlpha = alpha;
    for (const c of tideCells(t)) {
      const x = c.cx * TILE - TILE / 2, y = c.cy * TILE - TILE / 2;
      if (x > s.x1 || y > s.y1 || x + TILE < s.x0 || y + TILE < s.y0) continue;
      const [first, ...over] = c.layers;
      if (water) piece(first, x, y, now);
      if (c.rim !== 15) {
        const fi = water && n > 1 ? 1 + (Math.floor(now / 160) % (n - 1)) : 0;
        if (sheet) ctx.drawImage(sheet, fi * 64 + (c.rim % 4) * TILE, Math.floor(c.rim / 4) * TILE, TILE, TILE, x, y, TILE, TILE);
        else if (!water) piece({ ...first, mask: c.rim }, x, y, now);
      }
      if (water) for (const l of over) piece(l, x, y, now);
    }
    ctx.restore();
  }
  /** The part of the world in the window (world pixels), from the canvas's own place and scale. */
  function view() {
    const m = ctx.getTransform && ctx.getTransform();
    if (!m || !m.a) return { x0: -Infinity, y0: -Infinity, x1: Infinity, y1: Infinity };
    return { x0: -m.e / m.a, y0: -m.f / m.d, x1: (ctx.canvas.width - m.e) / m.a, y1: (ctx.canvas.height - m.f) / m.d };
  }

  function ground(hv, now) {
    if (!hv) return;
    // Lantern bay: the low ground under water while the tide is in
    if (hv.tide && hv.tide.state === "flood") tide(hv.tide, now, 1, true);
    else if (hv.tide) { const soft = SOFT.get(hv.tide.map); if (soft && soft.tideGone) soft.tideGone(ctx, now, view()); } // (it draws back)
    // Ember springs: the vents (quiet for good once their toad is beaten)
    for (const v of hv.vents || []) {
      if (v.boss && thing("ifrit_vent")) continue; // (the Ifrit's own, drawn whole by advboss-dress.js)
      const telling = hv.cues.some((c) => c.part === "vents" && !c.acted && Math.hypot(c.shape.x - v.x, c.shape.y - v.y) < 1);
      const img = thing("steam_vent");
      const bursting = !telling && hv.cues.some((c) => c.part === "vents" && c.acted && Math.hypot(c.shape.x - v.x, c.shape.y - v.y) < 1);
      if (img) frame(img, v.quiet ? 3 : telling ? 1 : bursting ? 2 : 0, 16, 16, v.x - 8, v.y - 8);
      else {
        ctx.fillStyle = v.quiet ? C.iron : C.ink; ctx.beginPath(); ctx.ellipse(v.x, v.y, 6, 3, 0, 0, Math.PI * 2); ctx.fill();
        if (telling) { ctx.fillStyle = rgba(C.orange, 0.5 + 0.5 * Math.abs(Math.sin(now / 120))); ctx.beginPath(); ctx.ellipse(v.x, v.y, 4, 2, 0, 0, Math.PI * 2); ctx.fill(); }
      }
    }
    // Stormwatch: the iron rods (charged ones glow)
    for (const r of hv.rods || []) {
      const img = thing("iron_rod");
      if (img) frame(img, r.charged ? 1 : 0, 16, 48, r.x - 8, r.y - 44);
      else {
        ctx.fillStyle = C.iron; ctx.fillRect(r.x - 1, r.y - 30, 2, 30); ctx.fillRect(r.x - 4, r.y - 2, 8, 3);
        if (r.charged) { ctx.fillStyle = rgba(C.sky, 0.8); ctx.fillRect(r.x - 2, r.y - 32, 4, 4); }
      }
    }
    // the Sunken dungeon: the water gates across the passages
    for (const g of hv.gates || []) gate(g, hv);
    // the Old fort: the arrow slits
    for (const s of hv.slits || []) {
      const img = thing("arrow_slit");
      const telling = hv.cues.some((c) => c.part === "slits" && !c.acted && Math.hypot(c.shape.x - s.x, c.shape.y - s.y) < 1);
      if (img) frame(img, s.quiet ? 2 : telling ? 1 : 0, 16, 16, s.x - 8 - s.dx * 8, s.y - 8 - s.dy * 8);
      else { ctx.fillStyle = s.quiet ? C.wood : C.ink; ctx.fillRect(s.x - 2 - s.dx * 6, s.y - 2 - s.dy * 6, s.dx ? 3 : 4, s.dy ? 3 : 4); if (telling) { ctx.fillStyle = C.gold; ctx.fillRect(s.x - 1 - s.dx * 6, s.y - 1 - s.dy * 6, 2, 2); } }
    }
    // the Echo mines: settled roof spots get a brace
    for (const k of hv.cracks || []) {
      if (!k.settled) continue;
      ctx.fillStyle = C.wood; ctx.fillRect(k.x - 6, k.y - 1, 12, 2); ctx.fillRect(k.x - 1, k.y - 6, 2, 7);
    }
    // the tide's foam before it comes in, then what is acting on the ground (a cart rolling, the ink washing, books spilling)
    for (const c of hv.cues) if (c.part === "tide" && !c.acted && c.k < 1) warning(c, now, hv.reacts); // (`reacts`, prototype adv_ground_warn: the foam comes up steadily, no blinking)
    if (hv.tide && hv.tide.next) { const soft = SOFT.get(hv.tide.map); if (soft && soft.tideSoon) soft.tideSoon(hv.tide.next, now, view()); } // (the water after that foam, made while it runs)
    for (const c of hv.cues) if (c.acted && c.run < 1) acting(c, now, "ground");
  }

  /** Every other warning, and the lane of a cart that is rolling (it stays marked till it has gone by). */
  function warnings(hv, now) {
    if (!hv) return;
    for (const c of hv.cues) {
      if (c.part === "tide" || c.what === "gate-open") continue;
      if (hv.reacts && !c.acted) { if (c.part === "rock" && c.k < 1) centred("rockfall", Math.min(1, Math.floor(c.k * 2)), c.shape.x, c.shape.y); continue; } // (the ground itself tells it: groundwarn.js; the rock's shadow still grows)
      if (!c.acted && c.k < 1) warning(c, now);
      else if (c.acted && c.run < 1 && c.shape.line) { ctx.save(); ctx.lineWidth = 1; ctx.strokeStyle = rgba(C.red, 0.8); ctx.beginPath(); dangerPath(ctx, c.shape, HURT_PAD); rimmed(); ctx.restore(); }
    }
  }
  const covers = (hv) => !!hv && !!(hv.dark || (hv.banks && hv.banks.length));

  /** One water gate: its tiles (open: raised; shut: bars; held: rusted up). */
  function gate(g, hv) {
    const closing = hv.cues.find((c) => c.part === "gates" && c.shape.x === g.x && c.shape.y === g.y && !c.acted);
    const img = thing(g.across === "ew" ? "water_gate" : "water_gate_v");
    const k = closing ? closing.k : 0;
    const f = g.held ? 4 : !g.open ? 3 : closing && closing.what === "gate-shut" ? (k > 0.5 ? 2 : 1) : 0;
    // the gate's tiles run east-west (across a north-south passage) or north-south
    const n = g.len || 1, horiz = g.across === "ew";
    for (let t = 0; t < n; t++) {
      const x = horiz ? g.x - (n * TILE) / 2 + t * TILE : g.x - TILE / 2;
      const y = horiz ? g.y - TILE / 2 : g.y - (n * TILE) / 2 + t * TILE;
      if (img) frame(img, f, 16, 32, x, y - 16);
      else {
        ctx.fillStyle = g.held ? C.wood : C.iron;
        if (f === 0 || f === 4) ctx.fillRect(x, y - 2, TILE, 2);
        else { const drop = f === 3 ? TILE : TILE * (f === 1 ? 0.35 : 0.7); for (let b = 2; b < TILE; b += 4) ctx.fillRect(x + b, y, 2, drop); ctx.fillRect(x, y + drop - 2, TILE, 2); }
      }
    }
  }

  /** A cue acting: where it is now (the cart, the wave) or its flash (the bolt, the steam, the rock). */
  function acting(c, now, layer) {
    const s = c.shape;
    if (layer === "ground") {
      if (c.part === "carts") {
        const upright = !!s.line && Math.abs(s.line.dy) > Math.abs(s.line.dx), img = (upright && thing("runaway_cart_v")) || thing("runaway_cart"); // (seen end on along a north-south line, once that picture is in)
        if (img && !upright && s.line && s.line.dx < 0) { ctx.save(); ctx.translate(Math.round(s.x), Math.round(s.y)); ctx.scale(-1, 1); frame(img, Math.floor(now / 80), 32, 24, -16, -18); ctx.restore(); } // (drawn rolling right: turned over when it rolls left)
        else if (img) frame(img, Math.floor(now / 80), 32, 24, s.x - 16, s.y - 18);
        else { ctx.fillStyle = C.wood; ctx.fillRect(s.x - 10, s.y - 9, 20, 12); ctx.fillStyle = C.ink; ctx.fillRect(s.x - 8, s.y + 3, 4, 3); ctx.fillRect(s.x + 4, s.y + 3, 4, 3); }
      } else if (c.part === "ink" && s.kind === "band") {
        ctx.fillStyle = rgba(C.inkPool, 0.55);
        const W = 4000;
        if (s.axis === "x") ctx.fillRect(s.at - s.w / 2, 0, s.w, W); else ctx.fillRect(0, s.at - s.w / 2, W, s.w);
      } else if (c.part === "shelves" && s.kind === "line") {
        const books = fx("falling_books");
        for (let d = 0; d < s.len; d += TILE) {
          const x = s.x + s.dx * d, y = s.y + s.dy * d;
          if (books) frame(books, Math.min(3, Math.floor(c.run * 8) + (d / TILE) % 2), 16, 16, x - 8, y - 8);
          else { ctx.fillStyle = (d / TILE) % 2 ? C.wood : C.inkPool; ctx.fillRect(x - 5, y - 3, 10, 6); }
        }
      } else if (c.part === "slits" && s.kind === "line") {
        const d = Math.min(s.len, c.run * s.len * 3);
        const img = fx("crossbow_bolt");
        const x = s.x + s.dx * d, y = s.y + s.dy * d;
        if (img) { ctx.save(); ctx.translate(x, y); ctx.rotate(Math.atan2(s.dy, s.dx)); ctx.drawImage(img, -8, -4); ctx.restore(); }
        else { ctx.fillStyle = C.ink; ctx.fillRect(x - 3, y - 1, 6, 2); }
      }
      return;
    }
    // over the world
    if (c.part === "vents") {
      const img = fx("steam_column");
      if (img) frame(img, Math.floor(c.run * 6), 16, 48, s.x - 8, s.y - 44);
      else { for (let k = 0; k < 4; k++) { ctx.fillStyle = rgba(C.steam, 0.6 * (1 - c.run)); ctx.beginPath(); ctx.arc(s.x + Math.sin(k * 2 + now / 200) * 3, s.y - 6 - k * 9 * (0.4 + c.run), 6 + k * 2, 0, Math.PI * 2); ctx.fill(); } }
    } else if (c.part === "lightning") {
      const img = fx("bolt");
      if (img) frame(img, Math.floor(c.run * 3), 32, 96, s.x - 16, s.y - 96);
      else {
        ctx.strokeStyle = rgba(C.foam, 1 - c.run); ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(s.x, s.y - 120);
        for (let k = 1; k <= 6; k++) ctx.lineTo(s.x + (k % 2 ? 6 : -6), s.y - 120 + k * 20);
        ctx.stroke();
      }
    } else if (c.part === "rock") {
      if (!centred("rockfall", 2 + Math.min(1, Math.floor(c.run * 2)), s.x, s.y)) { ctx.fillStyle = C.iron; ctx.beginPath(); ctx.arc(s.x, s.y - 24 * (1 - Math.min(1, c.run * 4)), 6, 0, Math.PI * 2); ctx.fill(); }
    } else if (c.part === "ink" && s.kind === "band") {
      const img = fx("ink_wave");
      if (img && s.axis === "x") {
        ctx.save();
        if (s.dir < 0) { ctx.translate(Math.round(s.at) * 2, 0); ctx.scale(-1, 1); } // (rolling left: the picture turned round)
        for (let y = 0; y < 4000; y += 56) frame(img, Math.floor(now / 120), 16, 56, s.at + s.w / 2 - 16, y);
        ctx.restore();
      }
    }
  }

  /** Over the world: lightning, steam, falling rock; then the fog banks and the dark round the player. */
  function over(hv, now, { me = null, shine = null } = {}) {
    if (!hv) return;
    for (const c of hv.cues) if (c.acted && c.run < 1) acting(c, now, "over");
    if (hv.banks && hv.banks.length) {
      const tile = fx("fog_tile");
      ctx.save();
      for (const b of hv.banks) {
        const g = ctx.createRadialGradient(b.x, b.y, 0, b.x, b.y, b.w / 2);
        g.addColorStop(0, rgba(C.fog, 0.82)); g.addColorStop(0.7, rgba(C.fog, 0.6)); g.addColorStop(1, rgba(C.violet, 0));
        ctx.fillStyle = g;
        ctx.beginPath(); ctx.ellipse(b.x, b.y, b.w / 2, b.h / 2, 0, 0, Math.PI * 2); ctx.fill();
        if (tile) { ctx.globalAlpha = 0.35; ctx.fillStyle = ctx.createPattern(tile, "repeat"); ctx.fill(); ctx.globalAlpha = 1; }
      }
      ctx.restore();
    }
    if (hv.dark) darkness(hv.dark, me, shine);
  }

  /** The Crystal grotto's dark: everything beyond `see` of the player (and of the lights) under a near-black veil. */
  let veil = null;
  function darkness(dark, me, shine) { // (`shine`: a warning on the ground and whoever makes it are seen in the dark: groundwarn.js)
    const m = ctx.getTransform();
    const cw = ctx.canvas.width, ch = ctx.canvas.height;
    if (!veil) veil = document.createElement("canvas");
    if (veil.width !== cw || veil.height !== ch) { veil.width = cw; veil.height = ch; }
    const g = veil.getContext("2d");
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.globalCompositeOperation = "source-over";
    g.clearRect(0, 0, cw, ch);
    g.fillStyle = rgba(C.ink, dark.veil || 0.94);
    g.fillRect(0, 0, cw, ch);
    g.setTransform(m);
    g.globalCompositeOperation = "destination-out";
    const hole = (px, py, r) => { const x = Math.round(px), y = Math.round(py), gr = g.createRadialGradient(x, y, r * 0.55, x, y, r); gr.addColorStop(0, "rgba(0,0,0,1)"); gr.addColorStop(1, "rgba(0,0,0,0)"); g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill(); };
    if (me) hole(me.x, me.y, dark.see);
    for (const l of dark.lights || []) hole(l.x, l.y, l.r);
    for (const l of shine || []) { g.globalAlpha = l.k; hole(l.x, l.y, l.r); g.globalAlpha = 1; }
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.drawImage(veil, 0, 0);
    ctx.restore();
  }

  return { ground, warnings, covers, over };
}
