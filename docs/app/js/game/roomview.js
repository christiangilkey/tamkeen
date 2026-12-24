// The view through the cottage's window and doorway (the owner, 2026-11-30: "I don't like how outside the window of the
// cottage looks ... specifically the trees and the grass. It just looks kind of boring."). Hand-planned pieces
// (game/art-src/room/plans/window_view.py, drawn in Aseprite) laid out back to front, all in the room's own
// coordinates: the far hills with a forest along their crest, two cottages of the village on them, a nearer hill with a
// hedgerow and the meadow, the trees, a fence, then the near grass with its flowers and the path out of the door.
// habitat.js draws the sky, the sun or moon and the clouds first, the rain and the night over it, then the room.

/** The pictures, for habitat.js to load (game-art/room/<id>.png). */
export const VIEW_FILES = Object.fromEntries(["view_far", "view_mid", "view_near", "view_village", "view_oak", "view_pine",
  "view_apple", "view_bush", "view_fence"].map((id) => [id, `room/${id}.png`]));

const BACK = [112, 18];                    // where the three backdrops (192 x 68) sit
const VILLAGE = [160, 39];                 // the two cottages, on the far hill in the dip where the sun goes down
const WINDOWS = [[2, 5], [4, 5], [11, 5]]; // their windows (in the cottages' picture), lit at night
// the trees and the bush, top left corners, the farthest first; none rises into the sun's path where it is low (the hills
// dip where it comes up and goes down: window_view.py valley), so it shows as long as it did over the old hills
const TREES = [["view_pine", 184, 27], ["view_apple", 283, 32], ["view_oak", 258, 33], ["view_oak", 136, 34], ["view_bush", 150, 49]];
const FENCE_Y = 48;
const FENCE = [131, 143, 155, 167, 179, 191, 251, 263, 286, 298]; // lengths of fence (a post and its rails)
const POSTS = [275];                                                  // a last post, by the gap the path goes through

// Under the winter's snow (theme.js; prototype "winter_theme"): the same pieces in the snow's colours, pixel by pixel, once:
// every green and every flower, by how light it is, becomes one of the snow's (as the snow tiles'); wood, walls, paths and
// outlines stay. The pine keeps its dark needles, the snow on its light side; the cottages' roofs and the rails are white.
const SNOW = [[255, 255, 255], [230, 238, 248], [202, 216, 236], [168, 190, 220], [126, 148, 192]];
const FAR = [[232, 240, 250], [214, 225, 242], [193, 208, 232], [160, 179, 211], [128, 150, 188]]; // (paler still in the distance)
const step = (tones, l, cuts) => { const i = cuts.findIndex((c) => l >= c); return tones[i < 0 ? tones.length - 1 : i]; };
/** A pixel of piece `id` under snow: [r, g, b] -> [r, g, b]. `y`: its row. */
export function snowPixel(id, r, g, b, y = 0) {
  const l = r * 0.3 + g * 0.59 + b * 0.11, same = [r, g, b];
  if (id === "view_far") return step(FAR, l, [160, 135, 116, 100]);
  if (id === "view_village") return y < 3 && l > 45 && r > b + 20 ? SNOW[l > 110 ? 0 : 1] : same;
  if (id === "view_fence") return r > 170 ? SNOW[1] : same;
  const green = g > r && g > b, dark = l < 25;
  if (dark) return same;
  if (id === "view_pine") return green && l > 74 ? SNOW[l > 90 ? 0 : 1] : same;
  if (id === "view_oak" || id === "view_apple" || id === "view_bush") return green || r > 150 || b > 150 ? step(SNOW, l, [165, 135, 105, 75]) : same;
  const flower = Math.max(r, g, b) > 205 || (b > 140 && b > g + 20); // (over the hill and the near grass: what isn't path)
  return green || flower ? step(SNOW, l, [flower ? 0 : 150, 72, 0]) : same;
}
let white = null;
function snowArt(art) {
  const ids = Object.keys(VIEW_FILES);
  if (white || !ids.every((k) => art[k])) return white;
  white = {};
  for (const id of ids) {
    const c = document.createElement("canvas"); c.width = art[id].width; c.height = art[id].height;
    const g = c.getContext("2d"); g.drawImage(art[id], 0, 0);
    const data = g.getImageData(0, 0, c.width, c.height), d = data.data;
    for (let k = 0; k < d.length; k += 4) if (d[k + 3] === 255) [d[k], d[k + 1], d[k + 2]] = snowPixel(id, d[k], d[k + 1], d[k + 2], Math.floor(k / 4 / c.width));
    g.putImageData(data, 0, 0);
    white[id] = c;
  }
  return white;
}

/** Draw the view (`snow`: under the winter's snow); false (drawing nothing) until every piece has loaded, for the old view to stand in. */
export function drawView(ctx, plain, snow = false) {
  if (!Object.keys(VIEW_FILES).every((k) => plain[k])) return false;
  const art = snow ? snowArt(plain) : plain;
  ctx.drawImage(art.view_far, BACK[0], BACK[1]);
  ctx.drawImage(art.view_village, VILLAGE[0], VILLAGE[1]);
  ctx.drawImage(art.view_mid, BACK[0], BACK[1]);
  for (const [id, x, y] of TREES) ctx.drawImage(art[id], x, y);
  for (const x of FENCE) ctx.drawImage(art.view_fence, x, FENCE_Y);
  for (const x of POSTS) ctx.drawImage(art.view_fence, 0, 0, 3, 9, x, FENCE_Y, 3, 9);
  ctx.drawImage(art.view_near, BACK[0], BACK[1]);
  return true;
}

/** After the night's shade: the village's windows lit, warm, coming up through the dusk. */
export function viewLights(ctx, art, dark) {
  if (!art.view_village || dark < 0.15) return;
  ctx.globalAlpha = Math.min(1, (dark - 0.15) / 0.3);
  ctx.fillStyle = "#ffd36e";
  for (const [x, y] of WINDOWS) ctx.fillRect(VILLAGE[0] + x, VILLAGE[1] + y, 1, 1);
  ctx.globalAlpha = 1;
}
