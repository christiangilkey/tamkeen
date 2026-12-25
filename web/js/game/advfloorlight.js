// Adventure mode: the light of the levels with a second floor (prototype adv_floors; the hub, 2026-12-24: at phone size
// they were too dark to enjoy). Off, nothing here is asked and every level is lit as before.
//
// In plain words. These levels are indoors and dark. Here each of their floors gets a lighter dark of its own, the
// creature one plays a wide light it carries along, and what one looks for (the ways between the floors, the holes, the
// chests, the Waystone) a glow of its own, seen from across the screen. The grotto stays the darkest: its dark is a veil
// with holes in it (advhazards-draw.js), so the same glows make holes in that veil. And a thin pale line runs round the
// creature one plays, so a black one never sinks into a dark floor.
//
// How: `lightFloors(net, ...)` wraps what the battle screen already asks of an Adventure (adventure-ui.js adventureNet:
// look, sky, lights, view, drawer), so no other level's light goes through here. Only the drawing: the battle, and what
// a foe can see, are the same.
import { FLOOR_AREAS, linkLook } from "./advfloors.js";

/** Each level's floors, first and second. `ambient`: the light everywhere (multiplies the picture; 255 is full light);
 * `me`: the creature's own light [reach px, strength]. `veil` (the grotto): how thick its dark is, and `see`: how far the
 * creature sees in it (0.94 and 76 with the switch off). `paint`: how strong the pool of light on the ground under what
 * glows is (adventure-draw.js floorGlows). `foe`: how strong the same
 * line round a foe is (the player's: RIM_A, always the stronger). */
export const FLOOR_LIGHT = {
  mines: [{ ambient: [150, 156, 186], me: [126, 0.42], paint: 0.4, foe: 0.42 }, { ambient: [160, 168, 200], me: [130, 0.42], paint: 0.44, foe: 0.42 }],
  grotto: [{ ambient: [152, 162, 198], me: [126, 0.42], veil: 0.68, see: 118, paint: 0.62, foe: 0.55 }, { ambient: [172, 186, 216], me: [130, 0.42], veil: 0.55, see: 130, paint: 0.62, foe: 0.5 }],
  dungeon: [{ ambient: [148, 138, 146], me: [130, 0.42], paint: 0.3, foe: 0.42 }, { ambient: [168, 172, 190], me: [140, 0.42], paint: 0.34, foe: 0.42 }],
  archive: [{ ambient: [150, 132, 176], me: [130, 0.4], paint: 0.26, foe: 0.42 }, { ambient: [168, 148, 188], me: [140, 0.42], paint: 0.26, foe: 0.42 }],
};
const WARM = [255, 226, 176], PALE = [206, 232, 240], GOLD = [255, 214, 130], FOG = [190, 130, 230], ME = [255, 240, 220];
/** What glows of itself: [reach, strength, colour] by the thing's kind. (Not a secret: that one is found by its own glint.) */
export const GLOW = {
  satchel: [30, 0.45, GOLD], big: [40, 0.55, GOLD], vault: [44, 0.6, GOLD], cart: [44, 0.55, GOLD], shrine: [40, 0.55, GOLD],
  cloaked: [30, 0.35, GOLD], waystone: [64, 0.6, PALE], road: [50, 0.6, WARM], sealed_door: [50, 0.6, FOG], sluice: [34, 0.45, PALE], altar: [40, 0.5, FOG],
};
const NEAR = 460; // (px from the creature: past the window's edge)

/** The glows on the creature's floor, from the battle's picture `v`: [{x, y, r, a, rgb}], the ways first. Pure. */
export function glowsOf(v) {
  const adv = v && v.adv, me = v && v.me, out = [];
  if (!adv || !me) return out;
  const close = (p) => Math.abs(p.x - me.x) < NEAR && Math.abs(p.y - me.y) < NEAR;
  const fl = adv.floors;
  if (fl) for (const l of fl.links) {
    const p = fl.at === 0 ? l.up : l.down, look = linkLook(l, fl.at, fl.up);
    if (!close(p)) continue;
    if (look === "hole_light") out.push({ x: p.x, y: p.y, r: 34, a: 0.4, rgb: PALE });
    else if (fl.shut) out.push({ x: p.x, y: p.y, r: 46, a: 0.5, rgb: FOG });
    else out.push({ x: p.x, y: p.y, r: 52, a: 0.65, rgb: look === "hole" ? PALE : WARM });
  }
  for (const t of adv.things || []) {
    const g = GLOW[t.kind];
    if (g && !t.open && !t.hidden && !t.secret && close(t)) out.push({ x: t.x, y: t.y - 6, r: g[0], a: g[1], rgb: g[2] });
  }
  return out;
}

/** A pale line one pixel wide round a picture (its own colours stay), made once for each: `n` frames side by side, each
 * in a cell two pixels wider and taller than the frame. Only the line: the body is drawn over it, see-through ones too. */
const RIM = "#c7dcd0", RIM_A = 0.8;
const rims = new WeakMap();
export function outlineOf(img, n = 1) {
  let c = rims.get(img);
  if (c) return c;
  const w = Math.floor(img.width / n), h = img.height;
  c = document.createElement("canvas");
  c.width = (w + 2) * n; c.height = h + 2;
  const g = c.getContext("2d");
  const lay = (dx, dy) => { for (let i = 0; i < n; i++) g.drawImage(img, i * w, 0, w, h, i * (w + 2) + dx, dy, w, h); };
  for (const [dx, dy] of [[0, 1], [2, 1], [1, 0], [1, 2]]) lay(dx, dy);
  g.globalCompositeOperation = "source-in";
  g.fillStyle = RIM;
  g.fillRect(0, 0, c.width, h + 2);
  g.globalCompositeOperation = "destination-out";
  lay(1, 1);
  rims.set(img, c);
  return c;
}

/** Light an area with a second floor: `net` as adventureNet made it, `look` the look the area wears (advlight.js lookOf).
 * `sky(map, look)`: advlight.js lookSky. Returns `net`. */
export function lightFloors(net, { area, look, sky }) {
  if (!(area in FLOOR_AREAS) || !(area in FLOOR_LIGHT) || !look) return net;
  const row = FLOOR_LIGHT[area], was = { view: net.view, lights: net.lights };
  /** Drawn by the screen just under the creature's own picture, in its space (feet at 0, 0; `size`: the picture's side). */
  net.rim = (ctx, img, size) => {
    const a = ctx.globalAlpha;
    ctx.globalAlpha = a * RIM_A;
    ctx.drawImage(outlineOf(img), -size / 2 - 1, -size - 1);
    ctx.globalAlpha = a;
  };
  const here = () => { const a = net.battle; return a && a.floors ? row[a.floors.at === 1 ? 1 : 0] : null; };
  net.look = () => look;
  net.sky = () => {
    const a = net.battle, s = a ? sky(a.map, look) : null, f = here();
    return s && f ? { ...s, indoor: true, hour: 22.5, rain: false, ambient: f.ambient } : s;
  };
  net.lights = (v, share) => {
    const f = here(), adv = v && v.adv, me = v && v.me;
    if (!f || !adv || !me) return was.lights ? was.lights(v, share) : [];
    const out = [], close = (p) => Math.abs(p.x - me.x) < NEAR && Math.abs(p.y - me.y) < NEAR;
    if (!me.fainted) out.push([Math.round(me.x), Math.round(me.y) - 8, f.me[0], f.me[1] * share, undefined, ME]);
    for (const e of adv.foes || []) if (!e.hidden && !e.leaving && close(e)) out.push([Math.round(e.x), Math.round(e.y) - 10, 48, 0.6 * share, undefined, ME]);
    for (const d of adv.drops || []) if (!d.gone && close(d)) out.push([Math.round(d.x), Math.round(d.y) - 4, 20, 0.45 * share, undefined, [226, 200, 255]]);
    for (const g of glowsOf(v)) out.push([Math.round(g.x), Math.round(g.y), g.r, g.a * share, undefined, g.rgb]);
    return out;
  };
  net.view = () => {
    const v = was.view(), f = here(), hz = v && v.adv && v.adv.hazard;
    if (!f || !v || !v.adv) return v;
    const glows = glowsOf(v);
    v.adv.foeRim = f.foe;
    v.adv.glows = glows.map((g) => ({ ...g, paint: f.paint }));
    if (f.veil && hz && hz.dark) hz.dark = { ...hz.dark, see: Math.max(f.see, hz.dark.see), veil: Math.min(f.veil, hz.dark.veil ?? 1), lights: [...hz.dark.lights, ...glows.map((g) => ({ x: g.x, y: g.y, r: g.r + 6 }))] };
    return v;
  };
  return net;
}
