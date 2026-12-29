// The walked stairs' pictures (prototype walk_stairs; the rules: advstairs.js). Each flight is put together from small
// pieces (web/game-art/adventure/stairs/<area>_<piece>.png), so its width can grow by repeating the middle ones:
//   step 48 x 10    one step: 6 px of tread, 4 px of riser. 16 px left end, 16 px that repeats, 16 px right end
//   mat 48 x 9      what lies on the floor before the first step: the same three parts
//   side_w, side_e 16 x 10    a hall's side beside one step: hand rail and stringer, the steps to its inside
//   rail_w, rail_e 16 x 16    a well's side, one tile of it          post_w, post_e 6 x 20    the posts
//   front 48 x 20   a well's front rail: left end, middle, right end
//   arch 80 x 52    a hall's doorway, open inside: 32 px left, 16 px that repeats, 32 px right
//   fog_door 52 x 31, fog_hole 56 x 32 (4 frames each)    the fog that holds a way shut
// What lies in front of whoever is on the stairs (the doorway's arch, the rails, the well's front edge) is drawn with
// the things that stand, back to front; the rest is ground.

import { CLIMB, RUN, STEP, RISE } from "./advstairs.js";

const DARK = "#2e222f", TALL = STEP + RISE;
const ART = "archive"; // (the only area with walked stairs so far)
const PIECES = ["step", "mat", "side_w", "side_e", "rail_w", "rail_e", "post_w", "post_e", "front", "arch"];
export const stairFile = (piece, area = ART) => `adventure/stairs/${/^fog/.test(piece) ? piece : `${area}_${piece}`}.png`;
export const stairFiles = (area = ART) => [...PIECES, "fog_door", "fog_hole"].map((p) => stairFile(p, area));
/** How much darker each step of a well is than the one above it. */
const DEEP = [0, 0.14, 0.32, 0.52, 0.7];

export function stairsDrawer({ ctx, want, still = () => false }) {
  const pic = (p) => want(stairFile(p));
  /** A piece of three parts laid `w` px wide: its ends once, its middle as often as it takes. */
  function wide(name, end, x, y, w, sy = 0, h = null) {
    const im = pic(name);
    if (!im) return;
    const mid = im.width - 2 * end, tall = h == null ? im.height - sy : h;
    ctx.drawImage(im, 0, sy, end, tall, x, y, end, tall);
    for (let k = end; k < w - end; k += mid) { const s = Math.min(mid, w - end - k); ctx.drawImage(im, end, sy, s, tall, x + k, y, s, tall); }
    ctx.drawImage(im, im.width - end, sy, end, tall, x + w - end, y, end, tall);
  }
  const at = (name, x, y) => { const im = pic(name); if (im) ctx.drawImage(im, x, y); };
  const shade = (a, x, y, w, h) => { ctx.fillStyle = `rgba(46, 34, 47, ${a})`; ctx.fillRect(x, y, w, h); };
  /** The y at which a hall's top step meets its doorway, on the picture. */
  const doorAt = (f) => f.mouth - RUN - CLIMB;
  function haze(x, y, w, h, fog, now, id) { // the fog that holds the way shut
    const beat = still() ? 0 : 0.1 * Math.sin(now / 400 + id);
    ctx.fillStyle = `rgba(144, 94, 169, ${(0.5 + beat).toFixed(2)})`; ctx.fillRect(x, y, w, h);
    const im = pic(fog), n = 4;
    if (!im) return;
    const fw = im.width / n, i = still() ? 0 : Math.floor(now / 500) % n;
    ctx.drawImage(im, i * fw, 0, fw, im.height, Math.round(x + w / 2 - fw / 2), y + h - im.height + 4, fw, im.height);
  }
  function ground(fl, now) {
    for (const f of fl.flights) {
      const w = f.x1 - f.x0;
      if (f.dir === "up") {
        const d = doorAt(f);
        ctx.fillStyle = DARK; ctx.fillRect(f.x0, d - 42, w, 44);
        for (let i = 0; i < RUN / STEP; i++) wide("step", 16, f.x0, f.mouth - TALL * (i + 1), w);
        shade(0.3, f.x0, d, w, 3); shade(0.16, f.x0, d + 3, w, 5); // (in the doorway's shadow)
        shade(0.2, f.x0, d, 3, CLIMB + RUN); // (the light comes from the left: the west side throws a line of shade)
        wide("mat", 16, f.x0, f.mouth, w);
      } else {
        ctx.save();
        ctx.beginPath(); ctx.rect(f.x0, f.mouth, w, f.end - f.mouth); ctx.clip();
        ctx.fillStyle = DARK; ctx.fillRect(f.x0, f.mouth, w, f.end - f.mouth);
        wide("step", 16, f.x0, f.mouth, w, STEP, RISE); // (the floor's own edge)
        for (let i = 0; i < DEEP.length; i++) {
          const y = f.mouth + RISE + TALL * i;
          wide("step", 16, f.x0, y, w);
          if (DEEP[i]) shade(DEEP[i], f.x0, y, w, TALL);
        }
        shade(0.35, f.x0, f.mouth, 4, f.end - f.mouth); shade(0.18, f.x0 + 4, f.mouth, 4, f.end - f.mouth);
        ctx.restore();
        wide("mat", 16, f.x0, f.mouth - 9, w);
      }
    }
  }
  /** What stands of each flight, for the back-to-front list: `put(y, o)`. */
  function stand(fl, put) {
    for (const f of fl.flights) {
      if (f.dir === "up") { put(f.mouth - RUN, { f, part: "arch", shut: fl.shut }); put(f.mouth + 1, { f, part: "sides" }); }
      else { put(f.mouth + 2, { f, part: "posts" }); put(f.end, { f, part: "deep", shut: fl.shut }); put(f.end + 10, { f, part: "front" }); }
    }
  }
  function draw({ f, part, shut }, now) {
    const w = f.x1 - f.x0;
    if (part === "arch") {
      const d = doorAt(f), im = pic("arch");
      shade(0.35, f.x0, d - 42, w, 44); // (the dark of the passage lies over whoever is in it)
      if (shut) haze(f.x0, d - 42, w, 44, "fog_door", now, f.id);
      if (im) wide("arch", 32, f.x0 - 8, d - im.height + 2, w + 16);
    } else if (part === "sides") {
      for (let i = 0; i < RUN / STEP; i++) { const y = f.mouth - TALL * (i + 1); at("side_w", f.x0 - 16, y); at("side_e", f.x1, y); }
      at("post_w", f.x0 - 11, f.mouth - 17); at("post_e", f.x1 + 5, f.mouth - 17);
    } else if (part === "posts") {
      at("post_w", f.x0 - 11, f.mouth - 19); at("post_e", f.x1 + 5, f.mouth - 19);
    } else if (part === "deep") {
      const h = f.end - f.mouth; // (the dark at the bottom: over the steps and over whoever goes down there)
      shade(0.25, f.x0, f.end - 24, w, 8); shade(0.45, f.x0, f.end - 16, w, 8); shade(0.7, f.x0, f.end - 8, w, 8);
      if (shut) haze(f.x0, f.mouth + 4, w, h - 4, "fog_hole", now, f.id);
      for (let y = f.mouth; y < f.end; y += 16) { at("rail_w", f.x0 - 16, y - 12); at("rail_e", f.x1, y - 12); }
    } else wide("front", 16, f.x0 - 16, f.end - 14, w + 32);
  }
  return { ground, stand, draw, doorAt };
}
