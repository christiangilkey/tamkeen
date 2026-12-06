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

/** Draw the view; false (drawing nothing) until every piece has loaded, for the old view to stand in. */
export function drawView(ctx, art) {
  if (!Object.keys(VIEW_FILES).every((k) => art[k])) return false;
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
