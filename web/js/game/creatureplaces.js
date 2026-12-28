// Where each creature is shown on the Creatures page (prototype "creatures_lively"; drawn by creatures-lively.js):
// a small window onto its own element's ground, the same ground the battles are fought on, where it stands, looks
// about, walks a little and now and then shows off. Pure: no screen code, nothing saved, nothing paid.
//
// Each element has one small arena of its own (battlemap.generateMap, the theme its champions fight in). A creature's
// window is a piece of it, chosen by the creature's own seed, so the same creature is always found in the same spot
// and two creatures of one element are in different parts of the same land.
import { PROPS, TILE, WATERY, canStand, generateMap, tileAt } from "./battlemap.js";
import { GROUND_LUM, groundLum } from "./darkrim.js";
import { GROWN, STAGES } from "./data.js";

/** The land of each element: the arena theme its ground is drawn from. */
export const PLACE = { ember: "volcanic", tide: "shore", grove: "meadow", spark: "cave", stone: "ruins", dusk: "night" };
export const PLACE_SIZE = { cols: 40, rows: 24 }; // tiles: small, so it is made in a few hundredths of a second
/**
 * What says "this element" at a glance, so a window is chosen where some of it shows: water for Tide, lava and coals
 * for Ember, crystals for Spark, old walls and pillars for Stone, flowers and trees for Grove, toadstools, dead trees
 * and shade for Dusk. `tiles`: grounds; `props`: things standing on it (a prop's kind, or its id).
 */
export const SIGNS = {
  ember: { tiles: ["lava", "coals", "cooled_crust"], props: ["obsidian", "obsidian_big", "tree_charred", "charred_shrub"] },
  tide: { tiles: ["shallows", "deep_water", "wet_sand", "rock_pool", "kelp_bed"], props: ["palm", "palm_small", "palm_date"] },
  grove: { tiles: ["flowers", "tall_grass", "moss_grass"], props: ["tree", "bush_flower", "bush", "log_mossy", "stump_mossy"] },
  spark: { tiles: ["crystals", "mineral_pool"], props: ["crystal", "crystal_pink", "crystal_cluster", "stalagmite"] },
  stone: { tiles: ["cobbles", "wall", "cracked_wall", "stone_floor"], props: ["pillar", "pillar_fallen", "boulder", "boulder_mossy", "statue", "rock_big"] },
  dusk: { tiles: ["shadow"], props: ["mushroom", "mushroom_giant", "tree_dead_tall", "tree_dead_broken", "tree_dead"] },
};
export const SIGN_SHARE = 0.3;      // the share of a window its element's own ground should fill, when it can
export const SIGN_LEAST = 0.05;     // under this share, the window hardly shows the element's ground at all
/** The light of a land, laid over its ground and what stands on it (never over the creature): Dusk's is night. */
export const PLACE_LIGHT = { dusk: { color: "#141046", alpha: 0.46 } };
/** The same behind a dark creature (darkrim.js; only with its new look): a lighter night, so it stands out against it. */
export const PLACE_LIGHT_DARK = { dusk: { color: "#141046", alpha: 0.2 } };
const PLACE_SEED = 11;

export const WALK_SPEED = 22;       // art px a second: a stroll
export const REST_S = [2.2, 6];     // it stands this long between doing things
export const SHOW_S = 0.7;          // how long a show-off lasts (its element's own flourish: creatures-lively.js)
export const SHOW_SHARE = 0.22;     // how often, of the times it does something
export const FEET_AT = 0.82;        // where it first stands: this far down its window, or lower (feetAt)
export const ROOM = { side: 44, head: 88 }; // art px a creature needs each side of its middle and above its feet, until its own size is known
const FOOT_ROOM = 5;
/** How far down a window `h` art px high a creature first stands: FEET_AT of the way, and low enough for the tallest
 * creature's head (ROOM.head) when the window has the height for it. */
export const feetAt = (h) => Math.round(Math.max(h * FEET_AT, Math.min(h - 2 * FOOT_ROOM, ROOM.head)));

const HATCH_AT = STAGES.find((s) => s.id === "hatchling").from;
const clamp01 = (v) => Math.max(0, Math.min(1, Number(v) || 0));

/** How near an egg is to hatching, and a creature to fully grown: 0 to 1. */
export const hatchShare = (g) => clamp01((g && g.growth) / HATCH_AT);
export const growShare = (g) => clamp01((g && g.growth) / GROWN);

/** The roster's places in the order the page shows them: the one at home first, then the rest as they are. */
export function order(game) {
  const n = (game && game.roster ? game.roster : []).length;
  const home = Number.isInteger(game && game.active) && game.active >= 0 && game.active < n ? game.active : -1;
  const rest = Array.from({ length: n }, (_, i) => i).filter((i) => i !== home);
  return home < 0 ? rest : [home, ...rest];
}

/**
 * How many screen dots each of the art's is drawn with, near `target`, so that it is a whole number of the device's
 * own dots (`dpr` of them to a screen dot): the pixels stay square on any screen.
 */
export function zoomOf(target, dpr = 1) {
  const d = Number.isFinite(dpr) && dpr > 0 ? dpr : 1;
  return Math.max(1, Math.round(target * d - 0.01)) / d;
}

/** A whole number from a seed and a salt, the same every time. */
export function mix(seed, salt = 0) {
  let x = ((Number(seed) || 0) ^ Math.imul(salt + 1, 0x9e3779b1)) | 0;
  x = Math.imul(x ^ (x >>> 16), 0x85ebca6b);
  x = Math.imul(x ^ (x >>> 13), 0xc2b2ae35);
  return (x ^ (x >>> 16)) >>> 0;
}

const maps = new Map();
/** The land of an element (an unknown one: the meadow), made once. */
export function placeMap(type) {
  const theme = PLACE[type] || "meadow";
  if (!maps.has(theme)) maps.set(theme, generateMap(PLACE_SEED, { theme, ...PLACE_SIZE }));
  return maps.get(theme);
}

/** The elements whose creatures wade: they may stand in the shallows (never in deep water). An egg stays dry. */
export const WADES = new Set(["tide"]);

/** Whether a creature can stand at a point of a land: open ground, nothing standing there, and not water (`wade`:
 * the shallows will do). */
export function openAt(map, x, y, wade = false) {
  if (!canStand(map, x, y)) return false;
  const id = tileAt(map, Math.floor(x / TILE), Math.floor(y / TILE));
  return !WATERY.has(id) || (wade && id === "shallows");
}

const spots = new WeakMap();
/** The good spots of a land: tile centres with open ground all round (a creature and some room to walk). */
export function openSpots(map, wade = false) {
  if (!spots.has(map)) spots.set(map, {});
  const kept = spots.get(map), key = wade ? "wade" : "dry";
  if (!kept[key]) {
    const out = [];
    for (let ty = 3; ty < map.rows - 2; ty++) {
      for (let tx = 3; tx < map.cols - 3; tx++) {
        let free = true;
        for (let dy = -1; dy <= 1 && free; dy++) for (let dx = -2; dx <= 2 && free; dx++) free = openAt(map, (tx + dx) * TILE + 8, (ty + dy) * TILE + 8, wade);
        if (free) out.push({ x: tx * TILE + 8, y: ty * TILE + 8 });
      }
    }
    kept[key] = out;
  }
  return kept[key];
}

const isSign = (list, p) => list.includes(p.id) || list.includes((PROPS[p.id] || {}).kind);

/** How well window (x0, y0, w, h) of a land shows element `type`: more is better (about 0 to 2). */
export function signScore(map, type, x0, y0, w, h) {
  const sign = SIGNS[type];
  if (!sign) return 0;
  let own = 0, all = 0;
  for (let ty = Math.floor(y0 / TILE); ty * TILE < y0 + h; ty++) for (let tx = Math.floor(x0 / TILE); tx * TILE < x0 + w; tx++) { all++; if (sign.tiles.includes(tileAt(map, tx, ty))) own++; }
  const share = all ? own / all : 0;
  let stood = 0;
  for (const p of map.props || []) {
    const px = (p.x + p.w / 2) * TILE, py = (p.y + 1) * TILE;
    if (isSign(sign.props, p) && px > x0 + 8 && px < x0 + w - 8 && py > y0 + 16 && py < y0 + h + 24) stood++;
  }
  // (what stands there counts for less on its own: a window with none of the element's ground is a last choice)
  return (1 - Math.min(1, Math.abs(share - SIGN_SHARE) / SIGN_SHARE)) + Math.min(3, stood) * (share >= SIGN_LEAST ? 0.3 : 0.1);
}

const best = new WeakMap();
/** The spots of a land whose `w` x `h` window says element `type` best, best first: the best fifth of them, and of
 * those only the ones at least 0.6 as good as the very best (never fewer than 6, when the land has them). */
export function signSpots(map, type, w, h, wade = false) {
  if (!best.has(map)) best.set(map, new Map());
  const key = `${type}:${w}x${h}:${wade ? 1 : 0}`, kept = best.get(map);
  if (!kept.has(key)) {
    const scored = openSpots(map, wade).filter((spot) => fits(map, spot, w, h)).map((spot) => ({ spot, score: signScore(map, type, ...cornerOf(map, spot, w, h), w, h) })).sort((a, b) => b.score - a.score);
    const top = scored.length ? scored[0].score : 0;
    const good = scored.slice(0, Math.max(6, Math.ceil(scored.length / 5))).filter((o, k) => k < 6 || o.score >= top * 0.6);
    kept.set(key, good.map((o) => o.spot));
  }
  return kept.get(key);
}

const cornerOf = (map, spot, w, h) => [Math.max(0, Math.min(map.width - w, Math.round(spot.x - w / 2))), Math.max(0, Math.min(map.height - h, Math.round(spot.y - feetAt(h))))];
/** Whether a creature standing at `spot` is whole in its `w` x `h` window: the land's edge doesn't push the window off
 * it (its head under the top, ROOM.side of the window each side of it). */
function fits(map, spot, w, h) {
  const [x0, y0] = cornerOf(map, spot, w, h);
  return spot.y - y0 >= feetAt(h) && spot.x - x0 >= Math.min(ROOM.side, w / 2) && x0 + w - spot.x >= Math.min(ROOM.side, w / 2);
}

/** How light the ground is behind a creature standing at `spot`, all the way up its window (as wide as it strolls). */
export function lightAt(map, spot, h) {
  let sum = 0, n = 0;
  for (let y = spot.y + 8; y > spot.y - feetAt(h); y -= TILE) for (let x = spot.x - 40; x <= spot.x + 40; x += TILE) {
    const id = tileAt(map, Math.floor(x / TILE), Math.floor(y / TILE));
    if (id != null) { sum += GROUND_LUM[id] ?? 100; n++; }
  }
  // (right behind its body counts double: that is what its shape is seen against)
  return n ? (sum / n + 2 * groundLum((tx, ty) => tileAt(map, tx, ty), spot.x, spot.y)) / 3 : 0;
}

/**
 * The window of creature `seed` on its land, `w` x `h` art px: {x0, y0, w, h, spot}. `spot` (land px) is where it
 * starts: low in the window (feetAt), with its head in view. `type`: its element, so the window is one of those that
 * show what the element is made of (signSpots). `wade`: it may stand in the shallows. `light`: for a dark creature,
 * one of the spots with the lightest ground behind it (the best third, at least 3).
 */
export function windowOf(map, seed, w, h, type = null, wade = false, light = false) {
  let list = type && SIGNS[type] ? signSpots(map, type, w, h, wade) : openSpots(map, wade).filter((spot) => fits(map, spot, w, h));
  if (light && list.length > 1) list = list.map((s) => [s, lightAt(map, s, h)]).sort((a, b) => b[1] - a[1]).slice(0, Math.max(3, Math.ceil(list.length / 3))).map(([s]) => s);
  const spot = list.length ? list[mix(seed, 3) % list.length] : { x: map.width / 2, y: map.height / 2 };
  const [x0, y0] = cornerOf(map, spot, w, h);
  return { x0, y0, w, h, spot: { x: spot.x, y: spot.y } };
}

/** A creature in its window: where it is, where it is going, which way it faces, what it is doing. */
export function newActor(win, seed = 0) {
  return { x: win.spot.x, y: win.spot.y, to: null, dir: mix(seed, 5) % 2 ? 1 : -1, rest: 0.6 + (mix(seed, 7) % 1000) / 400, walked: 0, show: null, moving: false };
}

/** A place in the window it could walk to and still be wholly in view (land px; `room`: its own size, as ROOM), or
 * null when the window has no such place or none was found in a few tries. */
export function strollTarget(map, win, rand, room = ROOM, wade = false) {
  const x1 = win.x0 + room.side, x2 = win.x0 + win.w - room.side, y1 = win.y0 + room.head, y2 = win.y0 + win.h - FOOT_ROOM;
  if (x2 - x1 < 4 || y2 <= y1) return null;
  for (let k = 0; k < 8; k++) {
    const x = x1 + rand() * (x2 - x1), y = y1 + rand() * (y2 - y1);
    if (openAt(map, x, y, wade) && openAt(map, x - 6, y, wade) && openAt(map, x + 6, y, wade)) return { x, y };
  }
  return null;
}

/**
 * Move an actor on by `dt` seconds. It rests, then either strolls to another spot of its window or shows off
 * (`show`: seconds into it; a show-off lasts `showS`), and rests again. `still`: nothing moves (the device asks for
 * less movement). `room`: the creature's own size (ROOM), so a stroll keeps the whole of it in view; `wade`: it may
 * walk in the shallows.
 */
export function stepActor(a, dt, map, win, rand = Math.random, still = false, { showS = SHOW_S, room = ROOM, wade = false } = {}) {
  if (still) { a.moving = false; a.show = null; a.to = null; return a; }
  const t = Math.max(0, Math.min(0.1, Number(dt) || 0));
  if (a.show != null) {
    a.show += t;
    if (a.show >= showS) { a.show = null; a.rest = REST_S[0] + rand() * (REST_S[1] - REST_S[0]); }
    a.moving = false;
    return a;
  }
  if (a.to) {
    const dx = a.to.x - a.x, dy = a.to.y - a.y, far = Math.hypot(dx, dy), go = WALK_SPEED * t;
    if (Math.abs(dx) > 0.5) a.dir = dx > 0 ? 1 : -1;
    if (far <= go) { a.x = a.to.x; a.y = a.to.y; a.to = null; a.rest = REST_S[0] + rand() * (REST_S[1] - REST_S[0]); a.moving = false; }
    else { a.x += (dx / far) * go; a.y += (dy / far) * go; a.walked += t * 1000; a.moving = true; }
    return a;
  }
  a.moving = false;
  a.rest -= t;
  if (a.rest > 0) return a;
  if (rand() < SHOW_SHARE) { a.show = 0; return a; }
  a.to = strollTarget(map, win, rand, room, wade);
  if (!a.to) a.rest = REST_S[0] + rand() * (REST_S[1] - REST_S[0]);
  return a;
}

/**
 * Whether a show-off keeps the whole creature in its window, so it is never cut off at an edge. `points`: the outline of
 * its picture ([x, y] from the middle of its feet, up is less than 0). `poses`: the body at moments of the show-off, as
 * the battle draws it. `at`: where its feet are in the window, `w` x `h` art px. `up`: how far above its
 * feet a body turns about. The same sums as the drawing's own (creatures-lively.js drawCreature).
 */
export function showFits(points, poses, at, dir, w, h, up) {
  for (const b of poses) {
    if (!b) continue;
    const dx = Math.round((b.dx || 0) + (b.fwd || 0) * 0.4), dy = -Math.round(b.lift || 0);
    const kx = (b.flip || 1) * (b.sx || 1), ky = b.sy || 1, c = Math.cos(b.turn || 0), s = Math.sin(b.turn || 0);
    for (const [px, py] of points) {
      const x = px * kx, y = py * ky + (b.turn ? up : 0);
      const tx = dx + (b.turn ? x * c - y * s : x), ty = dy + (b.turn ? x * s + y * c - up : y);
      const sx = at.x + (dir < 0 ? -tx : tx), sy = at.y + ty;
      if (sx < 0 || sx > w || sy < 0 || sy > h) return false;
    }
  }
  return true;
}

/**
 * How an egg leans at `time` seconds (radians, about its base): now and then it rocks, harder and more often the
 * nearer it is to hatching (`share` 0 to 1). 0 between rocks.
 */
export function eggLean(share, time, seed = 0) {
  const k = clamp01(share);
  const every = 4.2 - 3 * k, long = 0.9 + 0.5 * k;         // a rock of `long` seconds every `every`
  const u = ((time + (mix(seed, 9) % 1000) / 250) % every + every) % every;
  if (u >= long) return 0;
  const fade = Math.sin((Math.PI * u) / long);              // in and out
  return Math.sin(u * (9 + 9 * k)) * (0.05 + 0.2 * k) * fade;
}

/** Which crack an egg shows (0 none, 1 to 3), as the habitat shows them: from a quarter of the way, deeper each quarter. */
export const eggCrack = (share) => Math.max(0, Math.min(3, Math.floor(clamp01(share) * 4)));
