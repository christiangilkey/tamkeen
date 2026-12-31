// The cottage as a burrow under tree roots (Chris, 2026-12-30, design A; prototype "burrow"): the same room, 320 x 144, with a round
// window, a stove and a round door that opens in drawn frames. Pure: numbers only, no screen code. habitat.js puts these places in
// room.js ROOM while the switch is on and draws the pictures (game-art/burrow, laid there by tools/game_art/burrow_cut.py).
// What a player has placed is never moved in the save: `settle` finds the nearest free spot for showing only.

/** The round window's glass: its middle and radius (the shell's picture cuts it; the sun's path and what stands under it go by this). */
export const GLASS = { x: 152.5, y: 51, r: 26.5 };
/** What differs from room.js ROOM. `slots`: where indoor decorations stand until they are carried somewhere. */
export const BURROW = {
  floorTop: 98,
  walk: { x0: 14, x1: 306, y0: 104, y1: 138 },
  door: { x0: 228, y0: 50, x1: 263, y1: 99 },
  doorSpot: { x: 246, y: 108 },
  window: { x0: GLASS.x - GLASS.r, y0: GLASS.y - GLASS.r, x1: GLASS.x + GLASS.r, y1: GLASS.y + GLASS.r },
  slots: [{ x: 186, y: 132 }, { x: 222, y: 138 }, { x: 302, y: 138 }, { x: 112, y: 137 }, { x: 150, y: 138 }, { x: 20, y: 130 }, { x: 302, y: 124 }, { x: 128, y: 118 }],
  homes: { "decor/bed": { x: 62, y: 141 }, "decor/bookshelf": { x: 95, y: 103 } }, // (these two have a place of their own)
  place: "burrow", // (its lights: indoorlight.js PLACES)
};
/** The room's own furniture: where each stands unless it was moved in Decorate. */
export const BURROW_FIXED = { trophy_shelf: { x: 57, y: 102 }, tank: { x: 294, y: 110 }, dresser: { x: 21, y: 102 } };
/** A table to fill the room, with nothing to do: it stands here while there is room, and goes when the floor is wanted. */
export const TABLE = { id: "table", x: 262, y: 138 };
/** The pieces drawn for this room: their pictures, how wide and how high (the switch off, today's are used). */
export const BURROW_ART = { "decor/bed": "burrow/bed.png", "decor/bookshelf": "burrow/bookshelf.png" };
export const SIZE = { trophy_shelf: [32, 77], tank: [51, 62], dresser: [40, 47], table: [46, 34], "decor/bed": [54, 41], "decor/bookshelf": [44, 62] };
/** The decorating pieces (cottage.js PIECES) as they are drawn for this room: picture, width, height. */
export const DECOR = Object.fromEntries([["bed_quilt", 45, 39], ["bookshelf_cottage", 28, 42], ["table_farm", 44, 29], ["chair_heart", 23, 36], ["candle_stand", 14, 45], ["fern_pot", 30, 39], ["chandelier", 39, 34], ["rug_runner", 63, 17, "rug_runner_red"]]
  .map(([id, w, h, file = id]) => [id, { file: `burrow/${file}.png`, w, h }]));
export const HANG_AT = { x: 72, y: 36 }; // (the one place a light hangs, clear of the window and the door)
export const CURTAINS = { file: "burrow/curtains_velvet.png", x: 108, y: 12 };
/** The floors to choose from (Chris, 2026-12-30: "Keep the roof walls and let people pick from different floors"), by the id saved for the
 * old room: a picture 320 wide, laid over the planks from FLOOR_TOP down. Not drawn yet: until one is named here, the planks show and the
 * choice stays saved. The walls are the roots: a wall chosen or bought for the old room stays saved and isn't shown. */
export const FLOORS = {}; // floor_oak: "burrow/floor_oak.png", floor_tile: "burrow/floor_tile.png", floor_flag: "burrow/floor_flag.png"
export const FLOOR_TOP = 98;
/** Whether (x, y) is on the piece `id` standing at `at`. */
export const onPiece = (id, at, x, y) => Math.abs(x - at.x) < SIZE[id][0] / 2 && y < at.y + 3 && y > at.y + 2 - SIZE[id][1];
/** Where the aquarium's fish swim (in its picture). */
export const WATER = [10, 14, 30, 18];
/** The trophy case holds two on each of its four shelves: the latest eight badges, the oldest of them at the bottom ({..., x, y}: in its picture). */
const BOARDS = [56, 42, 29, 16];
export const caseTrophies = (all) => all.slice(-8).map((tr, k) => ({ ...tr, x: 13 + 6 * (k % 2), y: BOARDS[k >> 1] }));
/** The stove's fire: 6 frames of 12 x 12, and the light it throws on the floor, breathing with them. */
export const FIRE = { x: 194, y: 80, w: 12, n: 6, ms: 140, glow: [1, 0.86, 0.95, 0.8, 0.92, 0.88], light: [179, 104] };
/** The daylight on the floor under the window. */
export const SUN_AT = [126, 108];
export const mailboxFile = (flag, snow) => `burrow/mailbox${flag ? "_flag" : ""}${snow ? "_snow" : ""}.png`;
/** The round rug in the middle of the floor, flat, under everything. */
export const RUG_AT = [122, 110];
export const FILES = { room: "burrow/shell.png", doorOpening: "burrow/door_open.png", doorKnock: "burrow/door_knock.png", fire: "burrow/stove_fire.png", lightFire: "burrow/light_fire.png", lightWindow: "burrow/light_window.png",
  tank: "burrow/aquarium.png", dresser: "burrow/dresser.png", table: "burrow/table.png", trophyCase: "burrow/trophy_case.png", rugRound: "burrow/rug_braided_round.png", mailbox: "burrow/mailbox.png", mailboxFlag: "burrow/mailbox_flag.png" };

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
const CLEAR = [{ x0: 224, x1: 268, y0: 98, y1: 116 }, { x0: 190, x1: 218, y0: 98, y1: 112 }, { x0: GLASS.x - 35, x1: GLASS.x + 35, y0: 98, y1: 106 }];
const box = (x, y, w) => ({ x0: x - w / 2, x1: x + w / 2, y0: y - Math.max(6, Math.round(w / 3)), y1: y });
const meets = (a, b) => a.x0 < b.x1 && b.x0 < a.x1 && a.y0 < b.y1 && b.y0 < a.y1;
const SIDE = { x0: 6, x1: 314 }, BACK = 101, FRONT = 141;

// What must stay in sight: the door, the stove, the glass, and the room's own pieces but for their feet.
const FEET = 10;
const seen = (d) => { const [w, h] = SIZE[d.id]; return { x0: d.x - w / 2, x1: d.x + w / 2, y0: d.y + 2 - h, y1: d.y + 2 - FEET }; };
const SIGHT = [{ x0: 230, x1: 261, y0: 53, y1: 97 }, { x0: 192, x1: 215, y0: 70, y1: 100 }, { x0: GLASS.x - GLASS.r, x1: GLASS.x + GLASS.r, y0: GLASS.y - GLASS.r, y1: GLASS.y + GLASS.r }];

const cover = (a, b) => Math.max(0, Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0)) * Math.max(0, Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0));

/** The furniture [{id, x, y, ...}] as it is shown in the burrow. The room's own pieces stand against the wall, at their places. The
 * others, the biggest first: where each was put, if that is free floor and hides nothing; else at its own place (`homes`); else at the
 * nearest spot where it hides least (in a full room the smaller thing stands in front, so that both can be tapped). The filling
 * table goes when its spot is wanted. Changes nothing it is given. `widthOf(id)`, `heightOf(id)`: a piece's size. */
export function settle(items, widthOf, heightOf = () => 24) {
  const taken = [], hidden = [...SIGHT], shown = [], out = new Map(), rest = [];
  for (const d of items) {
    const home = Object.hasOwn(BURROW_FIXED, d.id) ? BURROW_FIXED[d.id] : null;
    if (!home) { if (d.id !== TABLE.id) rest.push(d); continue; }
    const at = { ...d, x: home.x, y: home.y };
    out.set(d, at); taken.push(box(at.x, at.y, widthOf(d.id))); hidden.push(seen(at));
  }
  const area = (d) => widthOf(d.id) * heightOf(d.id);
  const whole = (x, y, w, h) => ({ x0: x - w / 2, x1: x + w / 2, y0: y + 2 - h, y1: y + 2 });
  const free = (x, y, w, h) => { const b = box(x, y, w), all = whole(x, y, w, h); return !CLEAR.some((c) => meets(b, c)) && !taken.some((c) => meets(b, c)) && !hidden.some((c) => meets(all, c)); };
  const piled = (x, y, w, h) => { const all = whole(x, y, w, h); let n = 0; for (const o of shown) { const c = cover(all, o.all); if (c) n += y > o.y ? c : c * 4; } return n; };
  for (const d of rest.sort((a, b) => area(b) - area(a))) {
    const w = widthOf(d.id), h = heightOf(d.id), x0 = Math.ceil(SIDE.x0 + w / 2), x1 = Math.floor(SIDE.x1 - w / 2);
    const x = Math.max(x0, Math.min(x1, d.x)), y = Math.max(BACK, Math.min(FRONT, d.y)), good = (p) => p && free(p.x, p.y, w, h) && !piled(p.x, p.y, w, h);
    let at = good({ x, y }) ? { x, y } : good(BURROW.homes[d.id]) ? BURROW.homes[d.id] : null;
    if (!at) {
      let best = null;
      for (let q = BACK; q <= FRONT; q += 2) for (let p = x0; p <= x1; p += 3) {
        const far = Math.hypot(p - x, (q - y) * 1.5);
        if ((best && far >= best.far) || !free(p, q, w, h)) continue;
        const all = far + piled(p, q, w, h) * 4;
        if (!best || all < best.far) best = { x: p, y: q, far: all };
      }
      at = best || { x, y }; // (a room full to the last corner: it stays on the floor where it was)
    }
    taken.push(box(at.x, at.y, w)); shown.push({ y: at.y, all: whole(at.x, at.y, w, h) }); out.set(d, { ...d, x: at.x, y: at.y });
  }
  const table = items.find((d) => d.id === TABLE.id), [tw, th] = SIZE.table;
  if (table && free(TABLE.x, TABLE.y, tw, th) && !piled(TABLE.x, TABLE.y, tw, th)) out.set(table, { ...table, ...TABLE });
  return items.filter((d) => out.has(d)).map((d) => out.get(d));
}
