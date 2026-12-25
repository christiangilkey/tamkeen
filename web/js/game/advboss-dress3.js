// How the Mumbler is drawn while the prototype "adv_boss_ideas" is on (the fight: advboss-mumbler.js).
// It joins advboss-dress.js's table, with its hooks.
// Finished pictures are used where there are any; the rest is painted by code here, and is a STAND-IN for the art chat
// (side-session-notes boss-art-needed.md lists every one).
import { calm as wantsCalm } from "./daylight-ui.js";

const R = Math.round, clamp = (v) => Math.max(0, Math.min(1, v)), TURN = Math.PI * 2;
const INK = "#2e222f", PALE = "#ffffff", STEEL = "#c7dcd0", GREY = "#9babb2", IRON = "#7f708a", CLOTH = "#fdcbb0", PLUM = "#6b3e75", VIOLET = "#a884f3"; // (Resurrect 64)

/** `cut(file, i)`: one frame of a strip; `want(file)`: a picture, or null till it is in; `puff`: a soft round; `half`: a
 * picture with a line round it; `ink`: a word written to fit (advboss-dress.js, advboss-dress2.js). */
export function dressLast({ ctx, want, puff, half }) {
  /** Rings that open out from a point on the ground, broken, dark under pale: a sound. */
  function ripples(x, y, r, now, { slow = 1100, n = 3, col = PALE } = {}) {
    for (let q = 0; q < n; q++) {
      const t = wantsCalm() ? (q + 1) / n : (now / slow + q / n) % 1, a = (1 - t) * 0.9;
      for (const [c, w] of [[INK, 4], [col, 2]]) { ctx.save(); ctx.globalAlpha = a; ctx.strokeStyle = c; ctx.lineWidth = w; ctx.setLineDash([5, 4]); ctx.beginPath(); ctx.ellipse(R(x), R(y), 5 + r * t, (5 + r * t) * 0.7, 0, 0, TURN); ctx.stroke(); ctx.restore(); }
    }
  }
  /** An ear, flat on the floor: what is being listened to. */
  function earMark(x, y) {
    for (const [c, w] of [[INK, 6], [PALE, 2]]) { ctx.strokeStyle = c; ctx.lineWidth = w; ctx.beginPath(); ctx.arc(R(x), R(y) - 2, 8, Math.PI * 0.8, TURN + 0.6); ctx.quadraticCurveTo(R(x) + 4, R(y) + 6, R(x) + 1, R(y) + 9); ctx.quadraticCurveTo(R(x) - 4, R(y) + 11, R(x) - 5, R(y) + 6); ctx.stroke(); ctx.beginPath(); ctx.arc(R(x), R(y) - 1, 3, Math.PI, TURN + 1); ctx.stroke(); }
  }
  /** STAND-IN: a chain hanging out of the dark, a ring at its end. */
  function chain(c, now, T) {
    const x = R(c.x), y = R(c.y), since = T - c.at, swing = c.state === "hangs" && since < 2.2 && !wantsCalm() ? Math.sin(since * 13) * (2.2 - since) * 6 : 0;
    if (c.state !== "hangs") { // on the floor, in a heap
      const k = c.state === "falls" ? clamp(since / 0.4) : 1;
      for (let q = 0; q < 7; q++) { const px = x + (q - 3) * 5, py = y - (1 - k) * (46 - q * 6) + (q % 2) * 2; ctx.fillStyle = INK; ctx.fillRect(px - 3, R(py) - 2, 6, 5); ctx.fillStyle = IRON; ctx.fillRect(px - 2, R(py) - 1, 4, 3); }
      return;
    }
    ctx.fillStyle = "rgba(20, 10, 38, .4)"; ctx.beginPath(); ctx.ellipse(x, y, 9, 4, 0, 0, TURN); ctx.fill();
    for (let q = 0; q < 11; q++) {
      const up = 14 + q * 6, px = x + R(swing * (1 - q / 13)); ctx.globalAlpha = q > 7 ? (11 - q) / 4 : 1;
      ctx.fillStyle = INK; if (q % 2) ctx.fillRect(px - 2, y - up - 7, 5, 8); else ctx.fillRect(px - 3, y - up - 6, 7, 7);
      ctx.fillStyle = c.ready ? STEEL : IRON; if (q % 2) ctx.fillRect(px - 1, y - up - 6, 3, 6); else { ctx.fillRect(px - 2, y - up - 5, 5, 5); ctx.fillStyle = INK; ctx.fillRect(px, y - up - 3, 1, 2); }
    }
    ctx.globalAlpha = 1; const bx = x + R(swing);
    for (const [col, w] of [[INK, 6], [c.ready ? "#f9c22b" : IRON, 3]]) { ctx.strokeStyle = col; ctx.lineWidth = w; ctx.beginPath(); ctx.arc(bx, y - 10, 6, 0, TURN); ctx.stroke(); }
    if (since < 2.2) ripples(x, y - 8, 30, now, { slow: 500 });
  }
  /** STAND-IN: one of its ears, a cupped leaf that leans toward what it hears. */
  function ear(x, y, lean, k) {
    ctx.save(); ctx.translate(R(x), R(y)); ctx.rotate(lean);
    for (const [g, col] of [[2, INK], [0, "#905ea9"], [-4, PLUM]]) { ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(-7 * k - g, 2); ctx.quadraticCurveTo(-13 * k - g, -20 * k, 0, -28 * k - g); ctx.quadraticCurveTo(13 * k + g, -20 * k, 7 * k + g, 2); ctx.closePath(); ctx.fill(); }
    ctx.restore();
  }
  return {
    hears: {
      ground(f, now) {
        const s = f.show, T = s.now || 0;
        if (s.hears === "ears") for (const c of s.chains) if (c.ready) { const on = Math.hypot(c.x - f.x, c.y - f.y) <= s.near; ctx.save(); ctx.strokeStyle = on ? "#f9c22b" : STEEL; ctx.globalAlpha = on ? 1 : 0.5; ctx.lineWidth = on ? 3 : 1; ctx.setLineDash(on ? [] : [4, 6]); ctx.beginPath(); ctx.ellipse(c.x, c.y, s.near, s.near * 0.8, 0, 0, TURN); ctx.stroke(); ctx.restore(); } // (how near those ears must be)
        if (!s.ear || f.leaving) return;
        ctx.save(); ctx.globalAlpha = 0.16; ctx.fillStyle = PALE; ctx.beginPath(); ctx.arc(R(s.ear.x), R(s.ear.y), s.off, 0, TURN); ctx.fill(); ctx.restore(); // (inside it you are heard)
        ripples(s.ear.x, s.ear.y, s.off - 4, now, { slow: T - s.ear.at < 1 ? 600 : 1300 });
        earMark(s.ear.x, s.ear.y);
      },
      things(f) { return f.show.chains.map((c) => ({ kind: "hear_chain", x: c.x, y: c.y, c, now: f.show.now })); },
      keeps: false,
      picture(f, now, fr, x, y) {
        const s = f.show, wide = s.hears === "ears", grow = s.openAt ? clamp((s.now - s.openAt) / 0.7) : 0, k = wide ? 1 + 0.75 * grow : 0.8, bob = wantsCalm() ? 0 : R(Math.sin(now / 420) * 1.5);
        const to = s.ear ? clamp((s.ear.x - f.x) / 120 + 0.5) - 0.5 : 0, ache = s.ache ? Math.sin(now / 40) * 0.3 : 0;
        ear(x - 17, y - 66 + bob, -0.5 + to * 0.9 + ache, k); ear(x + 19, y - 62 + bob, 0.55 + to * 0.9 - ache, k);
        half(fr, x, y + bob, f.face > 0, false, now, STEEL);
        // STAND-IN: a strip of cloth over its eyes (its picture was drawn with them open)
        const d = f.face > 0 ? -1 : 1, bx = x - d * 12, by = y - 45 + bob;
        ctx.save(); ctx.translate(R(bx), R(by)); ctx.rotate(-0.08 * d); ctx.fillStyle = INK; ctx.fillRect(-19, -8, 40, 14); ctx.fillStyle = CLOTH; ctx.fillRect(-18, -7, 38, 12); ctx.fillStyle = "#cd683d"; ctx.fillRect(-18, 2, 38, 1); ctx.fillRect(-8, -7, 1, 12); ctx.fillRect(9, -7, 1, 12); ctx.restore();
        return fr.size + (wide ? 20 : 8);
      },
      over(f, now) {
        const s = f.show, T = s.now || 0, n = s.streak || 0;
        for (let q = 0; q < 4; q++) { const px = R(f.x) - 15 + q * 10, py = R(f.y) + 9; ctx.fillStyle = INK; ctx.fillRect(px - 4, py - 4, 8, 8); ctx.fillStyle = q < n ? "#f9c22b" : IRON; if (q < n) ctx.fillRect(px - 3, py - 3, 6, 6); else ctx.fillRect(px - 2, py - 1, 4, 2); } // (blows it never heard, one after another)
        if (s.last && T - s.last.at < 0.6) { const t = (T - s.last.at) / 0.6; if (s.last.ok) for (let q = 0; q < 8; q++) { const a = q * 0.785, d = 20 + 22 * t; ctx.save(); ctx.globalAlpha = 1 - t; ctx.fillStyle = q % 2 ? PALE : "#f9c22b"; ctx.fillRect(R(f.x + Math.cos(a) * d) - 2, R(f.y - 36 + Math.sin(a) * d) - 2, 4, 4); ctx.restore(); } }
        if (s.ache) for (let q = 0; q < 5; q++) { const t = clamp((T - s.ache.at) / 0.7); ctx.save(); ctx.globalAlpha = 1 - t; ctx.strokeStyle = q % 2 ? PALE : "#f9c22b"; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(s.ache.x, s.ache.y - 14, 12 + q * 12 + 24 * t, Math.atan2(f.y - s.ache.y, f.x - s.ache.x) - 0.7, Math.atan2(f.y - s.ache.y, f.x - s.ache.x) + 0.7); ctx.stroke(); ctx.restore(); }
        if (s.splash && T - s.splash.at < 0.4) for (let q = 0; q < 6; q++) { const t = (T - s.splash.at) / 0.4, a = q * 1.05; ctx.fillStyle = "#8fd3ff"; ctx.fillRect(R(s.splash.x + Math.cos(a) * 12 * t), R(s.splash.y - 10 * Math.sin(Math.PI * t)), 2, 2); }
        if (wantsCalm() || f.leaving) return;
        for (let q = 0; q < 5; q++) { const t = (now / 2200 + q / 5) % 1; puff(f.x + Math.sin(q * 2 + t * 4) * 26, f.y - 30 - t * 46, 2, q % 2 ? VIOLET : GREY, 0.8 * (1 - t)); } // (its murmur)
      },
    },
    thing(t, now) {
      if (t.kind === "hear_chain") { chain(t.c, now, t.now); return true; }
      return false;
    },
  };
}
