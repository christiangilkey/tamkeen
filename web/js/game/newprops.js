// Adventure's new trees, rocks, bushes and mushrooms (prototype "adv_new_props"; the owner approved the drawings on
// 2026-12-28). DRAWING ONLY: a prop keeps its id, its place, the tiles it blocks and how it breaks; it only wears another
// picture (web/game-art/battle/props/<name>.png, standing on the bottom edge of its tile as ever). Which of the pictures,
// a small or a large one, is settled by where it stands: the same on every device, and no two neighbours alike by rule.
import { feature } from "../prototype.js";
import { propFrame } from "./battlemap.js";
import { NOT_IN_SNOW } from "./snowground.js";
import { snowOf } from "./snowmap.js";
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

/** The market's pieces and the rocks, crystals and dead wood Chris approved on 2026-12-28 (prototype "new_ground"), one
 * picture each, its shadow on the ground in it. Everywhere such a prop stands: fights, the yard, the village. */
export const PIECES = new Set(("table counter shelf desk sign_tavern sign_bakery sign_potion sign_smith stall_bread vendor_cart barrel well crate haystack "
  + "tree_bare_snowy tree_dead stump_big log_mossy driftwood_arch balanced_rock rock_big_sandstone boulder_ice rock_big_ice stalagmite crystal crystal_pink obsidian obsidian_big pillar pillar_fallen jar_stack mooring_post water_wheel mushroom mushroom_giant bush bush_flower "
  + "pine pine_tall pine_snowy tree_birch standing_stone "
  + "stall stall_cloth tree tree_autumn tree_fruit tree_tall tree_poplar tree_round tree_twisted tree_willow").split(" ")); // (this line: approved 2026-12-29, "Your trees look great", "Add the new stands")
/** Those whose file has a name of its own (adv_new_props has an earlier one under theirs), and the bush under snow. */
const NAMED = { mushroom: "mushroom_violet", mushroom_giant: "mushroom_teal", bush: "bush_plain", bush_flower: "bush_blossom", pine: "pine_full", pine_tall: "pine_full_tall", tree_birch: "birch",
  tree: "tree_oak", tree_autumn: "tree_oak_autumn", tree_fruit: "tree_oak_fruit", tree_round: "tree_leafy", tree_twisted: "tree_bent", tree_willow: "tree_weeping" },
  SNOWED = { bush: "bush_snow", stall: "stall_snow", stall_cloth: "stall_cloth_snow", stall_bread: "stall_bread_snow" };
/** Pieces with a second picture, by where they stand: standing stones of two shapes, so that a pair is never twins; a birch in
 * every two already yellow, on the maps that have autumn trees. */
const inSnow = (n) => (p) => (p.theme === "snow" ? n : null); // (a fight on snow: the pines with snow on them, not the green ones)
const OTHER = { tree: (p) => (p.theme === "snow" ? "tree_bare_snowy" : null), pine: inSnow("pine_snowy"), pine_tall: inSnow("pine_full_tall_snow"), tree_round: (p) => ["tree_leafy", "tree_leafy_b", "tree_leafy_c"][hash(p.x, p.y) % 3], tree_willow: (p) => (hash(p.x, p.y) & 1 ? "tree_weeping_b" : null),
  standing_stone: (p) => (((p.x + (p.y >> 2)) & 1) !== (p.flip ? 1 : 0) ? "standing_stone_2" : null), tree_birch: (p) => (AUTUMN.has(p.theme) && hash(p.x, p.y) & 1 ? "birch_autumn" : null) }, AUTUMN = new Set(["forest", "ruins"]);
/** Strips: how many looks; the second is the lit one (a prop that is `alt`). */
const LOOKS = { standing_stone: 2 };
/** The rune stones that light up (advchests-draw.js, advsecrets-draw.js): dark, three steps up, full, a step down, 120 ms each. */
export const RUNES = { word: at("word_stone"), stone: at("standing_stone"), stone2: at("standing_stone_2") };
const glowOf = (f) => f.replace(".png", "_glow.png"), litAt = new Map();
/** The green trees' own snowy pictures that are in (winterOf). */
export const SNOWY_IN = new Set(["tree_oak_snow", "tree_leafy_snow", "tree_leafy_b_snow", "tree_leafy_c_snow", "tree_poplar_snow", "tree_tall_snow", "birch_snow", "pine_full_tall_snow"]); // (another: its file in battle/props/ and its name here)
/** What stands in the boss rooms and the areas round them, in PixelLab's drawings (prototype "arena_things", approved 2026-12-30), larger
 * than today's: [frames, rows under the foot]. The last frame is the still one. The tiles it blocks stay today's. */
export const THINGS = { snow_boulder: [1, 0], geode: [1, 0], singing_crystal: [4, 2], stalactite: [1, 0], glow_thread: [1, 0], jar_cart: [1, 0], signal_horn: [1, 0],
  collector_banner: [1, 0], book_stack: [1, 0], tall_clock: [1, 0], gargoyle_spout: [4, 2], drowned_candles: [4, 2] };
const thingOf = (id, p) => { const [n, under] = THINGS[id]; return { file: at(id === "book_stack" && p && hash(p.x | 0, p.y | 0) & 1 ? "book_heap" : id), under, snowy: false, looks: n, look: n - 1, moves: n > 1 }; };
/** Which look of `piece` to show now: the moving ones (candles, water, singing crystals) go round slowly, not all in step. */
export const lookNow = (piece, p, ms, still = false) => (piece.moves && !still ? (Math.floor(ms / 210) + (p.x | 0) * 3 + (p.y | 0)) % piece.looks : piece.look || 0);
export const PIECE_FILES = [...new Set([...[...PIECES].map((id) => NAMED[id] || id), ...Object.values(SNOWED), "standing_stone_2", "birch_autumn", "tree_leafy_b", "tree_leafy_c", "tree_weeping_b", ...SNOWY_IN])].map(at).concat(Object.keys(THINGS).map(at), at("book_heap"), RUNES.word, ...Object.values(RUNES).map(glowOf));
/** Draws rune stone `file` with its foot on (x, foot). `cell`: which of its looks it wears; `key`: whose light it is (lighting up is
 * seen once); false: the picture isn't in, or the switch is off. */
export function drawRune(g, want, file, { key, lit, cell, x, foot, now, still = false }) {
  if (!feature("new_ground")) return false;
  const img = want(file), glow = still ? null : want(glowOf(file)); if (!img) return false;
  if (!still) { if (!lit) litAt.delete(key); else if (!litAt.has(key)) litAt.set(key, now); }
  const k = lit && !still && glow ? Math.floor((now - litAt.get(key)) / 120) : 9;
  g.drawImage(k < 6 ? glow : img, (k < 6 ? k : cell) * 22, 0, 22, img.height, Math.round(x) - 11, Math.round(foot) + 2 - img.height, 22, img.height); return true;
}
/** The stone with a sign on it in the village, on the trail and on the elder's hilltop (cave/waystone.png): Chris's new word
 * stone in its place, dark or lit as ever, its foot on (x, foot). Off, or until it is in: today's (two looks of 16 px: lit, dark). */
export function signStone(g, img, { lit, x, foot }) {
  if (drawRune(g, img, RUNES.word, { key: "sign", lit, cell: lit ? 1 : 0, x, foot, now: 0, still: true })) return;
  const way = img("cave/waystone.png"); if (way) g.drawImage(way, lit ? 0 : 16, 0, 16, way.height, Math.round(x - 8), Math.round(foot) - way.height, 16, way.height);
}
/** How many rows of shadow lie under each one's foot: it is drawn that much lower, so its foot stands where today's does. */
const UNDER = (id) => FOOT[id] ?? 2, FOOT = { haystack: 0, stall: 3, stall_cloth: 3, stall_bread: 3, tree: 3, tree_autumn: 3, tree_fruit: 3, tree_tall: 3, tree_poplar: 3, tree_round: 0, tree_twisted: 0, tree_willow: 0 };
/** The new picture of prop `id` ({file, under}), or null: it keeps today's. */
/** `p`: the prop itself ({x, y, alt, theme}), where a piece has more than one picture. */
export const pieceOf = (id, snow = false, p = null) => (Object.hasOwn(THINGS, id) && feature("arena_things") ? thingOf(id, p) : PIECES.has(id) && feature("new_ground") ? { file: at((snow && SNOWED[id]) || (p && OTHER[id] && OTHER[id](p)) || NAMED[id] || id), under: UNDER(id), snowy: !!(snow && SNOWED[id]), looks: LOOKS[id] || 1, look: LOOKS[id] && p && p.alt ? 1 : 0 } : null);
const MORE = { tree: ["tree_bare_snowy"], pine: ["pine_snowy"], pine_tall: ["pine_full_tall_snow"], tree_birch: ["birch_autumn"], standing_stone: ["standing_stone_2"], tree_round: ["tree_leafy", "tree_leafy_b", "tree_leafy_c"], tree_willow: ["tree_weeping_b"] };
/** The files pieces of prop `id` may ask for. */
export const pieceFiles = (id) => (pieceOf(id) ? [pieceOf(id).file, ...(id === "book_stack" ? [at("book_heap")] : []), ...(OTHER[id] ? MORE[id].map(at) : [])] : []);
/** The same where nobody fights: the approved rocks too. */
export const quietFiles = (id) => { const f = pieceFiles(id); return f.length ? f : rockFiles(id); };
/** Inside the Marid's lamp (map.rooms, bossplaces.js) a hanging oil lamp stands where a stone post and its brazier did: in the
 * middle of their two tiles, both of which stay solid. The prop's own piece there, `null` drawn as nothing; undefined: as ever. */
export function lampPiece(map, p) {
  const id = p.adv || p.id; if (id !== "carved_post" && id !== "temple_brazier") return undefined;
  if (!feature("adv_ground_calm") || !(map.rooms || []).some((r) => r.id === "lamp_heart" && p.y >= r.y0 && p.y < r.y1)) return undefined;
  return id === "temple_brazier" ? null : { file: at("brass_lamp"), under: 0, dx: 8, shade: [14, 5] };
}
/** The pictures asked for in place of today's `file`, or just `file` itself. */
export const nowFor = (file) => { const id = (file.match(/^battle\/terrain\/prop_(\w+)\.png$/) || [])[1], now = id ? quietFiles(id) : []; return now.length ? now : [file]; };
/** The approved rocks wherever nobody fights (the yard, the trail, the hilltop, the cave, the fishing spots, the small views of a
 * map): one picture of WEARS each, by its place, its shadow drawn under it. Under snow a small one wears today's cap of snow, a
 * pixel lower. In a fight propsDrawer chooses (a wide one where there is room). */
const ROCKS = { boulder: ["boulder", "boulder_b"], boulder_mossy: ["boulder_mossy", "boulder_b"], rock_big: ["boulder_c"], rock_big_cracked: ["boulder_c"], rock_big_flat: ["rock_big_flat"], rock_big_cluster: ["rock_big_cluster"] };
export function rockOf(id, snow = false, p = null) {
  const list = feature("new_ground") && Object.hasOwn(ROCKS, id) ? ROCKS[id] : null; if (!list) return null;
  const n = list[p ? hash(p.x | 0, p.y | 0) % list.length : 0], r = SHADE[n][0];
  return { file: at(n), under: 0, snowy: false, looks: 1, look: 0, shade: [r, Math.max(2, Math.round(r * 0.22))], cap: snow && id === "boulder" ? "battle/terrain/prop_boulder_snow.png" : null };
}
const rockFiles = (id) => (rockOf(id) ? ROCKS[id].map(at) : []);
/** WINTER: what the green trees and bushes of the yard, the village, the trail and the ponds wear under snow (snowmap.js keeps what
 * each one `was`): each keeps its kind, its own picture with
 * snow on it, `<its picture>_snow`; the fruit tree is a plain oak then, a pine the approved snowy pine, and a tree without one yet
 * (the willow) the approved bare tree. The foot is where it was: they are counted from the bottom. false: December's frosted trees. */
export const WINTER = true;
const WINTRY_NOW = { tree: 1, tree_round: 1, tree_poplar: 1, tree_tall: 1, tree_birch: 1, pine_tall: 1, tree_fruit: "tree_oak_snow", tree_willow: "tree_bare_snowy", pine: "pine_snowy", bush_flower: "bush_snow" }, BARE = "tree_bare_snowy";
export function winterOf(p) {
  if (!WINTER || !p.was || !WINTRY_NOW[p.was]) return null; const now = pieceOf(p.was, false, p); if (!now) return null;
  const own = now.file.slice(13, -4) + "_snow";
  const n = SNOWY_IN.has(own) ? own : WINTRY_NOW[p.was] === 1 ? BARE : WINTRY_NOW[p.was]; return { ...now, file: at(n), under: n === BARE || n === "pine_snowy" ? 2 : now.under, looks: 1, look: 0 };
}
/** Whether prop `id` keeps today's picture under snow: today's has snow drawn on it (snowmap.js), its new one none yet. */
const keeps = (id, snow, art) => snow && !SNOWED[id] && !!snowOf(art);
/** The picture prop `p` (its table entry `info`) is drawn with: its piece, or null for today's `info.art`. */
export const standIn = (p, info, snow = false) => (snow && winterOf(p)) || rockOf(p.id, snow, p) || (keeps(p.id, snow, info.art) ? null : pieceOf(p.id, snow, p));
/** The shadow under a piece that has none in its picture: `r` px to each side, `h` up and down, round (0, -2). */
export function shadeUnder(ctx, [r, h]) { ctx.fillStyle = "rgba(20, 10, 38, .43)"; for (let y = -h; y <= h; y++) { const half = Math.round(r * Math.sqrt(1 - (y / (h + 0.5)) ** 2)); ctx.fillRect(-half, y - 2, half * 2, 1); } }
/** Draws it, foot on (cx, bottom). `cap`: the snow on it (piece.cap's picture), when it has some. */
export function drawPiece(ctx, img, piece, cx, bottom, { flip = false, alpha = 1, cap = null } = {}) {
  if (!flip && alpha === 1 && !piece.shade) { const w = img.width / (piece.looks || 1); ctx.drawImage(img, (piece.look || 0) * w, 0, w, img.height, Math.round(cx) + (piece.dx || 0) - Math.round(w / 2), bottom + piece.under - img.height, w, img.height); return; } // (nearly all of them: nothing to set up and put back)
  ctx.save(); if (alpha !== 1) ctx.globalAlpha *= alpha; ctx.translate(Math.round(cx) + (piece.dx || 0), bottom + piece.under);
  if (piece.shade) shadeUnder(ctx, piece.shade);
  if (flip) ctx.scale(-1, 1);
  const fw = img.width / (piece.looks || 1); ctx.drawImage(img, (piece.look || 0) * fw, 0, fw, img.height, -Math.round(fw / 2), -img.height, fw, img.height);
  if (cap) ctx.drawImage(cap, -Math.round(cap.width / 2), 1 - cap.height); ctx.restore();
}

/** Flower beds and mushroom groups in the grass (the same switch): each stands where today's map has laid a small flower or
 * mushroom, never more of them; `size` px it needs free round its foot. */
const BEDS = { flowers: ["small_daisy_51", "small_poppy_48", "small_pink_56", "small_daisy_61", "small_poppy_36", "small_pink_39", "small_daisy_8", "small_poppy_13", "small_pink_33"], mushrooms: ["mushrooms_55", "mushrooms_50", "mushrooms_3"] };
const GROWS = new Set(["grass", "moss_grass", "flowers"]);
/** What lies on the ground of `map` in the new look: Map(decal -> { file } the picture it wears | null it is left out). */
export function groundDecals(map) {
  const out = new Map(); if (!feature("new_ground")) return out;
  const T = 16, tile = (x, y) => map.tiles[(y >> 4) * map.cols + (x >> 4)], took = [];
  (map.decals || []).forEach((d, k) => {
    if (NOT_IN_SNOW.has(d.id) && tile(d.x + 8, d.y + 8) === "snow") { out.set(d, null); return; } // (nothing green pokes out of the snow)
    if (d.id === "pebbles" && k % 2 && GROWS.has(tile(d.x + 8, d.y + 8))) { out.set(d, null); return; } // (the grass has pebbles of its own now: half of today's)
    const list = BEDS[d.id]; if (!list || !GROWS.has(tile(d.x + 8, d.y + 12))) return;
    const half = d.id === "flowers" ? 13 : 9, tall = d.id === "flowers" ? 26 : 17, cx = d.x + 8, foot = d.y + 15, r = [cx - half, foot - tall, cx + half, foot]; if (r[0] < 0 || r[1] < 0 || r[2] >= map.cols * T || r[3] >= map.rows * T) return;
    for (let y = r[1]; ; y = Math.min(r[3], y + 8)) { let ok = true; for (let x = r[0]; ; x = Math.min(r[2], x + 8)) { const i = (y >> 4) * map.cols + (x >> 4); if (!GROWS.has(map.tiles[i]) || (map.propTiles && map.propTiles[i])) ok = false; if (x === r[2]) break; } if (!ok) return; if (y === r[3]) break; } // (never on a path, in a pool or under a prop)
    for (const p of map.props || []) { const px = p.x * T + (p.w || 1) * 8, py = (p.y + 1) * T; if (Math.abs(px - cx) < half + 10 + (p.w || 1) * 6 && py > r[1] - 4 && py < foot + 40) return; }
    if (took.some((q) => r[0] < q[2] && q[0] < r[2] && r[1] < q[3] && q[1] < r[3])) { out.set(d, null); return; }
    took.push(r); out.set(d, { file: `battle/things/${list[hash(d.x, d.y) % list.length]}.png`, cx, foot });
  });
  return out;
}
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
  const list = WEARS[p.id]; if (!list || (PIECES.has(p.id) && feature("new_ground"))) return null; // (a piece of its own then)
  const x = p.x | 0, y = p.y | 0, w = p.w || 1, i = y * map.cols + x, busy = (k) => !!(map.propTiles && map.propTiles[k]);
  const wide = w > 1 || (x > 0 && x < map.cols - 1 && !busy(i - 1) && !busy(i + 1)), sandy = SANDY.has(map.tiles[i]);
  const may = list.filter((n) => (!BIG.has(n) || wide) && (!SAND.has(n) || sandy));
  return may.length ? may[hash(x, y) % may.length] : list.find((n) => !BIG.has(n)) || list[0];
}

/** Whether mark `d` ({x, y} px) lies on water. */
export const afloat = (map, d) => !!WATERS[map.tiles[((d.y + 8) >> 4) * map.cols + ((d.x + 8) >> 4)]];

/** The drawer for one map. `want(file)`: a picture, or null until it is in. */
export function propsDrawer({ map, want, calm = () => false }) {
  const later = (id) => PIECES.has(id) && feature("new_ground"); // (chosen since: pieceOf's)
  const ask = new Set((map.props || []).flatMap((p) => (later(p.id) ? [] : WEARS[p.id] || []))); for (const n of ask) want(at(n));
  if ((map.decals || []).some((d) => d.id === "lily_pads")) want(PADS["battle/terrain/decal_lily_pads.png"]);
  const got = new Map(), known = new WeakMap(); // (by the place, however often the prop is handed over; and the very same prop at once)
  const nameOf = (p) => { let n = known.get(p); if (n !== undefined) return n; const k = `${p.id},${p.x},${p.y}`; n = got.get(k); if (n === undefined) got.set(k, (n = later(p.id) ? null : wears(map, p))); known.set(p, n); return n; };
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
  /** A shadow `r` px to each side and `h` up and down, made once (row by row: hard pixels, as today's shadows are). */
  const shadows = new Map();
  function shadowOf(r, h) {
    let c = shadows.get(r); if (c) return c; let g; [c, g] = blank(2 * r, 2 * h + 1); g.fillStyle = "rgba(20, 10, 38, .43)";
    for (let y = -h; y <= h; y++) { const half = Math.round(r * Math.sqrt(1 - (y / (h + 0.5)) ** 2)); g.fillRect(r - half, h + y, half * 2, 1); }
    shadows.set(r, c); return c;
  }
  /** Draws `p` with its shadow; false when it keeps today's picture. `alpha(cx, bottom, w, h)`: how see-through it is (a crown over the player). */
  function draw(ctx, p, tile, alpha, now = 0) {
    let img = picture(p); if (!img) return !!nameOf(p) && feature("new_ground"); /* (on its way: never the old one for a moment first) */ if (p.alt && p.id === "great_falls") img = parted(img);
    const cx = Math.round(p.x * tile + (p.w * tile) / 2), bottom = (p.y + 1) * tile, shade = SHADE[nameOf(p)], n = FRAMES[nameOf(p)] || 1, fw = img.width / n;
    ctx.save(); if (alpha) ctx.globalAlpha = alpha(cx, bottom, fw, img.height);
    if (shade) {
      const [r, off] = shade, h = Math.max(2, Math.round(r * 0.22)); ctx.drawImage(shadowOf(r, h), cx + off - r, bottom - 2 * h - 1);
    }
    ctx.translate(cx, bottom); if (p.flip) ctx.scale(-1, 1);
    ctx.drawImage(img, (n > 1 ? propFrame(p, now, calm()) : 0) * fw, 0, fw, img.height, -Math.round(fw / 2), -img.height, fw, img.height); ctx.restore();
    return true;
  }
  return { draw, picture, swap };
}
