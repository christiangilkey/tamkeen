// How the guardians with one idea each are drawn (prototype "adv_boss_ideas"; the fights: advboss-tide.js, advboss-page.js,
// advboss-ifrit.js). Made once a battle by adventure-draw.js. Each wears its own finished pictures (game-art/boss/); what
// is painted by code here is a STAND-IN for the art chat (side-session-notes boss-art-needed.md lists every one).
import { PAGE, rightToLeft } from "./advboss-page.js";
import { dressMore } from "./advboss-dress2.js";
import { dressLast } from "./advboss-dress3.js";
import { dressTale } from "./advboss-dress4.js";
import { calm as wantsCalm } from "./daylight-ui.js";
import { SHEETS, sheets } from "./advboss-art.js";
import { maridDress } from "./advboss-marid-draw.js";
import { mumblerDress } from "./advboss-mumbler-draw.js";
import { nasnasDress } from "./advboss-nasnas-draw.js";
import { staticDress } from "./advboss-static-draw.js";
import { stripDress } from "./advboss-strips-draw.js";
import { flow, freshSpot, laneWords, serpentDress, WORD } from "./advboss-page-draw.js";
import { feature } from "../prototype.js";

const R = Math.round, clamp = (v) => Math.max(0, Math.min(1, v));
const PAPER = "#c7dcd0", PALE = "#ffffff", INK = "#2e222f", EDGE = "#7f708a";
const FOAM = "#c7dcd0", SEA = "#4d9be6"; // (Resurrect 64)
export const dressOf = (f) => (f && f.show && (f.boss || f.show.halves) && ["tide", "page", "fire", "storm", "geode", "halves", "hears", "junk", "tale"].find((k) => f.show[k])) || null;

/** His pictures (8 to 12 MB of memory) are asked for only once he can come: the creature is nearing the Waystone that calls him, at
 * least 4 s of walking off, or he is there. */
const CALL_R = 340;
/** Or a few seconds into its area, wherever the way in is: a phone's first load of a boss takes longer than the last steps to it. */
const SOON = 4000;
export const comingUp = (v) => (v.adv.foes || []).some((f) => f.boss) || !v.me || (v.adv.things || []).some((t) => t.kind === "waystone" && !t.way && Math.hypot(t.x - v.me.x, t.y - v.me.y) < CALL_R);

export function bossDress({ ctx, strip, want = () => null }) {
  const cut = (file, i) => { const s = strip(file); return s ? { img: s.img, sx: Math.min(s.n - 1, i) * s.size, size: s.size } : null; };
  const { has, pic, paint } = sheets({ ctx, want }); // (every new strip: its size and its pictures, advboss-art.js)
  /** A word in ink, made to fit `w` by `h`: smaller when it is long, never cut off. Right-to-left words from the right. A
   * hit with no card (no word) is a stroke of the pen. */
  function ink(word, x, y, w, h, { colour = INK, bold = 700, mid = false } = {}) {
    if (!word) { ctx.fillStyle = colour; for (let q = 0; q < w - 4; q += 2) ctx.fillRect(R(x + 2 + q), R(y + h / 2 + Math.sin(q * 0.9) * h * 0.22), 2, 1); return; }
    const m = ctx.getTransform ? ctx.getTransform() : null, s = m && !m.b && !m.c ? m.a : 0;
    if (s > 0 && m.d === s && typeof document !== "undefined") { // (kept as a picture, as sharp as the screen: setting its letters anew cost more than all the rest of a jar)
      if (!inksOn) { inksOn = true; if (document.fonts && document.fonts.addEventListener) document.fonts.addEventListener("loadingdone", () => inks.clear()); }
      const key = `${word}|${w}|${h}|${colour}|${bold}|${mid}|${s}`; let c = inks.get(key);
      if (!c) { c = document.createElement("canvas"); c.width = Math.ceil((w + 8) * s); c.height = Math.ceil((h * 1.6 + 8) * s); const g = c.getContext("2d"); g.scale(s, s); letters(g, word, 4, 4 + h * 0.3, w, h, colour, bold, mid); if (inks.size > 80) inks.clear(); inks.set(key, c); }
      const X = Math.round((x - 4) * s + m.e), Y = Math.round((y - 4 - h * 0.3) * s + m.f); ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.drawImage(c, X, Y); ctx.restore(); return;
    }
    letters(ctx, word, x, y, w, h, colour, bold, mid);
  }
  const inks = new Map(); let inksOn = false;
  function letters(ctx, word, x, y, w, h, colour, bold, mid) {
    const rtl = rightToLeft(word), size = h * 0.92;
    ctx.save();
    ctx.direction = rtl ? "rtl" : "ltr"; ctx.textBaseline = "middle"; ctx.fillStyle = colour;
    ctx.font = `${bold} ${size}px ${family()}`;
    const wide = Math.max(1, ctx.measureText(word).width), k = Math.min(1, (w - 2) / wide);
    ctx.textAlign = mid ? "center" : rtl ? "right" : "left";
    ctx.translate(mid ? x + w / 2 : rtl ? x + w - 1 : x + 1, y + h / 2); ctx.scale(k, Math.max(k, Math.min(1, k * 1.35)));
    ctx.fillText(word, 0, 0);
    ctx.restore();
  }
  let face = null;
  const family = () => face || (face = (typeof getComputedStyle === "function" && ctx.canvas && ctx.canvas.isConnected && getComputedStyle(ctx.canvas).fontFamily) || "sans-serif");
  /** One word at one size, never squeezed: `x` its left end, `cy` its middle. Measured by `pen.wide`, cut by `pen.fit`. */
  const pen = {
    font: (size) => `700 ${size}px ${family()}`,
    wide(word, size) { if (!word) return 30; ctx.save(); ctx.font = pen.font(size); const w = Math.ceil(ctx.measureText(word).width); ctx.restore(); return w; },
    fit(word, size, room) { if (!word || pen.wide(word, size) <= room) return word; const c = Array.from(word); while (c.length > 1 && pen.wide(`${c.join("").trim()}…`, size) > room) c.pop(); return `${c.join("").trim()}…`; },
    write(word, x, cy, size, colour = INK) {
      if (!word) { ctx.fillStyle = colour; for (let q = 0; q < 28; q += 2) ctx.fillRect(R(x + q), R(cy + Math.sin(q * 0.9) * 3), 2, 1); return; }
      ctx.save(); ctx.direction = rightToLeft(word) ? "rtl" : "ltr"; ctx.textAlign = "left"; ctx.textBaseline = "middle"; ctx.fillStyle = colour; ctx.font = pen.font(size); ctx.fillText(word, R(x), R(cy)); ctx.restore();
    },
  };
  function gap(g, now, T) {
    const r = g.r * clamp(Math.min((T - g.at) / 0.25, Math.max(0.2, (g.until - T) / 1.2))), calm = wantsCalm();
    ctx.fillStyle = PAPER; ctx.beginPath(); ctx.arc(R(g.x), R(g.y), r, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = PALE; ctx.beginPath(); ctx.arc(R(g.x), R(g.y), Math.max(0, r - 4), 0, Math.PI * 2); ctx.fill();
    ctx.save(); ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.setLineDash([6, 5]); ctx.lineDashOffset = calm ? 0 : -now / 60; ctx.beginPath(); ctx.arc(R(g.x), R(g.y), r, 0, Math.PI * 2); ctx.stroke(); ctx.restore();
    for (let q = 0; q < g.left; q++) { ctx.fillStyle = EDGE; ctx.fillRect(R(g.x - r * 0.55), R(g.y - 3 + q * 9), R(r * 1.1), 1); } // (a ruled line for each word it still takes)
  }
  const puff = (x, y, r, col, a) => { ctx.globalAlpha = a; ctx.fillStyle = col; ctx.beginPath(); ctx.arc(R(x), R(y), Math.max(0, r), 0, Math.PI * 2); ctx.fill(); ctx.globalAlpha = 1; };
  /** The Ifrit's effects, each by its stand-in below until its file is there (all wait behind adv_boss_ideas, artgate.js).
   * His smoke is in his own put-out picture: nothing here adds any. */
  const FLARE = "boss/ifrit/flare_up.png", VENT = "adventure/things/ifrit_vent.png", STEAM = "adventure/fx/ifrit_steam.png", OUT = "boss/ifrit/out.png", STEAM_S = 0.72;
  /** The leviathan in the water, part by part (advboss-art.js), so that no coil of it ever lies on the beach. */
  const LEV = "boss/tide_leviathan/", lev = (name, i) => pic(`${LEV}${name}.png`, i);
  /** Which picture of its dive: down in quick ones; its tail standing up, the sign that it is about to leap, longest; gone. */
  const diving = (u) => (n) => { const d = SHEETS[`${LEV}dive.png`], i = d.down.findIndex((t) => u.t < t); return i >= 0 ? i : u.t < u.till - d.gone ? n - 2 : n - 1; };
  function afloat(f, now, fr, x, y) {
    const s = f.show, wet = s.wet, calm = wantsCalm(), wake = lev("wake", (n) => (calm ? 0 : Math.floor(now / 180) % n));
    ctx.save(); if (f.leaving) ctx.globalAlpha = 1 - f.leaveT * 0.6; ctx.translate(x + R(s.nudge || 0) + (f.hurt && !calm ? (Math.floor((f.hurtT || 0) * 8) % 2 ? 2 : -2) : 0), y); if (f.face > 0) ctx.scale(-1, 1);
    (fr.parts[fr.i] || [[0, fr.w]]).forEach(([c0, c1, ...feet], n) => { // (a picture with no parts written down: whole)
      if (n && wet && feet.some(([p, q]) => !wet[p >> 3] || !wet[Math.min(15, q >> 3)])) return;
      ctx.drawImage(fr.img, fr.sx + c0, 0, c1 - c0, fr.h, c0 - fr.mid, -fr.row, c1 - c0, fr.h);
      if (wake) for (const [p, q] of feet) { const a = Math.max(0, p - 3), b = Math.min(wake.w, q + 4); ctx.drawImage(wake.img, wake.sx + a, 0, b - a, wake.h, a - wake.mid, -wake.row, b - a, wake.h); }
    });
    ctx.restore();
    return fr.tall;
  }
  const NEW = feature("adv_boss_art"); // (the strips of 2026-12-28: advboss-strips-draw.js)
  const since = { area: null, at: 0 }; // (when this area was first drawn)
  const DRESS = {
    fire: {
      /** The vents it cracked open: broken rock round each, and a breath of steam while one is ready; a dry one is still. */
      ground(f, now, v, slab = null) { // (`slab`: once more on the Waystone's slab, and only there: never over a warning beside it)
        const calm = wantsCalm(), s = f.show, vent = want(VENT), after = (s.now || 0) - (s.outAt || 0), steam = pic(STEAM, (n) => (after / STEAM_S) * n);
        if (!NEW) want(FLARE); // (ready for his first flare-up)
        ctx.save();
        if (slab) { ctx.beginPath(); ctx.rect(R(slab.x) - 72, R(slab.y) - 24, 144, 49); ctx.clip(); }
        if (vent) for (const o of s.vents) paint(pic(VENT, !o.ready ? 3 : o.boils ? 2 : calm ? 0 : Math.floor(now / 200) % 2), R(o.x), R(o.y)); // ready (two, breathing), boiling, dry
        else for (const o of s.vents) {
          ctx.fillStyle = "#2e222f"; ctx.beginPath(); ctx.ellipse(o.x, o.y + 1, 22, 15, 0, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = o.ready ? "#c7dcd0" : "#625565"; ctx.beginPath(); ctx.ellipse(o.x, o.y + 1, 19, 12, 0, 0, Math.PI * 2); ctx.fill(); // (a pale crust; a dry one is grey, and gives no steam)
          ctx.fillStyle = "#2e222f"; ctx.beginPath(); ctx.ellipse(o.x, o.y + 1, 12, 7, 0, 0, Math.PI * 2); ctx.fill();
          if (o.ready) { ctx.fillStyle = "#30e1b9"; ctx.beginPath(); ctx.ellipse(o.x, o.y + 2, 8, 4, 0, 0, Math.PI * 2); ctx.fill(); }
          for (let q = 0; q < 8; q++) { const a = q * 0.785 + 0.3, r = 20 + (q % 3) * 2; ctx.fillStyle = q % 2 ? "#7f708a" : "#9babb2"; ctx.fillRect(R(o.x + Math.cos(a) * r) - 2, R(o.y + 1 + Math.sin(a) * r * 0.64) - 1, 5, 3); }
        }
        // the steam that puts him out, once. A low wide bank, so it lies under every warning and the player
        if (steam && s.fire === "out" && after >= 0 && after < STEAM_S) paint(steam, R(f.x), R(f.y));
        ctx.restore();
      },
      frame(f, now) {
        const s = f.show, own = want(OUT), dies = SHEETS[OUT].change; // (put out: its fire dying down, then crouched round its last spark)
        if (s.fire === "flares" && want(FLARE)) return pic(FLARE, (n) => s.t * n); // (the last is his usual picture)
        if (own && s.fire !== "burns") want("boss/ifrit/faint.png"); // (ready for when it flares up)
        if (own && s.fire === "out") return pic(OUT, (n) => (s.t < 0.12 ? Math.floor((s.t / 0.12) * dies) : dies + (wantsCalm() ? 0 : Math.floor(now / 200) % (n - dies))));
        if (own && s.fire === "flares" && s.t < 0.6) return pic(OUT, dies - 1 - Math.floor((s.t / 0.6) * dies)); // (and up again the same way)
        if (own && s.fire === "flares") return cut("boss/ifrit/faint.png", s.t < 0.8 ? 1 : 0);
        if (s.fire === "out") return cut("boss/ifrit/faint.png", s.t < 0.06 ? 2 : s.t < 0.12 ? 3 : wantsCalm() ? 5 : 4 + (Math.floor(now / 500) % 2));
        if (s.fire === "flares") return cut("boss/ifrit/faint.png", Math.max(0, 4 - Math.floor(s.t * 5)));
        return null;
      },
      /** Put out it is smaller; each time it flares up it burns a little taller. */
      picture(f, now, fr, x, y) {
        const s = f.show, tall = 1 + 0.05 * (s.big || 0), low = want(OUT) ? 1 : 0.82, k = s.fire === "out" ? low : s.fire === "flares" ? low + (tall - low) * s.t : tall; // (drawn crouched, it needs no shrinking)
        ctx.save(); ctx.translate(x, y + (s.fire === "burns" && !wantsCalm() ? R(Math.sin(now / 420) * 1.5) : 0)); ctx.scale(f.face > 0 ? -k : k, k);
        if (fr.w) paint(fr, 0, 0); else ctx.drawImage(fr.img, fr.sx, 0, fr.size, fr.size, -R(fr.size / 2), -fr.size + 6, fr.size, fr.size);
        ctx.restore();
        return R((fr.tall ? fr.tall + 6 : fr.size) * k) - 6 - (s.fire !== "out" ? 0 : low === 1 && s.t < 0.08 ? 16 : 34);
      },
      over(f, now) {
        const s = f.show, calm = wantsCalm(), T = s.now || 0;
        if (!want(VENT)) for (const o of s.vents) if (o.ready && !o.boils) for (let q = 0; q < 3; q++) { const t = calm ? 0.3 + q * 0.2 : (T * 0.45 + q / 3 + o.x * 0.01) % 1; puff(o.x + Math.sin(q * 2 + t * 4) * 4, o.y - 4 - t * 30, 3 + t * 5, "#ffffff", 0.85 * (1 - t)); }
        if (s.fire === "out" && s.t < 0.12 && !want(STEAM)) for (let q = 0; q < 14; q++) { const a = q * 0.449, t = s.t / 0.12; puff(f.x + Math.cos(a) * 40 * t, f.y - 6 + Math.sin(a) * 16 * t - 10 * t, 9 * (1 - t) + 3, "#ffffff", 0.8 * (1 - t * 0.7)); }
        if (s.fire === "flares" && !NEW && !want(FLARE)) for (let q = 0; q < 16; q++) { const a = q * 0.3927 + (calm ? 0 : T * 3), r = 14 + 22 * s.t, up = (q % 4) * 5 * s.t; ctx.fillStyle = q % 3 ? "#fb6b1d" : "#f9c22b"; ctx.fillRect(R(f.x + Math.cos(a) * r) - 2, R(f.y - 4 + Math.sin(a) * r * 0.4 - up), 4, 6); }
      },
    },
    page: {
      ground(f, now) {
        const s = f.show, T = s.now, k = s.page === "lies" ? 1 : s.page === "falls" ? s.t * s.t : 0, x = f.x, y = f.y;
        for (const q of s.floor) ink(q.w, q.x - 34, q.y - 8, 68, 15, { colour: PAPER, mid: true }); // (the floor is back, the word on it in chalk)
        for (const g of s.gaps) gap(g, now, T);
        if (!k) return;
        const lift = f.act && f.act.move === "page_half" && s.half ? s.half.lane : -1, up = lift >= 0 ? R(12 * Math.min(1, f.act.t / 0.85)) : 0;
        PAGE.lanes.forEach((l, i) => { // one strip in three lanes, each where the rule has it
          const w = R(l.w * k), x0 = R(x + l.x), y0 = R(y + l.y * k - PAGE.deep / 2);
          ctx.fillStyle = "rgba(20, 10, 38, .4)"; ctx.fillRect(x0 + 2, y0 + 3, w, PAGE.deep);
          ctx.fillStyle = EDGE; ctx.fillRect(x0 - 1, y0 - 1 - (i === lift ? up : 0), w + 2, PAGE.deep + 2); ctx.fillStyle = PAPER; ctx.fillRect(x0, y0 - (i === lift ? up : 0), w, PAGE.deep);
        });
        if (k < 1) return;
        laneWords(s, lift, pen).forEach((q) => pen.write(q.w, x + q.x, y + q.y, WORD));
        const c = f.leaving ? null : s.clean; if (c) { const l = PAGE.lanes[c.lane]; ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.setLineDash([6, 5]); ctx.strokeRect(R(x + l.x) + 1, R(y + l.y - PAGE.deep / 2) + 1, l.w - 2, PAGE.deep - 2); ctx.setLineDash([]); }
      },
      picture(f, now, fr, x, y) {
        const s = f.show;
        if (s.page === "lies") return 26;
        const k = s.page === "falls" ? Math.max(0.05, 1 - s.t) : 1, bob = s.page === "stands" && !wantsCalm() ? R(Math.sin(now / 420) * 1.5) : 0;
        ctx.save(); ctx.translate(x, y + bob); ctx.scale(1, k);
        if (f.face > 0) { ctx.save(); ctx.scale(-1, 1); }
        ctx.drawImage(fr.img, fr.sx, 0, fr.size, fr.size, -R(fr.size / 2), -fr.size + 6, fr.size, fr.size);
        if (f.face > 0) ctx.restore();
        flow(s.words, [{ x: -23, y: -74, w: 46 }, { x: -23, y: -20, w: 46 }], pen).forEach((q) => pen.write(q.w, q.x, q.y, WORD)); // (above its eyes, then under its mouth)
        ctx.restore();
        return R(fr.size * k) - 6;
      },
      over(f, now, v) {
        const s = f.show, q = s.fresh;
        if (s.fold && s.fold.t < 0.25) { // the slap: scraps of paper fly from its edge
          const t = s.fold.t / 0.25, c = s.fold;
          for (let i = 0; i < 20; i++) { const l = PAGE.lanes[c.lane], ex = f.x + l.x + (l.w * i) / 19, ey = f.y + l.y + (i % 2 ? 12 : -12); ctx.fillStyle = i % 2 ? PALE : PAPER; ctx.fillRect(R(ex), R(ey + (i % 2 ? 10 : -10) * t - 18 * Math.sin(Math.PI * t)), 4, 3); }
        }
        if (!q || !q.w) return;
        const t = clamp((s.now - q.at) / 0.9), big = q.echo ? 22 : 15, up = wantsCalm() ? 34 : 26 + 16 * t; // the word itself, for a moment, large enough to read
        ctx.save(); ctx.globalAlpha = t < 0.75 ? 1 : 1 - (t - 0.75) / 0.25;
        const w = 118, at = freshSpot(f, q, up, big, w, v && v.adv && v.adv.cardBox), bx = R(at.x - w / 2), by = R(at.y);
        ctx.lineJoin = "round";
        for (const [ox, oy] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) ink(q.w, bx + ox, by + oy, w, big, { mid: true });
        ink(q.w, bx, by, w, big, { mid: true, colour: q.echo ? "#f9c22b" : PALE });
        ctx.restore();
      },
      wet: (f) => f.show.page === "lies",
      stays: (f) => f.show.page === "lies", // (beaten, it rests where it lies, covered in the player's own words)
      bar: false, // (the page filling up is its health bar)
    },
    tide: {
      ground() { for (const n of ["swim", "dive", "leap", "wake", "splash"]) has(`${LEV}${n}.png`); }, // (asked for while the foam comes in, before it shows itself)
      /** Swimming, diving, leaping; then on the sand on its back, going round, and rolled over as it is hit. Until a strip is
       * there: its old pictures (in the water cut off at the waterline; in the air and heaving itself back, the last of its attack). */
      frame(f, now) {
        const s = f.show, calm = wantsCalm();
        const flat = lev("leap", (n) => n - 1); // (flat on its belly: as it comes down, and as it heaves itself back)
        if (f.leaving && s.tide !== "dry") return s.tide === "back" ? flat : s.tide === "swim" ? lev("dive", SHEETS[`${LEV}dive.png`].sinks.filter((t) => f.leaveT >= t).length) : null; // (beaten in the water it goes under for good)
        if (s.tide === "swim") {
          if (s.fly != null) return lev("leap", SHEETS[`${LEV}leap.png`].air.filter((t) => s.fly >= t).length) || cut(`${LEV}attack.png`, 2);
          const own = s.under ? lev("dive", diving(s.under)) : lev("swim", (n) => (calm ? 0 : Math.floor(now / 180) % n));
          if (own) return own;
        }
        if (flat && (s.tide === "back" || (s.tide === "dry" && s.t < 0.06))) return flat;
        const loop = SHEETS[`${LEV}stranded.png`].loop, own = s.tide === "dry" && lev("stranded", (n) => (f.hurt ? loop + Math.floor((f.hurtT || 0) * (n - loop)) : calm ? 0 : Math.floor(now / 200) % loop));
        if (own) return own;
        if (s.tide === "dry") return cut(`${LEV}faint.png`, s.t < 0.04 ? 3 : calm ? 4 : 4 + (Math.floor(now / 420) % 2));
        if (s.tide === "back") return cut(`${LEV}attack.png`, 2);
        return null;
      },
      /** In the water its picture is cut off at the waterline, foam round it; diving, it goes down to the tips of its fins. */
      picture(f, now, fr, x, y) {
        const s = f.show;
        if (s.tide === "gone") return 0;
        if (fr.parts) return afloat(f, now, fr, x, y);
        const under = (rx, ry) => { ctx.fillStyle = "rgba(20, 10, 38, .4)"; ctx.beginPath(); ctx.ellipse(x + 1, y + 1, rx, ry, 0, 0, Math.PI * 2); ctx.fill(); };
        if (fr.w) {
          const up = !!fr.air && fr.i < fr.n - 1; // (in the air: a smaller shadow under it; none as it breaks the water)
          if (!up || fr.i) under(up ? 34 : 54, up ? 5 : 8);
          ctx.save(); ctx.translate(x, y); if (f.face > 0) ctx.scale(-1, 1); paint(fr, 0, 0); ctx.restore();
          return fr.air && !up ? fr.flat : fr.tall;
        }
        if (s.fly != null) { // (STAND-IN for the leap: its old picture, whole, carried over in an arc)
          const lift = R(34 * Math.sin(Math.PI * s.fly)), h = fr.size;
          under(34, 5); ctx.save(); ctx.translate(x, y - lift); if (f.face > 0) ctx.scale(-1, 1); ctx.drawImage(fr.img, fr.sx, 0, h, h, -R(h / 2), -h + 6, h, h); ctx.restore();
          return h - 6 + lift;
        }
        if (s.tide !== "swim") return null;
        const calm = wantsCalm(), dip = R(24 + 46 * (s.dive || 0) + (calm ? 0 : Math.sin(now / 420) * 1.5)), h = fr.size - 6 - dip;
        ctx.save(); ctx.translate(x, y); if (f.face > 0) ctx.scale(-1, 1);
        ctx.drawImage(fr.img, fr.sx, 0, fr.size, h, -R(fr.size / 2), -h, fr.size, h);
        ctx.restore();
        const wide = 40 - 14 * (s.dive || 0);
        for (const [k, col] of [[0, FOAM], [1, SEA]]) for (let q = 0; q < 26; q++) { // broken rings of foam at the waterline
          const a = (q / 26) * Math.PI * 2, wob = calm ? 0 : Math.sin(now / 260 + q * 1.7) * 1.5;
          if ((q + k + (calm ? 0 : Math.floor(now / 300))) % 4 === 0) continue;
          ctx.fillStyle = col; ctx.fillRect(R(x + Math.cos(a) * (wide + k * 6 + wob)) - 2, R(y - 1 + Math.sin(a) * (wide * 0.26 + k * 3)), 5, 1 + (k ? 0 : 1));
        }
        return h;
      },
      /** The splash as it dives in or comes up; the sand thrown up round it on the beach. */
      over(f, now) {
        const s = f.show, b = s.splash;
        if (s.tide === "dry" && s.t < 0.1) {
          const t = s.t / 0.1;
          for (let q = 0; q < 18; q++) { const a = q * 2.4, d = 24 + 30 * t; ctx.fillStyle = q % 2 ? "#e6904e" : "#f9c22b"; ctx.fillRect(R(f.x + Math.cos(a) * d), R(f.y + Math.sin(a) * d * 0.4 - 14 * Math.sin(Math.PI * t)), 3, 2); }
        }
        if (!b) return;
        const t = clamp((s.now - b.at) / 0.6), own = lev("splash", (n) => t * n);
        if (t >= 1) return;
        if (own) { paint(own, R(b.x), R(b.y)); return; }
        for (let q = 0; q < 24; q++) {
          const a = (q / 24) * Math.PI * 2, d = 18 + 34 * t, up = (26 + (q % 5) * 7) * Math.sin(Math.PI * t);
          ctx.fillStyle = q % 3 ? FOAM : SEA; const w = t > 0.7 ? 2 : 4;
          ctx.fillRect(R(b.x + Math.cos(a) * d), R(b.y + Math.sin(a) * d * 0.35 - up), w, w);
        }
      },
      wet: (f) => f.show.tide === "swim" || f.show.tide === "gone" || (f.show.tide === "dry" && !!has(`${LEV}stranded.png`)) || (f.show.tide === "back" && !!has(`${LEV}leap.png`)), // (no round shadow: none in the water, its own long one on the sand)
    },
  };
  const more = dressMore({ ctx, cut, want, puff });
  const storm = feature("adv_boss_art") ? maridDress({ ctx, want, base: more.storm, flying: more.tools.flying, jag: more.tools.jag }) : more.storm;
  Object.assign(DRESS, { storm, geode: more.geode, halves: more.halves }); // (advboss-dress2.js)
  const last = dressLast({ ctx, want, puff, ...more.tools });
  const tale = dressTale({ ctx, want, cut, puff, ink, ...more.tools, ...last.tools });
  const serpent = feature("adv_boss_art") ? serpentDress({ ctx, want, base: DRESS.page, ink, pen }) : null; // (Blank Page: `page` in his own fight, `scroll` in today's)
  const hears = feature("adv_boss_art") ? mumblerDress({ ctx, want, base: last.hears }) : last.hears, halves = feature("adv_boss_art") ? nasnasDress({ ctx, want, base: more.halves }) : more.halves, junk = feature("adv_boss_art") ? staticDress({ ctx, want, base: last.junk }) : last.junk, strips = NEW ? stripDress({ ctx, want, base: { fire: DRESS.fire, tide: DRESS.tide, tale: tale.tale } }) : null, STRIP = strips ? { fire: strips.fire, tide: strips.tide, tale: strips.tale, silat: strips.silat } : {}, OWN = { storm, hears, halves, junk, ...STRIP, ...(serpent || {}) }, EARLY = feature("adv_boss_ideas") ? { storm, dungeon: hears, mistmere: halves, fort: junk, mines: serpent && serpent.page, ember: STRIP.fire, shore: STRIP.tide, pass: STRIP.tide, grotto: more.geode, willow: STRIP.silat, archive: STRIP.tale } : {}; // (drawn whole, bossart.js; asked for as their area opens)
  Object.assign(DRESS, { hears, halves, junk, tale: tale.tale, ...STRIP, ...(serpent || {}) }); // (advboss-dress3.js, advboss-dress4.js)
  const rowOf = (f) => dressOf(f) || (serpent && f && f.boss === "blank_page" && !f.show ? "scroll" : strips && f && f.boss && Object.hasOwn(BY_BOSS, f.boss) ? BY_BOSS[f.boss] : null), BY_BOSS = { ifrit: "fire", silat: "silat", word_collector: "tale", tide_leviathan: "tide" };
  return {
    ink, turning: strips && strips.turning,
    /** Its own picture for this moment, or null for the usual one. */
    frame: (f, now) => { const d = DRESS[rowOf(f)]; return d && d.frame ? d.frame(f, now) : null; },
    /** The same as it goes, beaten: the Ifrit put out and the leviathan on its back stay so, and don't stand up to fall. */
    falls: (f, now) => { const s = f.show; const O = OWN[rowOf(f)]; if (O && O.early) { const fr = O.frame({ ...f, hurt: false }, now); return fr && fr.own ? fr : null; } const d = s && ((s.fire === "out" && want(OUT)) || (s.tide === "dry" ? has(`${LEV}stranded.png`) : s.tide && has(`${LEV}dive.png`))) ? DRESS[rowOf(f)] : null; return d ? d.frame({ ...f, hurt: false }, now) : null; },
    /** Draws it itself and gives how tall it stands, or null: drawn as any guardian. */
    picture: (f, now, fr, x, y) => { const d = DRESS[rowOf(f)]; return d && d.picture ? d.picture(f, now, fr, x, y) : null; },
    /** One with no picture of its own yet, painted; how tall it stands, or null. */
    body: (f, now, x, y) => { const d = DRESS[rowOf(f)]; return d && d.body ? d.body(f, now, x, y) : null; },
    /** What it has standing on the ground, sorted in with the creatures (rods, fallen crystals), and one of them drawn. */
    things(v, put, seen) { for (const f of (v.adv && v.adv.foes) || []) { const d = DRESS[rowOf(f)]; if (d && d.things) for (const t of d.things(f)) if (seen(t.x - 52, t.y - 80, t.x + 52, t.y + 8)) put(t.y, 11, t); } },
    thing: (t, now) => more.thing(t, now) || last.thing(t, now) || tale.thing(t, now),
    /** Whether it wears the usual health bar. */
    bar: (f) => { const d = DRESS[rowOf(f)]; return !d || d.bar !== false; },
    /** The Waystone's slab at `p` with the leviathan's water over part of it: `draw` once faint all over, then as it is
     * on the tiles that are still dry. False when there is no such water (the slab is drawn as usual). */
    slab(v, p, draw) {
      const h = v.adv && v.adv.hazard && v.adv.hazard.tide;
      if (!h || h.state !== "flood" || !h.map || !(v.adv.foes || []).some((f) => rowOf(f) === "tide")) return false; // (and while it goes under, beaten: advhazards.js letTide)
      ctx.save(); ctx.globalAlpha = 0.4; draw(); ctx.restore();
      ctx.save(); ctx.beginPath();
      for (let ty = Math.floor((p.y - 24) / 16); ty <= Math.floor((p.y + 25) / 16); ty++) for (let tx = Math.floor((p.x - 72) / 16); tx <= Math.floor((p.x + 72) / 16); tx++) if (!h.low.has(ty * h.map.cols + tx)) ctx.rect(tx * 16, ty * 16, 16, 16);
      ctx.clip(); draw(); ctx.restore();
      return true;
    },
    /** Where the ring goes that marks the one aimed at, [x, y, how wide], if not round its place. */
    aim(f, x, y) { const d = DRESS[rowOf(f)], o = d && d.aim && d.aim(f); return o ? [x + o.x, y + o.y, o.r] : null; },
    /** Beaten, it goes on lying there as it is: no other picture of it. */
    stays: (f) => { const d = DRESS[rowOf(f)]; return !!(d && d.stays && d.stays(f)); },
    noShadow: (f) => { const d = DRESS[rowOf(f)]; return !!(d && d.wet && d.wet(f)); },
    ground(v, now, slab = null) { const E = v.adv && EARLY[v.adv.area]; if (E && E.early) { if (since.area !== v.adv.area) Object.assign(since, { area: v.adv.area, at: now }); if (now - since.at > SOON || comingUp(v)) E.early(); } for (const f of (v.adv && v.adv.foes) || []) { const d = DRESS[rowOf(f)]; if (d && d.ground && (!f.leaving || d.keeps || (d.stays && d.stays(f)))) d.ground(f, now, v, slab); } },
    /** The area's hazards as they are drawn: Mistmere's fog comes back once the Nasnas is beaten, but not over the place where it lies. */
    clearFog(adv) { const hv = adv.hazard, to = halves.lies && hv.banks && hv.banks.length ? halves.lies(adv) : null; return to ? { ...hv, banks: hv.banks.map((b) => [b, Math.max(0, Math.min(1, (Math.hypot(b.x - to.x, b.y - to.y) - 90) / (Math.max(b.w, b.h) / 2)))]).filter(([, k]) => k > 0.1).map(([b, k]) => ({ ...b, w: b.w * k, h: b.h * k })) } : hv; },
    /** What tells one attack from another, on the warnings' own ground and under whoever stands there. */
    marks(v, now) { for (const f of (v.adv && v.adv.foes) || []) { const d = DRESS[rowOf(f)]; if (d && d.marks) d.marks(f, now, v); } },
    fx(v, now) { for (const f of (v.adv && v.adv.foes) || []) { const d = DRESS[rowOf(f)]; if (d && d.over && !f.leaving) d.over(f, now, v); } },
  };
}
