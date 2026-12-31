// The sea opening a path to the Tide leviathan's island, drawn (prototype tide_walk; the rules: bossplace-tide.js). The water
// itself over the sand is bossplace-looks.js tide(), which asks `coverOf` how far it has drawn back or come in; here: the bell's
// rings running out over the water, the sea standing on both sides of the path, and the long back that rolls through it once.
import { calm as still } from "./daylight-ui.js";
import { BELL, bareTo, onLine, openSide, sinks } from "./bossplace-tide.js";
import { passes } from "./seacover.js";
import { STRIPS, fxFile, stripFile } from "./bossstrips.js";

const T = 16, R = Math.round, clamp = (v) => Math.max(0, Math.min(1, v)), FOAM = "#ffffff", PALE = "#8fd3ff", DEEP = "#323353";
const alongs = new WeakMap(); // (how far along the way each spot lies, worked out once a way: by the tile it broke into blocks at the bends)
const alongOf = (w, px, py) => { let m = alongs.get(w.line); if (!m) alongs.set(w.line, (m = new Map())); const x = Math.floor(px / 2), y = Math.floor(py / 2), k = y * 32768 + x; let s = m.get(k); if (s === undefined) m.set(k, (s = onLine(w.line, w.sea, { x: x * 2 + 1, y: y * 2 + 1 }).s)); return s; };
/** Px of water over a spot of the path (over 0: covered), from where its edge is: drawing back, or coming in behind. */
export function coverOf(w) {
  if (w.edge) return { at: (tx, ty, px, py) => { const t = passes(onLine(w.line, w.sea, { x: px, y: py }), px, py); return Math.max(w.edge.shut == null ? -Infinity : w.edge.shut + 24 - t.shut, w.edge.open === Infinity ? -Infinity : t.open - w.edge.open); } }; // (as seacover.js draws it)
  const bare = still() || w.still ? Infinity : bareTo(w.sea, w.t), wave = (x, y) => Math.sin(x * 0.09) * 4 + Math.sin(y * 0.11 + 2) * 4 + Math.sin(x * 0.31 + 1) * 3 + Math.sin(x * 0.67 + y * 0.2) * 2;
  return { idle: (bare === Infinity && w.shuts == null) || (w.shuts == null && w.t < BELL.parts), left: (px, py) => (w.shuts != null ? 1 : sinks(alongOf(w, px, py), w.t)), at: (tx, ty, px, py, path) => {
    const s = alongOf(w, px, py), out = bare === Infinity ? -Infinity : s - bare, back = w.shuts != null && path ? w.shuts + 8 - s : -Infinity;
    return Math.max(out, back) + wave(px, py);
  } };
}
const rims = new WeakMap(); // (the path's own edges: [x, y, side], once a path)
function rimOf(path, tiles, cols) {
  let list = rims.get(path); if (list) return list;
  list = []; const sand = (i) => /sand|shingle/.test(tiles[i] || ""), set = new Set(path.map(([i]) => i));
  for (const i of set) if (!sand(i)) { if (set.has(i + 1) && sand(i + 1)) list.push([i % cols, Math.floor(i / cols), 1]); if (set.has(i - 1) && sand(i - 1)) list.push([i % cols, Math.floor(i / cols), -1]); }
  rims.set(path, list); return list;
}
/** On the ground: the rings and the standing water. `at`: what the picture keeps to; `cover`: coverOf's. */
export function seaStands(g, p, now, want, at) {
  const w = p.walk, { path, cols } = p.bare, quiet = still() || w.still, cover = coverOf(w), rows = w.tiles.length / cols, wet = (x, y) => { const tx = Math.floor(x / T), ty = Math.floor(y / T); return tx >= 0 && ty >= 0 && tx < cols && ty < rows && /water|shallows/.test(w.tiles[ty * cols + tx] || ""); };
  const near = (x, y) => !at || (Math.abs(x - at.x) < 190 && Math.abs(y - at.y) < 170);
  for (const [tx, ty, side] of rimOf(path, w.tiles, cols)) {
    const x0 = tx * T + (side > 0 ? T : 0), y0 = ty * T; if (!near(x0, y0) || cover.at(tx, ty, x0, y0 + 8, true) > -6) continue;
    for (let q = 0; q < T; q += 2) { // a wall of water, a little uneven: dark at its foot, pale at its lip, foam running along it
      const y = y0 + q, u = R(1.5 * Math.sin(y * 0.31 + side) + Math.sin(y * 0.83 + side * 2)), x = x0 - side * (3 + u), run = quiet ? 0 : now / 90;
      g.fillStyle = DEEP; g.globalAlpha = 0.45; g.fillRect(side > 0 ? x : x - 4, y, 4, 2);
      g.globalAlpha = 1; g.fillStyle = PALE; g.fillRect(side > 0 ? x - 3 : x, y, 3, 2);
      if ((Math.floor(y / 2 - run) % 9 + 9) % 9 < 4) { g.fillStyle = FOAM; g.fillRect(side > 0 ? x - 2 : x, y, 2, 2); }
    }
  }
  g.globalAlpha = 1;
  if (quiet || w.t >= w.sea.ends) return;
  const b = p.way; // the rings, over the water alone
  for (const toll of BELL.tolls) { const q = (w.t - toll) / 1.7; if (q <= 0 || q >= 1) continue; const r = 20 + q * 520; g.globalAlpha = 0.9 * (1 - q) ** 0.8;
    for (let i = 0, n = Math.max(40, R(r * 0.7)); i < n; i++) { const a = (i / n) * Math.PI * 2, x = R(b.x + Math.cos(a) * r), y = R(b.y - 10 + Math.sin(a) * r * 0.62); if (!near(x, y) || !wet(x, y)) continue; g.fillStyle = i % 3 ? PALE : FOAM; g.fillRect(x - 3, y, 6, 2); }
  }
  g.globalAlpha = 1;
  rolls(g, w, want);
}
const ROLL = [7, 6, 5, 4, 4, 5, 6, 7];
/** Far out, once: two humps and a tail fin turn over in the deep water beside the path, never over it (his own drawn dive). */
function rolls(g, w, want) {
  const u = (w.t - w.sea.there + 0.25) / BELL.rolls, S = STRIPS.tide_leviathan, img = want(stripFile("tide_leviathan", "dive")), back = want(fxFile("dive_wake", "back")), front = want(fxFile("dive_wake", "front"));
  if (u <= 0 || u >= 1 || !img) return;
  const i = ROLL[Math.min(7, Math.floor(u * 8))], o = openSide(w.line), x = R(w.line[w.line.length - 1].x + o * (108 + u * 34)) - S.at[0], y = R(w.isle.y - w.isle.ry - 34) - S.at[1];
  g.globalAlpha = Math.min(1, u * 6, (1 - u) * 6);
  if (back) g.drawImage(back, i * 128, 0, 128, 128, x, y, 128, 128);
  g.drawImage(img, i * 128, 0, 128, 85, x, y, 128, 85);
  if (front) g.drawImage(front, i * 128, 0, 128, 128, x, y, 128, 128);
  g.globalAlpha = 1;
}
