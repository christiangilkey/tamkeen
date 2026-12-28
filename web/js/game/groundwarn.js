// Attack warnings, "the ground reacts" (prototype adv_ground_warn; the owner, 2026-12-27, of the picture
// decision-pictures/attack-warnings-2: "the ground reacting is cool"). Where an attack will land, the ground itself stirs
// in the attack's element: cracks, sparks, puddles, coals, roots, fog.
//
//   1. The whole area changes tone at once, inside a hard edge: a dark line and the element's colour.
//   2. A white front runs through it from where the attack starts and reaches the far side at the moment of the hit: how
//      much is left is how much time is left. Behind it lies the element's picture.
//   3. In the last fifth the edge goes white, once, and stays white.
//   4. The hit: the element bursts out of the ground, and a mark is left that thins out in 1.7 s.
//
// Fair (skill boss-design): a dot is painted only if a creature standing there would be hurt, by asking the rule that
// strikes (crowdbattle.js inside), so the picture and the hurt can't drift apart. The edge and the front are drawn once
// more over everything, creatures and effects too. The time is told by a shape that moves, not by a colour or a sound.
// Safe for eyes: nothing blinks. The only brightening is ONE soft swell as a small attack lands: never over more than
// BRIGHT_SHARE of what is on screen (attacks landing together count as one), never twice within SWELL_GAP. With less
// movement asked for: the front in four still steps, no swell, no rising burst.
//
// For the bosses: list a move in BOSS_GROUND with its element (or null: the move's own) and it is drawn this way, whatever
// its shape. Pure sums up to groundWarner; tests/js/groundwarn.test.mjs reads the dots.
import { HIT_R, HIT_UP, inside } from "./crowdbattle.js";
import { RING_EXTRA } from "./hurtshape.js";
import { FOES } from "./advfoes.js";
import { foeMove } from "./advfoemoves.js";
import { drawsOwn, warnsOwn } from "./advfoefx.js";

export const BRIGHT_SHARE = 0.25, SWELL_GAP = 1000, SWELL_S = 0.32, MARK_S = 1.7, BURST_S = 0.7;
const LAST = 0.8; // (the last fifth)
const rgb = (hex) => (0xff000000 | (parseInt(hex.slice(4, 6), 16) << 16) | (parseInt(hex.slice(2, 4), 16) << 8) | parseInt(hex.slice(0, 2), 16)) >>> 0; // (as a canvas keeps a dot: red first)
const INK = rgb("2e222f"), WHITE = rgb("ffffff");
/** Each element's colours: the area's tone, and on dark ground a lighter one; its edge; its hottest; the mark it leaves. */
const LOOKS = {
  stone: ["3e3546", "7f708a", "f79617", "fbff86", "3e3546"], spark: ["323353", "4d65b4", "8fd3ff", "fbff86", "3e3546"],
  tide: ["0b5e65", "0b8a8f", "30e1b9", "8ff8e2", "0b5e65"], ember: ["6e2727", "b33831", "fb6b1d", "f9c22b", "6e2727"],
  grove: ["2e222f", "676633", "91db69", "cddf6c", "4c3e24"], dusk: ["45293f", "905ea9", "a884f3", "eaaded", "6b3e75"],
};
export const ELEMENTS = Object.fromEntries(Object.entries(LOOKS).map(([id, [tone, lite, edge, hot, mark]]) => [id, { id, tone: rgb(tone), lite: rgb(lite), edge: rgb(edge), hot: rgb(hot), mark: rgb(mark), edgeHex: `#${edge}`, hotHex: `#${hot}` }]));
/** An element's look (one with no art of its own, wind or plain: stone's). */
export const elementLook = (el) => ELEMENTS[el] || ELEMENTS.stone;
export const groundFile = (el, part) => `adventure/warn/${el}_${part}.png`;
const SMALL_TOO = new Set(["spark", "tide", "ember", "grove"]); // (these have a small burst; the others' big one serves)

/** A boss's moves drawn this way: {move id: element or null}. Empty: each boss joins with its own new fight. */
export const BOSS_GROUND = {};
/** The normal enemies' attacks that hurt: not a mini boss's or a guardian's, not a healing ring or a planted banner. */
export const GROUND_MOVES = new Set([...Object.values(FOES).filter((f) => !f.fresh).flatMap((f) => f.moves), "spark_chain"] // (the last: the Spark-crowned elites')
  .filter((id) => { const m = foeMove(id); return m && m.power !== 0 && m.after !== "heal" && !drawsOwn(id) && !warnsOwn(id); }));
/** Whether this zone's warning is drawn here. */
export const takesMove = (id) => GROUND_MOVES.has(id) || id in BOSS_GROUND;
export const takesZone = (z) => !z.heal && z.kind !== "chain" && takesMove(z.move);
/** The look of a move's warning. */
export const lookOfMove = (id, element) => elementLook(BOSS_GROUND[id] || element || (foeMove(id) || {}).element);

// ---------- the shape, dot by dot ----------
const WIDE = new Set(["safe", "half", "stripes", "grid", "checker", "petals", "spiral", "cross", "bands", "word"]); // (as far as the screen shows)
const ORDER = {
  line: (z, x, y) => ((x - z.x) * z.dx + (y - z.y) * z.dy + HIT_R) / (z.len + 2 * HIT_R),
  ring: (z, x, y, R) => { const r0 = Math.max(0, Math.min(z.r0, z.r1) - RING_EXTRA); return (Math.hypot(x - z.x, y - z.y) - r0) / (R - r0); },
};
const reach = (z) => (z.kind === "line" || z.kind === "sweep" ? z.len + HIT_R : z.kind === "ring" ? Math.max(z.r0, z.r1) + RING_EXTRA : (z.r || 16) + (z.kind === "orb" ? ORB_R : HIT_R));
const ORB_R = 8; // (a ball touches a creature from this far off: advbattle.js)
/** Would a creature with its body's middle on this dot be struck? (A rolling wave: at any moment of its run.) */
export function strikes(z) {
  if (z.kind === "ring") return (x, y) => {
    const dx = x - z.x, dy = y - z.y, d = Math.hypot(dx, dy);
    if (d < Math.min(z.r0, z.r1) - RING_EXTRA || d > Math.max(z.r0, z.r1) + RING_EXTRA) return false;
    return !z.gap || Math.abs(((Math.atan2(dy, dx) - z.gapAt + 3 * Math.PI) % (2 * Math.PI)) - Math.PI) * Math.max(d, 1) > z.gap / 2;
  };
  if (z.kind === "sweep") return (x, y) => {
    const d = Math.hypot(x - z.x, y - z.y), a0 = Math.min(z.a0, z.a0 + z.turn), off = (((Math.atan2(y - z.y, x - z.x) - a0) % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI);
    return d <= z.len + HIT_R && off <= Math.abs(z.turn);
  };
  if (z.kind === "orb") return (x, y) => Math.hypot(x - z.x, y - z.y) < z.r + ORB_R;
  const at = { ...z, t: z.warn }, p = { x: 0, y: 0 };
  return (x, y) => { p.x = x; p.y = y + HIT_UP; return inside(at, p, null); };
}
/** The dots of a zone: {x, y, w, h: its box in the world, whole px; n: how many; at: each one's place in the box; order: 0
 * where the attack starts to 1 where it ends; rim: 1 the outer line, 2 the edge's colour, 3 the next dot in, 0 within;
 * long: px from start to end}. `view`: the part of the world to stay within. */
export function shapeOf(z, view) {
  const wide = WIDE.has(z.kind), R = reach(z);
  let x0, y0, x1, y1;
  if (wide) ({ x0, y0, x1, y1 } = view);
  else if (z.kind === "line") {
    const ex = z.x + z.dx * z.len, ey = z.y + z.dy * z.len, m = z.w / 2 + 2 * HIT_R;
    x0 = Math.min(z.x, ex) - m; x1 = Math.max(z.x, ex) + m; y0 = Math.min(z.y, ey) - m; y1 = Math.max(z.y, ey) + m;
  } else { x0 = z.x - R; x1 = z.x + R; y0 = z.y - R; y1 = z.y + R; }
  x0 = Math.floor(Math.max(x0, view.x0)) - 1; y0 = Math.floor(Math.max(y0, view.y0)) - 1; x1 = Math.ceil(Math.min(x1, view.x1)) + 1; y1 = Math.ceil(Math.min(y1, view.y1)) + 1;
  const w = Math.max(1, x1 - x0), h = Math.max(1, y1 - y0), hit = strikes(z), on = new Uint8Array(w * h);
  const has = (x, y) => (x < 0 || y < 0 || x >= w || y >= h ? hit(x0 + x + 0.5, y0 + y + 0.5) : !!on[y * w + x]); // (past the box the rule itself is asked: a shape cut by the box gets no edge along the cut)
  let n = 0;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (hit(x0 + x + 0.5, y0 + y + 0.5)) { on[y * w + x] = 1; n++; }
  const at = new Int32Array(n), order = new Float32Array(n), rim = new Uint8Array(n), layer = new Uint8Array(w * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (on[y * w + x] && !(has(x - 1, y) && has(x + 1, y) && has(x, y - 1) && has(x, y + 1))) layer[y * w + x] = 1;
  for (const k of [1, 2]) for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = y * w + x;
    if (on[i] && !layer[i] && ((x && layer[i - 1] === k) || (x < w - 1 && layer[i + 1] === k) || (y && layer[i - w] === k) || (y < h - 1 && layer[i + w] === k))) layer[i] = k + 1;
  }
  const far = wide ? Math.max(1, ...[[x0, y0], [x1, y0], [x0, y1], [x1, y1]].map(([x, y]) => Math.hypot(x - z.x, y - z.y))) : R;
  const spots = z.kind === "safe" ? z.spots || [z] : null; // (everywhere but a clear spot: it closes in on the spot, so it shows where to go)
  const ord = ORDER[z.kind] || (spots ? (_, x, y) => 1 - Math.min(...spots.map((q) => Math.max(0, Math.hypot(x - q.x, y - q.y) - q.r + HIT_R))) / far : (_, x, y) => Math.hypot(x - z.x, y - z.y) / far);
  let i = 0;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (on[y * w + x]) { at[i] = y * w + x; order[i] = Math.max(0, Math.min(1, ord(z, x0 + x + 0.5, y0 + y + 0.5, far))); rim[i++] = layer[y * w + x]; }
  return { x: x0, y: y0, w, h, n, at, order, rim, wide, long: z.kind === "line" ? z.len + 2 * HIT_R : z.kind === "ring" ? far - Math.max(0, Math.min(z.r0, z.r1) - RING_EXTRA) : far };
}

// ---------- the colours ----------
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
const spread = (x, y, k) => BAYER[(y & 3) * 4 + (x & 3)] < k * 16; // (a share `k` of the dots, evenly)
/** How far along the edge's one change is, at `u` of the warning: its own colour, then in the last fifth hotter, then white. */
export const heatAt = (u) => (u < LAST + 0.05 ? 0 : u < LAST + 0.12 ? 1 : 2);
/** How far the front has come. Less movement: four still steps. */
export const frontAt = (u, calm) => (calm ? Math.min(0.77, Math.floor(u * 4) / 4 + 0.02) : u);

/** The warning at `t` s of `warn`: `body` (on the ground, under whoever stands there) and `top` (over everything), one dot
 * each per place in the box. `tile`: the element's 64x64 dots, or null until they are in. `night`: on dark
 * ground, or the scene is darkened after the ground is drawn, so a few bright dots lie on top as well. */
export function paintWarning(s, L, tile, { t, warn, calm = false, night = false }, body, top) {
  body.fill(0); top.fill(0);
  const u = Math.max(0, Math.min(1, t / warn)), front = frontAt(u, calm), wipe = calm ? 1 : Math.min(1, t / Math.min(0.2, warn / 4) + 0.15), tone = night ? L.lite : L.tone, edge = [L.edge, L.hot, WHITE][heatAt(u)];
  for (let i = 0; i < s.n; i++) {
    const p = s.at[i], g = s.order[i], X = s.x + (p % s.w), Y = s.y + ((p / s.w) | 0), r = s.rim[i], a = front - g;
    if (r) { top[p] = r === 1 ? INK : edge; continue; }
    if (g <= wipe && (s.wide ? spread(X, Y, 0.125) : (X + Y) & 1)) body[p] = tone;
    if (a >= 0 && tile) { const c = tile[(Y & 63) * 64 + (X & 63)]; if (c) body[p] = c; }
    const px = a * s.long;
    if (px >= 0 && px < 2.5) top[p] = WHITE;
    else if (night && spread(X, Y, 0.125)) top[p] = L.edge;
  }
}
/** How strong the mark is, `h` s after the hit (a share of its dots): for a big area it comes up softly too. */
export const markShare = (h, soft) => (h >= MARK_S ? 0 : (soft ? 0.5 * Math.min(1, h / 0.35) : 0.75) * (h < 0.45 ? 1 : 1 - (h - 0.45) / (MARK_S - 0.45)));
/** How bright the one swell is (a share of the dots): up and down once, eased. */
export const swellShare = (h) => (h <= 0 || h >= SWELL_S ? 0 : 0.6 * Math.sin((Math.PI * h) / SWELL_S) ** 2);
/** What the hit leaves on the ground, `h` s after it. */
export function paintMark(s, L, { h, swell = false, soft = false }, body) {
  body.fill(0);
  const m = markShare(h, soft), b = swell ? swellShare(h) : 0;
  for (let i = 0; i < s.n; i++) {
    const r = s.rim[i]; if (r === 1 || r === 2) continue;
    const p = s.at[i], X = s.x + (p % s.w), Y = s.y + ((p / s.w) | 0);
    if (b && spread(X + 1, Y + 2, b)) body[p] = L.hot; else if (spread(X, Y, m)) body[p] = L.mark;
  }
}
/** Whether the attacks that land now may swell: not if together, with those still bright, they cover more than BRIGHT_SHARE
 * of the view, nor if one swelled less than SWELL_GAP ms ago. */
export const maySwell = (landing, bright, viewPx, sinceLast) => sinceLast >= SWELL_GAP && [...landing, ...bright].reduce((n, s) => n + s.n, 0) <= BRIGHT_SHARE * viewPx;

/** Where the element bursts out, feet on the ground: [{x, y, small}]. */
export function burstSpots(z, el, view) {
  const out = [];
  if (z.kind === "circle") out.push({ x: z.x, y: z.y + Math.min(6, z.r * 0.3), small: z.r <= 22 });
  else if (z.kind === "cone") for (const k of [0.35, 0.65, 0.9]) out.push({ x: z.x + z.dx * z.r * k, y: z.y + z.dy * z.r * k, small: z.r < 80 });
  else if (z.kind === "line") { const n = Math.max(1, Math.round(z.len / 55)); for (let i = 0; i < n; i++) out.push({ x: z.x + (z.dx * z.len * (i + 0.6)) / n, y: z.y + (z.dy * z.len * (i + 0.6)) / n, small: true }); }
  else if (z.kind === "ring" || z.kind === "orb" || z.kind === "sweep") return []; // (a wave or a ball that has only just set off: it is its own picture)
  else { // a big area: a loose grid, each foot inside it with room round it
    const hit = strikes(z);
    for (let y = view.y0 + 30, row = 0; y < view.y1; y += 44, row++) for (let x = view.x0 + 24 + (row % 2) * 30; x < view.x1; x += 60) if ([[0, 0], [-14, 0], [14, 0], [0, -10], [0, 8]].every(([a, b]) => hit(x + a, y + b))) out.push({ x, y, small: false });
  }
  return out.map((p) => ({ x: Math.round(p.x), y: Math.round(p.y), small: p.small && SMALL_TOO.has(el) }));
}

// ---------- on the screen ----------
/** Draws them all. `want(file)`: the screen's picture loader; `calm()`.
 * Each frame: under() once the ground is drawn, over() last of all. */
export function groundWarner({ ctx, want, calm = () => false, canvas = (w, h) => Object.assign(document.createElement("canvas"), { width: w, height: h }) }) {
  const live = new Map(), marks = [], art = new Map(), thin = new Map();
  let asked = false, lastSwell = -1e9;
  const dots = (img, w, h) => { const g = canvas(w, h).getContext("2d", { willReadFrequently: true }); g.drawImage(img, 0, 0); return new Uint32Array(g.getImageData(0, 0, w, h).data.buffer); };
  const tileOf = (el) => {
    if (art.has(el)) return art.get(el);
    const img = want(groundFile(el, "ground")); if (!img) return null;
    let d = null; try { d = dots(img, 64, 64); } catch { /* (no reading a canvas here: the tone, edge and front alone) */ }
    art.set(el, d); return d;
  };
  /** A burst whole, or with half or a quarter of its dots as it goes. */
  const burstOf = (el, small, step) => {
    const img = want(groundFile(el, small ? "small" : "burst")); if (!img || !step) return img;
    const key = `${el}${small}${step}`;
    if (!thin.has(key)) {
      let c = img;
      try {
        c = canvas(img.width, img.height); const g = c.getContext("2d"), d = dots(img, img.width, img.height), out = g.createImageData(img.width, img.height);
        for (let i = 0; i < d.length; i++) if (!spread(i % img.width, (i / img.width) | 0, step === 1 ? 0.5 : 0.25)) d[i] = 0;
        new Uint32Array(out.data.buffer).set(d); g.putImageData(out, 0, 0);
      } catch { c = img; }
      thin.set(key, c);
    }
    return thin.get(key);
  };
  const sheet = (s) => { const c = canvas(s.w, s.h), g = c.getContext("2d"), data = g.createImageData(s.w, s.h); return { c, px: new Uint32Array(data.data.buffer), show() { g.putImageData(data, 0, 0); } }; };
  const within = (o, v) => v.x0 >= o.x0 && v.y0 >= o.y0 && v.x1 <= o.x1 && v.y1 <= o.y1;

  /** The ground's part: every warning and mark, under whoever stands there. `night`: the scene is darkened later. */
  function under(zones, view, now, night = false) {
    if (!asked) { asked = true; for (const el of Object.keys(ELEMENTS)) for (const part of ["ground", "burst", ...(SMALL_TOO.has(el) ? ["small"] : [])]) want(groundFile(el, part)); }
    const still = calm(), seen = new Set(), landing = [];
    for (const z of zones) {
      if (z.waiting || !takesZone(z)) continue;
      seen.add(z.id);
      let e = live.get(z.id);
      if (z.landed) {
        if (e && !e.done) { e.done = true; if (z.kind !== "ring" && z.kind !== "sweep" && z.kind !== "orb") landing.push(e); }
        else if (!e) live.set(z.id, { done: true }); // (it landed before this screen saw it warn)
        continue;
      }
      const key = `${z.x}|${z.y}|${z.dx}|${z.dy}|${z.len}`;
      if (!e || e.key !== key || (e.cut && !within(e.box, view))) { // (new; an aim still turning; or the window has moved on past what was worked out)
        const box = { x0: view.x0 - 64, y0: view.y0 - 64, x1: view.x1 + 64, y1: view.y1 + 64 }, s = shapeOf(z, box), R = reach(z) + 8;
        e = { key, box, s, cut: s.wide || z.x - R < box.x0 || z.x + R > box.x1 || z.y - R < box.y0 || z.y + R > box.y1, L: lookOfMove(z.move, z.element), body: sheet(s), top: sheet(s), at: -1e9 };
        live.set(z.id, e);
      }
      e.z = z;
      const px = e.s.w * e.s.h;
      if (now >= e.at && now - e.at < (px > 200000 ? 95 : px > 60000 ? 45 : 0)) continue; // (a very big one: fewer times a second)
      e.at = now;
      paintWarning(e.s, e.L, tileOf(e.L.id), { t: z.t, warn: z.warn, calm: still, night }, e.body.px, e.top.px);
      e.body.show(); e.top.show();
    }
    for (const id of [...live.keys()]) if (!seen.has(id)) live.delete(id);
    if (landing.length) {
      const viewPx = (view.x1 - view.x0) * (view.y1 - view.y0), bright = marks.filter((m) => m.swell && now - m.at < SWELL_S * 1000).map((m) => m.s);
      const swell = !still && maySwell(landing.map((e) => e.s), bright, viewPx, now - lastSwell);
      if (swell) lastSwell = now;
      for (const e of landing) marks.push({ s: e.s, L: e.L, body: e.body, at: now, swell, soft: e.s.n > BRIGHT_SHARE * viewPx, bursts: burstSpots(e.z, e.L.id, view) });
      if (marks.length > 24) marks.splice(0, marks.length - 24);
    }
    for (let i = marks.length - 1; i >= 0; i--) if (now - marks[i].at >= MARK_S * 1000 || now < marks[i].at) marks.splice(i, 1);
    for (const m of marks) { paintMark(m.s, m.L, { h: (now - m.at) / 1000, swell: m.swell, soft: m.soft }, m.body.px); m.body.show(); ctx.drawImage(m.body.c, m.s.x, m.s.y); }
    for (const e of live.values()) if (!e.done) ctx.drawImage(e.body.c, e.s.x, e.s.y);
  }
  /** Over everything: the bursts, then every edge and front, so no creature, burst or effect hides one. */
  function over(now) {
    const still = calm();
    for (const m of marks) {
      const h = (now - m.at) / 1000; if (h >= BURST_S) continue;
      const rise = still ? 0 : Math.round(Math.min(1, h / 0.25) * 6), step = h < 0.42 ? 0 : h < 0.56 ? 1 : 2;
      for (const b of m.bursts) { const img = burstOf(m.L.id, b.small, step); if (img) ctx.drawImage(img, b.x - Math.round(img.width / 2), b.y - img.height + 6 - rise); }
    }
    for (const e of live.values()) if (!e.done) ctx.drawImage(e.top.c, e.s.x, e.s.y);
  }
  return { under, over, live, marks };
}
