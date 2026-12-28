// Adventure's new trees, rocks, bushes and mushrooms (prototype "adv_new_props"; the owner approved the drawings on
// 2026-12-28). DRAWING ONLY: a prop keeps its id, its place, the tiles it blocks and how it breaks; it only wears another
// picture (web/game-art/battle/props/<name>.png, standing on the bottom edge of its tile as ever). Which of the pictures,
// a small or a large one, is settled by where it stands: the same on every device, and no two neighbours alike by rule.
import { propFrame } from "./battlemap.js";
import { WATERS } from "./newwater.js";

const hash = (x, y) => { let h = Math.imul(x, 0x27d4eb2d) ^ Math.imul(y, 0x165667b1); h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d); h = Math.imul(h ^ (h >>> 12), 0x297a2d39); return (h ^ (h >>> 15)) >>> 0; };
const at = (n) => `battle/props/${n}.png`;
/** What each prop may wear. `big`: only where nothing blocks the tile on either side (it is a little wider than its tile);
 * `sand`: only on sand (its foot stands in some). Repeated: more often. */
const WEARS = {
  palm: ["palm", "palm_b"], palm_date: ["palm_b", "palm"], palm_small: ["palm_small"],
  tree_willow: ["tree_willow", "tree_willow_b"], tree: ["tree_round", "tree_round_b", "tree_round_c"], tree_round: ["tree_round", "tree_round_b", "tree_round_c"],
  tree_twisted: ["tree_twisted"], tree_birch: ["tree_birch"], pine: ["pine"], pine_tall: ["pine_tall"], mushroom_giant: ["mushroom_giant"],
  rock_big: ["rock_big", "boulder_c"], rock_big_cracked: ["boulder_c", "rock_big"],
  boulder: ["boulder", "boulder_c", "boulder_b"], boulder_mossy: ["boulder_mossy", "boulder_mossy", "boulder_b"],
  rock_big_flat: ["rock_big_flat"], rock_big_cluster: ["rock_big_cluster"], bush_flower: ["bush_flower"], bush_dry: ["bush_dry"],
  reeds: ["reeds", "reeds_b"], great_falls: ["great_falls"],
  bush: ["bush", "bush_b", "bush"], mushroom: ["mushroom_b", "mushroom", "mushroom_b"],
};
export const WEAR_IDS = Object.keys(WEARS);
const BIG = new Set(["boulder_c", "bush_b", "mushroom_b"]), SAND = new Set(["rock_big"]), SANDY = new Set(["sand", "wet_sand", "red_sand"]);
/** Each picture's shadow on the ground: half its width, and how far it falls to the right (px). */
const SHADE = { palm: [15, 7], palm_b: [15, 7], palm_small: [10, 5], tree_willow: [18, 5], tree_willow_b: [18, 5], tree_round: [18, 5], rock_big: [14, 3], boulder: [7, 2], boulder_b: [7, 2], boulder_c: [13, 3], bush: [7, 1], bush_b: [13, 2], mushroom: [5, 2], mushroom_b: [9, 3] };
Object.assign(SHADE, { tree_round_b: [18, 5], tree_round_c: [16, 5], tree_twisted: [17, 5], tree_birch: [9, 3], pine: [11, 4], pine_tall: [12, 5], mushroom_giant: [14, 3],
  rock_big_flat: [13, 3], rock_big_cluster: [14, 3], boulder_mossy: [7, 2], bush_flower: [7, 1], bush_dry: [6, 1], reeds: null, reeds_b: null, great_falls: null }); // (null: it stands in water, or has its own foot)
const FRAMES = { great_falls: 4 }; // (strips; their pace is the prop's own: battlemap.js propFrame, still with "reduce motion")
/** The lily pads: today's picture -> the new one; the strip's cells are made from it (strips). */
const PADS = { "battle/terrain/decal_lily_pads.png": at("lily_pad"), "battle/terrain/prop_lily_pad_big.png": at("lily_pad_big") };
const FALLS_OPEN = ["battle/terrain/prop_great_falls_open.png", [35, 67, 62, 112]]; // (the parted curtain on the cave: today's cave in the new falls until it is drawn; its place in a frame)
export const PICTURES = [...Object.keys(SHADE).map(at), ...Object.values(PADS)];

/** The picture prop `p` ({id, x, y, w}, in tiles) wears on `map`: its name, or null (it keeps today's). */
export function wears(map, p) {
  const list = WEARS[p.id]; if (!list) return null;
  const x = p.x | 0, y = p.y | 0, w = p.w || 1, i = y * map.cols + x, busy = (k) => !!(map.propTiles && map.propTiles[k]);
  const wide = w > 1 || (x > 0 && x < map.cols - 1 && !busy(i - 1) && !busy(i + 1)), sandy = SANDY.has(map.tiles[i]);
  const may = list.filter((n) => (!BIG.has(n) || wide) && (!SAND.has(n) || sandy));
  return may.length ? may[hash(x, y) % may.length] : list.find((n) => !BIG.has(n)) || list[0];
}

/** Whether mark `d` ({x, y} px) lies on water. */
export const afloat = (map, d) => !!WATERS[map.tiles[((d.y + 8) >> 4) * map.cols + ((d.x + 8) >> 4)]];

/** The drawer for one map. `want(file)`: a picture, or null until it is in. */
export function propsDrawer({ map, want, calm = () => false }) {
  const ask = new Set((map.props || []).flatMap((p) => WEARS[p.id] || [])); for (const n of ask) want(at(n));
  if ((map.decals || []).some((d) => d.id === "lily_pads")) want(PADS["battle/terrain/decal_lily_pads.png"]);
  const got = new Map();
  const nameOf = (p) => { const k = `${p.id},${p.x},${p.y}`; let n = got.get(k); if (n === undefined) got.set(k, (n = wears(map, p))); return n; };
  /** The picture `p` wears now, or null: today's then. */
  const picture = (p) => { const n = nameOf(p); return n ? want(at(n)) : null; };
  const made = new Map(), blank = (w, h) => { const c = document.createElement("canvas"); c.width = w; c.height = h; const g = c.getContext("2d"); g.imageSmoothingEnabled = false; return [c, g]; };
  /** The new picture in the place of today's `file`, laid out as that strip is, or null (not one of these, or not in yet).
   * `d`: which mark on the ground it is: a pad on the mud (Mistmere's stand-in for its moon lilies) keeps today's small one. */
  function swap(file, d = null) {
    const from = PADS[file]; if (!from || (d && !afloat(map, d))) return null; if (made.has(file)) return made.get(file);
    const img = want(from); if (!img) return null;
    const w = img.width, h = img.height, big = w > 16, [c, g] = blank(w * (big ? 3 : 4), h);
    if (!big) for (let k = 0; k < 4; k++) { g.save(); g.translate(k * w + (k & 1 ? w : 0), 0); if (k & 1) g.scale(-1, 1); g.drawImage(img, 0, 0); g.restore(); } // (four looks: the pad and its mirror image)
    else { g.drawImage(img, 0, 0); for (const k of [1, 2]) for (let x = 0; x < w; x++) { const d = Math.round(4 * (k === 1 ? 1 - x / (w - 1) : x / (w - 1))); g.drawImage(img, x, 0, 1, h - d, k * w + x, d, 1, h - d); } } // (tipping left, right: that end dips under)
    made.set(file, c); return c;
  }
  /** The falls with the curtain parted on the cave. */
  function parted(img) {
    if (made.has("open")) return made.get("open");
    const old = want(FALLS_OPEN[0]); if (!old) return img;
    const [c, g] = blank(img.width, img.height), fw = img.width / 4, [x0, y0, x1, y1] = FALLS_OPEN[1]; g.drawImage(img, 0, 0);
    for (let k = 0; k < 4; k++) for (let y = y0; y < y1; y++) { const r = (x1 - x0) / 2, u = Math.max(0, (y0 + 13 - y) / 13), half = Math.round(r * Math.sqrt(1 - u * u)), x = Math.round((x0 + x1) / 2) - half; if (half) g.drawImage(old, k * fw + x, y, half * 2, 1, k * fw + x, y, half * 2, 1); }
    made.set("open", c); return c;
  }
  /** Draws `p` with its shadow; false when it keeps today's picture. `alpha(cx, bottom, w, h)`: how see-through it is (a crown over the player). */
  function draw(ctx, p, tile, alpha, now = 0) {
    let img = picture(p); if (!img) return false; if (p.alt && p.id === "great_falls") img = parted(img);
    const cx = Math.round(p.x * tile + (p.w * tile) / 2), bottom = (p.y + 1) * tile, shade = SHADE[nameOf(p)], n = FRAMES[nameOf(p)] || 1, fw = img.width / n;
    ctx.save(); if (alpha) ctx.globalAlpha = alpha(cx, bottom, fw, img.height);
    if (shade) {
      const [r, off] = shade, h = Math.max(2, Math.round(r * 0.22)); ctx.fillStyle = "rgba(20, 10, 38, .43)"; // (row by row: hard pixels, as today's shadows are)
      for (let y = -h; y <= h; y++) { const half = Math.round(r * Math.sqrt(1 - (y / (h + 0.5)) ** 2)); ctx.fillRect(cx + off - half, bottom - h - 1 + y, half * 2, 1); }
    }
    ctx.translate(cx, bottom); if (p.flip) ctx.scale(-1, 1);
    ctx.drawImage(img, (n > 1 ? propFrame(p, now, calm()) : 0) * fw, 0, fw, img.height, -Math.round(fw / 2), -img.height, fw, img.height); ctx.restore();
    return true;
  }
  return { draw, picture, swap };
}
