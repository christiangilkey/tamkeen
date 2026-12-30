// The things nearly every Adventure area holds, in PixelLab's pictures (prototype "zone_things", 2026-12-30): the dig sign,
// the dug patch and the mound over an undug one, the flowers by it, the broken rock of El Testigo's way out, a buried Muffle's mound, the cage, the hidden rock door, and the door with two keyholes and its key. Until a picture is in, or with the switch off,
// the painted stand-ins show (advworld-draw.js, advcrew-draw.js).
import { feature } from "../prototype.js";

/** The pixel of each picture that stands on the thing's own point (POINTS.md in the art notes). */
const AT = { dig_sign: [19, 34], dug_patch: [15, 7], dig_mound: [14, 11], flower_clump: [17, 31], block_big: [15, 26], block_wedge: [11, 17], rubble_heap: [34, 26], stone_1: [4, 8], stone_2: [6, 14], stone_3: [4, 8], buried_mound: [14, 17], cage_back: [22, 51], cage_front_shut: [22, 51], cage_front_open: [22, 51], rock_door_shut: [9, 23], rock_door_open: [11, 24], double_door_shut: [40, 66], double_door_open: [40, 66], double_key: [16, 16] };
const file = (name) => `adventure/things/zone/${name}.png`;
export const zoneFiles = () => (feature("zone_things") ? Object.keys(AT).map(file) : []);
/** Draws it with its point at x, y (only its rows from `from` down, when given; `flip`: turned round); false while it isn't in. */
export function zoneThing(g, want, name, x, y, from = 0, flip = false) {
  if (!feature("zone_things") || !want) return false;
  const img = want(file(name));
  if (!img) return false;
  const [ax, ay] = AT[name];
  if (flip) { g.save(); g.translate(x, 0); g.scale(-1, 1); g.drawImage(img, 0, from, img.width, img.height - from, -ax, y - ay + from, img.width, img.height - from); g.restore(); return true; }
  g.drawImage(img, 0, from, img.width, img.height - from, x - ax, y - ay + from, img.width, img.height - from);
  return true;
}
/** The sign's word on its pale face under the spade, about 30 x 12 pixels: as big as fits, never cut off. */
export const FACE = { w: 29, most: 11, x: -1, y: -18 };
export function faceSize(width) { return Math.min(FACE.most, (FACE.most * FACE.w) / Math.max(1, width)); }
