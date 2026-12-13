// Adventure mode: drawing each area's hazard (advhazards.js hazardView) on the battle screen's canvas. The areas team's
// file; adventure-draw.js calls it at two moments, as it does its own layers:
//   const hz = hazardDrawer({ ctx, want });
//   hz.ground(view.hazard, now)            with the ground, before anything that stands: floods, vents, gates, slits,
//                                          rods, cracks, and every warning (the owner's rule: a hazard always shows
//                                          what it will do at least a second before; the mark fills as the moment nears)
//   hz.over(view.hazard, now, { me })      over the world: the dark round the player in the Crystal grotto, the fog
//                                          banks in Mistmere, the lightning bolt, the steam, the ink wave's crest
// Art (game/adventure-areas-art-brief.md): fx/tide_foam, steam_column, strike_mark, bolt, rail_spark, rockfall,
// ink_wave, falling_books, crossbow_bolt, fog_tile; things/steam_vent, iron_rod, water_gate, arrow_slit, runaway_cart.
// Until a picture exists, a plain stand-in shape in the same place, so every hazard can be played and seen.

const TILE = 16;
// Resurrect 64 (the stand-ins keep to the game's palette)
const C = { ink: "#2e222f", night: "#45293f", violet: "#a884f3", red: "#e83b3b", orange: "#fb6b1d", gold: "#f9c22b", foam: "#ffffff",
  sea: "#0b8a8f", steam: "#c7dcd0", grey: "#9babb2", iron: "#625565", wood: "#9e4539", inkPool: "#6b3e75", fog: "#c7dcd0", sky: "#8fd3ff" };
const rgba = (hex, a) => `rgba(${parseInt(hex.slice(1, 3), 16)}, ${parseInt(hex.slice(3, 5), 16)}, ${parseInt(hex.slice(5, 7), 16)}, ${a})`;
const HURTS = new Set(["burst", "strike", "bolts", "cart", "rock", "topple", "gate-shut"]);

/** The drawing helpers for one battle screen: `ctx` its canvas (in world pixels), `want(file)` its picture loader. */
export function hazardDrawer({ ctx, want }) {
  const fx = (n) => want(`adventure/fx/${n}.png`);
  const thing = (n) => want(`adventure/things/${n}.png`);
  const frame = (img, i, w, h, x, y) => { const n = Math.max(1, Math.round(img.width / w)); ctx.drawImage(img, (i % n) * w, 0, w, h, Math.round(x), Math.round(y), w, h); };
  for (const n of ["tide_foam", "steam_column", "strike_mark", "bolt", "rail_spark", "rockfall", "ink_wave", "falling_books", "crossbow_bolt", "fog_tile"]) fx(n);

  /** A warning: the shape outlined, filling with `k` (0 to 1) as the moment nears; red when it will hurt. */
  function warning(c, now) {
    const s = c.shape, k = c.k, hurt = HURTS.has(c.what);
    const col = hurt ? C.red : C.violet;
    const blink = 0.55 + 0.45 * Math.abs(Math.sin(now / (k > 0.7 ? 90 : 180)));
    ctx.save();
    ctx.lineWidth = 1;
    ctx.strokeStyle = rgba(col, 0.9 * blink);
    ctx.fillStyle = rgba(col, 0.18 + 0.3 * k);
    if (s.kind === "circle") {
      const art = c.part === "lightning" ? fx("strike_mark") : c.part === "rock" ? fx("rockfall") : null;
      if (art) frame(art, Math.min(3, Math.floor(k * 4)), 32, 32, s.x - 16, s.y - 16);
      else {
        ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2); ctx.stroke();
        ctx.beginPath(); ctx.arc(s.x, s.y, Math.max(1, s.r * k), 0, Math.PI * 2); ctx.fill();
      }
      if (c.part === "carts" && s.line) { // the rails shake along the whole line
        const spark = fx("rail_spark");
        for (let d = 0; d <= s.line.len; d += TILE) {
          const x = s.line.x + s.line.dx * d, y = s.line.y + s.line.dy * d;
          if (spark) frame(spark, Math.floor(now / 90) + d, 16, 16, x - 8, y - 8);
          else if ((Math.floor(now / 120) + d / TILE) % 2 === 0) ctx.fillRect(x - 3, y - 3, 6, 6);
        }
      }
    } else if (s.kind === "line") {
      const nx = -s.dy, ny = s.dx, hw = s.w / 2;
      ctx.beginPath();
      ctx.moveTo(s.x + nx * hw, s.y + ny * hw); ctx.lineTo(s.x + s.dx * s.len + nx * hw, s.y + s.dy * s.len + ny * hw);
      ctx.lineTo(s.x + s.dx * s.len - nx * hw, s.y + s.dy * s.len - ny * hw); ctx.lineTo(s.x - nx * hw, s.y - ny * hw); ctx.closePath();
      ctx.stroke();
      const l = s.len * k;
      ctx.beginPath();
      ctx.moveTo(s.x + nx * hw, s.y + ny * hw); ctx.lineTo(s.x + s.dx * l + nx * hw, s.y + s.dy * l + ny * hw);
      ctx.lineTo(s.x + s.dx * l - nx * hw, s.y + s.dy * l - ny * hw); ctx.lineTo(s.x - nx * hw, s.y - ny * hw); ctx.closePath();
      ctx.fill();
    } else if (s.kind === "band") {
      // the ink tide: the floor darkens along the band's starting edge
      const W = 4000;
      if (s.axis === "x") { ctx.fillRect(s.at - s.w / 2, 0, s.w, W); ctx.strokeRect(s.at - s.w / 2, 0, s.w, W); }
      else { ctx.fillRect(0, s.at - s.w / 2, W, s.w); ctx.strokeRect(0, s.at - s.w / 2, W, s.w); }
    } else if (s.kind === "tiles" && s.set) {
      if (c.part === "tide") foamEdge(s.set, s.cols, now, 0.4 + 0.6 * blink, k < 0.5 ? 0 : 1, s.foam);
      else for (const i of s.set) { const x = (i % s.cols) * TILE, y = Math.floor(i / s.cols) * TILE; ctx.strokeRect(x + 0.5, y + 0.5, TILE - 1, TILE - 1); ctx.fillRect(x, y, TILE, TILE * k); }
    }
    ctx.restore();
  }

  /** The tide's edge: foam along the low ground's border with the dry land only (`sides`: [tile, dx, dy] from the
   * tide, advhazards.js; the owner 2026-12-12: never on the side facing the water). Without `sides`, every border. */
  function foamEdge(set, cols, now, alpha, f0 = 1, sides = null) {
    const foam = fx("tide_foam");
    ctx.save();
    ctx.globalAlpha = alpha;
    const by = new Map();
    if (sides) for (const [i, dx, dy] of sides) { if (!by.has(i)) by.set(i, []); by.get(i).push([null, dx, dy]); }
    for (const i of sides ? by.keys() : set) {
      const x = (i % cols) * TILE, y = Math.floor(i / cols) * TILE;
      const edge = sides ? by.get(i) : [[i - cols, 0, -1], [i + cols, 0, 1], [i - 1, -1, 0], [i + 1, 1, 0]].filter(([j]) => !set.has(j));
      if (!edge.length) continue;
      if (foam) { // (drawn with the land along its top edge: turned so its crest faces the land on each dry side)
        const n = Math.max(1, Math.round(foam.width / 16)), fi = (f0 ? 1 + (Math.floor(now / 160) + i) % 3 : 0) % n;
        for (const [, dx, dy] of edge) {
          ctx.save();
          ctx.translate(x + TILE / 2, y + TILE / 2);
          ctx.rotate(dy < 0 ? 0 : dy > 0 ? Math.PI : dx > 0 ? Math.PI / 2 : -Math.PI / 2);
          ctx.drawImage(foam, fi * 16, 0, 16, 16, -TILE / 2, -TILE / 2, 16, 16);
          ctx.restore();
        }
      } else {
        ctx.fillStyle = C.foam;
        for (const [, dx, dy] of edge) ctx.fillRect(dx > 0 ? x + TILE - 2 : x, dy > 0 ? y + TILE - 2 : y, dx ? 2 : TILE, dy ? 2 : TILE);
      }
    }
    ctx.restore();
  }

  function ground(hv, now) {
    if (!hv) return;
    // Lantern bay: the low ground under water while the tide is in
    if (hv.tide && hv.tide.state === "flood") {
      const set = new Set(hv.tide.low), cw = hv.cols;
      if (cw) {
        ctx.fillStyle = rgba(C.sea, 0.55);
        for (const i of set) ctx.fillRect((i % cw) * TILE, Math.floor(i / cw) * TILE, TILE, TILE);
        foamEdge(set, cw, now, 1, 1, hv.tide.foam);
      }
    }
    // Ember springs: the vents (quiet for good once their toad is beaten)
    for (const v of hv.vents || []) {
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
    // the warnings, then what is acting on the ground (a cart rolling, the ink washing, books spilling)
    for (const c of hv.cues) if (!c.acted && c.k < 1 && c.what !== "gate-open") warning(c, now);
    for (const c of hv.cues) if (c.acted && c.run < 1) acting(c, now, "ground");
  }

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
        const img = thing("runaway_cart");
        if (img) frame(img, Math.floor(now / 80), 32, 24, s.x - 16, s.y - 18);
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
      const img = fx("rockfall");
      if (img) frame(img, 2 + Math.min(1, Math.floor(c.run * 2)), 32, 32, s.x - 16, s.y - 16);
      else { ctx.fillStyle = C.iron; ctx.beginPath(); ctx.arc(s.x, s.y - 24 * (1 - Math.min(1, c.run * 4)), 6, 0, Math.PI * 2); ctx.fill(); }
    } else if (c.part === "ink" && s.kind === "band") {
      const img = fx("ink_wave");
      if (img && s.axis === "x") for (let y = 0; y < 4000; y += 56) frame(img, Math.floor(now / 120), 16, 56, s.at + (s.dir > 0 ? s.w / 2 - 16 : -s.w / 2), y);
    }
  }

  /** Over the world: lightning, steam, falling rock; then the fog banks and the dark round the player. */
  function over(hv, now, { me = null } = {}) {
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
    if (hv.dark) darkness(hv.dark, me);
  }

  /** The Crystal grotto's dark: everything beyond `see` of the player (and of the lights) under a near-black veil. */
  let veil = null;
  function darkness(dark, me) {
    const m = ctx.getTransform();
    const cw = ctx.canvas.width, ch = ctx.canvas.height;
    if (!veil) veil = document.createElement("canvas");
    if (veil.width !== cw || veil.height !== ch) { veil.width = cw; veil.height = ch; }
    const g = veil.getContext("2d");
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.globalCompositeOperation = "source-over";
    g.clearRect(0, 0, cw, ch);
    g.fillStyle = rgba(C.ink, 0.94);
    g.fillRect(0, 0, cw, ch);
    g.setTransform(m);
    g.globalCompositeOperation = "destination-out";
    const hole = (x, y, r) => { const gr = g.createRadialGradient(x, y, r * 0.55, x, y, r); gr.addColorStop(0, "rgba(0,0,0,1)"); gr.addColorStop(1, "rgba(0,0,0,0)"); g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill(); };
    if (me) hole(me.x, me.y, dark.see);
    for (const l of dark.lights || []) hole(l.x, l.y, l.r);
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.drawImage(veil, 0, 0);
    ctx.restore();
  }

  return { ground, over };
}
