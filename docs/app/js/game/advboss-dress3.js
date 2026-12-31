// How the Mumbler and Static are drawn while the prototype "adv_boss_ideas" is on (the fights: advboss-mumbler.js,
// advboss-static.js). The two join advboss-dress.js's table, with its hooks.
// Finished pictures are used where there are any; the rest is painted by code here, and is a STAND-IN for the art chat
// (side-session-notes boss-art-needed.md lists every one).
import { calm as wantsCalm } from "./daylight-ui.js";

const R = Math.round, clamp = (v) => Math.max(0, Math.min(1, v)), TURN = Math.PI * 2;
const INK = "#2e222f", PALE = "#ffffff", STEEL = "#c7dcd0", GREY = "#9babb2", IRON = "#7f708a", CLOTH = "#fdcbb0", PLUM = "#6b3e75", VIOLET = "#a884f3"; // (Resurrect 64)
const SKIN = "#9d4edd"; // (the Mumbler's own picture's)

/** `cut(file, i)`: one frame of a strip; `want(file)`: a picture, or null till it is in; `puff`: a soft round; `half`: a
 * picture with a line round it; `ink`: a word written to fit (advboss-dress.js, advboss-dress2.js). */
export function dressLast({ ctx, want, puff, half, jag }) {
  /** Rings that open out from a point on the ground, broken, dark under pale: a sound. */
  function ripples(x, y, r, now, { slow = 1100, n = 3, col = PALE } = {}) {
    for (let q = 0; q < n; q++) {
      const t = wantsCalm() ? (q + 1) / n : (now / slow + q / n) % 1, a = (1 - t) * 0.9;
      for (const [c, w] of [[INK, 4], [col, 2]]) { ctx.save(); ctx.globalAlpha = a; ctx.strokeStyle = c; ctx.lineWidth = w; ctx.setLineDash([5, 4]); ctx.beginPath(); ctx.ellipse(R(x), R(y), 5 + r * t, (5 + r * t) * 0.7, 0, 0, TURN); ctx.stroke(); ctx.restore(); }
    }
  }
  /** An ear, flat on the floor: what is being listened to. */
  function earMark(x, y, k = 1, col = PALE) {
    ctx.save(); ctx.translate(R(x), R(y)); ctx.scale(k, k);
    for (const [c, w] of [[INK, 6], [col, 2.4]]) { ctx.strokeStyle = c; ctx.lineWidth = w; ctx.beginPath(); ctx.arc(0, -2, 8, Math.PI * 0.8, TURN + 0.6); ctx.quadraticCurveTo(4, 6, 1, 9); ctx.quadraticCurveTo(-4, 11, -5, 6); ctx.stroke(); ctx.beginPath(); ctx.arc(0, -1, 3, Math.PI, TURN + 1); ctx.stroke(); }
    ctx.restore();
  }
  /** STAND-IN: its eyes grown over (its picture was drawn with two eyes open, and with three mouths that looked like more
   * of them). In the picture's own pixels: skin over all five, two shut lids, and one mouth, open. */
  function blind(fr, x, y, flip) {
    const hurt = fr.img === want("boss/mumbler_hurt.png"), dx = hurt ? 4 : 0, dy = fr.sx ? 2 : 0;
    ctx.save(); ctx.translate(R(x), R(y)); if (flip) ctx.scale(-1, 1); ctx.translate(-R(fr.size / 2) + dx, -fr.size + 6 + dy);
    const spot = (cx, cy, rx, ry, col) => { ctx.fillStyle = col; ctx.beginPath(); ctx.ellipse(cx, cy, rx, ry, 0, 0, TURN); ctx.fill(); };
    spot(30.5, 42, 6, 7, SKIN); spot(46, 40, 6, 7, SKIN); if (hurt) { ctx.fillStyle = SKIN; ctx.fillRect(24, 34, 24, 15); }
    spot(62, 44, 8, 5, SKIN); spot(58, 66, 9, 5, SKIN);
    for (const [ex, ey] of [[30, 41], [47, 39]]) { // a shut lid: a fold over it, the line where it closed, three stitches of skin across
      ctx.strokeStyle = VIOLET; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(ex, ey - 3, 7, 0.25, Math.PI - 0.25); ctx.stroke();
      ctx.strokeStyle = INK; ctx.beginPath(); ctx.arc(ex, ey - 1, 7, 0.2, Math.PI - 0.2); ctx.stroke();
      ctx.fillStyle = INK; for (const q of [-4, 0, 4]) ctx.fillRect(ex + q - 1, ey + (q ? 4 : 6), 1, 3);
    }
    ctx.fillStyle = "#0d0e20"; ctx.fillRect(31, 57, 5, 4); ctx.fillStyle = CLOTH; for (const q of [30, 34, 38]) ctx.fillRect(q, 57, 2, 2); // (no glint in the mouth: that is what made it an eye)
    ctx.restore();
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
  // ---------- Static's junk ----------
  const box = (x, y, w, h, col, edge = INK) => { ctx.fillStyle = edge; ctx.fillRect(R(x) - 1, R(y) - 1, R(w) + 2, R(h) + 2); ctx.fillStyle = col; ctx.fillRect(R(x), R(y), R(w), R(h)); };
  /** STAND-IN: one piece of the fort's junk, about its middle. `k`: how whole it is (cracks as it wears down). */
  function piece(id, x, y, turn = 0, size = 1, k = 1) {
    ctx.save(); ctx.translate(R(x), R(y)); if (turn) ctx.rotate(turn); if (size !== 1) ctx.scale(size, size);
    if (id === "door") { box(-11, -25, 22, 50, "#9e4539"); ctx.fillStyle = "#cd683d"; for (const q of [-9, -2, 5]) ctx.fillRect(q, -24, 5, 48); ctx.fillStyle = INK; ctx.fillRect(-11, -16, 22, 5); ctx.fillRect(-11, 11, 22, 5); ctx.fillStyle = GREY; ctx.fillRect(-10, -15, 20, 3); ctx.fillRect(-10, 12, 20, 3); ctx.fillStyle = "#f9c22b"; ctx.fillRect(4, -2, 4, 5); }
    else if (id === "barrel") { const img = want("battle/terrain/prop_barrel.png"); if (img) ctx.drawImage(img, 0, 0, 16, 32, -14, -36, 28, 56); else { box(-12, -17, 24, 34, "#cd683d"); ctx.fillStyle = INK; ctx.fillRect(-12, -9, 24, 3); ctx.fillRect(-12, 7, 24, 3); } }
    else if (id === "shield") { for (const [r, col] of [[19, INK], [17, STEEL], [14, "#ae2334"], [6, INK], [5, "#f9c22b"]]) { ctx.fillStyle = col; ctx.beginPath(); ctx.arc(0, 0, r, 0, TURN); ctx.fill(); } ctx.fillStyle = "#e83b3b"; ctx.fillRect(-9, -9, 5, 5); }
    else { for (const [w, col] of [[4, INK], [0, "#f9c22b"], [-5, "#fbb954"]]) { ctx.strokeStyle = col; ctx.lineWidth = Math.max(2, 9 + w); ctx.beginPath(); ctx.moveTo(-17, 9); ctx.quadraticCurveTo(2, 14, 11, -7); ctx.stroke(); } box(5, -17, 17, 9, "#f9c22b"); ctx.fillStyle = INK; ctx.fillRect(8, -15, 11, 5); }
    if (k < 0.67) { ctx.fillStyle = INK; for (const [dx, dy] of k < 0.34 ? [[-6, -8], [-4, -5], [-5, -2], [-2, 1], [4, 5], [6, 8], [3, 10], [6, -10], [4, -7]] : [[-6, -8], [-4, -5], [-5, -2]]) ctx.fillRect(dx, dy, 3, 3); }
    ctx.restore();
  }
  /** The spark itself: STAND-IN, a small ragged star with the pink eyes of its old picture. */
  function spark(x, y, now, r = 9, scared = false) {
    const calm = wantsCalm(), turn = calm ? 0 : now / 260;
    puff(x, y, r * 2.4, "#8fd3ff", 0.35); puff(x, y, r * 1.6, PALE, 0.35);
    for (const [g, col] of [[3, INK], [0, "#8fd3ff"], [-3, PALE]]) { ctx.fillStyle = col; ctx.beginPath(); for (let q = 0; q < 16; q++) { const a = (q / 16) * TURN + turn, d = (q % 2 ? r * 0.62 : r * (1.15 + (calm ? 0 : 0.22 * Math.sin(now / 50 + q * 2)))) + g; ctx.lineTo(x + Math.cos(a) * d, y + Math.sin(a) * d); } ctx.closePath(); ctx.fill(); }
    ctx.fillStyle = INK; ctx.fillRect(R(x) - 5, R(y) - 4, 4, scared ? 6 : 5); ctx.fillRect(R(x) + 1, R(y) - 4, 4, scared ? 6 : 5); ctx.fillStyle = "#f04f78"; ctx.fillRect(R(x) - 4, R(y) - 3, 2, 3); ctx.fillRect(R(x) + 2, R(y) - 3, 2, 3); ctx.fillStyle = INK; ctx.fillRect(R(x) - 2, R(y) + 4, 4, scared ? 3 : 1);
  }
  const SEAT = { door: [-31, -36, 0.05], barrel: [31, -36, 0], shield: [0, -23, 0], horn: [0, -76, 0] };
  return {
    tools: { piece, spark, ripples, earMark }, // (for advboss-dress4.js)
    junk: {
      ground(f, now) {
        const s = f.show, T = s.now || 0;
        if (f.leaving) { const t = f.leaveT || 0; for (const q of s.lying) piece(q.id, q.x, q.y - 10, 1.4); spark(f.x + Math.sin(t * 14) * 10, f.y - 10 - t * 120, now, 8 * (1 - t * 0.5)); return; } // (beaten, it flies off up and away)
        if (s.junk !== "whole") return;
        const live = s.on.map((p) => p.id); // (which sides still have something on them: a bracket on the floor at each)
        for (const [id, dx, dy, w, h] of [["door", -46, 0, 4, 22], ["barrel", 46, 0, 4, 22], ["shield", 0, 30, 26, 4], ["horn", 0, -34, 26, 4]]) if (live.includes(id)) { ctx.fillStyle = INK; ctx.fillRect(R(f.x + dx - w / 2) - 1, R(f.y - 4 + dy - h / 2) - 1, w + 2, h + 2); ctx.fillStyle = "#f9c22b"; ctx.fillRect(R(f.x + dx - w / 2), R(f.y - 4 + dy - h / 2), w, h); }
        void T;
      },
      things(f) { return f.leaving ? [] : f.show.lying.map((q) => ({ kind: "junk_piece", x: q.x, y: q.y, q, now: f.show.now })); },
      stays: () => true, // (its old picture, a box with a screen, is never shown)
      picture(f, now, fr, x, y) {
        const s = f.show, T = s.now || 0, calm = wantsCalm();
        if (s.junk === "spark") { const hop = s.runs && !calm ? Math.abs(Math.sin(now / 70)) * 6 : 0; if (s.hid) { spark(x + (calm ? 0 : R(Math.sin(now / 45))), y - 26, now, 5, true); return 46; } spark(x, y - 11 - hop, now, 9, true); return 26; }
        const fall = s.junk === "falls" ? s.t : 0, k = (1 - 0.08 * s.off) * (1 - fall * 0.45), step = calm ? 0 : Math.sin(now / 170) * (f.moving ? 0.045 : 0.012), swing = f.act && !calm ? Math.sin(Math.min(1, f.act.t / 0.8) * Math.PI) : 0;
        ctx.save(); ctx.translate(x, y); ctx.scale(k, k * (1 - fall * 0.6)); ctx.rotate(step + fall * 0.5);
        for (const q of [-1, 1]) { const up = f.moving && !calm ? Math.max(0, Math.sin(now / 130 + (q > 0 ? 3.1 : 0))) * 4 : 0; box(q * 13 - 8, -15 - up, 16, 15, "#cd683d"); ctx.fillStyle = "#9e4539"; ctx.fillRect(q * 13 - 6, -13 - up, 12, 2); ctx.fillRect(q * 13 - 6, -5 - up, 12, 2); } // (two crates for feet)
        for (const [x0, y0, x1, y1] of [[-14, -14, -18, -60], [14, -14, 18, -60], [-18, -60, 18, -60], [-16, -36, 16, -36], [-18, -60, 14, -14], [0, -60, 0, -72]]) for (const [w, col] of [[7, INK], [4, IRON]]) { ctx.strokeStyle = col; ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke(); } // (bent iron bars, and the spark inside)
        spark(0, -46, now, 8 + s.off, s.off > 2);
        for (const p of ["horn", "door", "barrel", "shield"]) {
          const q = s.on.find((o) => o.id === p); if (!q) continue;
          const [sx, sy, r] = SEAT[p], jolt = T - q.at < 0.3 && !calm ? Math.sin(T * 70) * 3 : 0, loose = q.k < 0.34 && !calm ? Math.sin(now / 90) * 0.09 : 0, use = f.act && f.act.move === { door: "junk_door", barrel: "junk_barrel", shield: "junk_shove", horn: "junk_horn" }[p] ? swing : 0;
          piece(p, sx + jolt, sy - use * 14, r + loose + (1 - q.k) * 0.22 * (sx < 0 ? -1 : 1) + use * 0.35 * (sx < 0 ? -1 : 1), 1 + use * 0.12, q.k);
        }
        ctx.restore();
        return R(94 * k * (1 - fall * 0.5));
      },
      over(f, now) {
        const s = f.show, T = s.now || 0;
        if (s.smash) { const t = clamp((T - s.smash.at) / 0.7); for (let q = 0; q < 12; q++) { const a = q * 0.524; ctx.save(); ctx.globalAlpha = 1 - t; ctx.translate(R(s.smash.x + Math.cos(a) * 34 * t), R(s.smash.y - 8 + Math.sin(a) * 20 * t - 24 * Math.sin(Math.PI * t))); ctx.rotate(q + t * 6); ctx.fillStyle = INK; ctx.fillRect(-4, -2, 8, 5); ctx.fillStyle = q % 2 ? "#cd683d" : GREY; ctx.fillRect(-3, -1, 6, 3); ctx.restore(); } }
        if (s.junk === "whole" && !wantsCalm() && Math.floor(now / 300) % 4 === 0) jag(f.x - 14, f.y - 52, f.x + 12, f.y - 34, now, 1);
        if (s.junk === "falls") for (let q = 0; q < 8; q++) { const t = clamp(s.t * 1.3 - q * 0.04), a = q * 0.785; puff(f.x + Math.cos(a) * 44 * t, f.y - 4 + Math.sin(a) * 18 * t, 8 * (1 - t) + 2, GREY, 0.7 * (1 - t)); }
      },
      wet: (f) => f.show.junk === "spark",
    },
    hears: {
      ground(f, now) {
        const s = f.show, T = s.now || 0;
        if (s.hears === "ears") for (const c of s.chains) if (c.ready) { const on = Math.hypot(c.x - f.x, c.y - f.y) <= s.near; ctx.save(); ctx.strokeStyle = on ? "#f9c22b" : STEEL; ctx.globalAlpha = on ? 1 : 0.5; ctx.lineWidth = on ? 3 : 1; ctx.setLineDash(on ? [] : [4, 6]); ctx.beginPath(); ctx.ellipse(c.x, c.y, s.near, s.near * 0.8, 0, 0, TURN); ctx.stroke(); ctx.restore(); } // (how near those ears must be)
        if (f.leaving) { // beaten: its eyes stay shut to the end
          const img = want("boss/mumbler_hurt.png"), fr = img && { img, sx: 0, size: 96 }; if (!fr) return;
          ctx.save(); ctx.globalAlpha = 1 - (f.leaveT || 0) * 0.6; half(fr, f.x, f.y, f.face > 0, false, now, STEEL); blind(fr, f.x, f.y, f.face > 0); ctx.restore(); return;
        }
        if (!s.ear) return;
        ctx.save(); ctx.globalAlpha = 0.16; ctx.fillStyle = PALE; ctx.beginPath(); ctx.arc(R(s.ear.x), R(s.ear.y), s.off, 0, TURN); ctx.fill(); ctx.restore(); // (inside it you are heard)
        ripples(s.ear.x, s.ear.y, s.off - 4, now, { slow: T - s.ear.at < 1 ? 600 : 1300 });
      },
      things(f) { return f.show.chains.map((c) => ({ kind: "hear_chain", x: c.x, y: c.y, c, now: f.show.now })); },
      keeps: false,
      stays: () => true, // (drawn above, on the ground)
      picture(f, now, fr, x, y) {
        const s = f.show, wide = s.hears === "ears", grow = s.openAt ? clamp((s.now - s.openAt) / 0.7) : 0, k = wide ? 1 + 0.75 * grow : 0.8, bob = wantsCalm() ? 0 : R(Math.sin(now / 420) * 1.5);
        const to = s.ear ? clamp((s.ear.x - f.x) / 120 + 0.5) - 0.5 : 0, ache = s.ache ? Math.sin(now / 40) * 0.3 : 0;
        ear(x - 17, y - 66 + bob, -0.5 + to * 0.9 + ache, k); ear(x + 19, y - 62 + bob, 0.55 + to * 0.9 - ache, k);
        half(fr, x, y + bob, f.face > 0, false, now, STEEL); blind(fr, x, y + bob, f.face > 0);
        return fr.size + (wide ? 20 : 8);
      },
      over(f, now) {
        const s = f.show, T = s.now || 0, n = s.streak || 0, e = s.ear;
        // the ear on the floor, just under the feet of whoever made the sound, so that nobody stands on it. It jumps up big and gold
        // when it has heard something new, and the sound goes across to its own ears (its steps, later on: small, no jump)
        if (e && !f.leaving) {
          const t = T - e.at, big = e.what !== "step" && t < 1.1, pop = big && !wantsCalm() && !s.warns ? 1 + 0.6 * clamp(1 - t / 0.35) : 1;
          if (big && t < 0.7) for (let q = 0; q < 4; q++) { const k = wantsCalm() ? 0.2 + q * 0.2 : clamp(t / 0.7 * 1.3 - q * 0.12), hx = f.x, hy = f.y - 58, g = Math.atan2(hy - e.y, hx - e.x); if (k <= 0 || k >= 1) continue; for (const [c, w] of [[INK, 5], ["#f9c22b", 2]]) { ctx.strokeStyle = c; ctx.lineWidth = w; ctx.beginPath(); ctx.arc(R(e.x + (hx - e.x) * k), R(e.y + (hy - e.y) * k), 7, g - 0.9, g + 0.9); ctx.stroke(); } }
          ctx.save(); if (s.warns) ctx.globalAlpha = 0.55; earMark(e.x, e.y + 14, (e.what === "step" || s.warns ? 1 : 1.35) * pop, big ? "#f9c22b" : PALE); ctx.restore(); // (small and faint while a warning is out: nothing hides one, or the way through it)
        }
        for (let q = 0; q < 4; q++) { const px = R(f.x) - 15 + q * 10, py = R(f.y) + 9; ctx.fillStyle = INK; ctx.fillRect(px - 4, py - 4, 8, 8); ctx.fillStyle = q < n ? "#f9c22b" : IRON; if (q < n) ctx.fillRect(px - 3, py - 3, 6, 6); else ctx.fillRect(px - 2, py - 1, 4, 2); } // (blows it never heard, one after another)
        if (s.last && T - s.last.at < 0.6) { const t = (T - s.last.at) / 0.6; if (s.last.ok) for (let q = 0; q < 8; q++) { const a = q * 0.785, d = 20 + 22 * t; ctx.save(); ctx.globalAlpha = 1 - t; ctx.fillStyle = q % 2 ? PALE : "#f9c22b"; ctx.fillRect(R(f.x + Math.cos(a) * d) - 2, R(f.y - 36 + Math.sin(a) * d) - 2, 4, 4); ctx.restore(); } }
        if (s.ache) for (let q = 0; q < 5; q++) { const t = clamp((T - s.ache.at) / 0.7); ctx.save(); ctx.globalAlpha = 1 - t; ctx.strokeStyle = q % 2 ? PALE : "#f9c22b"; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(s.ache.x, s.ache.y - 14, 12 + q * 12 + 24 * t, Math.atan2(f.y - s.ache.y, f.x - s.ache.x) - 0.7, Math.atan2(f.y - s.ache.y, f.x - s.ache.x) + 0.7); ctx.stroke(); ctx.restore(); }
        if (s.splash && T - s.splash.at < 0.4) for (let q = 0; q < 6; q++) { const t = (T - s.splash.at) / 0.4, a = q * 1.05; ctx.fillStyle = "#8fd3ff"; ctx.fillRect(R(s.splash.x + Math.cos(a) * 12 * t), R(s.splash.y - 10 * Math.sin(Math.PI * t)), 2, 2); }
        if (wantsCalm() || f.leaving) return;
        for (let q = 0; q < 5; q++) { const t = (now / 2200 + q / 5) % 1; puff(f.x + Math.sin(q * 2 + t * 4) * 26, f.y - 30 - t * 46, 2, q % 2 ? VIOLET : GREY, 0.8 * (1 - t)); } // (its murmur)
      },
    },
    thing(t, now) {
      if (t.kind === "hear_chain" && t.draw && t.draw(t.c, t.now)) return true;
      if (t.kind === "hear_chain") { chain(t.c, now, t.now); return true; }
      if (t.kind === "junk_piece" && t.draw && t.draw(t, now)) return true;
      if (t.kind === "junk_piece") { // where it fell; it shakes while the spark is in it
        const q = t.q, k = clamp((t.now - q.at) / 0.4), x = q.from.x + (q.x - q.from.x) * k, y = q.from.y + (q.y - 12 - q.from.y) * k - 16 * Math.sin(Math.PI * k), shake = q.hid && !wantsCalm() ? Math.sin(now / 40) * 2 : 0;
        ctx.fillStyle = "rgba(20, 10, 38, .4)"; ctx.beginPath(); ctx.ellipse(R(q.x), R(q.y), 24, 7, 0, 0, TURN); ctx.fill();
        piece(q.id, x + shake, y + (q.id === "barrel" ? 4 : 0), k * (q.id === "door" ? 1.35 : q.id === "barrel" ? 1.5 : 0.25), 1);
        if (q.hid) { for (const dx of [-6, 3]) { ctx.fillStyle = INK; ctx.fillRect(R(q.x + dx) - 1, R(q.y) - 14, 6, 6); ctx.fillStyle = "#f04f78"; ctx.fillRect(R(q.x + dx), R(q.y) - 13, 3, 4); } }
        return true;
      }
      return false;
    },
  };
}
