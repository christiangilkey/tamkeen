// The cottage as a burrow under tree roots (Chris, 2026-12-30, design A; prototype "burrow"): the same room, 320 x 144, with a round
// window, a stove and a round door that opens in drawn frames. Pure: numbers only, no screen code. habitat.js puts these places in
// room.js ROOM while the switch is on and draws the pictures (game-art/burrow, laid there by tools/game_art/burrow_cut.py).
// What a player has placed is never moved in the save: `settle` finds the nearest free spot for showing only.

/** What differs from room.js ROOM. `slots`: where indoor decorations stand until they are carried somewhere. */
export const BURROW = {
  floorTop: 98,
  walk: { x0: 14, x1: 306, y0: 104, y1: 138 },
  door: { x0: 228, y0: 50, x1: 263, y1: 99 },
  doorSpot: { x: 246, y: 108 },
  window: { x0: 144, y0: 35, x1: 181, y1: 71 },
  slots: [{ x: 38, y: 106 }, { x: 160, y: 118 }, { x: 62, y: 130 }, { x: 292, y: 130 }, { x: 150, y: 137 }, { x: 24, y: 136 }, { x: 206, y: 130 }, { x: 104, y: 122 }],
  place: "burrow", // (its lights: indoorlight.js PLACES)
};
/** The room's own furniture: where each stands unless it was moved in Decorate. */
export const BURROW_FIXED = { trophy_shelf: { x: 80, y: 100 }, tank: { x: 118, y: 101 }, dresser: { x: 293, y: 102 } };
/** The view of the old window (roomview.js) shows this much lower; through the open door, this much further left (the path out). */
export const VIEW_AT = { dy: 10, doorDx: -35, door: [236, 52, 28, 48] };
export const FILES = { room: "burrow/shell.png", doorOpening: "burrow/door_open.png", doorKnock: "burrow/door_knock.png" };

// ---------- the door ----------
/** The strips' frames are 64 x 64, cut to the round frame; where they go in the room, over the shell. */
export const DOOR_ART = { w: 64, x: 215, y: 52, open: 5, knock: 8 };
const DOOR_FRAME = 60; // ms a frame
export const DOOR_MS = DOOR_FRAME * DOOR_ART.open; // from shut to open
/** How far open the door is (0 shut .. 5 open), `dt` s on; with less movement it is simply open or shut. */
export function doorStep(at, open, dt, calm = false) {
  const to = open ? DOOR_ART.open : 0, step = (dt * 1000) / DOOR_FRAME;
  return calm ? to : at + Math.max(-step, Math.min(step, to - at));
}
/** Which frame of the knock shows, `ms` into its round of three knocks (`round` ms long); the last is the still door. */
export const knockFrame = (ms, round) => Math.min(DOOR_ART.knock - 1, Math.floor((((ms % round) + round) % round) / 95));

// ---------- where things stand ----------
// Kept clear: the way out of the door, the front of the stove, and the window (nothing tall against the wall under it).
const CLEAR = [{ x0: 224, x1: 268, y0: 98, y1: 116 }, { x0: 190, x1: 218, y0: 98, y1: 112 }, { x0: 134, x1: 188, y0: 98, y1: 106 }];
const box = (x, y, w) => ({ x0: x - w / 2, x1: x + w / 2, y0: y - Math.max(6, Math.round(w / 3)), y1: y });
const meets = (a, b) => a.x0 < b.x1 && b.x0 < a.x1 && a.y0 < b.y1 && b.y0 < a.y1;
const SIDE = { x0: 6, x1: 314 }, BACK = 101, FRONT = 138;

/** The furniture [{id, x, y, ...}] as it is shown in the burrow: each where it is if that is free floor, else at the nearest free
 * spot. The room's own pieces (`BURROW_FIXED`) come first. Changes nothing it is given. `widthOf(id)`: a piece's width. */
export function settle(items, widthOf) {
  const own = (d) => (Object.hasOwn(BURROW_FIXED, d.id) ? 0 : 1), taken = [], out = new Map();
  for (const d of [...items].sort((a, b) => own(a) - own(b))) {
    const w = widthOf(d.id), half = w / 2, home = BURROW_FIXED[d.id];
    const x0 = Math.ceil(SIDE.x0 + half), x1 = Math.floor(SIDE.x1 - half);
    const free = (x, y) => { const b = box(x, y, w); return !CLEAR.some((c) => meets(b, c)) && !taken.some((c) => meets(b, c)); };
    const x = Math.max(x0, Math.min(x1, d.x)), y = Math.max(home ? 100 : BACK, Math.min(FRONT, d.y));
    let at = { x, y };
    if (!(home && d.x === home.x && d.y === home.y) && !free(x, y)) {
      let best = null;
      for (let q = BACK; q <= FRONT; q++) for (let p = x0; p <= x1; p += 2) {
        const far = (p - x) ** 2 + ((q - y) * 1.5) ** 2;
        if ((!best || far < best.far) && free(p, q)) best = { x: p, y: q, far };
      }
      if (best) at = { x: best.x, y: best.y }; // (a room full to the last corner: it stays on the floor where it was)
    }
    taken.push(box(at.x, at.y, w)); out.set(d, { ...d, ...at });
  }
  return items.map((d) => out.get(d));
}
