// The trophy fish at the pier (prototype "trophy_fish"; the owner, 2026-11-27: the biggest fish anyone caught this
// week hangs at the dock, tap it for who caught it; 2026-11-28: "Show to everyone signed in, no settings switch", and
// "ensure that it shows the sprite of the fish that actually got caught"). What the server's answer means, with nothing
// that draws: trophy-ui.js draws the post and the card, yard.js knows where the post stands (TROPHY_POST).
//
// The server (supabase/v21-trophy-fish.sql trophy_fish) answers with this week's biggest catch from anyone signed in:
// {username, me, sp, t, cm}, people blocked either way left out, a catch longer than its kind grows skipped. Before v21
// is run, the biggest catch among my friends and guild-mates stands in (fishing.js catchBoard, as the fishing board).
// The fish is exactly the one caught: its kind (its picture) and its tier (its picture's edge colour from Rare up:
// fishart.js fishSprite) are all that change how a fish looks, and both are kept. A kind this device doesn't know
// (an older app) is never drawn as some other fish: the post shows its empty hook.

import { cleanFish, cleanName } from "./remote.js";
import { catchBoard } from "./fishing.js";
import { fishById, pondById } from "./fishdata.js";

/** The server's answer, checked: {username, me, fish: {sp, t, cm}, pond} or null (nobody caught a fish this week, or
 * the kind is one this device doesn't have: the empty hook). */
export function readTrophy(row) {
  if (!row || typeof row !== "object") return null;
  const fish = cleanFish({ sp: row.sp, t: row.t, cm: Number(row.cm) });
  const username = cleanName(row.username, 40);
  if (!fish || !username) return null;
  return { username, me: row.me === true, fish, pond: pondById(fishById(fish.sp).pond).name, everyone: true };
}

/** Before v21: the biggest catch on my friends' board. `rows`: [{id, name, me, aquarium}] (as fishscreen.boardRows). */
export function trophyFromBoard(rows, now = new Date()) {
  const [top] = catchBoard(rows || [], now);
  if (!top) return null;
  const fish = cleanFish(top.fish);
  if (!fish) return null;
  return { username: top.name, me: top.me, fish, pond: pondById(fishById(fish.sp).pond).name, everyone: false };
}

/**
 * Where a fish hangs from the post's hook: head up (its picture faces right, so it is turned a quarter to the left),
 * its mouth's middle on the hook. `w, h`: the picture's size as drawn facing right (fishart.js SPRITE). Returns the
 * turned picture's top left and its size: {x, y, w, h}.
 */
export function hangAt(hook, w, h) {
  return { x: hook.x - Math.floor(h / 2), y: hook.y, w: h, h: w };
}
