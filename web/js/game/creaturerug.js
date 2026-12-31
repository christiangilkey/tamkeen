// The creature's rug (prototype "creature_rug"; the owner, 2026-12-28: "the popup menu for clicking on your creature needs to
// be remade its boring", then of the drawings: "I like the rug option"). Tapping the creature rolls out a small woven rug
// under it with its things on it: a bowl of its favourite food (Feed), a hat on a scarf (Dress up) and a mitten (Pat).
// This file is the rug itself: where it lies, how far it is open and how it is drawn. habitat.js opens and closes it, and
// lays real buttons over the things (for fingers, keys, controllers and screen readers).
//
// It is always ONE rug with everything on it (the owner, 2026-12-29, of the separate little cloths it once fell back to:
// "What's up with the barrier with the glove?"). The creature stays exactly where it stands and the villagers aren't moved
// either: the rug comes to the creature and the camera glides so that all of it is seen (the owner, 2026-12-29, on their phone:
// "Opening up the menu makes the muffles move, and it also makes my creature walk around to the correct spot, instead it should
// keep the creature stationary and move the camera instead"). At the field's edge the rug shifts along, never the creature.
// Everything on it has a place of the same width, the creature or egg too (the owner, 2026-12-29: "All things on the pop-up rug
// should be like equal distance, so that way it looks like even and professional"): the middles equally far apart, the same
// margin at both ends, one line for the feet and one for the words, a diamond of the weave under each middle.
// It lies on the ground: who and what stands there stands on it (only what is low, flowers or small stones, it covers), and its
// own things are drawn over them all, so they can always be seen and pressed.
// Everything is in the scene's own pixels, x along the field (not the window).

export const RUG_ART = ["rug", "diamond", "roll", "hat", "mitten", "bowl_ember", "bowl_tide", "bowl_grove", "bowl_spark", "bowl_stone", "bowl_dusk"].map((n) => `rug/${n}.png`);
export const OPEN_MS = 200, CLOSE_MS = 150;
export const RUG_H = 48;       // how deep it lies on the ground
const LEAST_H = 26;            // ...and never shallower than this
export const TWO_LINES = 8;    // ...this much deeper when a word takes two lines
const FROM = 0.7;              // how far open it is when it first shows: wide enough for everything on it
/** Where a thing stands on a rug `h` deep, from its back edge: clear of the word (`word` deep) along the near edge. */
export const footOf = (h, word = 16) => Math.max(10, Math.min(24, h - word - 5));
/** Where the words end on a rug `h` deep whose things stand at `foot`, from its back edge: on its weave, or, where that would lay
 * them over the things, over its near edge. */
export const wordEnd = (h, word = 16, foot = footOf(h, word)) => Math.max(h - 8, foot + word - 3);
const CAP = 16, MID = 56;      // rug.png: an end, the middle that repeats, an end
const TALL = 42;               // how high the things are
const PAD = 10;                // from its edge to the first thing's place
/** The picture on the rug for one of dressfeed-ui.actionsFor's entries. */
export const thingArt = (id, type) => (id === "feed" ? `rug/bowl_${type}.png` : id === "dress" ? "rug/hat.png" : "rug/mitten.png");

/** How wide a rug with these places is: whole weaves, so its pattern never breaks. */
const rugWidth = (places) => CAP * 2 + Math.ceil((places + PAD * 2 - CAP * 2) / 8) * 8;
/** The middles of `n` places, each `wide` wide, side by side from `x`. */
const middles = (x, n, wide) => Array.from({ length: n }, (_, i) => x + wide * (i + 0.5));

const meets = (a, b, slack = 0) => a.x < b.x + b.w - slack && a.x + a.w > b.x + slack && a.y < b.y + b.h - slack && a.y + a.h > b.y + slack;

/**
 * Where the rug lies, and where the camera goes. `at` {x, y}: the creature's feet, which stay there; `body`: how wide its own
 * place is; `count`: how many things; `wide`: how wide a place must be for the widest of them and its word, `words(wide)`: how
 * deep the words are in places that wide; `h` the rug's depth; `rtl`: the first thing on the right.
 * `field` {x, w}: all the ground there is, `floor` {y, h}: from where to where a rug may lie; `cam`: the field's x at the window's
 * left side now, `W` the window's width. `cells`: points of ground nobody walks on (water, walls, the foot of a tree), `faces`: the
 * villagers': of the places the creature can have among the things, the one that covers the fewest.
 * There is always a place: on a floor shallower than the rug (the burrow's: 45 deep) the rug is made less deep, and if even that isn't
 * enough it lies as near as it can, whole in the window. Never none.
 * Returns {rect: {x, y, w, h}, word, wide, foot, mid, things: [{x, y, w, rect}] in the order of the entries, cam}.
 */
export function placeRug({ at, body = 48, count = 3, wide: least = 50, words = () => 16, h = RUG_H, rtl = false, field, floor, cam = field.x, W = field.w, cells = [], faces = [] }) {
  const n = count + 1, room = CAP * 2 + Math.floor((Math.min(W, field.w) - 4 - CAP * 2) / 8) * 8 - PAD * 2; // (the widest its places may be together: all of it in the window)
  const wide = Math.max(8, Math.min(Math.max(least, body), 2 * Math.floor(room / n / 2))), word = words(wide), w = rugWidth(n * wide), side = (w - n * wide) / 2;
  h = Math.max(LEAST_H, Math.min(h, Math.floor(floor.h)));
  const foot = footOf(h, word), deep = Math.max(h, wordEnd(h, word));
  at = { x: Number.isFinite(at.x) ? at.x : cam + W / 2, y: Number.isFinite(at.y) ? at.y : floor.y + floor.h / 2 };
  const x0 = field.x + 2, x1 = field.x + field.w - 2 - w, y1 = Math.max(0, floor.y + floor.h - deep), y0 = Math.min(y1, Math.max(floor.y, TALL - foot)); // (its things whole in the window)
  const look = (x) => { // (the camera moves only as far as it must)
    const lo = Math.max(x + w + 2, at.x + body / 2) - W, hi = Math.min(x - 2, at.x - body / 2);
    return Math.max(field.x, Math.min(field.x + field.w - W, lo > hi ? x + w / 2 - W / 2 : Math.max(lo, Math.min(hi, cam))));
  };
  let best = null;
  const exact = Math.max(y0, Math.min(y1, at.y - foot));
  for (let k = 0; k < n; k++) {
    const own = at.x - side - wide * (k + 0.5), x = Math.max(x0, Math.min(x1, own)), mids = middles(x + side, n, wide);
    for (let step = -12; step <= 12; step += 4) { // (the creature on the things' line, or a few steps off it where the ground is better)
      const y = exact + step;
      if (step && (y < y0 || y > y1)) continue; // (its own line is always tried)
      const r = { x, y, w, h }, hid = cells.filter((p) => p.x > x + 3 && p.x < x + w - 3 && p.y > y + 2 && p.y < y + h - 2).length;
      const seen = faces.filter((f) => mids.some((m, i) => i !== k && meets({ x: m - 19, y: y + foot - TALL, w: 38, h: TALL }, f, 1))).length;
      const cost = Math.abs(x - own) * 3 + Math.abs(y + foot - at.y) * 2 + Math.abs(k - (n - 1) / 2) * 6 + hid * 0.6 + seen * 25 + Math.abs(look(x) - cam) * 0.1;
      if (!best || cost < best.cost) best = { cost, r, k, mids };
    }
  }
  const { r, k, mids } = best, left = mids.filter((_, i) => i !== k);
  return { rect: r, word, wide, foot, mid: mids[k], things: (rtl ? left.reverse() : left).map((x) => ({ x, y: r.y + foot, w: wide, rect: r })), cam: look(r.x) };
}
/** Where a finger presses thing `g` (all of it, its word too). */
export const tapBox = (g, word = 16) => { const { y, h } = g.rect, up = 10; return { x: g.x - g.w / 2, y: y - up, w: g.w, h: Math.max(h, wordEnd(h, word, g.y - y)) + up }; };

/** Whether something with its foot at `y` is drawn before the rug: what stands beyond it, and what is `low` (flowers, small stones) under it. */
export const underRug = (rug, y, low = false) => y <= rug.rect.y + (low ? rug.rect.h : 2);

/** How far open it is (0 to 1), `now` in ms: from FROM, so everything on it is there from its first picture on, quick at
 * first, then settling. 0 before it has `opened` (its pictures still on their way). `still` (reduce motion): all or nothing. */
export function openness(rug, now, still = false) {
  if (rug.closing) return still || now - rug.closing >= CLOSE_MS ? 0 : rug.from + (FROM - rug.from) * Math.max(0, (now - rug.closing) / CLOSE_MS);
  if (rug.opened === null) return 0;
  if (still) return 1;
  const t = Math.min(1, Math.max(0, (now - rug.opened) / OPEN_MS));
  return 1 - (1 - FROM) * (1 - t) ** 2;
}

/** Where it unrolls from: the creature's feet. */
const seam = (rug) => { const r = rug.rect; return Math.max(r.x + 8, Math.min(r.x + r.w - 8, rug.at.x)); };
/** How far thing `g` still is from its place, `open` far: it comes out with the cloth it stands on. */
export const slide = (rug, g, open) => Math.round((seam(rug) - g.x) * (1 - open));

/** The rug on the ground: under everything that stands on it. `want(file)`: a picture, or null while it is on its way. */
export function drawRug(ctx, want, rug, open) {
  const pic = want("rug/rug.png"), roll = want("rug/roll.png"), dia = want("rug/diamond.png");
  if (!pic || !roll || !dia || open <= 0) return;
  const r = rug.rect, from = seam(rug), left = Math.round(from - (from - r.x) * open), right = Math.round(from + (r.x + r.w - from) * open);
  ctx.save();
  ctx.beginPath(); ctx.rect(left, r.y, right - left, r.h + 3); ctx.clip();
  ctx.fillStyle = "rgba(46, 34, 47, 0.35)"; // (its shadow on the ground)
  ctx.fillRect(r.x + 7, r.y + 6, r.w - 13, r.h - 4);
  const strip = (sy, sh, y) => { // (one band of the rug, end to end)
    ctx.drawImage(pic, 0, sy, CAP, sh, r.x, y, CAP, sh);
    for (let x = CAP; x < r.w - CAP; x += MID) { const w = Math.min(MID, r.w - CAP - x); ctx.drawImage(pic, CAP, sy, w, sh, r.x + x, y, w, sh); }
    ctx.drawImage(pic, CAP + MID, sy, CAP, sh, r.x + r.w - CAP, y, CAP, sh);
  };
  const front = Math.min(24, r.h >> 1), back = Math.min(24, r.h - front);
  strip(0, back, r.y);
  if (r.h > RUG_H) strip(16, r.h - RUG_H, r.y + 24);
  strip(RUG_H - front, front, r.y + r.h - front);
  const dy = rug.things[0].y - 11;
  ctx.drawImage(dia, 0, 0, 41, 21, Math.round(rug.mid) - 20, dy, 41, 21);
  rug.things.forEach((g, i) => { ctx.drawImage(dia, rug.lit === i ? 41 : 0, 0, 41, 21, g.x + slide(rug, g, open) - 20, dy, 41, 21); });
  ctx.restore();
  if (open < 1) for (const x of [left, right]) { // (its ends whole, less of its middle for a shallower rug)
    const at = Math.max(r.x - 5, Math.min(r.x + r.w - 5, x - 5)), tall = Math.min(roll.height, r.h + 6);
    ctx.drawImage(roll, 0, 0, 10, tall - 8, at, r.y - 3, 10, tall - 8);
    ctx.drawImage(roll, 0, roll.height - 8, 10, 8, at, r.y - 3 + tall - 8, 10, 8);
  }
}

/** The things on it, all from its first picture to its last: [{y, draw}]. */
export function rugThings(ctx, want, rug, open) {
  if (open <= 0) return [];
  return rug.things.map((g, i) => ({ y: g.y, draw: () => {
    const pic = want(g.art);
    if (!pic) return;
    const at = g.x + slide(rug, g, open), down = rug.lit === i && rug.pressed ? 2 : 0;
    ctx.fillStyle = "rgba(46, 34, 47, 0.5)"; // (its own shadow)
    const w = Math.round(pic.width * 0.8), x = Math.round(at - w / 2);
    ctx.fillRect(x + 2, g.y - 2, w - 4, 1); ctx.fillRect(x, g.y - 1, w, 3); ctx.fillRect(x + 2, g.y + 2, w - 4, 1);
    ctx.drawImage(pic, Math.round(at - pic.width / 2), g.y - pic.height + 1 + down);
  } }));
}
