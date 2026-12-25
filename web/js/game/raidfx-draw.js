// Draws a raid boss's attacks (prototype "raid_fx"): raidfx.js says where and when, raidfxart.js what a piece looks
// like in each element; here they are kept as small pictures and put on the arena's canvas. The battle screen
// (livebattle-ui.js) calls it at three moments of a frame: under the warnings, over the creatures, and for the boss's body.
//
// Kept light for slow phones: a picture is painted once, a little each frame while an attack warns; then every piece is
// one copied picture. When frames drop all the same, pieces are left out (never warnings, never where or when an attack
// lands). With less movement asked for on the device, nothing travels, falls or shakes: the ground it hits shows the
// element's mark, still, and fades.

import { PIECES, STARTS, VARIANTS, colour, paint, rampOf, sizeFor } from "./raidfxart.js";
import { ACTS, bossPose, chainCues, cueLife, cuesFor, gestureOf, hintsFor, thinFor } from "./raidfx.js";

/** Which of an attack's own drawings (raid.js BOSS_FX; the art brief's pieces) takes the place of which code piece: its
 * name, its point in the frame, and which of its frames stands for each of the code piece's. */
export const OWN = {
  fall: { part: "fly", at: [0.5, 0.5], each: 0.07 },
  sprout: { part: "front", at: [0.5, 0.875], map: [0, 0, 1, 2, 3, 2, 4, 5, 5] },
  burst: { part: "land", at: [0.5, 0.75] },
  scar: { part: "stay", at: [0.5, 0.5] },
  hint: { part: "mark", at: [0.5, 0.5], each: 0.12 },
};
/** The six colours an attack's own drawing is made in (the art brief), swapped for the version's; white stays. */
export const DRAWN_IN = ["#2e222f", "#45293f", "#6b3e75", "#905ea9", "#a884f3", "#eaaded"];
export function recolour(data, ramp) {
  const num = (c) => parseInt(c.slice(1), 16), to = new Map(DRAWN_IN.map((c, i) => [num(c), num(ramp[i])]));
  for (let i = 0; i < data.length; i += 4) { if (!data[i + 3]) continue; const c = to.get((data[i] << 16) | (data[i + 1] << 8) | data[i + 2]); if (c != null) { data[i] = c >> 16; data[i + 1] = (c >> 8) & 255; data[i + 2] = c & 255; } }
  return data;
}

const PAINT_MS = 2.5;       // at most this long a frame painting pictures ahead of time
const SLOW_MS = 22, FINE_MS = 18.5, JUDGE = 45; // frames slower than this for JUDGE frames: lighter; faster again: back

/**
 *   ctx      the arena's canvas, in world px
 *   calm()   the device's "less movement"
 *   art(move, part) the attack's own drawing, if there is one: {img, frames}, already in the version's colours
 *   version() the boss and its version ("ifrit/whitehot"), for its colours; element(zone) an attack's element
 */
export function raidFxDrawer({ ctx, calm = () => false, version = () => "", element = () => "dusk", art = () => null, make = () => document.createElement("canvas") }) {
  const strips = new Map(); // "element|version|piece|size|shape" → {img, g, w, h, ax, ay, done: Set}
  const wanted = [];        // pictures to paint ahead: [strip, frame]
  const zones = new Map();  // an attack's number → {z, cues, hints, s: seconds since it landed, gone}
  let lighter = 0, slow = 0, fine = 0, clearing = 0;

  function strip(el, piece, R, v) {
    const ver = version(), key = `${el}|${ver}|${piece}|${R}|${v}`;
    let s = strips.get(key);
    if (!s) strips.set(key, (s = { el, ver, piece, R, v, img: null, g: null, w: 0, h: 0, ax: 0, ay: 0, done: new Set() }));
    return s;
  }
  function paintOne(s, i) {
    if (s.done.has(i)) return;
    const f = paint(s.el, s.piece, s.R, s.v, i);
    if (!s.img) { s.img = make(); s.w = f.w; s.h = f.h; s.ax = f.ax; s.ay = f.ay; s.img.width = f.w * PIECES[s.piece].frames; s.img.height = f.h; s.g = s.img.getContext("2d"); }
    const data = s.g.createImageData(f.w, f.h);
    data.data.set(colour(f, rampOf(s.el, s.ver)));
    s.g.putImageData(data, i * f.w, 0);
    s.done.add(i);
  }
  const soon = (el, piece, r, v) => { const s = strip(el, piece, sizeFor(piece, r), v); if (s.asked) return; s.asked = true; for (let i = 0; i < PIECES[piece].frames; i++) wanted.push([s, i]); };
  const put = (el, piece, r, v, i, x, y, flip) => {
    const s = strip(el, piece, sizeFor(piece, r), v);
    paintOne(s, i);
    if (flip) { ctx.save(); ctx.translate(Math.round(x), 0); ctx.scale(-1, 1); ctx.drawImage(s.img, i * s.w, 0, s.w, s.h, -s.ax, Math.round(y) - s.ay, s.w, s.h); ctx.restore(); }
    else ctx.drawImage(s.img, i * s.w, 0, s.w, s.h, Math.round(x) - s.ax, Math.round(y) - s.ay, s.w, s.h);
  };
  /** The same place, in the attack's own drawing. False: it has none (yet), or this one of a row stays the element's. */
  function putOwn(move, c, i, age, x, y, flip) {
    const o = OWN[c.piece], a = o && !(c.piece === "sprout" && c.v === 0) && art(move, o.part); // (a row: two of three its own, the third the element's)
    if (!a) return false;
    const w = a.img.width / a.frames, h = a.img.height, n = PIECES[c.piece].frames;
    const f = o.map ? Math.min(a.frames - 1, o.map[i]) : o.each ? Math.floor(Math.max(0, age) / o.each) % a.frames : Math.min(a.frames - 1, Math.floor((i * a.frames) / n));
    const ax = Math.round(w * o.at[0]), ay = Math.round(h * o.at[1]);
    if (flip) { ctx.save(); ctx.translate(Math.round(x), 0); ctx.scale(-1, 1); ctx.drawImage(a.img, f * w, 0, w, h, -ax, Math.round(y) - ay, w, h); ctx.restore(); } else ctx.drawImage(a.img, f * w, 0, w, h, Math.round(x) - ax, Math.round(y) - ay, w, h);
    return true;
  }
  /** Which frame of a cue shows `age` s after it began (a held one goes round in its middle frames). */
  function frameOf(c, age) {
    const p = PIECES[c.piece], at = STARTS[c.piece];
    if (p.loop) return Math.floor((age * 1000) / p.ms) % p.frames;
    if (c.quick) age *= c.quick;
    if (c.hold) {
      const [a, z] = p.hold || [Math.min(2, p.frames - 1), Math.min(2, p.frames - 1)], from = at[a], until = from + c.hold;
      if (age > from && age < until) { const n = z - a + 1, k = Math.floor((age - from) / 0.1); return a + (n > 1 ? (k + Math.floor(c.x)) % n : 0); }
      if (age >= until) age -= c.hold;
    }
    let i = 0;
    while (i < p.frames - 1 && age >= at[i + 1]) i++;
    return i;
  }
  const seen = (view, x, y, R) => x > view.x0 - R * 1.6 && x < view.x1 + R * 1.6 && y > view.y0 - R && y < view.y1 + R * 3;

  /**
   * The frame's news: `v` the battle's picture, `dt` seconds of battle since the last, `real` ms since the last frame
   * on the screen. An attack stays here after the battle has let go of it, until what it left behind has faded.
   */
  function update(v, dt, real = 16) {
    if (real > SLOW_MS && real < 200) { slow++; fine = 0; } else if (real < FINE_MS) { fine++; slow = Math.max(0, slow - 1); }
    if (slow > JUDGE) { lighter = Math.min(2, lighter + 1); slow = 0; } else if (fine > JUDGE * 12) { lighter = Math.max(0, lighter - 1); fine = 0; }
    const here = new Set();
    for (const z of v.zones || []) {
      here.add(z.id);
      let q = zones.get(z.id);
      if (!q) {
        q = { spots: z.kind === "circle" ? v.zones.filter((o) => o.move === z.move).length : 1, el: element(z), cues: null, hints: hintsFor(z), s: 0, landed: false, at: 0 };
        zones.set(z.id, q);
        const cues = cuesFor(z), kinds = new Set(cues.map((c) => `${c.piece}|${c.R}|${c.v}`));
        for (const k of kinds) { const [piece, R, w] = k.split("|"); soon(q.el, piece, +R, +w); }
        for (let w = 0; w < VARIANTS; w++) soon(q.el, "hint", 10, w);
      }
      q.z = z;
      q.s = z.t - z.warn;
      if (!q.landed) q.cues = cuesHere(q, z); // (one that follows somebody: its pieces go with it until it lands)
      if (z.landed && !q.landed) { q.landed = true; if (z.kind === "chain") q.cues = chainCues(z, [v.me, ...(v.allies || []).filter((a) => !a.out)].filter((f) => f && !f.fainted)); }
    }
    // (what is spent makes way as soon as something new warns)
    clearing = (v.zones || []).some((z) => !z.landed && !z.waiting) ? Math.min(1, clearing + dt * 4) : Math.max(0, clearing - dt * 4);
    for (const [id, q] of zones) {
      if (here.has(id)) continue;
      const stay = q.z.stay || 0;
      if (q.s < stay && !q.cut) { q.cut = true; q.cues = q.cues && q.cues.map((c) => (c.hold ? { ...c, hold: Math.max(0, Math.min(c.hold, q.s - c.t - 0.2)) } : c)); } // (called off while it stood: it doesn't stand on as if it still hurt)
      q.s += dt;
      if (!q.landed || !q.cues.some((c) => q.s < c.t + cueLife(c))) zones.delete(id); // (called off before it landed, or all over)
    }
    const until = performance.now() + PAINT_MS;
    while (wanted.length && performance.now() < until) { const [s, i] = wanted.shift(); paintOne(s, i); }
  }
  function cuesHere(q, z) {
    if (q.cues && q.x === z.x && q.y === z.y) return q.cues;
    q.x = z.x; q.y = z.y;
    return thinFor(cuesFor(z), q.spots);
  }

  /** What stirs in the ground of an attack that warns (under its bright rim), and what the last ones left. */
  function ground(view) {
    ctx.save();
    for (const q of zones.values()) for (const c of q.cues || []) {
      if (c.piece !== "scar") continue;
      const age = q.s - c.t;
      if (age < 0 || age >= cueLife(c) || !seen(view, c.x, c.y, c.R)) continue;
      if (lighter > 1 && Math.floor(c.x + c.y) % 2) continue;
      ctx.globalAlpha = (0.85 - (c.hold ? 0 : 0.45 * clearing)) * Math.min(1, (cueLife(c) - age) / 0.5);
      const i = calm() ? 1 : frameOf(c, age);
      if (!putOwn(q.z.move, c, i, age, c.x, c.y, c.flip)) put(q.el, "scar", c.R, c.v, i, c.x, c.y, c.flip);
    }
    ctx.restore();
  }
  function hints(z, view) {
    const q = zones.get(z.id);
    if (!q || q.landed || lighter > 1 || z.kind === "chain") return;
    const still = calm(), list = z.kind === "circle" ? q.hints.map((h, i) => (i || q.hints.length > 1 ? h : { ...h, x: z.x, y: z.y })) : q.hints;
    ctx.save();
    ctx.globalAlpha = 0.35 + 0.55 * z.warnT;
    list.forEach((h, i) => { if (seen(view, h.x, h.y, 10) && !putOwn(z.move, { piece: "hint" }, 0, still ? 0 : z.t + i * 0.2, h.x, h.y, false)) put(q.el, "hint", 10, h.v, still ? 1 : Math.floor(z.t / 0.13 + i * 2) % 6, h.x, h.y, false); });
    ctx.restore();
  }

  /** The attack itself, over the creatures. While another attack warns, what is already spent is
   * drawn faint and never hides it. */
  function over(view) {
    const still = calm(), list = [];
    for (const q of zones.values()) for (const c of q.cues || []) {
      if (c.piece === "scar") continue;
      const age = q.s - c.t, life = cueLife(c);
      if (age < 0 || age >= life) continue;
      if (still && (c.go || q.s < 0)) continue;
      if (lighter && c.piece === "sprout" && !c.hold && Math.abs(Math.floor(c.x) * 7 + Math.floor(c.y) * 3) % (lighter + 1)) continue;
      const p = c.go ? c.go(age / life, q.z) : c;
      if (seen(view, p.x, p.y, c.R)) list.push({ q, c, age, life, x: p.x, y: p.y });
    }
    list.sort((a, b) => a.y - b.y); // (nearer ones in front)
    ctx.save();
    for (const { q, c, age, life, x, y } of list) {
      const p = PIECES[c.piece];
      ctx.globalAlpha = still ? 0.75 * Math.min(1, (life - age) / (life * 0.6)) : !c.hold && c.piece !== "fall" && age > 0.3 ? 1 - 0.5 * clearing : 1;
      const i = still ? Math.floor(p.frames * 0.36) : frameOf(c, age);
      if (!putOwn(q.z.move, c, i, still ? 0 : age, x, y, c.flip)) put(q.el, c.piece, c.R, c.v, i, x, y, c.flip);
    }
    ctx.restore();
  }

  /** The boss's body as its attack lands: raidfx.js bossPose for the latest of its own attacks, or null. */
  function pose(boss) {
    let best = null;
    for (const [id, q] of zones) { const a = ACTS[q.z.move]; if (!a || !a[1] || q.z.echo || q.z.waiting || (q.z.step || 1) > 1 || (q.z.n > 1 && gestureOf(q.z) === "stomp")) continue; if (!best || id > best.id) best = { id, q }; }
    if (!best) return null;
    const { z, s } = best.q;
    return bossPose(boss.id, z.move, s, z.warn, Math.max(-1, Math.min(1, (z.x - boss.x + (z.dx || 0) * 60) / 60)), calm());
  }
  /** How strongly the ground an attack has just hit is still lit: a short glow, and a steady one while it stays. */
  const glow = (z) => { const s = z.t - z.warn, stay = z.stay || 0; return s < stay ? 0.32 : Math.max(0, 0.34 * (1 - (s - stay) / 0.22)); };
  /** Every picture this boss may need, asked for before its first attack. */
  function warm(moves, el) { for (const id of moves) if (ACTS[id]) for (const piece of ["sprout", "burst"]) for (const R of piece === "sprout" ? [16, 24] : [16, 22]) for (let v = 0; v < VARIANTS; v++) soon(el, piece, R, v); }
  return { update, ground, hints, over, pose, glow, warm, get lighter() { return lighter; }, set lighter(k) { lighter = k; }, get busy() { return zones.size > 0; } };
}
