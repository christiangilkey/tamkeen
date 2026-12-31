// How the Marid, the Geode warden and the Nasnas are drawn while the prototype "adv_boss_ideas" is on (the fights:
// advboss-marid.js, advboss-geode.js, advboss-nasnas.js). The three join advboss-dress.js's table, with its hooks. The Marid
// and the Nasnas wear their own finished pictures, the rods and the crystals are the levels' own; the rest is painted by
// code here, and is a STAND-IN for the art chat (side-session-notes boss-art-needed.md lists every one).
import { calm as wantsCalm } from "./daylight-ui.js";
import { SHEETS, sheets } from "./advboss-art.js";
import { DIR, STRIPS, geodeBody, geodeFx } from "./advboss-geode-look.js";

const R = Math.round, clamp = (v) => Math.max(0, Math.min(1, v)), TURN = Math.PI * 2;
const INK = "#2e222f", PALE = "#ffffff", SKY = "#8fd3ff", IRON = "#7f708a", STEEL = "#c7dcd0", GOLD = "#f9c22b"; // (Resurrect 64)

/** `cut(file, i)`: one frame of a strip; `want(file)`: a picture, or null till it is in; `puff`: a soft round. */
export function dressMore({ ctx, cut, want, puff }) {
  const { pic, paint } = sheets({ ctx, want }); // (the Marid's strips: their sizes and their pictures, advboss-art.js)
  function jag(x0, y0, x1, y1, now, wide = 2) { // a bolt between two points: a dark edge, a pale one, a white middle
    const n = 7, dx = x1 - x0, dy = y1 - y0, len = Math.hypot(dx, dy) || 1, k = wantsCalm() ? 0 : Math.floor(now / 60);
    for (const [col, w] of wide > 1 ? [[INK, wide + 4], [SKY, wide + 2], [PALE, wide]] : [[SKY, 3], [PALE, 1]]) {
      ctx.strokeStyle = col; ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(x0, y0);
      for (let q = 1; q < n; q++) { const o = (((q * 7 + k * 3) % 5) - 2) * (wide > 1 ? 4 : 1.5); ctx.lineTo(x0 + (dx * q) / n - (dy / len) * o, y0 + (dy * q) / n + (dx / len) * o); }
      ctx.lineTo(x1, y1); ctx.stroke();
    }
  }
  // ---------- the rods ----------
  /** The storm's own rods, each standing in its place among the creatures. Only their light is lifted out of the night
   * (adventure-ui.js lights), so a rod behind him, or behind you, stays behind. Till its picture is in: the level's rod. */
  const ROD = "adventure/things/storm_rod.png", BENT = "adventure/things/storm_rod_bent.png", FLY = "adventure/fx/storm_rod_fly.png", THROW = "boss/marid/throw.png", STRUCK = "boss/marid/struck.png";
  function pole(x, y, lean, lit) {
    const img = want("adventure/things/iron_rod.png");
    ctx.save(); ctx.translate(R(x), R(y)); if (lean) ctx.rotate(lean);
    if (img) ctx.drawImage(img, lit ? 16 : 0, 0, 16, 48, -8, -44, 16, 48);
    else { ctx.fillStyle = INK; ctx.fillRect(-3, -38, 6, 38); ctx.fillStyle = IRON; ctx.fillRect(-1, -37, 3, 37); ctx.fillStyle = INK; ctx.fillRect(-5, -44, 10, 9); ctx.fillStyle = lit ? GOLD : STEEL; ctx.fillRect(-4, -43, 8, 7); }
    ctx.restore();
  }
  /** One in the air, its point toward `turn` (0: straight up), its middle at (x, y). */
  function flying(x, y, turn, now, k = 1) {
    const fr = pic(FLY, (n) => (wantsCalm() ? 0 : Math.floor(now / 80) % n));
    if (!fr) { pole(x, y + 22, turn, false); return; }
    ctx.save(); ctx.translate(R(x), R(y)); ctx.rotate(turn); ctx.scale(k, k); paint(fr, 0, 0); ctx.restore();
  }
  function rod(r, now, T) {
    if (r.fly) { flying(r.fly.x, r.fly.y, r.fly.turn, now, r.fly.k); return; }
    const calm = wantsCalm(), up = r.state === "up", at = [R(r.x), R(r.y)];
    ctx.fillStyle = "rgba(20, 10, 38, .4)"; ctx.beginPath(); ctx.ellipse(R(r.x), R(r.y) - 1, 11, 4, 0, 0, TURN); ctx.fill();
    if (up && want(ROD)) { // ready (a ball of sparks round its head), called (a tall bolt up from it)
      paint(pic(ROD, (r.called ? 2 : 0) + (calm ? 0 : Math.floor(now / 160) % 2)), ...at); return;
    }
    if (!up && want(BENT)) { // falling, lying (two), coming up; one he has just thrown leans so too
      paint(pic(BENT, r.state === "stuck" || r.until - T < 0.4 ? 3 : T - r.at < 0.15 ? 0 : 1 + (calm ? 0 : Math.floor(now / 300) % 2)), ...at); return;
    }
    pole(r.x, r.y, up ? 0 : r.state === "stuck" ? 0.3 : 1.25 * (1 - clamp(1 - (r.until - T) / 0.7)), up);
  }
  /** His throw: he takes hold, tears it up, holds it over his head for most of the
   * warning, hurls it, and is himself again. `u`: how much of the warning is over. */
  const HAND = SHEETS[THROW], HURL = HAND.at[2], throwing = (u) => HAND.at.filter((t) => u >= t).length;
  const hurled = (f) => (f.act && f.act.move === "marid_throw" ? f.act.t / f.act.warnEnd : null);
  // ---------- the crystals ----------
  const SPOTS = [[0, -44, 0], [-15, -38, 1], [16, -37, 0], [-27, -26, 0], [28, -25, 1], [-8, -28, 1], [10, -26, 0], [-19, -17, 0], [21, -15, 1]];
  function shard(x, y, pink, k = 1, lean = 0) {
    const img = want(`battle/terrain/prop_crystal${pink ? "_pink" : ""}.png`);
    ctx.save(); ctx.translate(R(x), R(y)); if (lean) ctx.rotate(lean); ctx.scale(k, k);
    if (img) ctx.drawImage(img, 0, 0, 16, 32, -8, -30, 16, 32); else { ctx.fillStyle = INK; ctx.fillRect(-5, -22, 10, 22); ctx.fillStyle = pink ? "#eaaded" : SKY; ctx.fillRect(-4, -21, 8, 20); }
    ctx.restore();
  }
  const shell = geodeBody({ ctx, want, calm: wantsCalm }), gfx = geodeFx({ ctx, want, calm: wantsCalm });
  /** STAND-IN for the warden: a stone dome on short legs, with one crystal on its back for each piece it still has. */
  function dome(f, now, x, y) {
    const s = f.show, calm = wantsCalm(), curl = s.geode === "curls", since = s.crack ? (s.now || 0) - s.crack.at : 9, open = !!s.opens || since < 0.3, reel = since < 0.6, w = 38, h = curl ? 40 : open ? 24 : 34;
    ctx.save(); ctx.translate(x, y); if (f.leaving) ctx.globalAlpha = 1 - f.leaveT; if (reel && !calm) ctx.rotate(Math.sin(now / 90) * 0.12); else if (!calm && s.geode === "stands") ctx.translate(0, R(Math.sin(now / 420)));
    const step = calm ? 0 : Math.floor(now / 160) % 2;
    if (!curl) for (let q = 0; q < 6; q++) { const lx = -30 + q * 12; ctx.fillStyle = INK; ctx.fillRect(lx - 1, -8, 6, 10 + ((q + step) % 2)); ctx.fillStyle = "#625565"; ctx.fillRect(lx, -8, 4, 8 + ((q + step) % 2)); }
    const half = (grow, col, top = h) => { ctx.fillStyle = col; ctx.beginPath(); ctx.ellipse(0, -5, w + grow, top + grow, 0, Math.PI, TURN); ctx.lineTo(w + grow, -2 + grow); ctx.lineTo(-w - grow, -2 + grow); ctx.closePath(); ctx.fill(); };
    half(2, INK); half(0, "#625565"); ctx.save(); ctx.translate(-4, -2); half(-6, "#7f708a", h - 2); ctx.restore(); ctx.save(); ctx.translate(-10, -6); half(-18, "#9babb2", h - 2); ctx.restore();
    if (open) { ctx.fillStyle = INK; ctx.fillRect(-4, -h - 6, 8, h - 2); ctx.fillStyle = "#6b3e75"; ctx.fillRect(-2, -h - 4, 4, h - 6); } // (its shell stands open, dark and empty inside)
    SPOTS.slice(0, Math.max(0, s.left)).forEach(([dx, dy, pink]) => shard(dx * (open ? 1.15 : 1), dy * (h / 34) + 8, pink, 0.9, dx * 0.016 * (open ? 1.8 : 1)));
    if (!curl) { const d = f.face || -1; ctx.fillStyle = INK; ctx.fillRect(d * 38 - 9, -19, 18, 17); ctx.fillStyle = "#7f708a"; ctx.fillRect(d * 38 - 7, -17, 14, 13); ctx.fillStyle = open || reel ? INK : "#a884f3"; ctx.fillRect(d * 38 - 5, -12, 4, open || reel ? 1 : 4); ctx.fillRect(d * 38 + 1, -12, 4, open || reel ? 1 : 4); }
    if (f.hurt) { ctx.globalAlpha *= 0.45; half(0, PALE); }
    ctx.restore();
    return h + 18;
  }
  // ---------- the halves ----------
  /** A picture in one colour, whole or as a glaze over itself (each kept while it is asked for). */
  const shades = new Map();
  function shade(fr, colour) {
    const key = `${fr.sx} ${colour}`, was = shades.get(key);
    if (was && was.img === fr.img) return was.c;
    if (typeof document === "undefined") return null;
    const c = document.createElement("canvas"); const w = fr.wide || fr.size; c.width = w; c.height = fr.size; const g = c.getContext("2d");
    g.drawImage(fr.img, fr.sx, 0, w, fr.size, 0, 0, w, fr.size); g.globalCompositeOperation = "source-atop"; g.fillStyle = colour; g.fillRect(0, 0, w, fr.size);
    if (shades.size > 40) shades.clear();
    shades.set(key, { img: fr.img, c }); return c;
  }
  /** One picture with a line round it, so that a dark body shows on dark ground (`line`: its colour). For the Nasnas's
   * halves, `fog`: the pale one, all mist, its line violet; the one of flesh has a pale line. */
  function half(fr, x, y, flip, fog, now, line = fog ? "#a884f3" : PALE) {
    const img = fog && shade(fr, "rgba(225, 214, 245, .8)"), rim = line && shade(fr, line), w = fr.wide || fr.size, mid = fr.mid ?? R(w / 2), row = fr.row ?? fr.size - 6, at = (c, dx, dy) => ctx.drawImage(c, -mid + dx, -row + dy);
    if (fog) for (let q = 0; q < 7; q++) { const t = wantsCalm() ? (q % 4) / 4 : (now / 1500 + q / 7) % 1; puff(x + Math.sin(q * 2.1 + t * 3) * 15, y - 6 - t * 66, 8 * (1 - t) + 4, q % 2 ? "#eaaded" : "#ffffff", 0.45 * (1 - t)); }
    ctx.save(); ctx.translate(R(x), R(y)); if (flip) ctx.scale(-1, 1);
    if (rim) for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) at(rim, dx, dy);
    if (fog) ctx.globalAlpha *= 0.92;
    if (img) at(img, 0, 0); else ctx.drawImage(fr.img, fr.sx, 0, w, fr.size, -mid, -row, w, fr.size);
    ctx.restore();
  }
  const pose = (f, now) => { const a = f.act; return a ? cut("boss/nasnas/attack.png", Math.min(5, Math.floor(a.t * 6))) : f.hurt ? cut("boss/nasnas/hit.png", 0) : cut("boss/nasnas/idle.png", wantsCalm() ? 0 : Math.floor(now / 220) % 4); };

  return {
    tools: { half, shade, jag, shard, flying }, // (for advboss-dress3.js and advboss-dress4.js)
    storm: {
      frame(f, now) {
        const s = f.show, own = want(THROW), T = s.now || 0, u = hurled(f), wide = (i) => pic(THROW, i);
        if (s.pull && own) return wide(T - s.pull.at < 0.25 ? 0 : T - s.pull.at < 1.1 ? 1 : 4); // (half beaten: he tears one out by hand, and the rest come with it)
        if (s.storm === "jolt") return want(STRUCK) && s.back ? pic(STRUCK, (n) => clamp((T - s.back.at) / 0.45) * (n - 0.01)) : cut("boss/marid/faint.png", 2);
        return u != null && own ? wide(throwing(u)) : null;
      },
      picture(f, now, fr, x, y) { half(fr, x, y + (fr.name === "throw" ? 0 : R(Math.sin(now / 420) * 1.5)), f.face > 0, false, now, STEEL); return fr.size - 6; }, // (his dark blue on the night's tarn: a pale line)
      things(f) {
        const s = f.show, T = s.now || 0, one = (r) => ({ kind: "storm_rod", x: r.x, y: r.y, r, now: s.now });
        if (f.leaving) return [];
        if (!s.pull) return s.rods.map(one);
        // torn out, all of them: over they go, end over end, into his lamp (one that stood behind him stays behind him)
        const t = clamp((T - s.pull.at) / 1.1), e = t * t, lx = f.x + (f.face > 0 ? 22 : -22), ly = f.y - 14;
        return t < 1 ? s.pull.rods.map((r) => one({ x: r.x, y: r.y, fly: { x: r.x + (lx - r.x) * e, y: r.y - 24 + (ly - r.y + 24) * e - 44 * Math.sin(Math.PI * t), turn: wantsCalm() ? 0 : t * 9, k: 1 - 0.7 * clamp((t - 0.8) / 0.2) } })) : [];
      },
      ground(f, now, v) { // the level's own strike mark on his called lightning
        for (const file of [ROD, BENT, FLY, THROW, STRUCK]) want(file); // (ready before the first bolt)
        const mark = want("adventure/fx/strike_mark.png");
        for (const z of v.zones || []) if (mark && mark.width === 224 && z.move === "marid_call" && !z.landed) ctx.drawImage(mark, Math.min(3, Math.floor(z.warnT * 4)) * 56, 0, 56, 56, R(z.x) - 28, R(z.y) - 28, 56, 56);
      },
      over(f, now, v) {
        const s = f.show, T = s.now || 0, side = f.face > 0 ? -1 : 1, u = hurled(f);
        const jolt = want(STRUCK); // (his own picture has its sparks)
        if (s.back) { const b = s.back; jag(b.x0, b.y0, f.x, f.y - 40, now, T - b.at < 0.2 ? 3 : 1); if (!jolt) puff(f.x, f.y - 40, 20 * (1 - (T - b.at) / 0.45), PALE, 0.7); }
        if (s.back && !jolt) for (let q = 0; q < 6; q++) { const a = q * 1.05 + 0.3, k = clamp((T - s.back.at) / 0.25); jag(f.x + Math.cos(a) * 16, f.y - 40 + Math.sin(a) * 14, f.x + Math.cos(a) * (24 + 30 * k), f.y - 40 + Math.sin(a) * (20 + 22 * k), now, 1); }
        if (s.snap) { const t = clamp((T - s.snap.at) / 0.6); for (let q = 0; q < 6; q++) { ctx.save(); ctx.globalAlpha = 1 - t; ctx.translate(R(s.snap.x + (q - 2.5) * 11 * t * 2), R(s.snap.y - 8 - q * 5 - 30 * Math.sin(Math.PI * t))); ctx.rotate(q + t * 5); ctx.fillStyle = INK; ctx.fillRect(-2, -5, 5, 10); ctx.fillStyle = IRON; ctx.fillRect(-1, -4, 3, 8); ctx.restore(); } }
        const own = want(THROW), hx = f.x + (f.face > 0 ? 34 : -34), hy = f.y - 62;
        if (s.holds && !own && !s.pull) pole(hx, hy + 22, f.face > 0 ? 0.5 : -0.5, false);
        // hurled: from his hand to the middle of its circle, point first, as the warning runs out
        const z = own && u != null && u >= HURL && u < 1 ? (v.zones || []).find((q) => q.move === "marid_throw" && !q.landed) : null;
        if (z) {
          const t = (u - HURL) / (1 - HURL), x0 = f.x + side * (HAND.from[0] - HAND.mid), y0 = f.y + HAND.from[1] - HAND.row, x1 = z.x, y1 = z.y + 4 - 20, dx = x1 - x0, dy = y1 - y0, up = 26;
          flying(x0 + dx * t, y0 + dy * t - up * Math.sin(Math.PI * t), Math.atan2(dx, -(dy - up * Math.PI * Math.cos(Math.PI * t))), now);
        }
      },
    },
    geode: {
      early: () => { for (const n of Object.keys(STRIPS)) want(`${DIR}${n}.png`); },
      body: (f, now, x, y) => shell(f, now, x, y) ?? dome(f, now, x, y), // (his own pictures: prototype adv_geode_look, or the stand-in)
      ground(f, now, v) {
        const s = f.show, dark = (v.zones || []).some((z) => z.move === "geode_dark" && !z.landed);
        gfx.dust(f, v);
        for (const l of s.lights) { // the ground a light keeps clear: a ring of ticks, bold while the dark is coming
          const r = (s.r - 5) * l.k, on = dark && !l.going;
          ctx.save(); ctx.globalAlpha = on ? 1 : 0.55; ctx.strokeStyle = INK; ctx.lineWidth = on ? 4 : 2; ctx.setLineDash([7, 6]); ctx.beginPath(); ctx.arc(R(l.x), R(l.y) - 4, r, 0, TURN); ctx.stroke(); ctx.strokeStyle = PALE; ctx.lineWidth = on ? 2 : 1; ctx.stroke(); ctx.restore();
          puff(l.x, l.y - 4, r * 0.8, SKY, on ? 0.3 : 0.16);
        }
      },
      things(f) { return f.show.lights.map((l) => ({ kind: "fallen_light", x: l.x, y: l.y, l, now: f.show.now })); },
      stays: () => false,
      keeps: true, // (its lights stay on the ground when it goes)
      over(f, now, v) {
        const s = f.show, z = (v.zones || []).find((q) => q.move === "geode_dark" && !q.landed), c = s.crack && clamp(((s.now || 0) - s.crack.at) / 0.6);
        gfx.sprouts(f, v);
        if (c != null && c !== false && !(c < 1 && gfx.crack(f, c))) for (let q = 0; q < 10; q++) { const a = q * 0.628, d = 24 + 34 * c; ctx.save(); ctx.globalAlpha = 1 - c; ctx.fillStyle = INK; ctx.fillRect(R(f.x + Math.cos(a) * d) - 3, R(f.y - 26 + Math.sin(a) * d * 0.7) - 3, 7, 7); ctx.fillStyle = q % 2 ? SKY : PALE; ctx.fillRect(R(f.x + Math.cos(a) * d) - 2, R(f.y - 26 + Math.sin(a) * d * 0.7) - 2, 5, 5); ctx.restore(); } // (splinters: something has come off for good)
        if (z && !gfx.dark(f, now, z)) for (let q = 0; q < 14; q++) { const t = (z.warnT * 1.6 + q / 14) % 1, a = q * 2.4; puff(f.x + Math.cos(a) * 60 * t, f.y - 26 + Math.sin(a) * 34 * t, 5 + 9 * t, "#6b3e75", 0.7 * (1 - t)); } // (the dark curling out of its shell)
        if (s.geode === "curls") { const w = 40; ctx.fillStyle = INK; ctx.fillRect(R(f.x) - w / 2 - 1, R(f.y) + 8, w + 2, 6); ctx.fillStyle = SKY; ctx.fillRect(R(f.x) - w / 2, R(f.y) + 9, R(w * (1 - s.t)), 4); } // (how much of the light is left)
      },
    },
    halves: {
      frame(f, now) { const s = f.show; return s.halves === "whole" || s.halves === "splits" ? cut("boss/nasnas/hit.png", 1) || pose(f, now) : pose(f, now); },
      picture(f, now, fr, x, y) {
        const s = f.show, flip = f.face > 0, hop = f.moving && !wantsCalm() ? Math.abs(Math.sin(now / 150 + (s.halves === "fog" ? 1.5 : 0))) * 7 : 0;
        if (s.halves === "whole" || s.halves === "splits") { // stuck back to back, one body with two of everything
          const gap = s.halves === "splits" ? 12 * s.t : 0, sway = wantsCalm() ? 0 : R(Math.sin(now / 160) * 2);
          half(fr, x + 8 + gap + sway, y, true, s.halves === "splits", now, PALE); half(fr, x - 8 - gap + sway, y, false, false, now, PALE); // (a white line round the whole of it: solid)
          return fr.size - 6;
        }
        half(fr, x, y - hop, flip, s.halves === "fog", now);
        return fr.size - 6;
      },
      over(f) { const s = f.show; if (s.met) { const t = clamp((s.now - s.met.at) / 0.5); for (let q = 0; q < 12; q++) { const a = q * 0.524, d = 16 + 34 * t; ctx.fillStyle = q % 2 ? PALE : "#a884f3"; ctx.fillRect(R(s.met.x + Math.cos(a) * d) - 2, R(s.met.y - 40 + Math.sin(a) * d) - 2, 5, 5); } } },
    },
    /** What stands on the ground, sorted in with the creatures: a rod, a fallen crystal. */
    thing(t, now) {
      if (t.kind === "storm_rod") { rod(t.r, now, t.now); return true; }
      if (t.kind !== "fallen_light") return false;
      const l = t.l, k = clamp((t.now - l.at) / 0.4), x = l.from.x + (l.x - l.from.x) * k, y = l.from.y + (l.y - l.from.y) * k - 22 * Math.sin(Math.PI * k);
      ctx.fillStyle = "rgba(20, 10, 38, .4)"; ctx.beginPath(); ctx.ellipse(R(l.x), R(l.y), 10, 4, 0, 0, TURN); ctx.fill();
      shard(x, y, l.id % 2, (0.5 + 0.3 * l.k), k < 1 ? k * 6 : 0.12);
      if (k === 1 && !wantsCalm() && Math.floor(now / 400 + l.id) % 3 === 0) { ctx.fillStyle = PALE; ctx.fillRect(R(l.x) + 3, R(l.y) - 26, 3, 1); ctx.fillRect(R(l.x) + 4, R(l.y) - 27, 1, 3); }
      return true;
    },
  };
}
