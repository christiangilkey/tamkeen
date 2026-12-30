// The Mumbler in his drawn pictures (prototypes adv_boss_ideas, his fight, advboss-mumbler.js, and adv_boss_art, these
// pictures; the long head, approved by the owner 2026-12-27). It takes the place of the `hears` row of advboss-dress3.js;
// till a picture is in, or with adv_boss_art off, that row draws him as before.
//
// He has no eyes, only ears, so what he HEARS has to be seen (no colour or sound needed for it):
//   a noise        rings open where it was made, and little arcs run from there to his ears: loud ones big and yellow
//   where he goes  the rings on the floor at the last sound he heard, and round them how far off you are unheard
//   his ears       go up as he hears something new; at half his health two more open, and he hears steps too
//   the chains     bright: ready to be rattled; dark: not yet. Later on a ring on the floor shows how near him one hurts
import { lowPose } from "./advstun.js";
import { calm as wantsCalm } from "./daylight-ui.js";
import { outlineOf } from "./advfloorlight.js";
import { artPlayer, BOSS_ART, GREY_LIGHTER, hides, HIT_GAP, lightAt, litOf, SCENES, sceneFrame } from "./bossart.js";

const R = Math.round, clamp = (v) => Math.max(0, Math.min(1, v)), DIR = BOSS_ART.mumbler.dir, TURN = Math.PI * 2;
const INK = "#2e222f", PALE = "#c7dcd0", GREY = "#9babb2", IRON = "#7f708a", GOLD = "#f9c22b", VIOLET = "#a884f3", PINK = "#eaaded";
export const CELL = { w: 212, h: 181, at: [116, 177], tall: 116 }, REARED = 172, THIN = 0.7;
export const REST_S = 0.9, ACHE_S = 0.7, OPEN_S = 0.9, HEARD_S = 0.75, TURN_S = 0.12, LEAP_S = 0.16; // (s: after a landing till he is himself again; a chain in his ears; more ears; his head up at a sound; turning; how long his rush carries him in the drawing)
/** How loud a sound is: 2 a blow, a chain, a gate, or you found; 1 a splash; 0 a step. */
export const loudness = (what) => (what === "step" ? 0 : what === "splash" ? 1 : 2);
/** Which picture he wears: {strip, i}. `u`: how much of the warning is over (null: no attack); `since`: s since an attack of
 * his (`move`) landed; `turned`: s since he turned; `ms`: the screen's clock, for his loops. */
export function mumblerPose({ show: s, u = null, move = null, since = null, turned = null, moving = false }, ms, calm = false) {
  const T = s.now || 0, two = s.hears === "ears", at = (strip, i) => ({ strip, i: Math.max(0, Math.floor(i)) }), loop = (n, each, still = 0) => (calm ? still : Math.floor(ms / each) % n);
  if (s.ache && T - s.ache.at < ACHE_S) return at("ache", Math.min(7, ((T - s.ache.at) / ACHE_S) * 8));
  if (s.openAt != null && T - s.openAt < OPEN_S) return at("open", Math.min(6, ((T - s.openAt) / OPEN_S) * 7));
  if (u != null && u < 1) {
    if (move === "mumbler_slam") return two ? at("slam2", Math.min(4, u * 5)) : at("warn", Math.min(6, u * 7));
    if (move === "mumbler_rush") return two ? at("rush2", Math.min(3, u * 4)) : at("attack_rush", Math.min(2, u * 3));
    return at(two ? "murmur2" : "attack_murmur", loop(8, 100, 3));
  }
  if (since != null && since < REST_S && move) {
    const k = since / REST_S;
    if (move === "mumbler_slam") return two ? at("slam2", Math.min(11, 5 + k * 7)) : at("attack_slam", Math.min(9, 1 + k * 9));
    if (move === "mumbler_rush") return two ? at("rush2", Math.min(7, 4 + k * 4)) : at("attack_rush", Math.min(7, 3 + k * 5));
    return at(two ? "murmur2" : "attack_murmur", loop(8, 100, 3));
  }
  if (turned != null && turned < TURN_S && !two && !calm) return at("turn", 0);
  const e = s.ear, h = e ? T - e.at : 9;
  if (e && loudness(e.what) && h < HEARD_S && !(two && moving)) return two ? at("tilt2", Math.min(6, (h / HEARD_S) * 7)) : at("listen", Math.min(5, (h / HEARD_S) * 6));
  if (moving) return at(two ? "move2" : "move", loop(8, 100));
  return two ? at("idle2", loop(8, 110)) : at("idle", loop(4, 200));
}
const aching = (s) => !!s.ache && (s.now || 0) - s.ache.at < ACHE_S;
/** Where his ears are, from his place, the way he faces. */
export const earsAt = (face) => [face > 0 ? 14 : -14, -90];

/** Whether he stands in front of the player, or of ground behind him where an attack is about to land (`v`: the picture). */
export const covers = (f, v) => hides(f, 120, 96, v.me, (v.zones || []).filter((z) => (z.kind === "circle" && z.y < f.y - 14) || (z.kind === "line" && z.dy < -0.35)));

/** `base`: today's `hears` row, for while a picture is missing. */
export function mumblerDress({ ctx, want, base }) {
  const ART = artPlayer({ ctx, want }), live = new Map(), file = (n) => `${DIR}${n}.png`;
  let asked = false;
  const askAll = () => { if (!asked) { asked = true; for (const n of BOSS_ART.mumbler.files) want(file(n)); } };
  const memo = (f) => { let m = live.get(f.id); if (!m) { live.set(f.id, (m = { move: null, landed: null, hitAt: -1e9, hurt: false, face: f.face, turnAt: -1e9, x: f.x, y: f.y, leap: null, heard: -1, sounds: [], stepAt: -1e9 })); if (live.size > 8) live.delete(live.keys().next().value); } return m; };
  function doing(f, now) {
    const m = memo(f), a = f.act, u = a ? a.t / Math.max(0.01, a.warnEnd) : null;
    if (a && u < 1) { m.move = a.move; m.landed = null; } else if (m.move && m.landed == null) m.landed = now;
    if (f.hurt && !m.hurt && !wantsCalm() && now - m.hitAt >= HIT_GAP) m.hitAt = now;
    m.hurt = f.hurt;
    if (f.face !== m.face && !aching(f.show)) { m.face = f.face; m.turnAt = now; } // (thrown back by a chain he keeps the way he stood)
    const since = m.landed == null ? null : (now - m.landed) / 1000, far = Math.hypot(f.x - m.x, f.y - m.y);
    if (far > 20) m.leap = !wantsCalm() && m.move === "mumbler_rush" && since != null && since < 0.5 ? { x: m.x - f.x, y: m.y - f.y, at: now } : null; // (his rush sets him down at its end all at once: he is drawn going there)
    m.x = f.x; m.y = f.y;
    const k = m.leap ? 1 - clamp((now - m.leap.at) / (LEAP_S * 1000)) : 0;
    return { u: a && u < 1 ? u : null, move: m.move, since, turned: (now - m.turnAt) / 1000, lit: lightAt(now - m.hitAt), dx: k ? R(m.leap.x * k) : 0, dy: k ? R(m.leap.y * k) : 0 };
  }
  const own = (strip, i, f, more = {}) => { const img = want(file(strip)); return img ? { own: true, name: "mumbler", strip, img, i, row: 0, lit: false, flip: f.face > 0, mid: 0, dx: 0, dy: 0, size: CELL.h, ...more } : null; };
  const scene = (f) => sceneFrame(SCENES.mumbler, { came: f.show.came, now: f.show.now || 0, leaveT: f.leaving ? f.leaveT || 0 : null }, wantsCalm());
  function cell(fr, x, y) {
    const cols = R(fr.img.width / CELL.w), [ax, ay] = CELL.at;
    ctx.save(); ctx.translate(x, y); if (fr.flip) ctx.scale(-1, 1);
    ctx.save(); ctx.globalAlpha *= 0.45; ctx.drawImage(outlineOf(fr.img, cols), fr.i * (CELL.w + 2), 0, CELL.w + 2, CELL.h + 2, -ax - 1, -ay - 1, CELL.w + 2, CELL.h + 2); ctx.restore(); // (his thin dark legs, on the dark floor)
    ctx.drawImage(fr.lit ? litOf(fr.img, GREY_LIGHTER) : fr.img, fr.i * CELL.w, 0, CELL.w, CELL.h, -ax, -ay, CELL.w, CELL.h);
    ctx.restore();
  }
  /** A ring in true pixels, flat on the floor; from angle `a0` over `span`. `gap`: every so many dots one is left out. */
  function ring(x, y, r, col, size = 1, { a0 = 0, span = TURN, flat = 0.8, gap = 0 } = {}) {
    const n = Math.max(8, Math.ceil((r * span) / Math.max(1, size * 0.8))); ctx.fillStyle = col;
    for (let q = 0; q < n; q++) { if (gap && q % gap >= gap / 2) continue; const a = a0 + (q / n) * span; ctx.fillRect(R(x + Math.cos(a) * r - size / 2), R(y + Math.sin(a) * r * flat - size / 2), size, size); }
  }
  const see = (a, draw) => { if (a > 0.02) { ctx.save(); ctx.globalAlpha *= Math.min(1, a); draw(); ctx.restore(); } };
  /** A new sound, kept for as long as it is drawn. A step only now and then: he hears every one. */
  function hear(f, m, now) {
    const e = f.show.ear; if (!e || e.at === m.heard) return;
    m.heard = e.at; const big = loudness(e.what);
    if (!big) { if (f.show.hears !== "ears" || now - m.stepAt < 600) return; m.stepAt = now; }
    m.sounds.push({ x: e.x, y: e.y, big, at: now }); if (m.sounds.length > 6) m.sounds.shift();
  }
  const COL = [GREY, PALE, GOLD];
  function noise(q, now) {
    const calm = wantsCalm(), s = (now - q.at) / 700, k = calm ? 0.5 : s, col = COL[q.big], r = 6 + k * [14, 26, 42][q.big];
    see(calm ? 0.8 : 1.3 * (1 - s), () => { if (q.big) ring(q.x, q.y, r, INK, q.big + 2); ring(q.x, q.y, r, col, Math.max(1, q.big)); });
  }
  /** And on through the air to his ears. */
  function arcs(q, now, hx, hy) {
    const calm = wantsCalm(), s = (now - q.at) / 700, col = COL[q.big]; if (!q.big || (!calm && s > 0.8)) return;
    const dx = hx - q.x, dy = hy - (q.y - 6), g = Math.atan2(dy, dx);
    for (let w = 0; w < 3; w++) { const at = calm ? 0.25 + w * 0.25 : s / 0.7 - w * 0.13; if (at <= 0.04 || at >= 1) continue; const rr = 9 - w * 2; for (const [c, z] of [[INK, 4], [col, 2]]) ring(q.x + dx * at - Math.cos(g) * rr, q.y - 6 + dy * at - Math.sin(g) * rr, rr, c, z, { a0: g - 0.9, span: 1.8, flat: 1 }); }
  }
  function chain(c, T) {
    const img = want(file("chain")), since = T - c.at, x = R(c.x), y = R(c.y);
    if (!img) return false;
    ctx.fillStyle = "rgba(20, 10, 38, .4)"; ctx.beginPath(); ctx.ellipse(x, y, 8, 3, 0, 0, TURN); ctx.fill();
    if (c.state === "hangs") {
      const sw = since < 4 && !wantsCalm() ? Math.exp(-since * 0.8) * Math.sin(since * 6.5) : 0;
      ctx.drawImage(img, (2 + Math.max(-2, Math.min(2, R(sw * 2.4)))) * 60, c.ready ? 0 : 118, 60, 118, x - 30, y - 124, 60, 118); return true;
    }
    const k = c.state === "falls" ? clamp(since / 0.4) : 1, heap = want(file("chain_heap")), h = R(110 * (1 - k));
    if (k < 1) ctx.drawImage(img, 120, 118 + 118 - h, 60, h, x - 30, y - 4 - h, 60, h); else if (heap) ctx.drawImage(heap, x - 20, y - 20);
    return true;
  }

  return {
    ...base,
    early: askAll,
    stays: null, keeps: false,
    frame(f, now) {
      askAll();
      const k = scene(f), old = () => (base.frame ? base.frame(f, now) : null);
      if (k != null) { const m = memo(f); if (!f.leaving) m.face = f.face; m.x = f.x; m.y = f.y; return own(f.leaving && f.show.hears === "ears" ? "rest" : "rise", k, f, { flip: m.face > 0 }) || old(); }
      const d = doing(f, now), p = lowPose("mumbler", f.fin, now, wantsCalm()) || mumblerPose({ show: f.show, ...d, moving: f.moving }, now, wantsCalm());
      return own(p.strip, p.i, f, { lit: d.lit, flip: memo(f).face > 0, dx: d.dx, dy: d.dy, mid: d.dx }) || old();
    },
    picture(f, now, fr, x, y) {
      if (!fr.own) return base.picture(f, now, fr, x, y);
      ctx.fillStyle = "rgba(20, 10, 38, .45)"; ctx.beginPath(); ctx.ellipse(x + fr.dx, y + fr.dy - 1, 44, 7, 0, 0, TURN); ctx.fill();
      const m = memo(f), thin = m.over ? THIN : 1, dt = now - (m.tallAt ?? now);
      m.see = m.see == null || wantsCalm() ? thin : m.see + Math.max(-dt / 500, Math.min(dt / 500, thin - m.see));
      see(m.see, () => cell(fr, x + fr.dx, y + fr.dy)); // (a little see-through while he hides something that matters, not all at once)
      const up = fr.strip === "slam2" && fr.i > 0 && fr.i < 6 ? REARED : CELL.tall; // (his health is shown over his head, also as he rears up)
      m.tall = m.tall == null || wantsCalm() ? up : m.tall + (up - m.tall) * clamp((now - m.tallAt) / 90); m.tallAt = now;
      return R(m.tall);
    },
    wet: () => !!want(file("idle")),
    things(f) { return f.leaving ? [] : f.show.chains.map((c) => ({ kind: "hear_chain", x: c.x, y: c.y, c, now: f.show.now || 0, draw: chain })); },
    ground(f, now, v) {
      askAll(); memo(f).over = !f.leaving && covers(f, v);
      if (!want(file("idle"))) { base.ground(f, now, v); return; }
      if (f.leaving) return;
      const s = f.show, T = s.now || 0, calm = wantsCalm();
      const c = s.hears === "ears" ? s.chains.filter((q) => q.ready).sort((p, q) => Math.hypot(p.x - v.me.x, p.y - v.me.y) - Math.hypot(q.x - v.me.x, q.y - v.me.y))[0] : null; if (c) { const on = Math.hypot(c.x - f.x, c.y - f.y) <= s.near; see(on ? 1 : 0.55, () => { if (on) ring(c.x, c.y, s.near, INK, 4); ring(c.x, c.y, s.near, on ? GOLD : PALE, on ? 2 : 1, on ? {} : { gap: 10 }); }); } // (the one nearest you: how near those ears must be for it to hurt, whole and gold when they are)
      const m = memo(f); hear(f, m, now); m.sounds = m.sounds.filter((q) => now - q.at < 700); for (const q of m.sounds) noise(q, now); // (on the floor, so a warning lies over them)
      const e = s.ear; if (!e) return;
      see(0.12, () => { ctx.fillStyle = PALE; ctx.beginPath(); ctx.ellipse(R(e.x), R(e.y), s.off, s.off * 0.8, 0, 0, TURN); ctx.fill(); });
      see(0.8, () => { ring(e.x, e.y, s.off, INK, 3); ring(e.x, e.y, s.off, PALE, 1); }); // (inside it he hears you)
      for (let q = 0; q < 2; q++) { const k = calm ? 0.35 + q * 0.35 : (now / 1700 + q / 2) % 1; see(0.9 * (1 - k), () => ring(e.x, e.y, 6 + k * (s.off - 10), PALE, 1)); }
    },
    over(f, now, v) {
      if (!want(file("idle"))) { base.over(f, now, v); return; }
      const s = f.show, T = s.now || 0, calm = wantsCalm(), m = memo(f), face = m.face > 0 ? 1 : -1, [ex, ey] = earsAt(face), hx = f.x + ex, hy = f.y + ey;
      for (const z of (v.zones || []).filter((q) => q.foe === f.id && q.landed)) {
        const t = z.t - z.warn;
        if (z.move === "mumbler_slam") ART.landed(z, calm);
        else if (z.move === "mumbler_rush" && t < 0.5) { // dust along the way he went
          const nx = -z.dy, ny = z.dx, k = calm ? 0.5 : t / 0.5;
          for (let d = 6, q = 0; d < z.len; d += 9, q++) { const side = ((q * 7) % 5) - 2, w = 4 + (q * 5) % 5, sz = R(w * (1 - k)); if (sz < 1) continue; const x = z.x + z.dx * d + nx * side * 5 * (0.5 + k), y = z.y + 4 + z.dy * d + ny * side * 5 * (0.5 + k); ctx.fillStyle = INK; ctx.fillRect(R(x - sz / 2) - 1, R(y - sz / 2) - 1, sz + 2, sz + 2); ctx.fillStyle = q % 3 ? GREY : PALE; ctx.fillRect(R(x - sz / 2), R(y - sz / 2), sz, sz); }
        } // (the murmur itself, rolling out: the shared ring, livebattle-ui.js)
      }
      if (v.adv && v.adv.shine) v.adv.shine.push({ x: f.x + face * 6, y: f.y - 50, r: 92, k: 0.55 }, ...(s.ear ? [{ x: s.ear.x, y: s.ear.y, r: s.off + 8, k: 0.4 }] : [])); // (in the dark he, and the place he listens to, are always seen)
      for (const q of m.sounds) arcs(q, now, hx, hy);
      const n = s.streak || 0; // blows he never heard, one after another
      for (let q = 0; q < 4; q++) { const px = R(f.x) - 15 + q * 10, py = R(f.y) + 11; ctx.fillStyle = INK; ctx.fillRect(px - 4, py - 4, 8, 8); ctx.fillStyle = q < n ? GOLD : IRON; if (q < n) ctx.fillRect(px - 3, py - 3, 6, 6); else ctx.fillRect(px - 2, py - 1, 4, 2); }
      if (s.last && s.last.ok && T - s.last.at < 0.5) { const t = calm ? 0.5 : (T - s.last.at) / 0.5; for (let q = 0; q < 8; q++) { const a = q * 0.785 + 0.4, d = 16 + 22 * t; ctx.fillStyle = INK; ctx.fillRect(R(f.x + Math.cos(a) * d) - 2, R(f.y - 48 + Math.sin(a) * d) - 2, 5, 5); ctx.fillStyle = q % 2 ? PALE : GOLD; ctx.fillRect(R(f.x + Math.cos(a) * d) - 1, R(f.y - 48 + Math.sin(a) * d) - 1, 3, 3); } }
      if (s.ache) { const t = clamp((T - s.ache.at) / ACHE_S), k = calm ? 0.5 : t; for (let q = 0; q < 6; q++) for (const [c, z] of [[INK, 5], [GOLD, 3]]) { const a = q * 1.05 + 0.3; ctx.fillStyle = c; for (let d = 14 + 20 * k; d < 26 + 24 * k; d += 2) { ctx.fillRect(R(hx + Math.cos(a) * d - z / 2), R(hy + 14 + Math.sin(a) * d * 0.8 - z / 2), z, z); } } }
      if (s.splash && T - s.splash.at < 0.4) for (let q = 0; q < 6; q++) { const t = (T - s.splash.at) / 0.4, a = q * 1.05; ctx.fillStyle = "#8fd3ff"; ctx.fillRect(R(s.splash.x + Math.cos(a) * 12 * t), R(s.splash.y - 10 * Math.sin(Math.PI * t)), 2, 2); }
    },
  };
}
