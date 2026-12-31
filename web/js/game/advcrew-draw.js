// The Muffles who walk a run with you, drawn (prototype "adv_crew"; advcrew.js has the rules, adventure-draw.js calls
// these). STAND-INS until the art chat draws them (adventure-big-art-brief.md, the muffles' heading): each is a village
// Muffle's strip (game-art/muffle/<art>.png, 40 x 40 frames) with its tool drawn here by code, and the cage, the mound
// and the tapping are code too. When a kind has its own strip, its row in advcrew.js KINDS names it and its tool goes.
import { isCrew, KINDS } from "./advcrew.js";
import { gaitShown, sheetOf, steadyAt, stripFile, walkFile } from "./mufflewalk.js";
import { drawTell, wobbleOf, FAR } from "./advworldtells.js";
import { zoneThing } from "./zonethings.js";

const INK = "#2e222f", GOLD = "#f9c22b", PALE = "#fbff86", TEAL = "#30e1b9", WOOD = "#9e4539", BLADE = "#e6904e", BLADE_HI = "#fbb954",
  CORD = "#e4d2aa", IRON = "#3e3546", IRON_HI = "#9babb2", SOIL = "#6e2727", SOIL_HI = "#9e4539", FOG = "#a884f3";
const gold = (a) => `rgba(249, 194, 43, ${a.toFixed(3)})`;
const SIZE = 40, FOOT = 38; // (a strip's frame, and the row its boots stand on)
// the strip's frames (muffles.js POSE; not imported, it brings the whole Muffle script with it)
const FRONT = 0, SIDE = 3, SIT = 9;
const tapAt = (t, now) => (now / 1100 + t.id * 0.37) % 1; // (a buried one: tap, tap, and a rest)

/** `fresh`: the Muffles drawn anew (mufflewalk.js WALKS). */
export function crewDrawer({ ctx, want, fresh = false }) {
  const strip = (kind) => want(stripFile(KINDS[kind].art, fresh));
  const shadow = (x, y, rx) => { ctx.fillStyle = "rgba(20, 10, 38, .4)"; ctx.beginPath(); ctx.ellipse(x + 1, y + 1, rx, 3, 0, 0, Math.PI * 2); ctx.fill(); };
  /** One frame, its feet at x, y; only its top `rows` when given (one in the ground up to there). */
  function frame(kind, i, x, y, dir = 1, rows = SIZE, own = null, row = 0) {
    const img = own || strip(kind), tall = Math.min(30, rows);
    if (!img) { ctx.fillStyle = INK; ctx.fillRect(x - 8, y - tall, 16, tall); ctx.fillStyle = GOLD; ctx.fillRect(x - 4, y - tall + 9, 2, 3); ctx.fillRect(x + 2, y - tall + 9, 2, 3); return; }
    ctx.save();
    ctx.translate(x, y);
    if (dir < 0) ctx.scale(-1, 1);
    ctx.drawImage(img, i * SIZE, row * SIZE, SIZE, rows, -SIZE / 2, -Math.min(FOOT, rows), SIZE, rows);
    ctx.restore();
  }

  // ---------- the tools ----------
  /** Its tool in its hand, in front of it. (0, 0) is its feet, x the way it faces; `act`: 0 to 1 through its move. */
  function tool(o, now) {
    if (o.way === "close") { // a baker's peel: on the shoulder, then swung over and down
      const land = KINDS[o.kind].wait / (KINDS[o.kind].wait + 0.28), p = o.act === null ? 0 : o.act / land, k = Math.max(0, Math.min(1, (p - 0.55) / 0.45)), back = Math.max(0, (p - 1.25) / 0.4), up = Math.min(1, p / 0.3); // (raised high and held a moment, then down on the foe)
      ctx.save();
      ctx.translate(7, -13);
      ctx.rotate(o.act === null ? -0.35 + (o.out ? 0.5 : 0) : -0.35 - up * 0.85 + k * k * 2.9 - back * 1.6);
      ctx.fillStyle = INK; ctx.fillRect(-2, -24, 4, 32); ctx.fillRect(-6, -36, 12, 14);
      ctx.fillStyle = WOOD; ctx.fillRect(-1, -23, 2, 30);
      ctx.fillStyle = BLADE; ctx.fillRect(-5, -35, 10, 12);
      ctx.fillStyle = BLADE_HI; ctx.fillRect(-5, -35, 3, 10);
      ctx.restore();
      if (o.act !== null && p > 0.7 && p < 1.3) { ctx.strokeStyle = TEAL; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(7, -13, 32, -1.2, 0.5); ctx.stroke(); }
    } else if (o.way === "far") { // a woven cord sling: hanging from the hand, then whirled overhead and let go
      const whirl = o.act !== null && o.act < 0.6, hx = 10, hy = o.act === null ? -13 : -27, ang = whirl ? now / 38 : o.act === null ? 1.45 : 0.1;
      const ex = hx + Math.cos(ang) * 14, ey = hy + Math.sin(ang) * (whirl ? 5 : 12);
      if (whirl) { ctx.strokeStyle = "rgba(228, 210, 170, .5)"; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(hx, hy, 14, 5, 0, 0, Math.PI * 2); ctx.stroke(); }
      for (const [w, c] of [[4, INK], [2, CORD]]) { ctx.strokeStyle = c; ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(hx, hy); ctx.lineTo(ex, ey); ctx.stroke(); }
      ctx.fillStyle = INK; ctx.fillRect(Math.round(ex) - 3, Math.round(ey) - 2, 6, 5);
      ctx.fillStyle = o.act === null || whirl ? IRON_HI : CORD; ctx.fillRect(Math.round(ex) - 2, Math.round(ey) - 1, 4, 3);
    } else { // a lantern on a stick, lifted high as it flares
      const up = o.act === null ? 0 : Math.sin(Math.min(1, o.act * 1.2) * Math.PI) * 9, y = -30 - up, sway = o.act === null ? Math.round(Math.sin(now / 400)) : 0;
      ctx.fillStyle = INK; ctx.fillRect(9, y - 2, 3, 26); ctx.fillStyle = WOOD; ctx.fillRect(10, y - 1, 1, 24);
      ctx.fillStyle = INK; ctx.fillRect(10, y - 3, 9, 2); ctx.fillRect(13 + sway, y, 9, 11);
      ctx.fillStyle = GOLD; ctx.fillRect(14 + sway, y + 2, 7, 7); ctx.fillStyle = PALE; ctx.fillRect(16 + sway, y + 4, 3, 4);
    }
  }

  // ---------- on the ground ----------
  /** Under everything: a lantern's pool of light; the rings of someone tapping under the earth (they show from
   * `hear` px, and stand still with reduce motion). */
  function ground(adv, me, now, calm = false) {
    const c = adv.crew;
    if (!c) return;
    for (const o of c.list) if (o.way === "light") {
      const r = 44 + (calm ? 0 : Math.sin(now / 300));
      for (const [k, a] of [[1, 0.1], [0.6, 0.12]]) { ctx.fillStyle = gold(a); ctx.beginPath(); ctx.ellipse(o.x, o.y, r * k, r * k * 0.6, 0, 0, Math.PI * 2); ctx.fill(); }
    }
    for (const t of adv.things) {
      if (t.kind !== "crew_buried" || t.ready || !me) continue;
      const d = Math.hypot(t.x - me.x, t.y - me.y);
      if (d <= FAR) { drawTell(ctx, "dust", t.x, t.y - 3, now, { id: t.id, d, still: calm }); continue; } // (the tell of everything under the ground, advworldtells.js)
      if (d > c.hear) continue;
      const k = calm ? 0.35 : tapAt(t, now);
      for (const d of [0, 0.16]) { const q = (k - d) / 0.5; if (q <= 0 || q >= 1) continue; ctx.strokeStyle = gold(0.7 * (1 - q)); ctx.lineWidth = 1.5; ctx.beginPath(); ctx.ellipse(t.x, t.y, 9 + q * 15, 4 + q * 7, 0, 0, Math.PI * 2); ctx.stroke(); }
    }
  }
  /** The Muffles, sorted in with everything that stands (adventure-draw.js things; the found ones are things already). */
  function things(adv, put, seen) {
    if (adv.crew) for (const o of adv.crew.list) if (seen(o.x - 28, o.y - 56, o.x + 28, o.y + 8)) put(o.y - 0.5, 11, o); // (half a pixel behind the creature, where they meet)
  }
  /** One of them, if `o` is ours; true when it was. */
  function draw(o, now, v, calm = () => false) {
    if (o.way && KINDS[o.kind]) { member(o, now, v.adv.cam); return true; }
    if (!isCrew(o)) return false;
    const c = v.adv.crew;
    if (o.kind === "crew_cage") cage(o, now, v.me, calm()); else buried(o, now, c);
    if (o.ready && !o.done && c && (c.seal === o.id || (v.adv.near && v.adv.near.thing === o.id))) words(o);
    return true;
  }
  const places = new Map(); // kind -> where it was drawn last (mufflewalk.js steadyAt)
  function member(o, now, cam) {
    if (!places.has(o.kind)) places.set(o.kind, {});
    const { x, y } = steadyAt(places.get(o.kind), o.x, o.y, cam, o.gait.walking);
    o.gait.drawn = { x, y }; // (Siraj's light hangs on this very place: advcrewways.js)
    ctx.save();
    if (o.shrink) { ctx.translate(x, y); ctx.scale(o.shrink.k, o.shrink.k); ctx.translate(-x, -y); } // (up a way that narrows into the picture: way-depth.js)
    if (o.dim) ctx.globalAlpha = 0.4; // (on a danger mark: the mark shows through)
    shadow(x, y, 9);
    if (o.winded) { frame(o.kind, SIT, x, y + 2, o.face); ctx.restore(); dizzy(x, y - 34, now); return; }
    const file = walkFile(KINDS[o.kind].art, fresh), own = file ? want(file) : null, has = sheetOf(own), s = gaitShown(o.gait, has.frames, has.breath, now);
    o.gait.own = has.frames > 0;
    const look = o.act !== null ? o.face : o.gait.look;
    ctx.translate(0, -Math.round(o.hop));
    if (o.act !== null) frame(o.kind, SIDE, x, y, o.face); else frame(o.kind, s.frame, x, y, s.dir, SIZE, s.row < 0 ? null : own, Math.max(0, s.row)); // (the side frames look right)
    ctx.translate(x, y);
    if (look < 0) ctx.scale(-1, 1);
    tool(o, now);
    ctx.restore();
  }
  function dizzy(x, y, now) {
    for (let j = 0; j < 3; j++) { const a = now / 260 + (j * Math.PI * 2) / 3; ctx.fillStyle = j ? GOLD : PALE; ctx.fillRect(Math.round(x + Math.cos(a) * 9) - 1, Math.round(y + Math.sin(a) * 3) - 1, 2, 2); }
  }
  /** The cage as PixelLab drew it: its back, the Muffle, its front (prototype zone_things); false while a part isn't in. */
  function newCage(t, x, y, now) {
    if (!zoneThing(ctx, want, "cage_back", x, y)) return false;
    if (!t.done) frame(t.who, FRONT, x, y);
    if (!zoneThing(ctx, want, t.done ? "cage_front_open" : "cage_front_shut", x, y)) return false;
    if (t.done) return true;
    ctx.fillStyle = INK; ctx.fillRect(x - 3, y - 2, 7, 6); // (the word lock on the padlock's face: violet, teal once it can be answered)
    ctx.save(); ctx.globalAlpha *= 0.75 + 0.25 * Math.sin(now / 260); ctx.fillStyle = t.ready ? TEAL : FOG; ctx.fillRect(x - 2, y - 1, 5, 4); ctx.restore();
    ctx.fillStyle = INK; ctx.fillRect(x, y, 1, 2);
    return true;
  }
  function cage(t, now, me, calm) {
    const sh = t.done || !me ? 0 : wobbleOf(now, { id: t.id, d: Math.hypot(t.x - me.x, t.y - me.y), still: calm }); // (it shivers, as everything shut with something in it does)
    const x = Math.round(t.x) + sh, y = Math.round(t.y), w = 34, h = 42, x0 = x - w / 2, y0 = y - h + 4;
    shadow(x, y + 2, 19);
    if (newCage(t, x, y, now)) return;
    ctx.fillStyle = INK; ctx.fillRect(x0 - 1, y0 - 3, w + 2, 6); ctx.fillStyle = IRON; ctx.fillRect(x0, y0 - 2, w, 4); // (its roof, behind the hood)
    if (!t.done) { ctx.fillStyle = "rgba(251, 185, 84, .28)"; ctx.fillRect(x0 + 1, y0 + 3, w - 2, h - 8); frame(t.who, FRONT, x, y); } // (a little light behind, so a dark hood shows between the bars)
    ctx.fillStyle = INK; ctx.fillRect(x0 - 1, y - 1, w + 2, 6); ctx.fillStyle = IRON; ctx.fillRect(x0, y, w, 4); ctx.fillStyle = IRON_HI; ctx.fillRect(x0, y, w, 1);
    for (let i = 0; i < 4; i++) {
      if (t.done && i > 0 && i < 3) continue; // (opened: only its corner posts)
      const bx = Math.round(x0 + (i * (w - 2)) / 3);
      ctx.fillStyle = INK; ctx.fillRect(bx - 1, y0, 3, h - 4); ctx.fillStyle = IRON_HI; ctx.fillRect(bx, y0, 1, h - 4);
    }
    ctx.fillStyle = IRON_HI; ctx.fillRect(x0, y0 - 2, w, 1);
    if (t.done) return;
    ctx.save(); // (the word lock: violet, teal once it can be answered)
    ctx.fillStyle = INK; ctx.fillRect(x - 4, y - 9, 9, 9);
    ctx.globalAlpha *= 0.75 + 0.25 * Math.sin(now / 260);
    ctx.fillStyle = t.ready ? TEAL : FOG; ctx.fillRect(x - 3, y - 8, 7, 7);
    ctx.restore();
    ctx.fillStyle = INK; ctx.fillRect(x, y - 6, 1, 3);
  }
  function buried(t, now, c) {
    const x = Math.round(t.x), y = Math.round(t.y);
    const heap = (rx, ry, dy = 0) => {
      ctx.fillStyle = INK; ctx.beginPath(); ctx.ellipse(x, y + dy, rx + 1, ry + 1, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = SOIL; ctx.beginPath(); ctx.ellipse(x, y + dy, rx, ry, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = SOIL_HI; for (const [dx, ddy] of [[-8, -1], [-2, 1], [4, -2], [8, 1], [-5, 2]]) ctx.fillRect(x + dx, y + dy + ddy, 2, 1);
    };
    if (t.done) { if (!zoneThing(ctx, want, "dug_patch", x, y)) heap(12, 4); return; }
    if (t.ready && zoneThing(ctx, want, "dug_patch", x, y)) { frame(t.who, FRONT, x, y + 2, 1, 30); zoneThing(ctx, want, "dug_patch", x, y, 9); return; } // (out to the waist, behind the hole's near edge)
    if (t.ready) { heap(15, 5, -2); frame(t.who, FRONT, x, y, 1, 30); heap(15, 4, 1); return; } // (out to the waist)
    const tap = tapAt(t, now) < 0.12 ? 1 : 0;
    if (!zoneThing(ctx, want, "buried_mound", x, y - tap)) {
      heap(13, 4, -1);
      frame(t.who, FRONT, x, y - tap, 1, 9); // (just the top of the hood)
      heap(13, 3, 1);
    }
    if (!(t.dig > 0) || !c) return;
    ctx.strokeStyle = INK; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(x, y - 22, 7, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = GOLD; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(x, y - 22, 7, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.min(1, t.dig / c.dig)); ctx.stroke();
  }
  /** What it is trying to say: a bubble of its forgotten letters, one word turning teal for each card answered. */
  function words(t) {
    const img = want("muffle/glyphs.png"), n = t.need, w = n * 13 + 5, x = Math.round(t.x - w / 2), y = Math.round(t.y) - (t.kind === "crew_cage" ? 68 : 58);
    ctx.fillStyle = INK; ctx.fillRect(x - 1, y, w + 2, 15); ctx.fillRect(x, y - 1, w, 17); ctx.fillRect(Math.round(t.x) - 2, y + 16, 4, 3);
    for (let i = 0; i < n; i++) {
      const gx = x + 4 + i * 13, back = i < t.got;
      if (img) { ctx.save(); if (!back) ctx.globalAlpha *= 0.45; ctx.drawImage(img, ((t.id * 5 + i * 7) % 12) * 8, 0, 7, 9, gx + 1, y + 2, 7, 9); ctx.restore(); }
      ctx.fillStyle = back ? TEAL : "#625565"; ctx.fillRect(gx, y + 12, 9, 2);
    }
  }
  const pebble = (b, k) => { const px = Math.round(b.x0 + (b.x1 - b.x0) * k), py = Math.round(b.y0 + (b.y1 - b.y0) * k - Math.sin(k * Math.PI) * 10); ctx.fillStyle = INK; ctx.fillRect(px - 3, py - 3, 7, 7); ctx.fillStyle = "#c7dcd0"; ctx.fillRect(px - 2, py - 2, 5, 5); };
  /** Struck here: four teal splinters flying apart. */
  function hitMark(x, y, k) { const r = 5 + k * 13; ctx.save(); ctx.globalAlpha *= 1 - k * 0.8; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const w = dx ? 7 : 3, h = dx ? 3 : 7, px = Math.round(x + dx * r - w / 2), py = Math.round(y + dy * r - h / 2); ctx.fillStyle = INK; ctx.fillRect(px - 1, py - 1, w + 2, h + 2); ctx.fillStyle = TEAL; ctx.fillRect(px, py, w, h); } ctx.restore(); }
  /** A small loaf (decor/festival_loaf.png without its board). */
  function loaf(x, y) { const img = want("decor/festival_loaf.png"); if (img && img.width) ctx.drawImage(img, 7, 11, 19, 12, Math.round(x) - 9, Math.round(y) - 6, 19, 12); }
  /** Over the world: a stone in flight, the lantern's flash, glints over hidden things. */
  function fx(adv, now, calm = false, shots = null) {
    const c = adv.crew;
    if (!c) return;
    for (const g of c.glints) {
      const k = calm ? 0.6 : 0.5 + 0.5 * Math.sin(now / 220 + g.x), x = Math.round(g.x), y = Math.round(g.y) - 26, r = 3 + Math.round(k * 5);
      ctx.fillStyle = gold(0.4 + 0.6 * k); ctx.fillRect(x, y - r, 1, r * 2 + 1); ctx.fillRect(x - r, y, r * 2 + 1, 1); ctx.fillStyle = "#ffffff"; ctx.fillRect(x, y, 1, 1);
    }
    if (adv.hint && adv.hint.by && adv.hint.see > 0) { // (Biel's stone on the thing to use, in place of the hint arrow)
      const b = adv.hint.by, k = calm ? 1 : (now / 1100) % 1, fly = Math.min(1, k / 0.4); if (fly < 1) pebble(b, fly); else hitMark(b.x1, b.y1, calm ? 0.4 : (k - 0.4) / 0.6);
    }
    for (const x of c.fx) {
      if (x.kind === "loaf") { const p = Math.max(0, (x.k - x.held) / (1 - x.held)); loaf(x.x0 + (x.x1 - x.x0) * p, x.y0 + (x.y1 - x.y0) * p - Math.sin(p * Math.PI) * 26); continue; }
      if (x.kind === "aim") { // (its sling points: three dots run that way, over and over)
        const n = Math.max(1, Math.hypot(x.x1 - x.x0, x.y1 - x.y0)), ux = (x.x1 - x.x0) / n, uy = (x.y1 - x.y0) / n;
        for (let j = 0; j < 4; j++) { const r = 20 + j * 13 + (calm ? 0 : (now / 40) % 13); if (r > n) break; const px = Math.round(x.x0 + ux * r), py = Math.round(x.y0 + uy * r), w = 7 - j; ctx.fillStyle = INK; ctx.fillRect(px - 1, py - 1, w + 2, w + 2); ctx.fillStyle = TEAL; ctx.fillRect(px, py, w, w); }
        continue;
      }
      if (x.kind === "knock") { hitMark(x.x0, x.y0 - 6, x.k); hitMark(x.x1, x.y1 - 6, x.k); for (let j = 0; j < 4; j++) { const q = x.k - j * 0.12; if (q > 0 && q < 1) { ctx.fillStyle = TEAL; ctx.fillRect(Math.round(x.x0 + (x.x1 - x.x0) * q) - 2, Math.round(x.y0 + (x.y1 - x.y0) * q - Math.sin(q * Math.PI) * 18) - 8, 4, 4); } } continue; }
      if (x.kind === "stone") {
        if (x.k <= 0) continue; // (still in the sling)
        const px = Math.round(x.x0 + (x.x1 - x.x0) * x.k), py = Math.round(x.y0 + (x.y1 - x.y0) * x.k - Math.sin(x.k * Math.PI) * 6);
        if (shots && shots.has("stone") && shots.shot(ctx, { id: `crew${x.at}|${x.x0}`, element: "stone", x: px, y: py, dx: x.x1 - x.x0, dy: x.y1 - x.y0, friend: true }, now)) continue; // (prototype shot_looks)
        ctx.fillStyle = INK; ctx.fillRect(px - 2, py - 2, 5, 5); ctx.fillStyle = "#c7dcd0"; ctx.fillRect(px - 1, py - 1, 3, 3);
      } else {
        const a = 1 - x.k, r = calm ? x.r : x.r * (0.4 + 0.6 * x.k);
        const g = ctx.createRadialGradient(x.x, x.y - 14, 2, x.x, x.y - 14, r); g.addColorStop(0, `rgba(255, 246, 200, ${(0.9 * a).toFixed(3)})`); g.addColorStop(0.35, gold(0.4 * a)); g.addColorStop(1, gold(0));
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x.x, x.y - 14, r, 0, Math.PI * 2); ctx.fill(); // (a light, no disc: a warning on the ground stays to be seen through it)
      }
    }
  }
  return { ground, things, draw, fx };
}
