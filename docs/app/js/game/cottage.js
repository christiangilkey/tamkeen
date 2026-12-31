// Decorating the cottage (prototype "cottage_decor"; the owner, 2026-11-29: "I think we should make assets for players
// to decorate their cottage. Like different floors, different walls, maybe like chandeliers, chairs, tables, beds ... I
// feel like we should have some way for the user to actually interact with the customization of their cottage", and his
// answers to the plan: D1 A floor spots, tap or drag; D2 C Dory's carpenter stall for study coins, story keepsakes,
// festival pieces and glyph chapter rewards; D3 B 16 floor pieces, 4 rugs, 6 on the wall, 2 lights; D4 A the room split
// into layers by moving existing pixels; D5 all three styles and every piece). Pure: no screen code (cottage-ui.js draws
// and edits, habitat.js puts it in the room).
//
// What is kept, and how it syncs:
//   state.owned          "cottage/<id>" for each piece, floor, wall or curtains bought at the carpenter's, and
//                        "cottage/<id>#2", "#3" ... for more of the same piece (chairs). Joined from both copies like
//                        every owned thing (merge.js union). Chapter pieces are never stored: the chapter is.
//   state.home.cottage   { floor, wall, window, pieces: [{ u, x, y, f }] }: today's look and where each piece stands
//                        (u: its owned id, x: its middle, y: its feet, f: 1 when turned to face the other way). It lives
//                        in state.home, whose `at` is stamped on every change, so the later arrangement wins whole when
//                        two copies meet (merge.js joinHome, app/sync/gamemerge.py _join_home), as the room's layout
//                        always has. An older copy of the app keeps state.home whole and simply doesn't draw this.
// An old save has none of this: the room is as it always was (the honey boards, the whitewash, the gingham curtains).

import { hasChapter } from "./glyph.js";

/** The floor, wall and window choices. `price` in coins at Dory's; `chapter`: given by that glyph chapter instead. The
 * first of each is today's room, everyone's. `file`: the tile in game-art/cottage/ (none: today's own pixels). */
export const STYLES = {
  floor: [
    { id: "honey", name: "Honey boards" },
    { id: "floor_oak", name: "Dark oak boards", price: 120, file: "floor_oak.png" },
    { id: "floor_flag", name: "Flagstones", price: 120, file: "floor_flag.png" },
    { id: "floor_tile", name: "Red and cream tiles", price: 120, file: "floor_tile.png" },
  ],
  wall: [
    { id: "whitewash", name: "Whitewash" },
    { id: "wall_paper", name: "Sprig wallpaper", price: 100, file: "wall_paper.png" },
    { id: "wall_panel", name: "Wood panelling", price: 100, file: "wall_panel.png" },
    { id: "wall_stone", name: "Fieldstone", price: 100, file: "wall_stone.png" },
  ],
  window: [
    { id: "gingham", name: "Gingham curtains" },
    { id: "curtains_velvet", name: "Moss velvet curtains", chapter: "awaken", file: "curtains_velvet.png" },
  ],
};

/** The pieces. kind: "floor" stands on the floor (and is walked round), "rug" lies flat (walked over), "hang" hangs
 * from the beam. `w` x `h`: its picture (game-art/cottage/<id>.png, its feet on the bottom row). `max`: how many one
 * may own. `light`: it glows after dark. `chapter`: a glyph chapter gives it (never sold). */
export const PIECES = [
  { id: "bed_quilt", name: "Quilted bed", kind: "floor", w: 44, h: 30, price: 80, max: 1 },
  { id: "table_farm", name: "Farmhouse table", kind: "floor", w: 36, h: 20, price: 60, max: 2 },
  { id: "chair_heart", name: "Heart chair", kind: "floor", w: 16, h: 26, price: 30, max: 4 },
  { id: "fern_pot", name: "Potted fern", kind: "floor", w: 18, h: 23, price: 25, max: 3 },
  { id: "candle_stand", name: "Candle stand", kind: "floor", w: 12, h: 30, price: 35, max: 2, light: true },
  { id: "rug_runner", name: "Runner rug", kind: "rug", w: 56, h: 16, price: 40, max: 2 },
  { id: "bookshelf_cottage", name: "Cottage bookshelf", kind: "floor", w: 26, h: 40, chapter: "stories", max: 1 },
  { id: "chandelier", name: "Iron chandelier", kind: "hang", w: 40, h: 21, chapter: "lighthouse", max: 1, light: true },
];
// Put away for now (the owner, 2026-12-28: "The entire build the cottage section is bad. I just want to hide it for
// now. I can get to it later."): no Decorate button, no carpenter's stall, no cottage pieces in chests or on the spool
// shelf, for everyone, prototype mode too. What somebody already placed stays in the room, and what they own stays
// saved. `false` brings it all back.
export const DECORATE_HIDDEN = true;
/** Which glyph chapter gives which piece (the owner's D2 C; proposed 2026-11-29): the Lantern Tower a lantern for your
 * home, the Story Circle a shelf for stories, the Glyph Awakens velvet for the window. */
export const CHAPTER_GIFTS = { lighthouse: "chandelier", stories: "bookshelf_cottage", awaken: "curtains_velvet" };

/** The limits (D3 B): pieces on the floor (the old decorations standing indoors count too), rugs, things on the wall
 * (none drawn yet) and lights hanging from the beam. */
export const LIMITS = { floor: 16, rug: 4, wall: 6, hang: 2 };

/** The room's geometry (room.js ROOM, room.py): where feet may be, the hearth's front, the doorway and its step, the beam. */
export const AREA = { x0: 2, x1: 318, y0: 94, y1: 141 };
export const FIRE_FRONT = { x0: 10, x1: 80, y0: 84, y1: 101 };
export const DOOR_FRONT = { x0: 257, x1: 308, y0: 84, y1: 108 };
export const DOOR_SPOT = { x: 280, y: 95 };
export const MIDDLE = { x: 160, y: 126 };
export const HANG_Y = 35; // a hanging light's bottom row (its chain from the beam, y 14)
export const SNAP = 8;    // the floor's spots

/** The room's own furniture, moved in Decorate but never put away (D3 B): where each stands today (its feet's
 * middle, habitat.js), how wide it is. Kept as `state.home.cottage.fixed[id] = { x, y }` once moved. */
export const FIXED = {
  trophy_shelf: { x: 97, y: 91, w: 31, h: 66, name: "Trophy cabinet" },
  dresser: { x: 242, y: 92, w: 26, h: 30, name: "Dresser" },
  tank: { x: 184, y: 93, w: 34, h: 34, name: "Aquarium" },
};
const fixedOf = (u) => (String(u || "").startsWith("fixed/") ? FIXED[String(u).slice(6)] || null : null);
export const pieceById = (id) => PIECES.find((p) => p.id === id) || null;
export const styleById = (part, id) => (STYLES[part] || []).find((s) => s.id === id) || null;
/** "cottage/chair_heart#2" -> "chair_heart". */
export const baseId = (u) => String(u || "").replace(/^cottage\//, "").replace(/#\d+$/, "");
export const isCottage = (u) => String(u || "").startsWith("cottage/");
const copyId = (id, n) => `cottage/${id}${n > 1 ? `#${n}` : ""}`;
const nowSec = (now) => Math.floor(now / 1000);
const fin = (v) => Number.isFinite(v);

/** The copies of a piece (or a style) the game has: its owned ids, and a chapter's gift (as "cottage/<id>"). */
export function copies(state, id) {
  const owned = (Array.isArray(state.owned) ? state.owned : []).filter((u) => isCottage(u) && baseId(u) === id);
  const p = pieceById(id) || styleById("window", id);
  if (p && p.chapter && hasChapter(state, p.chapter) && !owned.includes(copyId(id, 1))) owned.unshift(copyId(id, 1));
  return [...new Set(owned)];
}
/** Whether a floor, wall or window style can be chosen: today's are everyone's; the rest once bought or given. */
export const hasStyle = (state, part, id) => {
  const s = styleById(part, id);
  return !!s && (!s.price && !s.chapter ? true : copies(state, id).length > 0);
};

/** The cottage's look and pieces, made whole if missing or odd (an old save: today's room, nothing placed). */
export function cottageOf(state) {
  const home = state.home && typeof state.home === "object" && !Array.isArray(state.home) ? state.home : (state.home = { at: 0, spots: {} });
  const c = home.cottage && typeof home.cottage === "object" && !Array.isArray(home.cottage) ? home.cottage : {};
  for (const part of ["floor", "wall", "window"]) if (!styleById(part, c[part]) || !hasStyle(state, part, c[part])) c[part] = STYLES[part][0].id;
  const seen = new Set();
  c.pieces = (Array.isArray(c.pieces) ? c.pieces : []).filter((p) => p && typeof p.u === "string" && pieceById(baseId(p.u))
    && copies(state, baseId(p.u)).includes(p.u) && fin(p.x) && fin(p.y) && !seen.has(p.u) && seen.add(p.u))
    .map((p) => ({ u: p.u, x: Math.round(p.x), y: Math.round(p.y), f: p.f ? 1 : 0 }));
  const fx = c.fixed && typeof c.fixed === "object" && !Array.isArray(c.fixed) ? c.fixed : {};
  c.fixed = {};
  for (const id of Object.keys(FIXED)) if (fx[id] && fin(fx[id].x) && fin(fx[id].y)) c.fixed[id] = { x: Math.round(fx[id].x), y: Math.round(fx[id].y) };
  home.cottage = c;
  return c;
}
/** Where one of the room's own pieces stands: moved, or where it always has. */
export function fixedAt(state, id) {
  const f = FIXED[id];
  if (!f) return null;
  const at = cottageOf(state).fixed[id];
  return at || { x: f.x, y: f.y };
}
/** Move one of the room's own pieces (the trophy cabinet, the dresser, the aquarium). */
export function placeFixed(state, id, x, y, now = Date.now()) {
  if (!FIXED[id]) return "That can't be moved.";
  cottageOf(state).fixed[id] = { x: Math.round(x), y: Math.round(y) };
  stamp(state, now);
  return "";
}
const stamp = (state, now) => { state.home.at = nowSec(now); };

/** Buy a piece or a style at Dory's. Returns "" or why not. */
export function buy(state, id) {
  const p = pieceById(id) || Object.values(STYLES).flat().find((s) => s.id === id);
  if (!p || !p.price) return "That isn't for sale.";
  const have = copies(state, id);
  const max = p.max || 1;
  if (have.length >= max) return max > 1 ? "You have as many as fit in your cottage." : "You already have it.";
  const coins = Math.floor(Number(state.coins) || 0);
  if (coins < p.price) return `You need ${p.price - coins} more coin${p.price - coins === 1 ? "" : "s"}.`;
  state.coins = coins - p.price;
  if (!Array.isArray(state.owned)) state.owned = [];
  let n = 1;
  while (state.owned.includes(copyId(id, n))) n++;
  state.owned.push(copyId(id, n));
  return "";
}

/** Choose the floor, the wall or the curtains. */
export function setStyle(state, part, id, now = Date.now()) {
  if (!hasStyle(state, part, id)) return "You don't have that yet.";
  cottageOf(state)[part] = id;
  stamp(state, now);
  return "";
}

/** A piece's footprint on the floor (what it stands on): as wide as it, about a third as deep. */
export function footprint(id, x, y) {
  const p = pieceById(id);
  const w = p ? p.w : (fixedOf(id) || { w: 24 }).w;
  const depth = p && p.kind === "rug" ? p.h - 2 : Math.max(6, Math.round(w / 3));
  return { x0: x - w / 2, x1: x + w / 2, y0: y - depth, y1: y };
}
const meets = (a, b) => a.x0 < b.x1 && b.x0 < a.x1 && a.y0 < b.y1 && b.y0 < a.y1;
const inside = (a, b) => a.x0 >= b.x0 && a.x1 <= b.x1 && a.y0 >= b.y0 - 30 && a.y1 <= b.y1;

/** A point on the floor's spots. A hanging light keeps to the beam. */
export function snap(id, x, y) {
  const p = pieceById(id);
  const fixed = fixedOf(id);
  const half = p ? p.w / 2 : fixed ? fixed.w / 2 : 12;
  if (fixed) {
    const fy = Math.max(fixed.y, Math.min(AREA.y1, fixed.y + Math.round((y - fixed.y) / SNAP) * SNAP)); // (from where it always stood)
    const fx = fixed.x + Math.round((x - fixed.x) / SNAP) * SNAP;
    return { x: Math.max(Math.ceil(AREA.x0 + half), Math.min(Math.floor(AREA.x1 - half), fx)), y: fy };
  }
  const sx = Math.max(AREA.x0 + half, Math.min(AREA.x1 - half, Math.round(x / 2) * 2));
  if (p && p.kind === "hang") return { x: Math.max(22, Math.min(298, sx)), y: HANG_Y };
  const sy = Math.max(AREA.y0, Math.min(AREA.y1, AREA.y0 + Math.round((y - AREA.y0) / SNAP) * SNAP));
  return { x: Math.round(sx / SNAP) * SNAP, y: Math.min(AREA.y1, sy) };
}

// ---------- can it go there? ----------
const CELL = 6;
/** Can the creature still walk from the door to the middle of the room past these footprints (6 px squares)? */
export function roomOpen(boxes) {
  const cols = Math.floor((306 - 14) / CELL) + 1, rows = Math.floor((138 - 94) / CELL) + 1;
  const pt = (c, r) => ({ x: 14 + c * CELL, y: 94 + r * CELL });
  const blocked = (c, r) => { const p = pt(c, r); return boxes.some((b) => p.x > b.x0 + 1 && p.x < b.x1 - 1 && p.y >= b.y0 && p.y <= b.y1 + 2); };
  const cell = (p) => ({ c: Math.max(0, Math.min(cols - 1, Math.round((p.x - 14) / CELL))), r: Math.max(0, Math.min(rows - 1, Math.round((p.y - 94) / CELL))) });
  const from = cell(DOOR_SPOT);
  if (blocked(from.c, from.r)) return false;
  const seen = new Set([`${from.c},${from.r}`]);
  const todo = [from];
  let free = 0;
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) if (!blocked(c, r)) free++;
  while (todo.length) {
    const { c, r } = todo.pop();
    for (const [dc, dr] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nc = c + dc, nr = r + dr, k = `${nc},${nr}`;
      if (nc < 0 || nr < 0 || nc >= cols || nr >= rows || seen.has(k) || blocked(nc, nr)) continue;
      seen.add(k); todo.push({ c: nc, r: nr });
    }
  }
  return seen.size >= free * 0.9; // (every bit of floor but a corner a piece shuts off can still be reached)
}

/**
 * Whether piece `u` can stand at (x, y): "" if it can, else why not ("fire", "door", "overlap", "blocks", "full").
 * `others`: what else stands in the room, [{ id, x, y, w? }] (the other pieces, the old decorations, the fixed
 * furniture: trophy cabinet, dresser, aquarium). `counts`: how many floor pieces, rugs and lights stand there besides it.
 */
export function canPlace(u, x, y, others = [], counts = {}) {
  const id = baseId(u);
  const p = pieceById(id) || (fixedOf(u) && { kind: "fixed", w: fixedOf(u).w });
  if (!p) return "overlap";
  if (p.kind !== "fixed" && (counts[p.kind] || 0) >= LIMITS[p.kind]) return "full";
  if (p.kind === "hang") return others.some((o) => pieceById(baseId(o.id)) && pieceById(baseId(o.id)).kind === "hang" && Math.abs(o.x - x) < p.w) ? "overlap" : "";
  const box = footprint(p.kind === "fixed" ? u : id, x, y);
  if (!inside(box, AREA)) return "overlap";
  if (p.kind === "rug") return meets(box, DOOR_FRONT) ? "door" : "";
  if (meets(box, FIRE_FRONT)) return "fire";
  if (meets(box, DOOR_FRONT)) return "door";
  const solid = others.filter((o) => { const q = pieceById(baseId(o.id)); return !q || q.kind === "floor"; });
  const boxes = solid.map((o) => (pieceById(baseId(o.id)) ? footprint(baseId(o.id), o.x, o.y) : FIXED[o.id] ? footprint(`fixed/${o.id}`, o.x, o.y)
    : { x0: o.x - (o.w || 24) / 2, x1: o.x + (o.w || 24) / 2, y0: o.y - Math.max(6, Math.round((o.w || 24) / 3)), y1: o.y }));
  if (boxes.some((b) => meets(box, b))) return "overlap";
  if (!roomOpen([...boxes, box])) return "blocks";
  return "";
}
/** Why a spot won't do, in words (for the edit mode). */
export const WHY = {
  fire: "Not in front of the fire.",
  door: "Keep the way to the door clear.",
  overlap: "Something is already there.",
  blocks: "That would shut off part of the room.",
  full: "Your cottage has as many of these as it can hold.",
};

/** How many floor pieces, rugs and lights stand in the room (`skip`: one being moved), with `oldIndoor` old decorations. */
export function countsOf(state, oldIndoor = 0, skip = null) {
  const out = { floor: oldIndoor, rug: 0, hang: 0, wall: 0 };
  for (const p of cottageOf(state).pieces) if (p.u !== skip) out[pieceById(baseId(p.u)).kind]++;
  return out;
}

/** Put piece `u` down at (x, y) (it may already stand elsewhere: it moves), facing `f`. */
export function place(state, u, x, y, f = 0, now = Date.now()) {
  const c = cottageOf(state);
  if (!copies(state, baseId(u)).includes(u)) return "You don't have that yet.";
  c.pieces = c.pieces.filter((p) => p.u !== u);
  c.pieces.push({ u, x: Math.round(x), y: Math.round(y), f: f ? 1 : 0 });
  stamp(state, now);
  return "";
}
/** Put piece `u` away: back in the tray, never lost. */
export function putAway(state, u, now = Date.now()) {
  const c = cottageOf(state);
  c.pieces = c.pieces.filter((p) => p.u !== u);
  stamp(state, now);
}
/** The pieces owned and not out in the room, one per copy: [{ u, id }]. */
export function inTray(state) {
  const out = cottageOf(state).pieces.map((p) => p.u);
  return PIECES.flatMap((p) => copies(state, p.id).filter((u) => !out.includes(u)).map((u) => ({ u, id: p.id })));
}
/** A free spot near (x, y) for piece `u`, or null: the nearest of the floor's spots where it fits. */
export function freeSpotFor(u, x, y, others, counts) {
  const id = baseId(u);
  const p = pieceById(id);
  if (!p) return null;
  if (p.kind === "hang") {
    for (let dx = 0; dx < 300; dx += 8) for (const s of [1, -1]) { const q = snap(id, x + s * dx, y); if (!canPlace(u, q.x, q.y, others, counts)) return q; }
    return null;
  }
  let best = null;
  for (let sy = AREA.y0; sy <= AREA.y1; sy += SNAP) {
    for (let sx = 8; sx <= 312; sx += SNAP) {
      const q = snap(id, sx, sy);
      if (canPlace(u, q.x, q.y, others, counts)) continue;
      const d = (q.x - x) ** 2 + ((q.y - y) * 2) ** 2;
      if (!best || d < best.d) best = { ...q, d };
    }
  }
  return best && { x: best.x, y: best.y };
}
