// The creature's rug (prototype "creature_rug"; the owner, 2026-12-28: "the popup menu for clicking on your creature needs to
// be remade its boring", then of the drawings: "I like the rug option"). Tapping the creature rolls out a small woven rug
// under it with its things on it: a bowl of its favourite food (Feed), a hat on a scarf (Dress up) and a mitten (Pat).
// This file is the rug itself: where it lies, how far it is open and how it is drawn. habitat.js opens and closes it, and
// lays real buttons over the things (for fingers, keys, controllers and screen readers).
//
// Where it lies (placeRug): on clear ground near the creature, never over or under anything that stands there, water or a
// wall. In this order, the nearest place that is clear:
// (each first at its full depth, then LOW less deep)
//   "row"    one rug with the creature among its things (it takes a few steps onto it when it has to)
//   "short"  a shorter rug beside or in front of the creature, which stays where it is or steps off
//   "mats"   a small cloth for each thing, wherever there is room (a cave, a full cottage)
//   "over"   nowhere is clear: the cloths where they hide the least, so its things can always be reached
// Everything is in the scene's own pixels, x along the field (not the window).

export const RUG_ART = ["rug", "diamond", "roll", "hat", "mitten", "bowl_ember", "bowl_tide", "bowl_grove", "bowl_spark", "bowl_stone", "bowl_dusk"].map((n) => `rug/${n}.png`);
export const OPEN_MS = 200, CLOSE_MS = 150;
export const RUG_H = 48;       // how deep it lies on the ground
export const TWO_LINES = 8;    // ...this much deeper when a word takes two lines
export const LOW = 12;          // ...and this much less where the ground is tight
/** Where a thing stands on a rug `h` deep, from its back edge: clear of the word (`word` deep) along the near edge. */
export const footOf = (h, word = 16) => (h <= MAT.h ? 13 : Math.max(10, Math.min(24, h - word - 5)));
const MAT = { w: 48, h: 18 };  // the small cloth under one thing, its word below it on the ground
const CAP = 16, MID = 56;      // rug.png: an end, the middle that repeats, an end
const TALL = 42;               // how high the things are
const PAD = 10;                // from its edge to the first thing's place
const REACH = 90;              // how far the creature walks to it at most
const STEP = 4;

/** The picture on the rug for one of dressfeed-ui.actionsFor's entries. */
export const thingArt = (id, type) => (id === "feed" ? `rug/bowl_${type}.png` : id === "dress" ? "rug/hat.png" : "rug/mitten.png");

/** How wide a rug with these places is: whole weaves, so its pattern never breaks. */
const rugWidth = (places) => CAP * 2 + Math.ceil((places + PAD * 2 - CAP * 2) / 8) * 8;
const sum = (list) => list.reduce((a, b) => a + b, 0);
/** The middles of places `widths` wide, side by side from `x`. */
const middles = (x, widths) => widths.map((w, i) => x + sum(widths.slice(0, i)) + w / 2);

const meets = (a, b, slack = 0) => a.x < b.x + b.w - slack && a.x + a.w > b.x + slack && a.y < b.y + b.h - slack && a.y + a.h > b.y + slack;

/**
 * Where the rug lies. `at` {x, y}: the creature's feet; `body`: how wide its own place is; `tallBody`: its height;
 * `slots`: how wide each thing's place is; `h` the rug's depth; `rtl`: the first thing on the right.
 * `view` {x, y, w, h}: what the window shows (`y`: where the floor starts); `boxes`: what stands there, as drawn; `spots`: points of
 * ground nothing may lie on (water, walls: the squares the creature can't walk on, but not those kept free round a thing in `boxes`);
 * `soft`: the villagers who may step aside. `still`: it can't walk (an egg); `reach(p)`: whether it can walk to p.
 * `word`: how deep a word is that lies under a cloth.
 * Returns {form, rects: [{x, y, w, h}], things: [{x, y, w, rect}] in the order of the entries, to: {x, y} or null}.
 */
export function placeRug(o) {
  const deep = o.h || RUG_H, tries = [deep, deep - LOW];
  for (const form of [row, short, aside]) for (const h of tries) { const p = form(ground({ ...o, h })); if (p) return p; }
  const tight = ground({ ...o, h: MAT.h });
  return mats(tight) || over(tight);
}
/** What the forms below share. */
function ground({ at, body = 48, tallBody = 40, slots, h, rtl = false, view, boxes = [], spots = [], soft = [], still = false, reach = () => true, word = 16 }) {
  const x0 = view.x + 2, x1 = view.x + view.w - 2, y0 = view.y, y1 = view.y + view.h - 1, FOOT = footOf(h, word);
  const near = boxes.filter((b) => meets(b, { x: x0, y: y0 - 8, w: x1 - x0, h: y1 - y0 + 16 }));
  const bare = spots.filter((p) => p.x > x0 - 6 && p.x < x1 + 6 && !near.some((b) => p.x > b.x - 10 && p.x < b.x + b.w + 10 && p.y > b.y - 10 && p.y < b.y + b.h + 10));
  const clear = (r) => r.x >= x0 && r.x + r.w <= x1 && r.y >= y0 && r.y + r.h <= y1
    && !near.some((b) => meets(r, b, 2)) && !bare.some((p) => p.x > r.x + 3 && p.x < r.x + r.w - 3 && p.y > r.y + 2 && p.y < r.y + r.h - 2);
  const folk = (r) => 25 * soft.filter((b) => meets(r, b, 2)).length;
  /** Every place for a w-wide rug, cheapest first by `cost(rect)` (null: not there). */
  const places = (w, cost) => {
    const out = [];
    for (let y = y0; y + h <= y1; y += STEP) for (let x = x0; x + w <= x1; x += STEP) {
      const r = { x, y, w, h };
      for (const c of [cost(r)].flat()) if (c) out.push({ r, ...c, cost: c.cost + folk(r) });
    }
    return out.sort((a, b) => a.cost - b.cost);
  };
  const lie = rtl ? [...slots].reverse() : slots; // (as they lie, from the left)
  const order = (list) => (rtl ? [...list].reverse() : list);
  const pet = { x: at.x - body / 2 + 4, y: at.y - tallBody, w: body - 8, h: tallBody + 2 };
  const apart = (r) => Math.hypot(Math.max(0, r.x - pet.x - pet.w, pet.x - r.x - r.w), 1.5 * Math.max(0, r.y - at.y, pet.y - r.y - r.h));

  const sw = rugWidth(sum(slots)), si = (sw - sum(slots)) / 2;
  /** What the things on a rug at r cover, standing up from it. */
  const tall = (r) => ({ x: r.x + 4, y: r.y + FOOT - TALL, w: r.w - 8, h: TALL });
  const beside = (r) => (meets(r, pet) || meets(tall(r), pet) ? null : { cost: apart(r) });
  const lay = (form, r) => ({ form, rects: [r], things: order(middles(r.x + si, lie).map((x, i) => ({ x: Math.round(x), y: r.y + FOOT, w: lie[i], rect: r }))), to: null });
  return { at, body, slots, lie, h, rtl, still, reach, near, clear, places, order, apart, beside, tall, pet, lay, sw, x0, x1, y1, FOOT, word };
}
/** One rug with the creature on it, in the place between its things that costs the fewest steps. */
function row({ at, body, slots, lie, still, reach, clear, places, order, FOOT }) {
  const n = slots.length, w = rugWidth(sum(slots) + body), inset = (w - sum(slots) - body) / 2;
  const withPet = (k) => [...lie.slice(0, k), body, ...lie.slice(k)];
  const all = places(w, (r) => Array.from({ length: n + 1 }, (_, k) => {
    const to = { x: Math.round(middles(r.x + inset, withPet(k))[k]), y: Math.max(r.y + FOOT - 4, Math.min(r.y + FOOT + 8, at.y)) };
    const far = Math.hypot(to.x - at.x, (to.y - at.y) * 1.5);
    if (still ? Math.abs(to.x - at.x) > 4 || to.y !== at.y : far > REACH) return null;
    return { k, to, cost: far + Math.abs(k - n / 2) * 4 };
  }));
  let tried = 0;
  for (const { r, k, to } of all) {
    if (!clear(r)) continue;
    if (!still && !reach(to)) { if (++tried > 40) break; continue; }
    const xs = middles(r.x + inset, withPet(k)).filter((_, i) => i !== k);
    return { form: "row", rects: [r], things: order(xs.map((x, i) => ({ x: Math.round(x), y: r.y + FOOT, w: lie[i], rect: r }))), to: still ? null : to };
  }
  return null;
}
/** A shorter rug clear of the creature. */
function short({ clear, places, beside, lay, sw }) {
  const found = places(sw, beside).find(({ r }) => clear(r));
  return found ? lay("short", found.r) : null;
}
/** The same where the creature itself is in the way: it steps off, to the rug's side or behind it, between two things. */
function aside({ at, body, still, reach, clear, places, apart, lay, sw, x0, x1 }) {
  if (still) return null;
  for (const { r } of places(sw, (q) => ({ cost: apart(q) })).filter(({ r }) => clear(r)).slice(0, 12)) {
    const y = Math.max(r.y + 4, Math.min(r.y + r.h - 4, at.y));
    const laid = lay("short", r), xs = laid.things.map((g) => g.x).sort((p, q) => p - q);
    const to = [{ x: r.x - body / 2, y }, { x: r.x + r.w + body / 2, y }, ...xs.slice(1).map((x, i) => ({ x: Math.round((x + xs[i]) / 2), y: r.y - 3 }))]
      .filter((p) => p.x > x0 + 12 && p.x < x1 - 12 && Math.hypot(p.x - at.x, p.y - at.y) < REACH && reach(p)).sort((p, q) => Math.hypot(p.x - at.x, p.y - at.y) - Math.hypot(q.x - at.x, q.y - at.y))[0];
    if (to) return { ...laid, to };
  }
  return null;
}
/** Where a finger presses thing `g` (all of it, its word too). */
export const tapBox = (g, word = 16) => { const up = g.rect.h <= MAT.h ? 24 : 10; return { x: g.x - g.w / 2, y: g.rect.y - up, w: g.w, h: g.rect.h + up + (g.rect.h <= MAT.h ? word : 0) }; };
/** How much of what stands there (`near`) a box covers, in square pixels. */
const hidden = (near, r) => sum(near.map((b) => Math.max(0, Math.min(r.x + r.w, b.x + b.w) - Math.max(r.x, b.x)) * Math.max(0, Math.min(r.y + r.h, b.y + b.h) - Math.max(r.y, b.y))));
/** A cloth for each, together as near the creature as they can lie, none under another's word or finger's place. */
function mats(g, cost = null) {
  const { slots, clear, places, beside, y1, FOOT, word } = g;
  const wide = Math.max(...slots); // (nor its word over the creature)
  const fits = (r) => r.y + FOOT >= TALL && r.y + r.h + word <= y1 && !meets({ x: r.x + (r.w - wide) / 2, y: r.y + r.h, w: wide, h: word }, g.pet);
  const free = places(MAT.w, (r) => { // (rather where the thing on it neither hides anything nor stands behind it)
    const c = fits(r) && (cost ? cost(r) : clear(r) && beside(r));
    return c ? { cost: c.cost + hidden(g.near, g.tall(r)) / 25 } : null;
  });
  const thing = (r, i) => ({ x: r.x + r.w / 2, y: r.y + FOOT, w: slots[i], rect: r });
  const lists = slots.map(() => free), firsts = free, step = Math.max(1, Math.floor(firsts.length / 60)); // (sixty first places are plenty)
  const apart = (r, out) => out.every((m, i) => !meets(tapBox(thing(r, out.length), word), tapBox(thing(m, i), word)));
  let best = null;
  for (let f = 0; f < firsts.length; f += step) {
    const out = [firsts[f].r];
    let cost = firsts[f].cost;
    for (let i = 1; i < slots.length && cost < (best ? best.cost : Infinity); i++) { // (each next one near the creature and the one before)
      const last = out[i - 1];
      let next = null, least = Infinity;
      for (const { r, cost: c } of lists[i]) {
        const d = c + 0.9 * Math.hypot(r.x + r.w / 2 - last.x - last.w / 2, 1.5 * (r.y - last.y));
        if (d < least && apart(r, out)) { least = d; next = r; }
      }
      cost += least;
      if (next) out.push(next);
    }
    if (out.length === slots.length && cost < (best ? best.cost : Infinity)) best = { out, cost };
  }
  if (!best) return null;
  // in reading order, unless a long word would then lie over its neighbour or the creature
  const read = [...best.out].sort((a, b) => (g.rtl ? b.x - a.x : a.x - b.x)), taps = read.map((q, i) => tapBox(thing(q, i), word));
  const rects = taps.every((a, i) => taps.every((b, k) => i === k || !meets(a, b))) ? read : best.out;
  return { form: "mats", rects, things: rects.map(thing), to: null };
}
/** Nowhere is clear: the cloths where they hide the least. */
function over(g) {
  const p = mats(g, (r) => ({ cost: hidden(g.near, r) + (g.clear(r) ? 0 : 60) + g.apart(r) + (g.beside(r) ? 0 : 60) }));
  return p ? { ...p, form: "over" } : g.lay("over", { x: g.x0, y: g.y1 - g.h, w: g.sw, h: g.h });
}

/** Where a villager standing on the rug (or too near it) steps to: the nearest point off it, or null when it is clear. */
export function stepAside(f, rects, view) {
  const r = rects.find((q) => f.x > q.x - 9 && f.x < q.x + q.w + 9 && f.y > q.y - 1 && f.y < q.y + q.h + 26);
  if (!r) return null;
  const ways = [{ x: r.x - 11, y: f.y }, { x: r.x + r.w + 11, y: f.y }, { x: f.x, y: r.y - 3 }]
    .filter((p) => p.x > view.x - 12 && p.x < view.x + view.w + 12 && !rects.some((q) => q !== r && p.x > q.x - 9 && p.x < q.x + q.w + 9 && p.y > q.y - 1 && p.y < q.y + q.h + 26));
  return ways.sort((a, b) => Math.hypot(a.x - f.x, a.y - f.y) - Math.hypot(b.x - f.x, b.y - f.y))[0] || null;
}

/** How far open it is (0 to 1), `now` in ms; quick at first, then settling. `still` (reduce motion): all or nothing. */
export function openness(rug, now, still = false) {
  if (rug.closing) return still ? 0 : Math.max(0, 1 - (now - rug.closing) / CLOSE_MS) * rug.from;
  if (still) return 1;
  const t = Math.min(1, Math.max(0, (now - rug.opened) / OPEN_MS));
  return 1 - (1 - t) ** 2;
}

/** Where it unrolls from in `r`: the creature's feet, or its own middle when the creature isn't on it. */
const seam = (r, rug) => (rug.form === "row" ? Math.max(r.x + 8, Math.min(r.x + r.w - 8, rug.to ? rug.to.x : rug.at.x)) : r.x + r.w / 2);

/** The rug on the ground: under everything that stands. `want(file)`: a picture, or null while it is on its way. */
export function drawRug(ctx, want, rug, open) {
  const pic = want("rug/rug.png"), roll = want("rug/roll.png"), dia = want("rug/diamond.png");
  if (!pic || !roll || !dia || open <= 0) return;
  for (const r of rug.rects) {
    const from = seam(r, rug), left = Math.round(from - (from - r.x) * open), right = Math.round(from + (r.x + r.w - from) * open);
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
    const dy = rug.things.find((g) => g.rect === r).y - 11;
    if (rug.form === "row" && dy >= r.y + 2) ctx.drawImage(dia, 0, 0, 41, 21, Math.round((rug.to || rug.at).x) - 20, dy, 41, 21);
    rug.things.forEach((g, i) => { if (g.rect === r && ((r.h > MAT.h && dy >= r.y + 2) || rug.lit === i)) ctx.drawImage(dia, rug.lit === i ? 41 : 0, 0, 41, 21, g.x - 20, dy, 41, 21); });
    ctx.restore();
    if (open < 1) for (const x of [left, right]) { // (its ends whole, less of its middle for a shallower rug)
      const at = Math.max(r.x - 5, Math.min(r.x + r.w - 5, x - 5)), tall = Math.min(roll.height, r.h + 6);
      ctx.drawImage(roll, 0, 0, 10, tall - 8, at, r.y - 3, 10, tall - 8);
      ctx.drawImage(roll, 0, roll.height - 8, 10, 8, at, r.y - 3 + tall - 8, 10, 8);
    }
  }
}

/** The things on it, to be drawn in turn with what stands around: [{y, front, draw}] (`front`: the rug's near edge; nothing
 * stands on the rug but they, so all that stands nearer than their feet but not nearer than that is behind them). */
export function rugThings(ctx, want, rug, open, now, still = false) {
  return rug.things.map((g, i) => ({ y: g.y, front: g.rect.y + g.rect.h, draw: () => {
    const pic = want(g.art);
    if (!pic) return;
    const from = seam(g.rect, rug), side = g.x < from ? from - g.rect.x : g.rect.x + g.rect.w - from;
    const at = side > 0 ? Math.min(0.95, (Math.abs(g.x - from) + pic.width / 2) / side) : 0; // (it is there once the rug has unrolled past it)
    if (open < at) return;
    const since = now - rug.opened - at * OPEN_MS * 0.6;
    const hop = still || rug.closing || since > 160 ? 0 : Math.round(5 * (1 - Math.min(1, since / 110))) ;
    const down = rug.lit === i && rug.pressed ? 2 : 0;
    ctx.fillStyle = "rgba(46, 34, 47, 0.5)"; // (its own shadow)
    const w = Math.round(pic.width * 0.8), x = Math.round(g.x - w / 2);
    ctx.fillRect(x + 2, g.y - 2, w - 4, 1); ctx.fillRect(x, g.y - 1, w, 3); ctx.fillRect(x + 2, g.y + 2, w - 4, 1);
    ctx.drawImage(pic, Math.round(g.x - pic.width / 2), g.y - pic.height + 1 - hop + down);
  } }));
}
