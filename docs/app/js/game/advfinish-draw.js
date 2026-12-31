// How Adventure's finishing move looks (prototype "adv_finishers"; advcombat.js holds its rules). The owner, 2026-12-24:
// "a skull and bones icon over them, indicating that they are on their last hit" and "finishing moves should look a
// little bit different ... more oomph. Should be more satisfying than a normal hit."
//
// The blow, all told about 0.9 s: the creature gathers itself (livebattle-ui.js), its own move goes off, and on contact
// the picture holds for a moment with the foe struck white; then rays and splinters of the move's element burst out the
// way the blow went, the skull over the foe cracks in two, and the foe is thrown: a making breaks into pieces, a local
// is knocked off its feet as the fog that held it shatters off (it fades home, nothing is ever hurt for good). Each foe of a
// group bursts bigger than the last, and a guardian's last blow is the biggest. With less movement asked for: no hold, no
// flash, nothing thrown; the foe fades where it stands under a still burst and the two halves of the skull.
//
// It runs on the fight's own clock (`time`), so the hold on contact holds all of it.

import { RING, stunDrawer } from "./stundraw.js";

const INK = "#2e222f", BONE = "#ffffff", SHADE = "#c7dcd0", GOLD = "#f9c22b";
// The skull and crossbones while the art chat's picture loads (ui/finish_skull.png, two 16 x 16 frames side by side).
const SKULL = [
  ".....######.....", "...##WWWWWW##...", "..#WWWWWWWWWW#..", "..#WWWWWWWWWW#..", "..#W###WW###W#..", "..#W###WW###W#..", "..#WWWW##WWWW#..", "###sWWWWWWWWs###",
  "#WW##WWWWWW##WW#", "#WWW#W#WW#W#WWW#", ".##WW#s##s#WW##.", "...##WW##WW##...", "....##WWWW##....", ".###WW####WW###.", "#WWWW#....#WWWW#", ".####......####."];
export const SKULL_PX = 16;
const HI = { grove: "#cddf6c", ember: "#f9c22b", tide: "#8fd3ff", spark: "#fbff86", stone: "#e4d2aa", dusk: "#eaaded", plain: "#ffffff" };
const clamp01 = (x) => Math.max(0, Math.min(1, x));
const out = (k) => 1 - (1 - clamp01(k)) ** 2; // fast, then easing out

/** How big a blow is: 1 for one foe, more for each after it in a group, a guardian's opening, a guardian's fall. */
export const blowSize = (ev) => (ev.guardian ? (ev.more ? 1.5 : 2.4) : ev.mini ? 1.7 : 1 + Math.min(3, ev.k || 0) * 0.25);

const GAP = 10; // px between the top of its head and the ring over it: the stars go round there
export function finishDrawer({ ctx, want, colours, still }) {
  const FILTERS = "filter" in ctx;
  let mine = null; // the stand-in, drawn once
  const blows = []; // {x, y, at, size, el, dir, bits}
  const cracks = []; // {x, y, at}
  const over = new Map(); // foe id -> where its skull was last drawn
  const canvas = (w, h) => { const c = document.createElement("canvas"); c.width = w; c.height = h; return c; };
  function skullArt() {
    const img = want("adventure/ui/finish_skull.png");
    if (img) return { img, n: Math.max(1, Math.round(img.width / SKULL_PX)) };
    if (!mine) {
      mine = canvas(SKULL_PX, SKULL_PX);
      const c = mine.getContext("2d");
      SKULL.forEach((row, y) => { for (let x = 0; x < row.length; x++) if (row[x] !== ".") { c.fillStyle = { "#": INK, W: BONE, s: SHADE }[row[x]]; c.fillRect(x, y, 1, 1); } });
    }
    return { img: mine, n: 1 };
  }
  const STUNNED = stunDrawer({ ctx, want, still });
  /** Over a worn-down foe, the top of its head at y: stars round its head, and over them the skull in the gold ring that runs out
   * till it gets its breath back. Drawn by top(), over the light: it reads in a dark cave too. Returns how high it reaches. */
  const marks = [];
  function skull(x, y, f, now, { w = 24 } = {}) {
    marks.push({ x, y, f, now, w });
    over.set(f.id, { x, y: y - GAP - RING - SKULL_PX / 2 });
    return GAP + RING * 2 + 4;
  }
  /** Something that goes over the skull (a crown, the aim arrow): drawn after it. */
  const late = (draw) => { marks.push(draw); };
  function mark({ x, y, f, now, w }) {
    const calm = still(), low = f.fin.worn < 0.3 && !calm, beat = !calm && Math.floor(now / (low ? 160 : 500)) % 2; // (its two frames, 500 ms each; quicker as its time runs out; less movement: the first)
    if (calm || !(f.fin.down < 0.25)) STUNNED.stars(x, y + 3, now, { rx: w >= 40 ? 28 : w >= 32 ? 22 : 13, n: w >= 40 ? 5 : w >= 32 ? 4 : 3 }); // (they come out as it goes down)
    const cy = Math.round(y - GAP - RING), art = skullArt(), s = SKULL_PX, top = cy - s / 2 - (beat && art.n < 2 ? 1 : 0);
    STUNNED.ring(Math.round(x), cy, f.fin.worn, low && beat);
    ctx.drawImage(art.img, (art.n > 1 && beat ? 1 : 0) * SKULL_PX, 0, SKULL_PX, SKULL_PX, Math.round(x - s / 2), Math.round(top), s, s);
  }
  /** A finishing blow has landed (advcombat.js's "finish" event). */
  function hit(ev, element, time) {
    const size = blowSize(ev), dir = ev.dir || { x: 1, y: 0 }, a0 = Math.atan2(dir.y, dir.x), bits = [];
    for (let i = 0, n = Math.round(16 * size); i < n; i++) { // most fly the way the blow went, some all round; the same every time
      const r = ((i * 37 + (ev.foe || 0) * 11) % 100) / 100, r2 = ((i * 61 + 7) % 100) / 100;
      const ang = i % 3 ? a0 + (r - 0.5) * 2 : r * Math.PI * 2, v = (70 + r2 * 120) * Math.sqrt(size);
      bits.push({ vx: Math.cos(ang) * v, vy: Math.sin(ang) * v * 0.6 - 40 - r * 50, life: 0.28 + r2 * 0.2, s: 2 + (i % 3), c: i % 4 });
    }
    blows.push({ x: ev.x, y: ev.y - (ev.guardian ? 34 : 16), at: time, size, el: element && element !== "plain" ? element : "spark", bits }); // (a move of no element: the spark's look, as its other effects have)
    const o = over.get(ev.foe);
    if (o) cracks.push({ ...o, at: time });
    over.delete(ev.foe);
  }
  /** One frame of a strip as a small picture of its own, and the same shape in one colour. */
  function cel(art, i) {
    const c = canvas(art.size, art.size);
    c.getContext("2d").drawImage(art.img, i * art.size, 0, art.size, art.size, 0, 0, art.size, art.size);
    return c;
  }
  function flat(c, colour) {
    const o = canvas(c.width, c.height), g = o.getContext("2d");
    g.drawImage(c, 0, 0); g.globalCompositeOperation = "source-in"; g.fillStyle = colour; g.fillRect(0, 0, c.width, c.height);
    return o;
  }
  let whole = null; // {id, img}: a guardian's frame in white, made once as it falls
  const white = (f, fr) => {
    if (!whole || whole.id !== f.id) {
      const w = fr.wide || fr.size, c = canvas(w, fr.size);
      c.getContext("2d").drawImage(fr.img, fr.sx, 0, w, fr.size, 0, 0, w, fr.size);
      whole = { id: f.id, img: flat(c, BONE) };
    }
    return whole.img;
  };
  const cels = new Map(); // foe id -> {body, white, fog}: made once as it falls
  /** Where a thrown foe is `t` (0 to 1) into its fall, from where it stood. */
  const flight = (f, t) => ({ x: f.fell.dir.x * 44 * out(t), y: f.fell.dir.y * 22 * out(t), z: Math.sin(Math.PI * clamp01(t * 1.1)) * 16, turn: (f.fell.dir.x < 0 ? -1 : 1) * 1.1 * out(t) });
  const FLASH = 0.14; // of its fall: white
  /** A foe with a strip, finished: struck white, then thrown. `art` its hurt (or idle) strip, null while that loads. */
  function thrown(f, art, x, y) {
    const t = f.leaveT, calm = still();
    if (!art) return;
    let c = cels.get(f.id);
    if (!c) { const body = cel(art, Math.min(art.n - 1, art.n >> 1)); c = { body, white: flat(body, BONE), fog: flat(body, "#a884f3") }; cels.set(f.id, c); if (cels.size > 24) cels.delete(cels.keys().next().value); }
    const s = art.size, face = f.face > 0 ? -1 : 1;
    const put = (img, dx, dy, turn, sx = 1, sy = 1) => { ctx.save(); ctx.translate(Math.round(x + dx), Math.round(y + dy - s / 2)); if (turn) ctx.rotate(turn); ctx.scale(face * sx, sy); ctx.drawImage(img, -Math.round(s / 2), -Math.round(s / 2) + 2); ctx.restore(); };
    const pieces = (img, dx, dy, far) => { // the picture in 3 x 3 pieces flying apart
      const p = Math.ceil(s / 3);
      for (let i = 0; i < 9; i++) {
        const cx = (i % 3) - 1, cy = Math.floor(i / 3) - 1, wob = ((i * 29) % 7) - 3;
        const px = x + dx + face * (cx * p - p / 2) - (face < 0 ? p : 0) + (cx * 20 + wob) * far, py = y + dy - s + 2 + (cy + 1) * p + (cy * 14 - 10) * far + 26 * far * far;
        ctx.save(); ctx.translate(Math.round(px), Math.round(py)); if (face < 0) { ctx.translate(p, 0); ctx.scale(-1, 1); }
        ctx.drawImage(img, (i % 3) * p, Math.floor(i / 3) * p, p, p, 0, 0, p, p); ctx.restore();
      }
    };
    ctx.save();
    if (calm) { ctx.globalAlpha = 1 - t; put(c.body, 0, 0, 0); ctx.restore(); return; }
    if (t < FLASH) { put(c.white, f.fell.dir.x * 3, 0, 0, 1.12, 0.92); ctx.restore(); return; }
    const u = (t - FLASH) / (1 - FLASH), p = flight(f, u);
    if (f.making) { ctx.globalAlpha = Math.min(1, (1 - u) / 0.35); pieces(c.body, p.x, p.y - p.z * 0.5, out(u)); }
    else {
      ctx.globalAlpha = Math.min(1, (1 - u) / 0.45); put(c.body, p.x, p.y - p.z, p.turn);
      ctx.globalAlpha = 0.75 * (1 - u); pieces(c.fog, p.x * 0.4, p.y * 0.4, out(u) * 1.3);
    }
    ctx.restore();
  }
  /** Round a foe drawn some other way (one built from parts, a stand-in shape): the same white, the same throw. */
  function around(f, x, y, draw, stay = false) {
    const t = f.leaveT, calm = still();
    ctx.save();
    const lit = !calm && t < FLASH * (stay ? 0.5 : 1);
    if (lit) ctx.filter = "brightness(4) saturate(0)"; // (where a browser has no filters, the light over it below)
    else if (!calm && !stay) { const p = flight(f, (t - FLASH) / (1 - FLASH)); ctx.translate(Math.round(p.x), Math.round(p.y - p.z)); ctx.translate(x, y - 14); ctx.rotate(p.turn * 0.5); ctx.translate(-x, -(y - 14)); }
    const r = draw();
    ctx.restore();
    if (lit && !FILTERS) { ctx.save(); ctx.globalAlpha = 0.75; ctx.fillStyle = BONE; ctx.beginPath(); ctx.ellipse(x, y - 14, 15, 14, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore(); }
    return r;
  }
  /** Over everything that stands, and over the light: the skulls, the bursts and the cracked skulls. */
  function top(time) {
    const calm = still();
    for (const m of marks.splice(0)) if (typeof m === "function") m(); else mark(m);
    for (let i = blows.length - 1; i >= 0; i--) {
      const b = blows[i], t = time - b.at, C = [colours[b.el] || colours.plain, HI[b.el] || HI.plain, BONE, colours[b.el] || colours.plain];
      if (t > 0.5 || t < 0) { blows.splice(i, 1); continue; }
      const k = calm ? 0.55 : out((t + 0.05) / 0.22), fade = calm ? 1 - t / 0.5 : 1 - clamp01((t - 0.08) / 0.2);
      if (fade > 0) { // the rays: a white heart, eight long splinters of light in the element's colour
        ctx.save(); ctx.globalAlpha = fade;
        for (let j = 0; j < 8; j++) {
          const ang = (j / 8) * Math.PI * 2 + 0.2, long = (j % 2 ? 24 : 36) * b.size, r0 = 6 + long * 0.5 * k, r1 = 8 + long * k, w = Math.max(1, Math.round((j % 2 ? 2 : 3) * Math.sqrt(b.size)));
          for (let r = r0; r < r1; r += 1) { ctx.fillStyle = r < r0 + (r1 - r0) * 0.45 ? BONE : C[j % 2]; const ww = r > r1 - 4 ? 1 : w; ctx.fillRect(Math.round(b.x + Math.cos(ang) * r), Math.round(b.y + Math.sin(ang) * r * 0.75), ww, ww); }
        }
        ctx.restore();
      }
      if (calm) continue;
      for (const p of b.bits) {
        if (t >= p.life) continue;
        ctx.globalAlpha = Math.min(1, (p.life - t) / 0.12);
        ctx.fillStyle = C[p.c];
        ctx.fillRect(Math.round(b.x + p.vx * t), Math.round(b.y + p.vy * t + 210 * t * t), p.s, p.s);
      }
      ctx.globalAlpha = 1;
    }
    for (let i = cracks.length - 1; i >= 0; i--) {
      const c = cracks[i], t = time - c.at, art = skullArt(), half = SKULL_PX / 2;
      if (t > 0.45 || t < 0) { cracks.splice(i, 1); continue; }
      const g = calm ? 3 : 1 + out(t / 0.45) * 11, up = calm ? 0 : Math.round(-10 * (t / 0.45) + 60 * t * t);
      ctx.save(); ctx.globalAlpha = Math.min(1, (0.45 - t) / 0.18);
      for (const sd of [-1, 1]) { // split down the middle, each half tipping away
        ctx.save(); ctx.translate(Math.round(c.x + sd * (g + half / 2)), Math.round(c.y + SKULL_PX / 2 + up)); if (!calm) ctx.rotate(sd * Math.min(0.6, t * 2.2));
        ctx.drawImage(art.img, sd < 0 ? 0 : half, 0, half, SKULL_PX, -half / 2, -SKULL_PX / 2, half, SKULL_PX); ctx.restore();
      }
      ctx.restore();
    }
  }
  return { skull, stunned: STUNNED.around, late, hit, thrown, around, white, top };
}
