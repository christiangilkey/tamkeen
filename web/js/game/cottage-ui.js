// Decorating the cottage, on screen (prototype "cottage_decor"; the rules are cottage.js). Here: the room drawn with
// the floor, wall and curtains chosen (today's room.png split into a fixed part, its wall and its floor, the owner's
// D4 A; a new floor or wall lit by the hearth as room.py lights the room), the pieces in it, the Decorate mode (the
// owner's D1 A: the floor's spots, tap or drag; on a phone, with a mouse, and with a controller through the tray's
// buttons and the keyboard), and Dory's carpenter stall in the market (D2 C).

import { h, toast } from "../app.js";
import { t } from "../i18n.js";
import { feature } from "../prototype.js";
import { icon as lineIcon } from "../icons.js";
import { loadImage } from "./render.js";
import { saveGame } from "./game.js";
import { chapterById } from "./glyph.js";
import { itemById } from "./data.js";
import { isIndoor } from "./room.js";
import { putAway as putDecorAway, setSpot } from "./home.js";
import { placeDecor } from "./rules.js";
import { amount, art as artTag, block, grid, tile } from "./screenparts.js";
import { shelfHeight, shelfTiers } from "./trophyshelf.js";
import { STYLE, flicker } from "./indoorlight.js";
import { CHAPTER_GIFTS, DECORATE_HIDDEN, FIXED, HANG_Y, LIMITS, PIECES, SNAP, STYLES, WHY, baseId, buy, canPlace, copies, cottageOf, countsOf, footprint,
  freeSpotFor, hasStyle, inTray, isCottage, pieceById, place, placeFixed, putAway, setStyle, snap, styleById } from "./cottage.js";

const ART = new URL("../../game-art/", import.meta.url).href;
export const decorOn = () => feature("cottage_decor") && feature("habitat_room");

// ---------- the art ----------
const IMG = {};
function img(name) {
  if (IMG[name] === undefined) {
    IMG[name] = null;
    loadImage(`cottage/${name}.png`).then((im) => { IMG[name] = im || undefined; lit.clear(); });
  }
  return IMG[name] || null;
}
const OLD = {}; // the old decorations' pictures (game-art/decor/), for their size and for moving them
function oldImg(id) {
  if (OLD[id] === undefined) { OLD[id] = null; loadImage(`${id}.png`).then((im) => { OLD[id] = im || undefined; }); }
  return OLD[id] || null;
}
/** True while a picture the room has asked for is still on its way (the habitat holds its frame till then). */
export const artWaiting = () => Object.values(IMG).includes(null) || Object.values(OLD).includes(null);

let hearth = { x: 46, y: 74 };
/** Where the room's fire is (the burrow's stove: prototype "burrow"). */
export function hearthAt(x, y) { if (hearth.x !== x || hearth.y !== y) { hearth = { x, y }; lit.clear(); } }
/** room.py's light, for a pixel at (x, y) of a new floor, wall or piece: its dim() and the hearth's glow() (the same
 * numbers), so what is new is lit as the room around it is. */
export function lightPixel(r, g, b, x, y) {
  const { x: hx, y: hy } = hearth;
  const far = Math.min(1, Math.hypot(x - hx, (y - hy) * 1.4) / 300);
  let k = 0.86 - 0.3 * far - (y < 15 ? 0.12 : 0) - Math.max(0, (y - 128) / 16) * 0.08;
  if ((x + y) % 2 && far > 0.6) k -= 0.03;
  let c = [Math.min(255, Math.round(r * k)), Math.min(255, Math.round(g * k * 0.9)), Math.min(255, Math.round(b * k * 0.76))];
  for (const [cx, cy, rad, st, col] of [[hx, hy, 120, 0.42, [255, 160, 80]], [hx, hy + 6, 40, 0.35, [255, 190, 110]]]) {
    const d = Math.hypot(x - cx, (y - cy) * 1.2);
    if (d >= rad) continue;
    let a = st * (1 - d / rad) ** 1.6;
    if ((x * 7 + y * 13) % 5 < 2) a *= 0.7;
    c = c.map((v, i) => Math.round(v * (1 - a) + col[i] * a));
  }
  return c;
}
const FLAMES = new Set(["255,246,192", "252,228,124", "240,204,74", "216,170,48"]);

const lit = new Map(); // key -> canvas
function canvasOf(w, hgt) { const c = document.createElement("canvas"); c.width = w; c.height = hgt; return c; }
/** A new floor or wall, tiled over where today's floor or plaster is (its layer's own pixels as the mask), lit. */
function litLayer(part, style) {
  const key = `${part}:${style.id}`;
  if (lit.has(key)) return lit.get(key);
  const mask = img(part === "floor" ? "room_floor" : "room_wall"), tileImg = img(style.file.replace(".png", ""));
  if (!mask || !tileImg) return null;
  const W = mask.width, H = mask.height, c = canvasOf(W, H), g = c.getContext("2d");
  g.drawImage(mask, 0, 0);
  const m = g.getImageData(0, 0, W, H);
  const tc = canvasOf(tileImg.width, tileImg.height), tg = tc.getContext("2d");
  tg.drawImage(tileImg, 0, 0);
  const td = tg.getImageData(0, 0, tileImg.width, tileImg.height).data;
  const top = part === "floor" ? 84 : 15;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = (y * W + x) * 4;
    if (!m.data[i + 3]) continue;
    const j = (((y - top) % tileImg.height + tileImg.height) % tileImg.height * tileImg.width + (x % tileImg.width)) * 4;
    const [r, gg, b] = lightPixel(td[j], td[j + 1], td[j + 2], x, y);
    m.data[i] = r; m.data[i + 1] = gg; m.data[i + 2] = b; m.data[i + 3] = 255;
  }
  g.putImageData(m, 0, 0);
  lit.set(key, c);
  return c;
}
/** A piece (or the curtains) lit where it stands: its picture's top left at (x0, y0), turned when `f`. */
function litPiece(name, x0, y0, f = 0) {
  const key = `${name}:${x0},${y0},${f}`;
  if (lit.has(key)) return lit.get(key);
  const im = img(name);
  if (!im) return null;
  const c = canvasOf(im.width, im.height), g = c.getContext("2d");
  if (f) { g.translate(im.width, 0); g.scale(-1, 1); }
  g.drawImage(im, 0, 0);
  const d = g.getImageData(0, 0, im.width, im.height);
  for (let y = 0; y < im.height; y++) for (let x = 0; x < im.width; x++) {
    const i = (y * im.width + x) * 4;
    if (d.data[i + 3] < 200 || FLAMES.has(`${d.data[i]},${d.data[i + 1]},${d.data[i + 2]}`)) continue;
    const [r, gg, b] = lightPixel(d.data[i], d.data[i + 1], d.data[i + 2], x0 + x, y0 + y);
    d.data[i] = r; d.data[i + 1] = gg; d.data[i + 2] = b;
  }
  g.putImageData(d, 0, 0);
  if (lit.size > 400) lit.clear();
  lit.set(key, c);
  return c;
}

// ---------- in the room ----------
let editing = null; // the Decorate mode while it is open: { held, snapshot, tab, ... }
const heldU = () => (editing && editing.held ? editing.held.u || editing.held.old || editing.held.fix : null);

/** Where the trophy cabinet, the dresser or the aquarium stands (habitat.js reads `.x` and `.y` each time): moved in
 * Decorate (with the prototype), carried while being moved, or where it always has (`def`). */
export function fixedSpot(game, id, def) {
  const now = () => {
    if (!decorOn()) return def;
    const h = editing && editing.held;
    if (h && h.fix === id) return h;
    return cottageOf(game).fixed[id] || def;
  };
  return { get x() { return now().x; }, get y() { return now().y; } };
}

/** Draw the room's back (in place of room.png): returns false when there is nothing to change (the caller draws
 * room.png as always). The rugs and the hanging lights go on here too, behind the creature. */
export function drawRoom(ctx, game) {
  if (!decorOn()) return false;
  const c = cottageOf(game);
  const floor = styleById("floor", c.floor), wall = styleById("wall", c.wall), win = styleById("window", c.window);
  const shell = img("room_shell");
  const back = [wall.file ? litLayer("wall", wall) : img("room_wall"), floor.file ? litLayer("floor", floor) : img("room_floor")];
  const fancy = wall.file || floor.file || win.file || c.pieces.some((p) => pieceById(baseId(p.u)).kind !== "floor");
  if (!fancy) return false;
  if (!shell || back.some((b) => !b)) return false; // (until its art is in: today's room)
  for (const b of back) ctx.drawImage(b, 0, 0);
  ctx.drawImage(shell, 0, 0);
  if (win.file) { const cur = litPiece("curtains_velvet", 102, 13); if (cur) ctx.drawImage(cur, 102, 13); }
  for (const p of c.pieces) {
    const k = pieceById(baseId(p.u));
    if (k.kind === "floor" || p.u === heldU()) continue;
    drawAt(ctx, baseId(p.u), p.x, p.y, p.f);
  }
  return true;
}
/** What lies flat or hangs, for a room that has its own floor and walls (the burrow): `y0`, the first row a rug may reach. */
export function drawFlat(ctx, game, y0) {
  if (!decorOn()) return;
  for (const p of cottageOf(game).pieces) {
    const k = pieceById(baseId(p.u));
    if (k.kind === "rug" && p.u !== heldU()) drawAt(ctx, baseId(p.u), Math.max(34, Math.min(286, p.x)), Math.max(p.y, y0 + sizeOf(k.id).h + 6), p.f);
  }
  const win = roots && styleById("window", cottageOf(game).window), cur = win && win.file ? rootImg(roots.curtains.file) : null;
  if (cur) ctx.drawImage(cur, roots.curtains.x, roots.curtains.y);
  for (const p of cottageOf(game).pieces) if (pieceById(baseId(p.u)).kind === "hang" && p.u !== heldU()) { const s = shownAt(p); drawAt(ctx, baseId(p.u), s.x, s.y, s.f); }
}
function drawAt(ctx, id, x, y, f, alpha = 1) {
  const p = sizeOf(id);
  const x0 = Math.round(x - p.w / 2), y0 = Math.round(y - p.h + 2);
  if (roots && roots.decor[id]) { // (drawn for this room: nothing to light)
    const im = rootImg(roots.decor[id].file); if (!im) return;
    ctx.save(); ctx.globalAlpha *= alpha; if (f) { ctx.translate(x0 + p.w, y0); ctx.scale(-1, 1); ctx.drawImage(im, 0, 0); } else ctx.drawImage(im, x0, y0); ctx.restore();
    return;
  }
  const pic = litPiece(id, x0, y0, f);
  if (!pic) return;
  if (alpha !== 1) ctx.globalAlpha = alpha;
  ctx.drawImage(pic, x0, y0);
  ctx.globalAlpha = 1;
}

/** The pieces that stand on the floor, for habitat.js's furniture (drawn and walked round with the rest). */
export function furnitureOf(game) {
  if (!decorOn()) return [];
  return cottageOf(game).pieces.filter((p) => pieceById(baseId(p.u)).kind === "floor" && p.u !== heldU())
    .map((p) => ({ id: p.u, x: p.x, y: p.y, f: p.f }));
}
/** A piece's width (for habitat.js's walking round it), or 0 when `id` is not a piece. */
let roots = null; // a room with its own drawings of the pieces (the burrow): { decor: {id: {file, w, h}}, hang: {x, y}, curtains, floors, floorTop, at(u): where a piece is shown }
export const ownPieces = (o) => { roots = o; };
const sizeOf = (id) => (roots && roots.decor[id]) || pieceById(id);
const rootImg = (file) => oldImg(file.replace(".png", ""));
/** Where piece `p` is shown, as { ...p, x, y }. */
const shownAt = (p) => { if (!roots) return p; const k = pieceById(baseId(p.u)); return k.kind === "hang" ? { ...p, ...roots.hang } : k.kind === "rug" ? p : { ...p, ...(roots.at(p.u) || {}) }; };
/** Whether the player has a rug of their own out. */
export const rugOut = (game) => decorOn() && cottageOf(game).pieces.some((p) => pieceById(baseId(p.u)).kind === "rug");
/** The floor chosen, over the room's own planks (once it is drawn for this room). */
export function drawFloor(ctx, game) {
  const file = roots && decorOn() && roots.floors[cottageOf(game).floor], im = file && rootImg(file);
  if (im) ctx.drawImage(im, 0, roots.floorTop);
}
export const pieceWidth = (id) => (isCottage(id) && pieceById(baseId(id)) ? sizeOf(baseId(id)).w : 0);
export const pieceHeight = (id) => (isCottage(id) && pieceById(baseId(id)) ? sizeOf(baseId(id)).h : 0);
/** Draw a floor piece (habitat.js drawPiece, in depth order with the creature). */
export function drawPiece(ctx, d) { drawAt(ctx, baseId(d.id), d.x, d.y, d.f); }

/** After the room and the creature: the lights' glow after dark, and the Decorate mode's spots and the piece in hand. */
/** The lit pieces (candles, the chandelier) as lights for the light inside (prototype "indoor_lighting", indoor-ui.js):
 * [x, y, r, strength, groundY?, rgb], each flickering gently at its own pace. Not the one being carried. */
export function decorLights(game, now, still = false) {
  if (!decorOn()) return [];
  const out = [];
  for (const at of cottageOf(game).pieces) {
    const p = shownAt(at), k = pieceById(baseId(p.u)), tall = sizeOf(k.id).h;
    if (!k.light || p.u === heldU()) continue;
    const hang = k.kind === "hang", fy = hang ? (roots ? p.y - tall + 14 : HANG_Y - 12) : p.y - tall + 4, f = flicker(now, p.x, STYLE, still);
    out.push([p.x, fy, hang ? 52 : 30, (hang ? 0.75 : 0.55) * f, hang ? undefined : p.y - 1, roots ? [255, 160, 74] : [255, 196, 116]]);
  }
  return out;
}

/** After the room is drawn: the lit pieces' glow after dark (`glow`: false when the light inside lights them, as lights
 * in its light map), and in Decorate the floor's spots and the piece being placed. */
export function after(ctx, game, now, dark, glow = true) {
  if (!decorOn()) return;
  if (dark > 0.05 && glow) {
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    for (const at of cottageOf(game).pieces) {
      const p = shownAt(at), k = pieceById(baseId(p.u)), tall = sizeOf(k.id).h;
      if (!k.light || p.u === heldU()) continue;
      const fy = k.kind === "hang" ? (roots ? p.y - tall + 14 : HANG_Y - 12) : p.y - tall + 4;
      const r = (k.kind === "hang" ? 46 : 30) * (0.95 + 0.05 * Math.sin(now / 300 + p.x));
      const grd = ctx.createRadialGradient(p.x, fy, 1, p.x, fy, r);
      grd.addColorStop(0, `rgba(255,190,110,${0.55 * dark})`);
      grd.addColorStop(1, "rgba(255,190,110,0)");
      ctx.fillStyle = grd;
      ctx.fillRect(p.x - r, fy - r, r * 2, r * 2);
    }
    ctx.restore();
  }
  if (!editing) return;
  const ed = editing;
  // the floor's spots: a faint dot on each free one
  const boxes = ed.others().map((o) => box(o));
  ctx.fillStyle = "rgba(255,240,200,0.55)";
  for (let y = 94; y <= 141; y += SNAP) for (let x = 16; x <= 304; x += SNAP) {
    if (!boxes.some((b) => x > b.x0 && x < b.x1 && y >= b.y0 && y <= b.y1 + 1)) ctx.fillRect(x, y, 1, 1);
  }
  const held = ed.held;
  if (!held) return;
  const ok = !held.why;
  const col = ok ? "rgba(120,220,140," : "rgba(229,72,77,";
  if (held.fix) { /* (the piece itself is drawn by habitat.js where it is carried) */ } else if (held.old) {
    const im = oldImg(held.old);
    if (im) { ctx.globalAlpha = 0.65; ctx.drawImage(im, Math.round(held.x - im.width / 2), Math.round(held.y - im.height + 2)); ctx.globalAlpha = 1; }
  } else drawAt(ctx, baseId(held.u), held.x, held.y, held.f, 0.65);
  const b = box({ id: held.u || held.old || held.fix, x: held.x, y: held.y });
  ctx.fillStyle = `${col}0.35)`;
  ctx.fillRect(b.x0, b.y0, b.x1 - b.x0, b.y1 - b.y0 + 1);
  ctx.fillStyle = `${col}1)`;
  const fx = held.fix && FIXED[held.fix];
  const w = fx ? fx.w : pieceById(baseId(held.u)) ? pieceById(baseId(held.u)).w : (oldImg(held.old) || { width: 24 }).width;
  const hh = held.fix === "trophy_shelf" ? shelfHeight(shelfTiers((game.badges || []).length)) : fx ? fx.h : pieceById(baseId(held.u)) ? pieceById(baseId(held.u)).h : (oldImg(held.old) || { height: 24 }).height;
  const x0 = Math.round(held.x - w / 2) - 2, y0 = Math.round(held.y - hh + 2) - 2, x1 = x0 + w + 3, y1 = Math.round(held.y) + 4;
  for (const [ax, ay, sx, sy] of [[x0, y0, 1, 1], [x1, y0, -1, 1], [x0, y1, 1, -1], [x1, y1, -1, -1]]) {
    ctx.fillRect(Math.min(ax, ax + 5 * sx), ay, 5, 1);
    ctx.fillRect(ax, Math.min(ay, ay + 5 * sy), 1, 5);
  }
}
function box(o) {
  if (pieceById(baseId(o.id))) return footprint(baseId(o.id), o.x, o.y);
  if (FIXED[o.id]) return footprint(`fixed/${o.id}`, o.x, o.y);
  const w = o.w || (oldImg(o.id) || { width: 24 }).width;
  return { x0: o.x - w / 2, x1: o.x + w / 2, y0: o.y - Math.max(6, Math.round(w / 3)), y1: o.y };
}

// ---------- the Decorate mode ----------
const TABS = [["floor", "Floor"], ["wall", "Wall"], ["window", "Window"], ["pieces", "Furniture"]];

/**
 * Put the Decorate button in the habitat and run the mode. `scene`: .habitat-scene; `bar`: where its button goes (the row above the scene); `section`: the habitat; `fixed()`:
 * what else stands in the room ([{ id, x, y, w }]: the old decorations out indoors, the trophy cabinet, the dresser,
 * the aquarium); `inRoom()`; `changed()` after any change. Returns { tick(), dispose() }.
 */
export function mountDecor({ scene, bar, section, canvas, game, fixed, inRoom, changed }) {
  const open = h(`<button type="button" class="habitat-name cd-open" hidden></button>`);
  open.innerHTML = lineIcon("hammer", 18);
  open.title = t("Decorate");
  open.setAttribute("aria-label", t("Decorate"));
  (bar || scene).append(open); // (in the row above the scene: the owner, 2026-11-30)
  let tray = null;
  let refocus = false; // (closed from the keyboard: the hammer gets the focus back once it shows)
  const oldPlaced = () => fixed().filter((o) => isIndoor(o.id));
  const others = (skip = heldU()) => [...fixed().filter((o) => o.id !== skip),
    ...cottageOf(game).pieces.filter((p) => p.u !== skip).map((p) => ({ id: p.u, x: p.x, y: p.y }))];
  const counts = (skip) => countsOf(game, oldPlaced().filter((o) => o.id !== skip).length, skip);
  const point = (e) => { const r = canvas.getBoundingClientRect(); return { x: ((e.clientX - r.left) / r.width) * 320, y: ((e.clientY - r.top) / r.height) * 144 }; };

  function why(held) {
    if (held.fix) return canPlace(`fixed/${held.fix}`, held.x, held.y, others(held.fix), {});
    if (held.old) {
      const b = box({ id: held.old, x: held.x, y: held.y });
      const solid = others(held.old).filter((o) => { const q = pieceById(baseId(o.id)); return !q || q.kind === "floor"; }).map(box);
      if (b.x0 < 2 || b.x1 > 318 || held.y < 94 || held.y > 141) return "overlap";
      if (b.x0 < 82 && b.x1 > 10 && b.y0 < 101) return "fire";
      if (b.x0 < 308 && b.x1 > 254 && b.y0 < 108) return "door";
      return solid.some((s) => b.x0 < s.x1 && s.x0 < b.x1 && b.y0 < s.y1 && s.y0 < b.y1) ? "overlap" : "";
    }
    return canPlace(held.u, held.x, held.y, others(held.u), counts(held.u));
  }
  function hold(held) { held.why = why(held); editing.held = held; paint(); }
  function moveHeld(x, y) {
    const held = editing.held;
    if (!held) return;
    const q = held.fix ? snap(`fixed/${held.fix}`, x, y) : held.old ? { x: Math.max(14, Math.min(306, Math.round(x / SNAP) * SNAP)), y: Math.max(94, Math.min(141, 94 + Math.round((y - 94) / SNAP) * SNAP)) } : snap(baseId(held.u), x, y);
    held.x = q.x; held.y = q.y; held.why = why(held);
    paintHeld();
  }
  function putHere() {
    const held = editing.held;
    if (!held) return;
    held.why = why(held);
    if (held.why) { toast(t(WHY[held.why])); paintHeld(); return; }
    if (held.fix) placeFixed(game, held.fix, held.x, held.y);
    else if (held.old) {
      if (!held.from) placeDecor(game, held.old, true);
      setSpot(game, held.old, { x: held.x, y: held.y });
    } else place(game, held.u, held.x, held.y, held.f);
    editing.held = null;
    saveGame(); changed(); paint();
  }
  function turn() { const held = editing.held; if (held && held.u) { held.f = held.f ? 0 : 1; paintHeld(); } }
  function away() {
    const held = editing.held;
    if (!held || held.fix) return; // (the room's own furniture is never put away)
    if (held.old) putDecorAway(game, held.old); else putAway(game, held.u);
    editing.held = null;
    saveGame(); changed(); paint();
  }
  function drop() { if (editing) { editing.held = null; paint(); } } // (a piece in hand goes back where it was)
  function pickAt(p) {
    const c = cottageOf(game);
    // the front-most first: a floor piece, then an old decoration, then a rug, then a hanging light
    const hit = (u, x, y) => { const k = pieceById(baseId(u)); return p.x >= x - k.w / 2 && p.x <= x + k.w / 2 && p.y >= y - k.h + 2 && p.y <= y + 2; };
    const floors = c.pieces.filter((q) => pieceById(baseId(q.u)).kind === "floor").sort((a, b) => b.y - a.y);
    const q = floors.find((x) => hit(x.u, x.x, x.y));
    if (q) return { u: q.u, x: q.x, y: q.y, f: q.f, from: { ...q } };
    const fx = fixed().filter((d) => FIXED[d.id]).sort((a, b) => b.y - a.y).find((d) => { const k = FIXED[d.id];
      const hh = d.id === "trophy_shelf" ? 44 : k.h; return p.x >= d.x - k.w / 2 && p.x <= d.x + k.w / 2 && p.y >= d.y - hh && p.y <= d.y + 2; });
    if (fx) return { fix: fx.id, x: fx.x, y: fx.y, from: { x: fx.x, y: fx.y } };
    const o = oldPlaced().sort((a, b) => b.y - a.y).find((d) => { const im = oldImg(d.id); const w = im ? im.width : 24, hh = im ? im.height : 24; return p.x >= d.x - w / 2 && p.x <= d.x + w / 2 && p.y >= d.y - hh + 2 && p.y <= d.y + 2; });
    if (o) return { old: o.id, x: o.x, y: o.y, from: { x: o.x, y: o.y } };
    const flat = c.pieces.filter((x) => pieceById(baseId(x.u)).kind !== "floor").find((x) => hit(x.u, x.x, x.y));
    return flat ? { u: flat.u, x: flat.x, y: flat.y, f: flat.f, from: { ...flat } } : null;
  }

  // the pointer, while decorating: it never walks the creature
  let drag = null;
  const onDown = (e) => {
    if (!editing || e.target !== canvas) return;
    e.stopPropagation(); e.preventDefault();
    const p = point(e);
    const held = editing.held;
    if (held) {
      const b = box({ id: held.u || held.old || held.fix, x: held.x, y: held.y });
      if (p.x >= b.x0 - 6 && p.x <= b.x1 + 6 && p.y >= b.y0 - 30 && p.y <= b.y1 + 6) { drag = { moved: false, start: p }; return; }
    }
    const got = pickAt(p);
    if (got) { hold(got); drag = { moved: false, start: p }; return; }
    if (held) { moveHeld(p.x, p.y); putHere(); }
  };
  const onMove = (e) => {
    if (!editing || !drag) return;
    e.stopPropagation();
    const p = point(e);
    if (Math.hypot(p.x - drag.start.x, p.y - drag.start.y) > 3) drag.moved = true;
    if (drag.moved) moveHeld(p.x, p.y);
  };
  const onUp = (e) => {
    if (!editing) return;
    if (e.target === canvas) e.stopPropagation();
    if (drag && drag.moved && editing.held && !editing.held.why) putHere();
    drag = null;
  };
  const swallow = (e) => { if (editing && e.target === canvas) { e.stopPropagation(); e.preventDefault(); } };
  const onWheel = (e) => { if (editing && editing.held && e.target === canvas) { e.preventDefault(); turn(); } };
  const KEYS = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
  const onKey = (e) => {
    if (!editing || (e.target && e.target.closest && e.target.closest("input, textarea"))) return;
    const held = editing.held;
    if (held && KEYS[e.code] && !(e.target && e.target.closest && e.target.closest(".cd-tray"))) {
      e.preventDefault(); e.stopPropagation();
      moveHeld(held.x + KEYS[e.code][0] * SNAP, held.y + KEYS[e.code][1] * SNAP);
    } else if (held && e.key === "Enter" && !(e.target && e.target.closest && e.target.closest(".cd-tray, button"))) { e.preventDefault(); e.stopPropagation(); putHere(); }
    else if (held && (e.key === "r" || e.key === "R")) { e.stopPropagation(); turn(); }
    else if (held && (e.key === "Delete" || e.key === "Backspace")) { e.stopPropagation(); e.preventDefault(); away(); }
    else if (e.key === "Escape") { e.stopPropagation(); if (held) drop(); else close(true); }
    else if (KEYS[e.code] && e.target && e.target.closest && e.target.closest(".cd-tray")) { e.preventDefault(); e.stopPropagation(); trayStep(e.target, KEYS[e.code]); }
    else if (KEYS[e.code]) e.stopPropagation(); // (no walking while decorating)
  };
  /** The arrow keys in the tray: to the nearest button that way (the tabs, the tiles, Cancel and Done). */
  function trayStep(from, [dx, dy]) {
    const all = [...tray.querySelectorAll("button:not([disabled])")].filter((b) => b.offsetParent);
    const a = from.getBoundingClientRect(), ax = a.left + a.width / 2, ay = a.top + a.height / 2;
    let best = null, score = Infinity;
    for (const b of all) {
      if (b === from) continue;
      const r = b.getBoundingClientRect(), bx = r.left + r.width / 2 - ax, by = r.top + r.height / 2 - ay;
      const along = dx ? bx * dx : by * dy, across = dx ? Math.abs(by) : Math.abs(bx);
      if (along <= 4 || (dx && across > a.height / 2 + 8)) continue; // (left and right keep to the row)
      const k = along + across * 3;
      if (k < score) { score = k; best = b; }
    }
    if (best) best.focus();
  }
  scene.addEventListener("pointerdown", onDown, true);
  window.addEventListener("pointermove", onMove, true);
  window.addEventListener("pointerup", onUp, true);
  for (const ev of ["click", "contextmenu", "dblclick"]) scene.addEventListener(ev, swallow, true);
  canvas.addEventListener("wheel", onWheel, { passive: false });
  window.addEventListener("keydown", onKey, true);

  function start() {
    if (editing) return;
    cottageOf(game);
    editing = { held: null, tab: "pieces", others: () => others(), snapshot: JSON.stringify({ home: game.home, decor: game.decor }) };
    tray = h(`<div class="cd-tray" role="dialog"></div>`);
    tray.setAttribute("aria-label", t("Decorate your cottage"));
    scene.after(tray);
    section.classList.add("cd-editing");
    open.hidden = true;
    paint();
    const tab = tray.querySelector('[role="tab"][aria-selected="true"]');
    if (tab) tab.focus(); // (so the keyboard and the controller start in the tray)
  }
  function close(keep) {
    if (!editing) return;
    if (!keep) { const s = JSON.parse(editing.snapshot); game.home = s.home; game.decor = s.decor; }
    refocus = !!(tray && (tray.contains(document.activeElement) || document.activeElement === document.body));
    editing = null;
    drag = null;
    if (tray) tray.remove();
    tray = null;
    section.classList.remove("cd-editing");
    saveGame(); changed();
  }
  open.onclick = start;

  // ----- the tray: what you own, tab by tab, and the piece in hand -----
  function paint() {
    if (!tray || !editing) return;
    tray.replaceChildren();
    const head = h(`<div class="cd-head"><div class="segmented gs-seg cd-tabs" role="tablist"></div><span class="spacer"></span>
      <button type="button" class="ghost cd-cancel"></button><button type="button" class="primary cd-done"></button></div>`);
    for (const [id, word] of TABS) {
      const b = h(`<button type="button" role="tab"></button>`);
      b.textContent = t(word);
      b.setAttribute("aria-selected", String(editing.tab === id));
      b.classList.toggle("on", editing.tab === id);
      b.onclick = () => { editing.tab = id; editing.shown = null; paint(); }; // (another tab: its own tiles, afresh)
      head.querySelector(".cd-tabs").append(b);
    }
    head.querySelector(".cd-cancel").textContent = t("Cancel");
    head.querySelector(".cd-done").textContent = t("Done");
    head.querySelector(".cd-cancel").onclick = () => close(false);
    head.querySelector(".cd-done").onclick = () => close(true);
    tray.append(head, h(`<div class="cd-held steady"></div>`));
    paintHeld();
    const g = grid();
    if (editing.tab === "pieces") {
      // A piece put down keeps its tile, dimmed, until another tab is opened or decorating ends: the tiles after it
      // used to close up under the finger (the owner, 2026-12-01: "Fix all issues like this where things shift when
      // selecting a response"). `shown`: every tile since the tab was opened, in the order it first showed.
      const here = new Map();
      for (const { u, id } of inTray(game)) here.set(u, { u, id });
      for (const d of Array.isArray(game.owned) ? game.owned : []) {
        if (!String(d).startsWith("decor/") || !isIndoor(d) || game.decor.some((x) => x.id === d)) continue;
        if (itemById(d)) here.set(d, { old: d });
      }
      const shown = editing.shown || (editing.shown = new Map());
      for (const [key, e] of here) if (!shown.has(key)) shown.set(key, e);
      for (const [key, e] of shown) {
        const out = !here.has(key);
        let b;
        if (e.old) {
          const it = itemById(e.old);
          b = tile({ pic: artTag({ file: `${e.old}.png`, w: it.size, h: it.size }, 56), name: t(it.name), rarity: it, open: out ? null : () => fromTray({ old: e.old }) });
        } else {
          const p = pieceById(e.id);
          b = tile({ pic: artTag({ file: `cottage/${e.id}.png`, w: p.w, h: p.h }, 56), name: t(p.name), rarity: `cottage/${e.id}`, open: out ? null : () => fromTray({ u: e.u }) });
        }
        if (out) b.classList.add("cd-out");
        g.append(b);
      }
      if (!g.children.length) {
        const none = h(`<p class="cd-none"></p>`);
        none.textContent = t("Everything you own is out in the room. Dory the carpenter sells more in the market.");
        tray.append(none);
      }
    } else {
      const c = cottageOf(game);
      for (const s of STYLES[editing.tab]) {
        const have = hasStyle(game, editing.tab, s.id);
        const sub = have ? "" : s.chapter ? t("Glyph chapter: {0}", t(chapterById(s.chapter).name)) : t("At Dory's");
        const pic = s.file ? artTag(styleArt(editing.tab, s), 56) : `<span class="cd-today">${t("Today's")}</span>`;
        g.append(tile({ pic, name: t(s.name), sub, on: c[editing.tab] === s.id, rarity: `cottage/${s.id}`, open: have ? () => { setStyle(game, editing.tab, s.id); saveGame(); changed(); paint(); } : null }));
      }
    }
    tray.append(g);
  }
  function fromTray(held) {
    const u = held.u || held.old;
    if (held.old && oldPlaced().length >= 8) { toast(t(WHY.full)); return; }
    const k = held.u && pieceById(baseId(u));
    if (k && counts()[k.kind] >= LIMITS[k.kind]) { toast(t(WHY.full)); return; }
    const spot = held.u ? freeSpotFor(u, 160, 126, others(u), counts(u)) : { x: 160, y: 126 };
    if (!spot) { toast(t("There's no room left for that. Move or put away something first.")); return; }
    hold({ ...held, x: spot.x, y: spot.y, f: 0, from: null });
  }
  /** The piece in hand's name, what is wrong with where it is, and its buttons. `held` null: a copy with the longest
   * name and words and every button, never seen, that keeps the panel's place as tall as it can get. */
  function heldPanel(held) {
    const longest = (list) => list.reduce((a, b) => (b.length > a.length ? b : a), "");
    const name = !held ? longest(PIECES.map((x) => t(x.name)))
      : held.fix ? t(FIXED[held.fix].name) : held.u ? t(pieceById(baseId(held.u)).name) : t((itemById(held.old) || { name: "" }).name);
    const box = h(`<div class="cd-held-in"></div>`);
    const row = h(`<div class="cd-held-row"><strong class="cd-held-name"></strong><span class="cd-why"></span></div>`);
    row.querySelector(".cd-held-name").textContent = name;
    row.querySelector(".cd-why").textContent = !held ? longest(Object.values(WHY).map((w) => t(w))) : held.why ? t(WHY[held.why]) : "";
    const btns = h(`<div class="cd-held-btns"></div>`);
    const btn = (label, fn, cls = "ghost") => { const b = h(`<button type="button" class="${cls}"></button>`); b.innerHTML = label; if (held) b.onclick = fn; btns.append(b); return b; };
    for (const [code, arrow] of [["ArrowLeft", "◀"], ["ArrowUp", "▲"], ["ArrowDown", "▼"], ["ArrowRight", "▶"]]) {
      const b = btn(arrow, () => moveHeld(held.x + KEYS[code][0] * SNAP, held.y + KEYS[code][1] * SNAP), "ghost cd-nudge");
      b.setAttribute("aria-label", t({ ArrowLeft: "Move left", ArrowUp: "Move back", ArrowDown: "Move forward", ArrowRight: "Move right" }[code]));
    }
    if (!held || held.u) btn(esc(t("Turn")), turn);
    if (!held || !held.fix) btn(esc(t("Put away")), away);
    btn(esc(t("Put here")), putHere, "primary");
    box.append(row, btns);
    return box;
  }
  function paintHeld() {
    const at = tray && tray.querySelector(".cd-held");
    if (!at || !editing) return;
    // The panel has its place from the start, as tall as its fullest set of buttons (the unseen copy), with the tip
    // in it while nothing is held: it used to open between the tabs and the tiles when a piece was picked, and push
    // the tiles down under the finger (the owner, 2026-12-01: "Fix all issues like this where things shift when
    // selecting a response").
    at.replaceChildren();
    const room = heldPanel(null);
    room.classList.add("steady-ghost");
    room.setAttribute("aria-hidden", "true");
    const held = editing.held;
    if (held) { at.append(heldPanel(held), room); return; }
    const tip = h(`<p class="cd-hint"></p>`);
    tip.textContent = t("Drag a piece, or tap it and then a spot. A mouse wheel turns it.");
    at.append(tip, room);
  }
  const esc = (s) => s.replace(/[&<>"]/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[ch]));

  return {
    /** Each frame: the button shows in the cottage only, and never while decorating. */
    tick() {
      const show = !DECORATE_HIDDEN && decorOn() && inRoom() && !editing;
      if (open.hidden === show) open.hidden = !show;
      if (show && refocus) { refocus = false; open.focus(); }
      if (editing && !inRoom()) close(true);
    },
    editing: () => !!editing,
    dispose() {
      if (editing) close(true);
      scene.removeEventListener("pointerdown", onDown, true);
      window.removeEventListener("pointermove", onMove, true);
      window.removeEventListener("pointerup", onUp, true);
      for (const ev of ["click", "contextmenu", "dblclick"]) scene.removeEventListener(ev, swallow, true);
      canvas.removeEventListener("wheel", onWheel);
      window.removeEventListener("keydown", onKey, true);
      open.remove();
    },
  };
}

/** A floor, wall or curtains' picture for a tile. */
const styleArt = (part, s) => ({ file: `cottage/${s.file}`, w: part === "window" ? 111 : 64, h: part === "floor" ? 60 : part === "wall" ? 51 : 52 });

// ---------- Dory's carpenter stall (market.js) ----------
/** What Dory sells: furniture, floors, walls; the chapters' gifts shown with the chapter that gives them. */
export function carpenterStall(at, game, done, repaint) {
  const buyIt = (id, name) => {
    const err = buy(game, id);
    if (err) { toast(t(err)); return; }
    toast(t("{0} is yours. Place it with Decorate in your cottage.", name));
    done(); repaint();
  };
  const furniture = block(t("Furniture and lights"));
  const fg = grid();
  for (const p of PIECES) {
    const have = copies(game, p.id).length;
    const gift = Object.keys(CHAPTER_GIFTS).find((k) => CHAPTER_GIFTS[k] === p.id);
    const sub = gift ? (have ? t("Yours") : t("Glyph chapter: {0}", t(chapterById(gift).name)))
      : have >= p.max ? t("Yours") : amount("coins", p.price, (Number(game.coins) || 0) < p.price);
    fg.append(tile({ pic: artTag({ file: `cottage/${p.id}.png`, w: p.w, h: p.h }, 56), name: t(p.name), sub, rarity: `cottage/${p.id}`,
      count: p.max > 1 ? have : null, done: have >= p.max, open: !gift && have < p.max ? () => buyIt(p.id, t(p.name)) : null }));
  }
  furniture.append(fg);
  at.append(furniture);
  for (const [part, label] of [["floor", "Floors"], ["wall", "Walls"], ["window", "Curtains"]]) {
    const b = block(t(label));
    const g = grid();
    for (const s of STYLES[part].slice(1)) {
      const have = hasStyle(game, part, s.id);
      const sub = have ? t("Yours") : s.chapter ? t("Glyph chapter: {0}", t(chapterById(s.chapter).name)) : amount("coins", s.price, (Number(game.coins) || 0) < s.price);
      g.append(tile({ pic: artTag(styleArt(part, s), 56), name: t(s.name), sub, done: have, rarity: `cottage/${s.id}`,
        open: !have && s.price ? () => buyIt(s.id, t(s.name)) : null }));
    }
    b.append(g);
    at.append(b);
  }
}
