// The new ground outside the fights (prototype "new_ground"; the owner, 2026-12-28: the grid look has to go everywhere):
// the yard, the village, the farm, the trail and Lantern Cove (habitat.js), and the small windows onto a land behind a
// menu's title or a creature (gamemenus.js, creatures-lively.js). The same laying as the fights' (softground.js: once, in
// pieces, kept), the same water, flower beds and pictures; and the creature's own cottage as one picture (Chris's pick,
// cottage A). DRAWING ONLY: the maps, where one walks and what opens are as they were; with the switch off none of it runs.
import { feature } from "../prototype.js";
import * as BM from "./battlemap.js";
import { groundDecals } from "./newprops.js";
import { softDrawer } from "./softground.js";

const { TILE, SHEETS, DECALS, drawCorners } = BM;
export const newLand = () => feature("new_ground");

/** Draws a cell's built layer with the pictures `want` gives (as the fights' drawLayer; `f` the frame of a moving one). */
function layerWith(want, clean) {
  return (g, l, x, y, now) => {
    const sh = SHEETS[l.terrain]; if (!sh) return;
    const full = l.mask === 15 && !(l.terrain === "fence" && clean), file = full ? sh.fill : sh.edges, moving = sh.anim ? want(file.replace(".png", "_anim.png")) : null, f = Math.floor(now / 200) % 4;
    if (moving) { if (full) g.drawImage(moving, f * TILE, (l.fill % Math.max(1, Math.round(moving.height / TILE))) * TILE, TILE, TILE, x, y, TILE, TILE); else g.drawImage(moving, f * 4 * TILE + (l.mask % 4) * TILE, Math.floor(l.mask / 4) * TILE, TILE, TILE, x, y, TILE, TILE); return; }
    const img = want(file); if (!img) return;
    if (full) g.drawImage(img, (l.fill % Math.max(1, Math.round(img.width / TILE))) * TILE, 0, TILE, TILE, x, y, TILE, TILE); else g.drawImage(img, (l.mask % 4) * TILE, Math.floor(l.mask / 4) * TILE, TILE, TILE, x, y, TILE, TILE);
  };
}
/** The ground of `map` in the new look. `want(file)`: its picture, or null while it loads. `calm()`: less movement;
 * `snow`: the land lies under snow. Returns { files, ready(), drawer }. */
export function landOf({ map, want, calm = () => false, snow = false, theme = map.theme }) {
  const lies = groundDecals(map), files = new Set([...lies.values()].filter(Boolean).map((n) => n.file));
  for (const id of new Set([...map.tiles, map.base, ...(map.under || []).flat()].filter(Boolean))) for (const s of [SHEETS[id], id === "bridge" ? SHEETS.bridge_v : null]) if (s) { files.add(s.edges); files.add(s.fill); if (s.anim) { files.add(s.edges.replace(".png", "_anim.png")); files.add(s.fill.replace(".png", "_anim.png")); } }
  for (const d of map.decals || []) if (DECALS[d.id]) files.add(DECALS[d.id].art);
  const decals = (g, x0 = -1e9, y0 = -1e9, w = 2e9, h = 2e9) => {
    for (const d of map.decals || []) {
      if (lies.has(d)) { const n = lies.get(d), im = n && want(n.file); if (im && n.cx + 16 > x0 && n.cx - 16 < x0 + w && n.foot > y0 && n.foot - 32 < y0 + h) g.drawImage(im, n.cx - (im.width >> 1), n.foot - im.height); if (!n || im) continue; }
      const info = DECALS[d.id], im = info && want(info.art), [dw, dh] = (info && info.size) || [16, 16]; if (!im || d.x + dw < x0 || d.x > x0 + w || d.y + dh < y0 || d.y > y0 + h) continue;
      if (d.flip) { g.save(); g.translate(d.x + dw, d.y); g.scale(-1, 1); g.drawImage(im, (d.v || 0) * dw, 0, dw, dh, 0, 0, dw, dh); g.restore(); } else g.drawImage(im, (d.v || 0) * dw, 0, dw, dh, d.x, d.y, dw, dh);
    }
  };
  const ready = () => [...files].reduce((ok, f) => !!want(f) && ok, true); // (all of them asked for at once)
  const own = theme === map.theme ? map : { ...map, theme }, drawer = softDrawer({ map: own, BM, want, ready, layer: layerWith(want, snow), decals, calm: true, still: calm, water: { calm, theme: snow ? "snow" : theme === "night" ? "meadow" : theme } });
  return { files: () => [...files, ...drawer.files()], ready, drawer };
}

/** A still picture of the ground of `map`, w x h px from (x0, y0), onto `g` (already moved so that the map's px fit).
 * `load(file)`: a promise of its picture. */
export async function landPicture(g, map, x0, y0, w, h, load) {
  const art = new Map(), want = (f) => art.get(f) || null, land = landOf({ map, want, calm: () => true });
  await Promise.all([...new Set(land.files())].map(async (f) => { const im = await load(f).catch(() => null); if (im) art.set(f, im); }));
  if (!land.drawer.paint(g)) return false;
  const v = { x: Math.max(0, x0), y: Math.max(0, y0), w: w - 1, h: h - 1 }; g.save(); land.drawer.step(v); land.drawer.moving(g, v, 0); g.restore();
  return true;
}

/** An open lawn (under snow: a snowfield) of w x h px for the farm page's field: `get()` its canvas, null while it is made. */
export function lawn(load) {
  let key = "", pic = null;
  return (w, h, snow) => {
    const now = `${w}x${h}${snow}`; if (now === key) return pic;
    key = now; pic = null;
    const cols = Math.ceil(w / TILE) + 1, rows = Math.ceil(h / TILE) + 1, base = snow ? "snow" : "grass", tiles = new Array(cols * rows).fill(base);
    const c = document.createElement("canvas"); c.width = w; c.height = h; const g = c.getContext("2d"); g.imageSmoothingEnabled = false;
    landPicture(g, { seed: "lawn", seedNum: 20261228, theme: "meadow", cols, rows, base, tiles, propTiles: tiles.map(() => null), under: null, props: [], decals: [] }, 0, 0, w, h, load).then((ok) => { if (ok && key === now) pic = c; }).catch(() => {});
    return null;
  };
}

// ---------- the creature's home ----------
/** Cottage A (game-art/village/cottage_A_thatch.png, 104 x 72; `_snow` under snow): one picture where the walls and the roof
 * of today's stand, the same footprint and door tile (yard.js COTTAGE). Places in the yard's px. */
export const HOME = { file: "village/cottage_A_thatch.png", snow: "village/cottage_A_thatch_snow.png", x: 4, y: -2, w: 104, h: 72, foot: 70,
  smoke: [100, -2], panes: [[29, 52], [83, 52]], lantern: [69, 51] };
/** The yard's map without the old cottage's walls and floor: grass under the new one (a copy; the walking keeps the real one). */
export function clearHome(map, c, grass = "grass") {
  const tiles = map.tiles.slice(), under = map.under ? map.under.slice() : null;
  for (let y = c.y0; y < c.y0 + c.h; y++) for (let x = c.x0; x < c.x0 + c.w; x++) { tiles[y * map.cols + x] = grass; if (under) under[y * map.cols + x] = null; }
  return { ...map, tiles, under };
}
/** The fence's posts and rails in the columns up to `cols`, over what stands behind them (the roof's left tip). */
export function fenceOver(g, map, want, cols, rows, left, snow) {
  const lay = layerWith(want, snow);
  for (let cy = 0; cy <= rows; cy++) for (let cx = 0; cx <= cols; cx++) for (const l of drawCorners(map, cx, cy)) if (l.terrain === "fence") lay(g, l, cx * TILE - TILE / 2 - left, cy * TILE - TILE / 2, 0);
}
/** A thread of smoke from (x, y), `now` in ms; still when it should hold still. */
export function smoke(g, x, y, now, still) {
  for (let i = 0; i < 4; i++) {
    const k = ((still ? 900 : now) / 2600 + i / 4) % 1, a = 0.55 * (1 - k), px = Math.round(x + Math.sin(k * 5 + i) * 2 + k * 8), py = Math.round(y - k * 26), n = 2 + Math.round(k * 3);
    g.fillStyle = `rgba(230, 226, 236, ${a.toFixed(2)})`; g.fillRect(px - n, py - n + 1, n * 2, n * 2 - 2); g.fillRect(px - n + 1, py - n, n * 2 - 2, n * 2);
  }
}
