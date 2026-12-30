// The Marid in his drawn pictures (prototypes adv_boss_ideas, his fight, advboss-marid.js, and adv_boss_art, these
// pictures; approved by the owner 2026-12-27). It takes the place of the `storm` row of advboss-dress2.js, which still
// draws the rods; till a picture is in, or with adv_boss_art off, that row draws him as before.
//
// He comes out of the hole at the end of his lamp's spout. The middle of the lamp's foot is his place on the ground
// (CELL.at). Every strip faces left; facing right the whole picture is mirrored, lamp and smoke too (the owner: his smoke
// must be seen to come out of the spout). With nothing else to do he swings round over the lamp first (TURN_S). A row for
// each state of wear. Worn down: his smoke is thinner and darker, the lamp rattles.
import { STUN, lowPose } from "./advstun.js";
import { calm as wantsCalm } from "./daylight-ui.js";
import { outlineOf } from "./advfloorlight.js";
import { artPlayer, BOSS_ART, HIT_GAP, lightAt, litOf, SCENES, sceneFrame } from "./bossart.js";

const R = Math.round, clamp = (v) => Math.max(0, Math.min(1, v)), DIR = BOSS_ART.marid.dir, FREE = new Set(BOSS_ART.marid_free.files), GRAB = BOSS_ART.marid_grab.dir;
export const CELL = { w: 142, h: 127, at: [48, 124], tall: 118, head: 30 }; // (head: how far behind his place his head is)
export const TURN_S = 0.24; // (three pictures)
export const REST_S = 0.7, JOLT_S = 0.45, PULL_S = 1.3, HURLED = 0.84; // (s after a landing till he is himself again; his own bolt in him; the rods torn out; the share of the warning at which the rod leaves his hand)
/** His fists in a picture, facing left: with a rod in them (attack_rod's first four; tear_rods), with sparks at them. */
const FIST = [[50, 11], [57, 10], [60, 10], [60, 10]], FISTS = [[43, 12], [49, 11], [103, 11], [109, 12]], TIPS = { marid_bolt: [[119, 46]], marid_call: [[8, 11], [120, 13]] };
/** A point of a picture facing left, as an offset from his place, the way he faces now. */
export const handAt = ([x, y], face) => [face > 0 ? 36 - x : x - 36, y - 124];
/** Stunned (limp below): how much lower he hangs, and the rows and columns of his smoke between his sash and the spout's loop. */
const LIMP = 15, SMOKE = { rows: [64, 88], cols: [46, 116] };
/** How worn: 0 whole, 1 under half his health, 2 under a quarter. */
export const wearOf = (f) => (f.hp <= f.max * 0.25 ? 2 : f.hp <= f.max * 0.5 ? 1 : 0);
/** Which picture he wears: {strip, i}. `u`: how much of the warning is over (null: no attack); `since`: s since an attack of
 * his (`move`) landed; `ms`: the screen's clock, for his loops. */
export function maridPose({ show: s, u = null, move = null, since = null, moving = false }, ms, calm = false) {
  const T = s.now || 0, at = (strip, i) => ({ strip, i: Math.max(0, Math.floor(i)) });
  if (s.pull) { const k = clamp((T - s.pull.at) / PULL_S); return at("tear_rods", k < 0.15 ? 0 : k < 0.3 ? 1 : k < 0.78 ? 2 + (calm ? 0 : Math.floor(((k - 0.3) / 0.48) * 4) % 4) : k < 0.9 ? 6 : 7); }
  if (s.storm === "jolt" && s.back) return at("hurt", Math.min(4, ((T - s.back.at) / JOLT_S) * 5));
  if (u != null && u < 1) {
    if (move === "marid_bolt") return u < 0.86 ? at("warn", Math.min(6, u * 8)) : at("attack_bolt", 1);
    if (move === "marid_call") return at("attack_call", u < 0.8 ? Math.min(2, u * 3.5) : 3);
    if (move === "marid_throw") return at("attack_rod", u < HURLED ? Math.min(3, u * 5) : 4);
  }
  if (since != null && since < REST_S) {
    const k = since / REST_S;
    if (move === "marid_bolt") return at("attack_bolt", Math.min(6, 2 + k * 5));
    if (move === "marid_call") return at("attack_call", Math.min(7, 4 + k * 4));
    if (move === "marid_throw") return at("attack_rod", Math.min(6, 4 + k * 3));
  }
  return at(moving ? "move" : "idle", calm ? 0 : Math.floor(ms / 130) % 8);
}

/** `base`: today's `storm` row (its rods, and him while a picture is missing); `flying`: a rod in the air. */
export function maridDress({ ctx, want, base, flying, jag }) {
  const ART = artPlayer({ ctx, want }), live = new Map(), file = (n) => `${inside && FREE.has(n) ? BOSS_ART.marid_free.dir : DIR}${n}.png`;
  let asked = null, inside = false; // (inside his own lamp he has none: adv_boss_places)
  const askAll = () => { if (asked !== inside) { asked = inside; for (const n of BOSS_ART.marid.files) if (!(inside && n === "rise")) want(file(n)); if (inside) for (const n of ["smoke", "puff"]) want(`${GRAB}${n}.png`); } }; // (all at once as he comes, so no attack's first picture is late)
  const memo = (f) => { let m = live.get(f.id); if (!m) { live.set(f.id, (m = { move: null, landed: null, hitAt: -1e9, hurt: false, face: f.face, turnAt: -1e9 })); if (live.size > 8) live.delete(live.keys().next().value); } return m; };
  /** What he is doing, kept over the moment his attack is over: {u, move, since}. */
  function doing(f, now) {
    const m = memo(f), a = f.act, u = a ? a.t / Math.max(0.01, a.warnEnd) : null;
    if (a && u < 1) { m.move = a.move; m.landed = null; } else if (m.move && m.landed == null) m.landed = now;
    if (f.hurt && !m.hurt && !wantsCalm() && now - m.hitAt >= HIT_GAP) m.hitAt = now;
    m.hurt = f.hurt;
    return { u: a && u < 1 ? u : null, move: m.move, since: m.landed == null ? null : (now - m.landed) / 1000, lit: lightAt(now - m.hitAt) };
  }
  const own = (strip, i, row, face, lit = false, out = 1) => { const img = want(file(strip)); return img ? { own: true, name: "marid", img, i, row, lit, flip: face > 0, mid: inside ? 0 : (face > 0 ? -1 : 1) * R(CELL.head * out), size: CELL.h } : null; };
  /** Which way he is drawn now, and how far round he is (0, 1, 2: the pictures of the swing; null: not swinging). Never while he warns, strikes or is struck: then he faces where he must at once. */
  function facing(f, now, free) {
    const m = memo(f), k = Math.floor(((now - m.turnAt) / (TURN_S * 1000)) * 3);
    if (free && k >= 0 && k < 3) return { face: k < 2 ? -m.face : m.face, k };
    if (f.face !== m.face) { m.face = f.face; m.turnAt = free && !wantsCalm() ? now : -1e9; if (m.turnAt === now) return { face: -m.face, k: 0 }; } else if (!free) m.turnAt = -1e9;
    return { face: m.face, k: null };
  }
  /** Without his lamp he stands over his own spot, not beside it: how far over his pictures are drawn. */
  const stands = (right) => (inside ? (right ? 1 : -1) * CELL.head : 0);
  const scene = (f) => (inside ? null : sceneFrame(SCENES.marid, { came: f.show.came, now: f.show.now || 0, leaveT: f.leaving ? f.leaveT || 0 : null }, wantsCalm()));
  /** Beaten in there he has no lamp to go back into: he turns to smoke where he is (`t` 0 to 1). */
  function dissolves(f, fr, x, y, t) {
    if (t < 0.5) cell(fr, x, y, 0);
    const img = want(`${GRAB}smoke.png`), k = Math.min(4, Math.floor(t * 8)), way = fr.flip ? -1 : 1; if (!img || t > 0.95) return;
    ctx.save(); if (t > 0.6) ctx.globalAlpha *= Math.max(0, 1 - (t - 0.6) / 0.35);
    for (const [dx, dy] of [[24, 22], [34, 52], [14, 58], [26, 88]]) ctx.drawImage(img, k * 64, 0, 64, 64, x + stands(fr.flip) + way * dx - 32, y - dy - 32 - R(t * 14), 64, 64);
    ctx.restore();
  }
  /** Stunned: he hangs low over his lamp, by whole rows: his body `by` px lower, his smoke squeezed under it (its columns only:
   * his hands hang beside it), what comes out of the spout as it is. `pad`: 1 for the outline's cells. */
  function limp(img, sx, sy, w, by, pad) {
    const [A, B] = SMOKE.rows, [L, G] = SMOKE.cols, n = B - A, [ax, ay] = CELL.at, X = -ax - pad, Y = -ay - pad, put = (x0, w0, y0, h0, to, h1 = h0) => ctx.drawImage(img, sx + x0, sy + y0, w0, h0, X + x0, Y + to, w0, h1);
    put(0, w, B + pad, CELL.h - B + pad, B + pad);
    ctx.save(); ctx.globalAlpha *= 0.75; for (let r = 0; r < n - by; r++) put(L, G - L, A + pad + Math.floor((r * n) / (n - by)), 1, A + pad + by + r); ctx.restore();
    put(0, w, 0, A + pad, by); put(0, L, A + pad, n - by, A + pad + by); put(G, w - G, A + pad, n - by, A + pad + by);
  }
  function cell(fr, x, y, rim) {
    const cols = R(fr.img.width / CELL.w), src = fr.lit ? litOf(fr.img) : fr.img, [ax, ay] = CELL.at;
    ctx.save(); ctx.translate(x + stands(fr.flip), y); if (fr.flip) ctx.scale(-1, 1);
    if (rim > 0) { ctx.save(); ctx.globalAlpha *= rim; if (fr.limp) limp(outlineOf(fr.img, cols), fr.i * (CELL.w + 2), fr.row * CELL.h, CELL.w + 2, fr.limp, 1); else ctx.drawImage(outlineOf(fr.img, cols), fr.i * (CELL.w + 2), fr.row * CELL.h, CELL.w + 2, CELL.h + 2, -ax - 1, -ay - 1, CELL.w + 2, CELL.h + 2); ctx.restore(); }
    if (fr.limp) limp(src, fr.i * CELL.w, fr.row * CELL.h, CELL.w, fr.limp, 0); else ctx.drawImage(src, fr.i * CELL.w, fr.row * CELL.h, CELL.w, CELL.h, -ax, -ay, CELL.w, CELL.h);
    ctx.restore();
  }
  const dark = (x, y, rx, ry, a = 0.4) => { ctx.fillStyle = `rgba(20, 10, 38, ${a})`; ctx.beginPath(); ctx.ellipse(R(x), R(y), rx, ry, 0, 0, Math.PI * 2); ctx.fill(); };
  /** The bolt along its way: its three pictures end to end, another one first every tenth of a second. */
  function bolt(x0, y0, x1, y1, now, seed = 0) {
    const img = want(file("bolt")), len = Math.max(8, Math.hypot(x1 - x0, y1 - y0));
    if (!img) { jag(x0, y0, x1, y1, now); return; }
    ctx.save(); ctx.translate(R(x0), R(y0)); ctx.rotate(Math.atan2(y1 - y0, x1 - x0));
    for (let x = 0, k = seed + (wantsCalm() ? 0 : Math.floor(now / 100)); x < len; x += 60, k++) { const w = Math.min(64, Math.ceil(len - x)); ctx.drawImage(img, (k % 3) * 64, 0, w, 32, x, -16, w, 32); }
    ctx.restore();
  }
  const FX = { big: { file: file("burst"), w: 48, h: 48, at: [24, 24], frames: [0, 1, 2, 3], s: 0.7 }, small: { file: file("burst_small"), w: 28, h: 28, at: [14, 14], frames: [0, 1, 2, 3], s: 0.7 }, sky: { file: file("sky_bolt"), w: 48, h: 72, at: [24, 70], frames: [0, 1, 2], s: 0.4 } };
  const play = (A, t, x, y) => { if (t >= 0 && t < A.s) ART.cell(A, A.frames[wantsCalm() ? A.frames.length >> 1 : Math.min(A.frames.length - 1, Math.floor((t / A.s) * A.frames.length))], x, y); };
  /** Little sparks at a hand that is about to throw. */
  function sparks(x, y, now) { const k = wantsCalm() ? 0 : Math.floor(now / 120); for (let q = 0; q < 3; q++) { const a = (q * 5 + k * 3) % 9 - 4, b = (q * 7 + k * 5) % 9 - 4; ctx.fillStyle = "#fbff86"; ctx.fillRect(R(x) + a, R(y) + b, 2, 1); ctx.fillStyle = "#ffffff"; ctx.fillRect(R(x) + a + 1, R(y) + b - 1, 1, 1); } }

  return {
    ...base,
    early: askAll, // (asked for as soon as his area is on the screen: he comes out in one second, too short to wait for them)
    frame(f, now) {
      askAll();
      if (inside && f.leaving) return own("hurt", 2, wearOf(f), memo(f).face);
      const k = scene(f);
      if (k != null) { const m = memo(f); if (!f.leaving) m.face = f.face; m.turnAt = -1e9; return own("rise", k, 0, m.face) || (base.frame && base.frame(f, now)); }
      const d = doing(f, now), low = lowPose("marid", f.fin, now, wantsCalm()), p = low || maridPose({ show: f.show, ...d, moving: f.moving }, now, wantsCalm());
      const t = facing(f, now, p.strip === "idle" || p.strip === "move");
      if (t.k != null) { const fr = own("turn", t.k === 1 ? 1 : 0, wearOf(f), t.face, d.lit, t.k === 1 ? 0 : 0.5); if (fr) return fr; }
      const fr = own(p.strip, p.i, wearOf(f), t.face, d.lit); if (fr && low) fr.limp = R(LIMP * (f.fin.worn != null ? clamp((f.fin.down || 0) / STUN.fall) ** 2 : 1 - clamp(f.fin.up / STUN.shake[0]))) - (!wantsCalm() && f.fin.down > STUN.fall && Math.floor(now / 900) % 2 ? 1 : 0);
      return fr || (base.frame && base.frame(f, now));
    },
    picture(f, now, fr, x, y) {
      if (!fr.own) return base.picture(f, now, fr, x, y);
      const k = scene(f);
      const going = inside && f.leaving ? clamp(1 - (f.leaveT || 0) * 2) : 1; if (inside) dark(x, y, 26, 6, 0.3 * going); else dark(x, y, 30, 6); // (his lamp's own shadow, where it stands)
      if (going > 0 && (k == null || k > 2)) { ctx.fillStyle = `rgba(14, 175, 155, ${0.2 * going})`; ctx.beginPath(); ctx.ellipse(x + fr.mid, y - 1, 40, 10, 0, 0, Math.PI * 2); ctx.fill(); }
      if (inside && f.leaving) dissolves(f, fr, x, y, f.leaveT || 0); else cell(fr, x, y, 0.8);
      return CELL.tall;
    },
    /** The rods, standing. Torn out they are drawn by `over`: they fly to his fists. */
    things(f) { return f.show.pull && want(file("tear_rods")) ? [] : base.things(f); },
    ground(f, now, v) { const p = v.adv && v.adv.place; inside = !!(p && p.crossed && p.boss === "marid"); askAll(); base.ground(f, now, { ...v, zones: [] }); }, // (it only asks for the rods' pictures: his warnings are the ground's own, groundwarn.js)
    wet: () => !!want(file("idle")), // (his own shadow is drawn above, under the lamp)
    over(f, now, v) {
      if (!want(file("idle"))) { base.over(f, now, v); return; }
      const s = f.show, T = s.now || 0, face = f.face > 0 ? 1 : -1, a = f.act, u = a && a.t < a.warnEnd ? a.t / a.warnEnd : null, calm = wantsCalm();
      const hand = (p, way = face) => { const [dx, dy] = handAt(p, way); return [f.x + stands(way > 0) + dx, f.y + dy]; };
      for (const z of (v.zones || []).filter((q) => q.foe === f.id && q.landed)) {
        const t = z.t - z.warn;
        if (z.move === "marid_bolt") {
          const x = z.x + z.dx * z.len, y = z.y + 4 + z.dy * z.len, rod = z.rod != null, [hx, hy] = hand([5, 48], z.dx > 0.05 ? 1 : z.dx < -0.05 ? -1 : face);
          if (t < 0.3) bolt(hx, hy, x, y - (rod ? 30 : 2), now, z.id | 0);
          if (!rod) play(FX.small, t, x, y);
        } else if (z.move === "marid_call") { play(FX.sky, t, z.x, z.y + 4); play(FX.big, t, z.x, z.y + 4); }
        else if (z.move === "marid_throw") ART.landed(z, calm);
      }
      if (s.back) { // back up the line, out of the rod and into him
        const b = s.back, k = clamp((T - b.at) / JOLT_S), x1 = f.x + (inside ? 0 : -face * CELL.head), y1 = f.y - 70, k0 = calm ? 0 : clamp(k * 1.3 - 0.35), k1 = calm ? 1 : clamp(k * 1.3 + 0.25), on = (q) => [b.x0 + (x1 - b.x0) * q, b.y0 + (y1 - b.y0) * q];
        if (k0 < 1) bolt(...on(k0), ...on(k1), now);
        if (k > 0.5) play(FX.small, (k - 0.5) * 1.39, x1, y1);
      }
      if (s.snap) { const k = clamp((T - s.snap.at) / 0.6); for (let q = 0; q < 6; q++) { ctx.save(); ctx.globalAlpha = 1 - k; ctx.translate(R(s.snap.x + (q - 2.5) * 11 * k * 2), R(s.snap.y - 8 - q * 5 - 30 * Math.sin(Math.PI * k))); ctx.fillStyle = "#2e222f"; ctx.fillRect(-2, -5, 5, 10); ctx.fillStyle = "#7f708a"; ctx.fillRect(-1, -4, 3, 8); ctx.restore(); } } // (a rod that caught one breaks, from half his health on)
      if (s.pull) { // out of the ground with them: into his fists, held up high, and gone into his smoke
        const k = clamp((T - s.pull.at) / PULL_S), e = clamp(k / 0.3), ease = e * e * (3 - 2 * e);
        if (k < 0.78) s.pull.rods.forEach((r, q) => { const [hx, hy] = hand(FISTS[q % 4]), y0 = r.y - 24, y1 = hy - 16; flying(r.x + (hx - r.x) * ease, y0 + (y1 - y0) * ease - (calm ? 0 : 26 * Math.sin(Math.PI * e)), calm ? 0 : (1 - ease) * 5, now); });
      }
      if (u != null && a.move === "marid_throw" && !s.pull) {
        const z = (v.zones || []).find((q) => q.foe === f.id && q.move === "marid_throw" && !q.landed);
        if (u < HURLED) { const [hx, hy] = hand(FIST[Math.min(3, Math.floor(u * 5))]); flying(hx, hy - 16, 0, now); sparks(hx, hy - 42, now); }
        else if (z) { const k = (u - HURLED) / (1 - HURLED), [hx, hy] = hand([92, 14]), y1 = z.y - 20; flying(hx + (z.x - hx) * k, hy + (y1 - hy) * k, Math.atan2(z.x - hx, -(y1 - hy)), now); }
      } else if (u != null && TIPS[a.move]) for (const p of TIPS[a.move]) sparks(...hand(p), now);
    },
  };
}
