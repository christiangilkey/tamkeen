// The creature's rug (prototype "creature_rug"; the owner, 2026-12-28: "the popup menu for clicking on your creature needs to
// be remade its boring", then of the drawings: "I like the rug option"). Tapping the creature rolls out a small woven rug
// under it with its things on it: a bowl of its favourite food (Feed), a hat on a scarf (Dress up) and a mitten (Pat).
// This file is the rug itself: where it lies, how far it is open and how it is drawn. habitat.js opens and closes it, and
// lays real buttons over the things (for fingers, keys, controllers and screen readers).
//
// It is always ONE rug with everything on it (the owner, 2026-12-29, of the separate little cloths it once fell back to:
// "What's up with the barrier with the glove?"). Where it lies (placeRug), the first of these that has a place:
//   "row"    the creature among its things, on clear ground (it takes a few steps onto it when it has to)
//   "short"  a shorter rug right beside or in front of the creature, which stays where it is or steps to it
//            (both at their full depth, then LOW less deep, then small: SMALL deep)
//   "over"   no ground is clear (a furnished cottage, a cave): the rug lies over what stands there, where it hides least, but
//            never over a face
// Everything on it has a place of the same width, the creature or egg too (the owner, 2026-12-29: "All things on the pop-up rug
// should be like equal distance, so that way it looks like even and professional"): the middles equally far apart, the same
// margin at both ends, one line for the feet and one for the words, a diamond of the weave under each middle.
// Clear is ground without water, walls or anything solid. What is low (flowers, grass, small stones) it simply covers, and
// a thin post (a lamp) may stand behind it or before it: whatever has its foot under the rug is drawn before it.
// Everything is in the scene's own pixels, x along the field (not the window).

export const RUG_ART = ["rug", "diamond", "roll", "hat", "mitten", "bowl_ember", "bowl_tide", "bowl_grove", "bowl_spark", "bowl_stone", "bowl_dusk"].map((n) => `rug/${n}.png`);
export const OPEN_MS = 200, CLOSE_MS = 150;
export const RUG_H = 48;       // how deep it lies on the ground
export const TWO_LINES = 8;    // ...this much deeper when a word takes two lines
export const LOW = 12;         // ...and this much less where the ground is tight
export const SMALL = 30;       // the small rug: its words run over its near edge
const FROM = 0.7;              // how far open it is when it first shows: wide enough for everything on it
/** Where a thing stands on a rug `h` deep, from its back edge: clear of the word (`word` deep) along the near edge. */
export const footOf = (h, word = 16) => (h <= SMALL ? 14 : Math.max(10, Math.min(24, h - word - 5)));
/** Where the words end on a rug `h` deep whose things stand at `foot`, from its back edge: on its weave, or, where that would lay
 * them over the things, over its near edge. */
export const wordEnd = (h, word = 16, foot = footOf(h, word)) => Math.max(h - 8, foot + word - 3);
const CAP = 16, MID = 56;      // rug.png: an end, the middle that repeats, an end
const TALL = 42;               // how high the things are
const PAD = 10;                // from its edge to the first thing's place
const REACH = 90;              // how far the creature walks to it at most
const BESIDE = 16;             // how far from the creature a rug may lie that it doesn't walk to
const STEP = 4;
const LOWER = 10;              // how much nearer its near edge everything may stand, for one that can't walk (an egg at the window's foot)

/** The picture on the rug for one of dressfeed-ui.actionsFor's entries. */
export const thingArt = (id, type) => (id === "feed" ? `rug/bowl_${type}.png` : id === "dress" ? "rug/hat.png" : "rug/mitten.png");

/** How wide a rug with these places is: whole weaves, so its pattern never breaks. */
const rugWidth = (places) => CAP * 2 + Math.ceil((places + PAD * 2 - CAP * 2) / 8) * 8;
const sum = (list) => list.reduce((a, b) => a + b, 0);
/** The middles of `n` places, each `wide` wide, side by side from `x`. */
const middles = (x, n, wide) => Array.from({ length: n }, (_, i) => x + wide * (i + 0.5));

const meets = (a, b, slack = 0) => a.x < b.x + b.w - slack && a.x + a.w > b.x + slack && a.y < b.y + b.h - slack && a.y + a.h > b.y + slack;

/** What kind of thing stands there, by its picture's size: "low" (the rug covers it), "thin" (a post), else "solid". */
export const kindOf = ({ w, h }) => (h <= 17 ? "low" : w <= 18 && h >= w * 1.5 ? "thin" : "solid");

/**
 * Where the rug lies. `at` {x, y}: the creature's feet; `body`: how wide its own place is; `tallBody`: its height;
 * `count`: how many things; `wide`: how wide a place must be for the widest of them and its word, 
 * `words(wide)`: how deep the words are in places that wide; `h` the rug's depth; `rtl`: the first thing on the right.
 * `view` {x, y, w, h}: what the window shows (`y`: where the floor starts); `boxes`: what is solid there, as drawn; `posts`: what
 * is thin; `low`: what is low; `faces`: those of the villagers who can't step aside; `spots`: points of ground nothing may lie on
 * (water, walls: the squares the creature can't walk on, but not those kept free round a thing named above);
 * `soft`: the villagers who may step aside; a face with `stands` {x, y} (its owner's feet) steps aside too when there is no clear ground,
 * where there is a `free(p)` spot to stand. `still`: it can't walk (an egg); `reach(p)`: whether it can walk to p.
 * Returns {form, rect: {x, y, w, h}, word, wide, foot, things: [{x, y, w, rect}] in the order of the entries, to: {x, y} or null}.
 */
export function placeRug(o) {
  const deep = o.h || RUG_H, small = { ...o, h: SMALL }, sizes = [{ ...o, h: deep }, { ...o, h: deep - LOW }, small];
  for (const some of [sizes.slice(0, 2), [small]]) for (const form of [row, short, aside]) for (const size of some) { const p = form(size); if (p) return p; }
  return over(sizes.map((size) => ({ ...size, lying: true })));
}
/** What the forms below share; `on`: the creature has a place on the rug too. */
function ground({ at, body = 48, tallBody = 40, count = 3, wide: least = 50, words = () => 16, h, rtl = false, view, boxes = [], posts = [], low = [], faces = [], spots = [], soft = [], still = false, reach = () => true, free = () => true, lying = false }, on = false) {
  const wide = on ? Math.max(least, body) : least, word = words(wide), n = count + (on ? 1 : 0);
  const x0 = view.x + 2, x1 = view.x + view.w - 2, y0 = view.y, y1 = view.y + view.h - 1, FOOT = footOf(h, word), END = Math.max(h, wordEnd(h, word));
  const here = { x: x0, y: y0 - 8, w: x1 - x0, h: y1 - y0 + 16 }, near = boxes.filter((b) => meets(b, here)), thin = posts.filter((b) => meets(b, here));
  const known = [...near, ...thin, ...low];
  const bare = spots.filter((p) => p.x > x0 - 6 && p.x < x1 + 6 && !known.some((b) => p.x > b.x - 10 && p.x < b.x + b.w + 10 && p.y > b.y - 10 && p.y < b.y + b.h + 10));
  const wet = (r) => bare.filter((p) => p.x > r.x + 3 && p.x < r.x + r.w - 3 && p.y > r.y + 2 && p.y < r.y + r.h - 2).length;
  /** What the things on a rug at r cover, standing up from it, and all of it with them and the words. */
  const tall = (r) => ({ x: r.x + 4, y: r.y + FOOT - TALL, w: r.w - 8, h: TALL });
  const whole = (r) => ({ x: r.x, y: r.y + FOOT - TALL, w: r.w, h: END - FOOT + TALL });
  const behind = (r) => { const mids = middles(r.x + si, n, wide); return faces.filter((f) => meets(r, f, 1) || mids.some((x) => meets({ x: x - 19, y: r.y + FOOT - TALL, w: 38, h: TALL }, f, 1))); }; // (the faces it would hide)
  const seen = (r) => behind(r).filter((f) => !(lying && f.stands && waysOff(f.stands, r, view).some(free))).length; // (those that can't step aside)
  const clear = (r) => !near.some((b) => meets(r, b, 2)) && !wet(r) && !seen(r);
  const folk = (r) => 25 * soft.filter((b) => meets(whole(r), b, 2)).length;
  /** What the posts cost: one that the rug's cloth half hides, one that stands before the things. */
  const fence = (r) => sum(thin.map((p) => {
    const foot = p.y + p.h;
    if (!meets(p, whole(r)) || foot <= r.y + 2) return 0;
    return foot <= r.y + h ? 8 + (20 * (foot - r.y)) / h : meets(p, tall(r)) ? 20 : 6;
  }));
  const sw = rugWidth(n * wide), si = (sw - n * wide) / 2;
  /** Every place for it, cheapest first by `cost(rect)` (null: not there). */
  const places = (cost) => {
    const out = [];
    const xs = [], ys = [];
    for (let x = x0; x + sw <= x1; x += STEP) xs.push(x);
    for (let y = Math.max(y0, TALL - FOOT); y + END <= y1; y += STEP) ys.push(y); // (its things whole in the window)
    if (on) { // (and where the creature needn't move at all)
      for (let k = 0; k < n; k++) { const x = at.x - si - wide * (k + 0.5); if (x >= x0 && x + sw <= x1) xs.push(x); }
      for (let f = FOOT; f <= FOOT + LOWER; f++) if (at.y - f >= Math.max(y0, TALL - f) && at.y - f + Math.max(h, wordEnd(h, word, f)) <= y1) { ys.push(at.y - f); break; }
    }
    for (const y of ys) for (const x of xs) {
      const r = { x, y, w: sw, h }, more = folk(r) + fence(r);
      for (const c of [cost(r)].flat()) if (c) out.push({ r, ...c, cost: c.cost + more });
    }
    return out.sort((a, b) => a.cost - b.cost);
  };
  const order = (list) => (rtl ? [...list].reverse() : list);
  const pet = { x: at.x - body / 2 + 4, y: at.y - tallBody, w: body - 8, h: tallBody + 2 };
  const apart = (r) => Math.hypot(Math.max(0, r.x - pet.x - pet.w, pet.x - r.x - r.w), 1.5 * Math.max(0, tall(r).y - at.y, pet.y - r.y - r.h)); // (one in front begins where its things do: they stand up from it)
  const cloth = (r) => ({ x: r.x, y: r.y, w: r.w, h: END });
  // (never up behind it, away from its feet: the owner's hub, 2026-12-29, of one that lay over the pond above the creature)
  const beside = (r) => (meets(cloth(r), pet) || meets(tall(r), pet) || r.y + r.h < at.y - 6 ? null : { cost: apart(r) });
  /** The rug at r with its things on it, the creature's place the `k`th of them. */
  const lay = (form, r, to = null, k = -1, foot = FOOT) => ({ form, rect: r, word, wide, foot, things: order(middles(r.x + si, n, wide).filter((_, i) => i !== k)).map((x) => ({ x, y: r.y + foot, w: wide, rect: r })), to });
  return { at, body, n, wide, h, si, still, reach, near, clear, seen, behind, wet, whole, places, apart, beside, lay, x0, x1, FOOT };
}
/** One rug with the creature on it, in the place between its things that costs the fewest steps. */
function row(size, dear = null) {
  const g = ground(size, true), { at, n, wide, si, still, reach, clear, places, lay, FOOT } = g;
  const all = places((r) => { const more = dear ? dear(g, r) : 0; return more === null ? null : middles(r.x + si, n, wide).map((x, k) => {
    const foot = still && at.y - r.y > FOOT && at.y - r.y <= FOOT + LOWER ? at.y - r.y : FOOT, to = { x, y: r.y + foot }, way = Math.hypot(to.x - at.x, (to.y - at.y) * 1.5);
    return way > (still ? 0.5 : REACH) ? null : { k, to, foot, cost: way + Math.abs(k - (n - 1) / 2) * 4 + more };
  }); });
  let tried = 0;
  for (const { r, k, to, foot, cost } of all) {
    if (!dear && !clear(r)) continue;
    if (!still && far(to, at) > 2 && !reach(to)) { if (++tried > 40) break; continue; }
    return { ...lay("row", r, still ? null : to, k, foot), cost };
  }
  return null;
}
const far = (p, q) => Math.hypot(p.x - q.x, p.y - q.y);
/** A shorter rug right beside the creature. */
function short(size) {
  const { clear, places, beside, lay } = ground(size), found = places((r) => { const c = beside(r); return c && c.cost <= BESIDE ? c : null; }).find(({ r }) => clear(r));
  return found ? lay("short", found.r) : null;
}
/** The same where the creature has to come to it: it steps to the rug's side. */
function aside(size) {
  const { at, body, still, reach, clear, places, apart, lay, x0, x1 } = ground(size);
  if (still) return null;
  for (const { r } of places((q) => ({ cost: apart(q) })).filter(({ r }) => clear(r)).slice(0, 12)) {
    const y = Math.max(r.y + 4, Math.min(r.y + r.h - 4, at.y));
    const to = [{ x: r.x - body / 2, y }, { x: r.x + r.w + body / 2, y }]
      .filter((p) => p.x > x0 + 12 && p.x < x1 - 12 && far(p, at) < REACH && reach(p)).sort((p, q) => far(p, at) - far(q, at))[0];
    if (to) return lay("short", r, to);
  }
  return null;
}
/** How much of what stands there (`near`) a box covers, in square pixels. */
const hidden = (near, r) => sum(near.map((b) => Math.max(0, Math.min(r.x + r.w, b.x + b.w) - Math.max(r.x, b.x)) * Math.max(0, Math.min(r.y + r.h, b.y + b.h) - Math.max(r.y, b.y))));
/** No ground is clear: over what stands there, where it hides the least, and never a face; the creature on it or right beside it. */
function over(sizes) {
  const found = [];
  for (const least of [true, false]) { // (a face only when there is no place without one, and then as few as can be)
    for (const size of sizes) {
      const dear = (g, r) => { const n = g.seen(r); return least && n ? null : 150 * n + hidden(g.near, r) / 25 + hidden(g.near, g.whole(r)) / 100 + g.wet(r) * 30 + 2.5 * Math.max(0, g.at.y - r.y - g.FOOT) + 15 * g.behind(r).length + (r.y + r.h < g.at.y - 8 ? 90 : 0) + (g.h <= SMALL ? 12 : 0); };
      const p = row(size, dear);
      if (p) found.push(p);
      const g = ground(size), q = g.places((r) => { const c = g.beside(r), more = c && c.cost <= BESIDE ? dear(g, r) : null; return more === null ? null : { cost: c.cost + more + 10 }; })[0];
      if (q) found.push({ ...g.lay("short", q.r), cost: q.cost });
    }
    if (found.length) return { ...found.sort((a, b) => a.cost - b.cost)[0], over: true };
  }
  const p = row({ ...sizes[sizes.length - 1], reach: () => true }, () => 0); // (hemmed in: it comes as near its place as it can)
  if (p) return { ...p, over: true };
  const g = ground(sizes[sizes.length - 1]), spot = g.places((r) => ({ cost: g.apart(r) + (r.y + r.h < g.at.y - 6 ? 500 : 0) }))[0]; // (never so far in the game: a window too small for any of them)
  return { ...g.lay("short", spot ? spot.r : { x: g.x0, y: sizes[0].view.y, w: g.x1 - g.x0, h: SMALL }), over: true };
}
/** Where a finger presses thing `g` (all of it, its word too). */
export const tapBox = (g, word = 16) => { const { y, h } = g.rect, up = h <= SMALL ? 16 : 10; return { x: g.x - g.w / 2, y: y - up, w: g.w, h: Math.max(h, wordEnd(h, word, g.y - y)) + up }; };

/** Whether what has its foot at `y` is drawn before the rug (the rug lies in front of it, or over it). */
export const underRug = (rug, y) => !!rug.over || y <= rug.rect.y + rug.rect.h;

/** Whether somebody standing at f is on the rug, too near it, or hidden behind its things. */
export const onRug = (f, q) => f.x > q.x - 11 && f.x < q.x + q.w + 11 && f.y > q.y - 14 && f.y < q.y + q.h + 26;
/** The spots off the rug for somebody at f, nearest first. */
const waysOff = (f, r, view) => [{ x: r.x - 12, y: f.y }, { x: r.x + r.w + 12, y: f.y }, { x: f.x, y: r.y - 15 }, { x: f.x, y: r.y + r.h + 27 }]
  .filter((p) => p.x > view.x + 4 && p.x < view.x + view.w - 4 && p.y < view.y + view.h + 4 && !onRug(p, r)).sort((a, b) => far(a, f) - far(b, f));
/** Where a villager standing on the rug (or too near it) steps to: the nearest point off it, or null when it is clear or has none.
 * `free(p)`: whether somebody can stand there. */
export const stepAside = (f, r, view, free = () => true) => (onRug(f, r) ? waysOff(f, r, view).find(free) || null : null);

/** How far open it is (0 to 1), `now` in ms: from FROM, so everything on it is there from its first picture on, quick at
 * first, then settling. 0 before it has `opened` (its pictures still on their way). `still` (reduce motion): all or nothing. */
export function openness(rug, now, still = false) {
  if (rug.closing) return still || now - rug.closing >= CLOSE_MS ? 0 : rug.from + (FROM - rug.from) * Math.max(0, (now - rug.closing) / CLOSE_MS);
  if (rug.opened === null) return 0;
  if (still) return 1;
  const t = Math.min(1, Math.max(0, (now - rug.opened) / OPEN_MS));
  return 1 - (1 - FROM) * (1 - t) ** 2;
}

/** Where it unrolls from: the creature's feet, or its own middle when the creature isn't on it. */
const seam = (rug) => { const r = rug.rect; return rug.form === "row" ? Math.max(r.x + 8, Math.min(r.x + r.w - 8, rug.at.x)) : r.x + r.w / 2; };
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
  const dy = rug.things[0].y - 11, roomy = r.h > SMALL && dy >= r.y + 2; // (no diamonds on the small rug, but the lit one)
  if (rug.form === "row" && roomy) ctx.drawImage(dia, 0, 0, 41, 21, Math.round(rug.at.x) - 20, dy, 41, 21);
  rug.things.forEach((g, i) => { if (roomy || rug.lit === i) ctx.drawImage(dia, rug.lit === i ? 41 : 0, 0, 41, 21, g.x + slide(rug, g, open) - 20, dy, 41, 21); });
  ctx.restore();
  if (open < 1) for (const x of [left, right]) { // (its ends whole, less of its middle for a shallower rug)
    const at = Math.max(r.x - 5, Math.min(r.x + r.w - 5, x - 5)), tall = Math.min(roll.height, r.h + 6);
    ctx.drawImage(roll, 0, 0, 10, tall - 8, at, r.y - 3, 10, tall - 8);
    ctx.drawImage(roll, 0, roll.height - 8, 10, 8, at, r.y - 3 + tall - 8, 10, 8);
  }
}

/** The things on it, all from its first picture to its last, to be drawn in turn with what stands around: [{y, draw}]. */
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
