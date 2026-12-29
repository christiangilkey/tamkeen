// The walked stairs' pictures (prototype walk_stairs; the rules: advstairs.js). Each flight is put together from small
// pieces (web/game-art/adventure/stairs/<area>_<piece>.png), so its width can grow by repeating the middle ones:
//   step_a, _b, _c 48 x 10    one step: 6 px of tread, 4 px of riser; three looks of it. 16 px left end, 16 px that repeats,
//                   16 px right end.   step_lit: the top ones, lit from the doorway   step_d1..d4: going down into the dark
//   mat 48 x 9      what lies on the floor before the first step: the same three parts
//   side_w, side_e 16 x 10    a hall's side beside one step: hand rail and stringer, the steps to its inside
//   rail_w, rail_e 16 x 16    a well's side, one tile of it          post_w, post_e 6 x 20    the posts
//   front 48 x 20   a well's front rail: left end, middle, right end; shaft 16 x 16, 3 depths: the dark seen through it
//   arch 80 x 52    a hall's doorway, open inside (64 x 42): 32 px left, 16 px that repeats, 32 px right
//   glow 64 x 42    the inside of that doorway, lit and warm         lamp_w, lamp_e 12 x 20, 4 frames: beside it
//   ladder 16 x 44  (the library) a ladder leaning on a shelf front, its feet 6 px below the shelf's foot
//   fog_door 52 x 31, fog_hole 56 x 32 (4 frames each)    the fog that holds a way shut
// The grotto's stairs are natural rock, so they are whole shapes (WHOLE; tools/game-art/grotto_stairs.py):
//   steps 64 x 80   all eight     hall_w, hall_e 40 x 104   the sides, 8 px over the steps, the last 24 px out on the floor
//   mouth 128 x 72  the opening, its lowest 2 px on the top step; inside: its dark; mat 96 x 16
//   down 64 x 48    the shaft     rim_w, rim_e 32 x 64, rim_front 128 x 32   the rocks round it
// What lies in front of whoever is on the stairs (the doorway's arch, the rails, the well's front edge) is drawn with
// the things that stand, back to front; the rest is ground.

import { CLIMB, RUN, STEP, RISE } from "./advstairs.js";

const DARK = "#2e222f", TALL = STEP + RISE;
const PIECES = ["step_a", "step_b", "step_c", "step_lit", "step_d1", "step_d2", "step_d3", "step_d4", "mat", "side_w", "side_e", "rail_w", "rail_e", "post_w", "post_e", "front", "arch", "glow", "lamp_w", "lamp_e", "shaft"];
const WHOLE = { grotto: ["steps", "hall_w", "hall_e", "mouth", "inside", "glow", "mat", "down", "rim_w", "rim_e", "rim_front", "lamp_w", "lamp_e"] };
export const stairFile = (piece, area) => `adventure/stairs/${/^fog/.test(piece) ? piece : `${area}_${piece}`}.png`;
export const stairFiles = (area) => [...(WHOLE[area] || PIECES), ...(area === "archive" ? ["ladder"] : []), "fog_door", "fog_hole"].map((p) => stairFile(p, area));
/** The game's own dark over each step of a well, on top of its darker picture (the hub, 2026-12-29: "it reads flat"). */
const DEEP = [0.04, 0.32, 0.66, 0.85];
/** The light at the back of a hall's passage: how much of its picture shows through, and the soft light laid over it. */
export const SOFT = { archive: { pic: 0.55, light: 0.42, rgb: "230, 144, 78" }, dungeon: { pic: 0.3, light: 0.26, rgb: "205, 104, 61" }, mines: { pic: 0.9, light: 0.14, rgb: "230, 144, 78" }, grotto: { pic: 1, light: 0.12, rgb: "143, 211, 255" } };
/** Which look step `i` of a flight has: plain mostly, a crack or a stain now and then, never two alike of those in a row. */
export function stepLook(f, i) {
  const roll = (k) => { let h = Math.imul(f.tx * 73 + f.ty * 151 + f.floor * 37 + k * 977 + 11, 0x9e3779b1); h ^= h >>> 15; h = Math.imul(h, 0x85ebca6b); return ((h ^ (h >>> 13)) >>> 0) % 100; };
  const of = (k) => { const r = roll(k); return r < 48 ? "a" : r < 76 ? "b" : "c"; };
  const own = of(i);
  return i > 0 && own !== "a" && own === of(i - 1) ? "a" : own;
}

export function stairsDrawer({ ctx, want, still = () => false }) {
  let asked = false, area = "archive"; // (whose pieces: set at the start of every picture)
  const pic = (p) => want(stairFile(p, area));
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
  function ground(fl, id, now) {
    if (area !== id || !asked) { asked = true; area = id; for (const f of stairFiles(id)) want(f); } // (all of them at once: else the stairs upstairs come in piece by piece as one arrives)
    for (const l of fl.ladders || []) at("ladder", l.x - 8, l.y - 38);
    for (const f of fl.flights) {
      const w = f.x1 - f.x0, whole = !!WHOLE[area];
      if (f.dir === "up") {
        const d = doorAt(f);
        if (whole) at("inside", f.x0 - 32, d - 70); else { ctx.fillStyle = DARK; ctx.fillRect(f.x0, d - 42, w, 44); }
        const soft = SOFT[area] || SOFT.archive, cx = f.x0 + w / 2;
        ctx.globalAlpha = soft.pic; at("glow", f.x0, d - 40); ctx.globalAlpha = 1;
        const g = ctx.createRadialGradient(cx, d - 20, 2, cx, d - 20, 42); // (the light itself is the game's: soft, over the side walls too, no lit square)
        for (const [k, a] of [[0, 1], [0.35, 0.72], [0.7, 0.3], [1, 0]]) g.addColorStop(k, `rgba(${soft.rgb}, ${(a * soft.light).toFixed(3)})`);
        ctx.fillStyle = g; ctx.fillRect(f.x0, d - 42, w, 42);
        if (whole) at("steps", f.x0, d); else for (let i = 0; i < RUN / STEP; i++) wide(i >= RUN / STEP - 2 ? "step_lit" : `step_${stepLook(f, i)}`, 16, f.x0, f.mouth - TALL * (i + 1), w);
        for (const [a, y, h] of [[0.2, 0, 10], [0.13, 10, 10], [0.06, 20, 10]]) { ctx.fillStyle = `rgba(${soft.rgb}, ${a})`; ctx.fillRect(f.x0, d + y, w, h); } // (its light falls on the top steps)
        if (whole) { at("mat", f.x0 - 16, f.mouth); continue; }
        shade(0.2, f.x0, d, 3, CLIMB + RUN); // (the light comes from the left: the west side throws a line of shade)
        wide("mat", 16, f.x0, f.mouth, w);
      } else if (whole) at("down", f.x0, f.mouth);
      else {
        ctx.save();
        ctx.beginPath(); ctx.rect(f.x0, f.mouth, w, f.end - f.mouth); ctx.clip();
        ctx.fillStyle = DARK; ctx.fillRect(f.x0, f.mouth, w, f.end - f.mouth);
        wide("step_a", 16, f.x0, f.mouth, w, STEP, RISE); // (the floor's own edge)
        for (let i = 0; i < DEEP.length; i++) {
          const y = f.mouth + RISE + TALL * i;
          wide(`step_d${i + 1}`, 16, f.x0, y, w);
          if (DEEP[i]) shade(DEEP[i], f.x0, y, w, TALL);
        }
        shade(0.4, f.x0, f.mouth, 4, f.end - f.mouth); shade(0.2, f.x0 + 4, f.mouth, 4, f.end - f.mouth); shade(0.2, f.x1 - 3, f.mouth, 3, f.end - f.mouth);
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
    const w = f.x1 - f.x0, whole = !!WHOLE[area];
    if (part === "arch") {
      const d = doorAt(f), im = whole ? null : pic("arch"), aside = whole ? 27 : 0;
      if (shut) haze(f.x0, d - 42, w, 44, "fog_door", now, f.id);
      if (whole) at("mouth", f.x0 - 32, d - 70);
      if (im) wide("arch", 32, f.x0 - 8, d - im.height + 2, w + 16);
      const k = still() ? 0 : Math.floor(now / 150) % 4;
      for (const [p, x] of [["lamp_w", f.x0 - 23 - aside], ["lamp_e", f.x1 + 11 + aside]]) { const l = pic(p); if (l) ctx.drawImage(l, k * 12, 0, 12, 20, x, d - (whole ? 20 : 36), 12, 20); }
    } else if (part === "sides") {
      if (whole) { at("hall_w", f.x0 - 32, doorAt(f)); at("hall_e", f.x1 - 8, doorAt(f)); return; }
      for (let i = 0; i < RUN / STEP; i++) { const y = f.mouth - TALL * (i + 1); at("side_w", f.x0 - 16, y); at("side_e", f.x1, y); }
      at("post_w", f.x0 - 11, f.mouth - 17); at("post_e", f.x1 + 5, f.mouth - 17);
    } else if (part === "posts") {
      if (whole) return;
      at("post_w", f.x0 - 11, f.mouth - 19); at("post_e", f.x1 + 5, f.mouth - 19);
    } else if (part === "deep") {
      const h = f.end - f.mouth;
      if (shut) haze(f.x0, f.mouth + 4, w, h - 4, "fog_hole", now, f.id);
      if (whole) { for (const [a, up] of [[0.12, 36], [0.24, 28], [0.4, 20]]) shade(a, f.x0, f.end - up, w, 8); shade(0.55, f.x0, f.end - 12, w, 12); at("rim_w", f.x0 - 24, f.mouth); at("rim_e", f.x1 - 8, f.mouth); return; }
      for (let y = f.mouth; y < f.end; y += 16) { at("rail_w", f.x0 - 16, y - 12); at("rail_e", f.x1, y - 12); }
      // (the dark at the bottom: over the steps, the shaft's sides and whoever goes down there)
      for (const [a, up] of [[0.12, 36], [0.24, 28], [0.4, 20]]) shade(a, f.x0 - 6, f.end - up, w + 12, 8);
      shade(0.55, f.x0 - 6, f.end - 12, w + 12, 6);
    } else if (whole) { ctx.fillStyle = DARK; ctx.fillRect(f.x0, f.end - 2, w, 12); at("rim_front", f.x0 - 32, f.end - 14); } // (between its rocks: the dark of the shaft)
    else if (pic("shaft")) { for (let x = f.x0 - 16; x < f.x1 + 16; x += 16) ctx.drawImage(pic("shaft"), x < f.x0 || x >= f.x1 ? 16 : 32, 0, 16, 16, x, f.end - 12, 16, 16); wide("front", 16, f.x0 - 16, f.end - 14, w + 32); } // (what is seen through its bars: the shaft, nearly black)
    else wide("front", 16, f.x0 - 16, f.end - 14, w + 32);
  }
  return { ground, stand, draw, doorAt };
}
