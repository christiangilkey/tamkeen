// Adventure's new trees, rocks, bushes and mushrooms (prototype "adv_new_props"; the owner approved the drawings on
// 2026-12-28). DRAWING ONLY: a prop keeps its id, its place, the tiles it blocks and how it breaks; it only wears another
// picture (web/game-art/battle/props/<name>.png, standing on the bottom edge of its tile as ever). Which of the pictures,
// a small or a large one, is settled by where it stands: the same on every device, and no two neighbours alike by rule.
const hash = (x, y) => { let h = Math.imul(x, 0x27d4eb2d) ^ Math.imul(y, 0x165667b1); h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d); h = Math.imul(h ^ (h >>> 12), 0x297a2d39); return (h ^ (h >>> 15)) >>> 0; };
const at = (n) => `battle/props/${n}.png`;
/** What each prop may wear. `big`: only where nothing blocks the tile on either side (it is a little wider than its tile);
 * `sand`: only on sand (its foot stands in some). Repeated: more often. */
const WEARS = {
  palm: ["palm", "palm_b"], palm_date: ["palm_b", "palm"], palm_small: ["palm_small"],
  tree_willow: ["tree_willow", "tree_willow_b"], tree: ["tree_round"], tree_round: ["tree_round"],
  rock_big: ["rock_big", "boulder_c"], rock_big_cracked: ["boulder_c", "rock_big"],
  boulder: ["boulder", "boulder_c", "boulder_b"], boulder_mossy: ["boulder_b", "boulder", "boulder_c"],
  bush: ["bush", "bush_b", "bush"], mushroom: ["mushroom_b", "mushroom", "mushroom_b"],
};
export const WEAR_IDS = Object.keys(WEARS);
const BIG = new Set(["boulder_c", "bush_b", "mushroom_b"]), SAND = new Set(["rock_big"]), SANDY = new Set(["sand", "wet_sand", "red_sand"]);
/** Each picture's shadow on the ground: half its width, and how far it falls to the right (px). */
const SHADE = { palm: [15, 7], palm_b: [15, 7], palm_small: [10, 5], tree_willow: [18, 5], tree_willow_b: [18, 5], tree_round: [18, 5], rock_big: [14, 3], boulder: [7, 2], boulder_b: [7, 2], boulder_c: [13, 3], bush: [7, 1], bush_b: [13, 2], mushroom: [5, 2], mushroom_b: [9, 3] };
export const PICTURES = Object.keys(SHADE).map(at);

/** The picture prop `p` ({id, x, y, w}, in tiles) wears on `map`: its name, or null (it keeps today's). */
export function wears(map, p) {
  const list = WEARS[p.id]; if (!list) return null;
  const x = p.x | 0, y = p.y | 0, w = p.w || 1, i = y * map.cols + x, busy = (k) => !!(map.propTiles && map.propTiles[k]);
  const wide = w > 1 || (x > 0 && x < map.cols - 1 && !busy(i - 1) && !busy(i + 1)), sandy = SANDY.has(map.tiles[i]);
  const may = list.filter((n) => (!BIG.has(n) || wide) && (!SAND.has(n) || sandy));
  return may.length ? may[hash(x, y) % may.length] : list.find((n) => !BIG.has(n)) || list[0];
}

/** The drawer for one map. `want(file)`: a picture, or null until it is in. */
export function propsDrawer({ map, want }) {
  for (const f of PICTURES) want(f);
  const got = new Map();
  const nameOf = (p) => { const k = `${p.id},${p.x},${p.y}`; let n = got.get(k); if (n === undefined) got.set(k, (n = wears(map, p))); return n; };
  /** The picture `p` wears now, or null: today's then. */
  const picture = (p) => { const n = nameOf(p); return n ? want(at(n)) : null; };
  /** Draws `p` with its shadow; false when it keeps today's picture. `alpha(cx, bottom, w, h)`: how see-through it is (a crown over the player). */
  function draw(ctx, p, tile, alpha) {
    const img = picture(p); if (!img) return false;
    const cx = Math.round(p.x * tile + (p.w * tile) / 2), bottom = (p.y + 1) * tile, [r, off] = SHADE[nameOf(p)];
    ctx.save(); if (alpha) ctx.globalAlpha = alpha(cx, bottom, img.width, img.height);
    ctx.fillStyle = "rgba(20, 10, 38, .43)";
    const h = Math.max(2, Math.round(r * 0.22)); // (row by row: hard pixels, as today's shadows are)
    for (let y = -h; y <= h; y++) { const half = Math.round(r * Math.sqrt(1 - (y / (h + 0.5)) ** 2)); ctx.fillRect(cx + off - half, bottom - h - 1 + y, half * 2, 1); }
    ctx.translate(cx, bottom); if (p.flip) ctx.scale(-1, 1);
    ctx.drawImage(img, -Math.round(img.width / 2), -img.height); ctx.restore();
    return true;
  }
  return { draw, picture };
}
