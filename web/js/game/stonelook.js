// The stone and bronze look of the battle screen (prototype battle_stone, with battle_same and papyrus_cards; the owner,
// 2026-12-28). The wall is one small picture, a pixel of it to a game pixel, shown three times as large with nothing
// smoothed: the stone and its light, the bronze, the vine, the tablets, Jump and Auto aim. The page's own buttons, bars and
// words lie over it, in the places stonelayout.js gives (css/stone.css), so everything is pressed and read as before.
//
//   stoneLook(el, {loadImage, calm})  for the battle's screen `el` (.live-wrap)
//     .tick(now, v)   each frame, the battle's picture `v`: paints only when something changed, or a step of the light is due
//     .lay()          the screen has another size or shows something else
//     .fill(side, k)  the width of a health bar `k` 0..1 full, in whole pixels
//     .stop()
// The pieces are one sheet (tools/game_art/pack_stone.py -> stonesheet.js), fetched once for all battles.

import { STONE } from "./stonesheet.js";
import { FRIEZE, handStep, isWide, layoutOf, mirrored, stepOf } from "./stonelayout.js";

const FILE = "battle/ui/stone.png";
let sheet = null, asked = null;
const urls = new Map();
export const stoneLoaded = () => !!sheet;
export function loadStone(loadImage) {
  if (!asked) asked = Promise.resolve(loadImage(FILE)).then((img) => { sheet = img || null; if (!sheet) asked = null; return !!sheet; }, () => { asked = null; return false; });
  return asked;
}
const canvasOf = (w, h) => Object.assign(document.createElement("canvas"), { width: w, height: h });
/** A piece for the stylesheet. */
function urlOf(name) {
  if (!urls.has(name)) {
    const [x, y, w, h] = STONE[name], c = canvasOf(w, h);
    c.getContext("2d").drawImage(sheet, x, y, w, h, 0, 0, w, h);
    urls.set(name, `url("${c.toDataURL()}")`);
  }
  return urls.get(name);
}

// ----- drawing, in game pixels -----
const put = (g, name, x, y) => { const p = STONE[name]; g.drawImage(sheet, p[0], p[1], p[2], p[3], x, y, p[2], p[3]); };
/** A piece of nine parts with corners of `c`, its edges and its middle repeated, never stretched. */
function nine(g, name, x, y, w, h, c, hollow = false) {
  const [sx, sy, sw, sh] = STONE[name];
  const cuts = (at, size, all) => { // [from in the piece, to on the wall, length]
    const out = [[0, at, c]], mid = size - 2 * c;
    for (let d = 0; d < all - 2 * c; d += mid) out.push([c, at + c + d, Math.min(mid, all - 2 * c - d)]);
    out.push([size - c, at + all - c, c]);
    return out;
  };
  const xs = cuts(x, sw, w), ys = cuts(y, sh, h);
  ys.forEach(([fy, ty, th], j) => xs.forEach(([fx, tx, tw], i) => {
    if (hollow && i > 0 && j > 0 && i < xs.length - 1 && j < ys.length - 1) return;
    if (tw > 0 && th > 0) g.drawImage(sheet, sx + fx, sy + fy, tw, th, tx, ty, tw, th);
  }));
}
function tiled(g, name, x, y, w, h) {
  const [sx, sy, sw, sh] = STONE[name];
  for (let ty = Math.floor(y / sh) * sh; ty < y + h; ty += sh) for (let tx = Math.floor(x / sw) * sw; tx < x + w; tx += sw) {
    const l = Math.max(tx, x), t = Math.max(ty, y), r = Math.min(tx + sw, x + w), b = Math.min(ty + sh, y + h);
    if (r > l && b > t) g.drawImage(sheet, sx + l - tx, sy + t - ty, r - l, b - t, l, t, r - l, b - t);
  }
}
function within(g, path, draw) { g.save(); g.beginPath(); path(g); g.clip(); draw(); g.restore(); }
/** What lies within `far` pixels of the box `b`; with `edge` more, every second 2 by 2 square. */
function around(g, b, far, edge, W, H) {
  for (let y = Math.max(0, b.y - far - edge); y < Math.min(H, b.y + b.h + far + edge); y++) {
    const dy = Math.max(b.y - y, 0, y - (b.y + b.h - 1)), at = (r) => (dy > r ? -1 : Math.floor(Math.sqrt(r * r - dy * dy)));
    const solid = at(far), all = at(far + edge);
    if (solid >= 0) g.rect(b.x - solid, y, b.w + 2 * solid, 1);
    for (let d = Math.max(solid, 0) + (solid < 0 ? 0 : 1); d <= all; d++) for (const x of [b.x - d, b.x + b.w - 1 + d]) if (((x >> 1) + (y >> 1)) % 2 === 0) g.rect(x, y, 1, 1);
    if (solid < 0 && all >= 0) for (let x = b.x; x < b.x + b.w; x++) if (((x >> 1) + (y >> 1)) % 2 === 0) g.rect(x, y, 1, 1);
  }
}
/** The stone and the light on it. */
export function paintStone(g, L, W, H, core) {
  tiled(g, L.wide ? "ground_name" : "ground_dark", 0, 0, W, H);
  if (!L.wide) tiled(g, "ground_name", 0, 0, W, 10);
  const p = L.pool;
  within(g, (c) => around(c, p, 0, 3, W, H), () => tiled(g, "ground_pool", p.x - 3, p.y - 3, p.w + 6, p.h + 6));
  const l = L.lamp, r = core + 2;
  within(g, (c) => around(c, l, core, 2, W, H), () => tiled(g, "ground_core", l.x - r, l.y - r, l.w + 2 * r, l.h + 2 * r));
}
/** Bronze by the light: `draw("near" | "mid" | "far")`, each where it belongs. */
function bronze(g, L, r, draw) {
  const p = L.pool, near = (x0, y0) => Math.hypot(Math.max(p.x - x0, 0, x0 - p.x - p.w + 1), Math.max(p.y - y0, 0, y0 - p.y - p.h + 1));
  const cx = [Math.max(r.x, Math.min(p.x, r.x + r.w - 1)), r.x, r.x + r.w - 1], cy = [Math.max(r.y, Math.min(p.y, r.y + r.h - 1)), r.y, r.y + r.h - 1];
  const all = cx.flatMap((x) => cy.map((y) => near(x, y))), zone = (d) => (d <= 6 ? 0 : d <= 45 ? 1 : 2), from = zone(Math.min(...all)), to = zone(Math.max(...all));
  if (to === 2) draw("far");
  for (const [z, name, far] of [[1, "mid", 45], [0, "near", 6]]) {
    if (z > to || z < from) continue;
    if (from === to || z === to) draw(name);
    else within(g, (c) => c.rect(p.x - far, p.y - far, p.w + 2 * far, p.h + 2 * far), () => draw(name));
  }
}
const JUMP = (g, name, r) => {
  const [sx, sy] = STONE[name];
  g.drawImage(sheet, sx, sy, 30, 16, r.x, r.y, 30, 16);
  for (let x = 30; x < r.w - 30; x++) g.drawImage(sheet, sx + 30, sy, 1, 16, r.x + x, r.y, 1, 16);
  g.drawImage(sheet, sx + 34, sy, 30, 16, r.x + r.w - 30, r.y, 30, 16);
};
/** The vine along `r`, brightest over the lamp; `mood` "lit" on a win, "side" (quiet all along) on a loss. */
export function paintVine(g, r, mood = "") {
  const strip = (name, x0, x1, dots) => within(g, (c) => {
    if (!dots) c.rect(x0, r.y, x1 - x0, r.h);
    else for (let y = r.y; y < r.y + r.h; y++) for (let x = x0; x < x1; x++) if (((x >> 1) + (y >> 1)) % 2 === 0) c.rect(x, y, 1, 1);
  }, () => { for (let x = r.x; x < r.x + r.w; x += FRIEZE.w) put(g, name, x, r.y); });
  if (mood) { strip(`frieze_${mood}`, r.x, r.x + r.w); return; }
  const mid = r.x + Math.floor(r.w / 2), a = Math.max(r.x, mid - 34), b = Math.min(r.x + r.w, mid + 35);
  strip("frieze_side", r.x, r.x + r.w);
  strip("frieze_mid", a, b);
  strip("frieze_mid", Math.max(r.x, a - 4), a, true);
  strip("frieze_mid", b, Math.min(r.x + r.w, b + 4), true);
}
/** Everything but the stone itself. `s`: how Jump and Auto aim stand. */
export function paintWall(g, L, s) {
  let cracks = 0;
  const tablet = (r, kind = "sunk") => {
    if (!r) return;
    bronze(g, L, r, (z) => nine(g, `tablet_${kind}_${z}`, r.x, r.y, r.w, r.h, 2));
    const n = cracks++; // (no two beside each other alike: another of the three, turned round, further along)
    if (r.w < 40) return;
    within(g, (c) => c.rect(r.x + 2, r.y + 2, r.w - 4, r.h - 4), () => {
      const name = `tablet_cracks_${(n % 3) + 1}`, x = n % 2 ? r.x + r.w - 43 : r.x + 3, up = n % 4 > 1;
      g.save(); g.translate(n % 2 ? x + 40 : x, up ? r.y + r.h - 2 : r.y + 2); g.scale(n % 2 ? -1 : 1, up ? -1 : 1); put(g, name, 0, 0); g.restore();
    });
  };
  const rail = (r) => { if (r) bronze(g, L, r, (z) => nine(g, `bar_frame_${z}`, r.x, r.y, r.w, r.h, 1)); };
  const small = (r) => { if (r) nine(g, "button_small", r.x, r.y, r.w, r.h, 3); };
  const f = L.frame;
  bronze(g, L, f, (z) => nine(g, `frame_${z}`, f.x, f.y, f.w, f.h, 5, true));
  bronze(g, L, f, (z) => { // (one teal line, the frame's fifth pixel)
    g.fillStyle = z === "far" ? "#0b5e65" : "#0b8a8f";
    for (const [x, y, w, h] of [[f.x + 4, f.y + 4, f.w - 8, 1], [f.x + 4, f.y + f.h - 5, f.w - 8, 1], [f.x + 4, f.y + 4, 1, f.h - 8], [f.x + f.w - 5, f.y + 4, 1, f.h - 8]]) g.fillRect(x, y, w, h);
  });
  for (const [k, x, y] of [["tl", f.x, f.y - 4], ["tr", f.x + f.w - 9, f.y - 4], ["bl", f.x, f.y + f.h - 5], ["br", f.x + f.w - 9, f.y + f.h - 5]]) bronze(g, L, { x, y, w: 9, h: 9 }, (z) => put(g, `clasp_${k}_${z}`, x, y));
  g.fillStyle = "#2e222f";
  g.fillRect(L.pic.x, L.pic.y, L.pic.w, L.pic.h);
  (L.reliefs || []).forEach((r, i) => { g.save(); if (i) { g.translate(r.x + r.w, r.y); g.scale(-1, 1); put(g, "wall_relief", 0, 0); } else put(g, "wall_relief", r.x, r.y); g.restore(); });
  rail(L.meBar); rail(L.foeBar);
  small(L.pause); small(L.exit); small(L.undo); small(L.gear);
  if (L.frieze) paintVine(g, L.frieze);
  tablet(L.status); tablet(L.prog); tablet(L.clock);
  if (L.prog) rail({ x: L.prog.x + 3, y: L.prog.y + 3, w: L.prog.w - 6, h: 5 });
  tablet(L.turn, "raised"); tablet(L.match); tablet(L.secs);
  if (L.jump) {
    JUMP(g, `jump_${s.jump}`, L.jump);
    const o = s.jump === "pressed" ? 1 : 0, r = L.jump;
    put(g, "jump_feather", r.x + Math.floor(r.w / 2) - 22, r.y + 4 + o);
    for (let i = 0; i < s.pips; i++) put(g, i < s.left ? "jump_pip" : "jump_pip_used", r.x + r.w - 16 - i * 8, r.y + 5 + o);
  }
  if (L.aim) put(g, s.aim ? "aim_on" : "aim_off", L.aim.x, L.aim.y);
  if (L.slab) { paintSlab(g, L.slab); rail(L.time); }
}
export function paintSlab(g, r, mood = "") {
  nine(g, `slab${mood && `_${mood}`}`, r.x, r.y, r.w, r.h, 4);
  const [sx, sy, sw, sh] = STONE.slab_face;
  for (let y = 0; y < r.h - 8; y += sh) for (let x = 0; x < r.w - 8; x += sw) { const w = Math.min(sw, r.w - 8 - x), h = Math.min(sh, r.h - 8 - y); g.drawImage(sheet, sx, sy, w, h, r.x + 4 + x, r.y + 4 + y, w, h); }
}

// ----- the light -----
export const BREATH = [6, 8, 10, 8], BREATH_MS = 1500; // (how far the core reaches; still at 8 with less movement)
const DUST = ["#e4d2aa", "#c7dcd0", "#e4d2aa", "#c7dcd0"];
/** Where the four bits of dust are after `s` seconds: a pixel a second, up and to the side, over the stone round the lamp. */
export const dustAt = (L, s) => DUST.map((_, i) => ({ x: L.lamp.x + ((i * 37 + 11 + Math.floor((s + i * 5) / 3)) % Math.max(1, L.lamp.w)), y: L.lamp.y + L.lamp.h + 6 - ((s + i * 23) % Math.max(12, L.lamp.h)) }));

/** What the stylesheet needs as pictures of their own: what lies on the battle's picture, or changes size with its words. */
const PIECES = ["tablet_sunk_mid", "tablet_raised_near", "tablet_pressed_near", "bar_frame_mid", "fill_health", "fill_health_low", "fill_progress", "button_plain", "button_main", "answer_right", "answer_wrong", "answer_pressed",
  "sign_tick", "sign_cross", "sign_letters", "team_dot", "team_dot_out", "slot_empty", "slot_filled", "slot_rare", "slab_face", "icon_pause", "icon_close", "icon_clock", "icon_undo", "icon_sliders"];

export function stoneLook(el, { loadImage, calm = () => false }) {
  const wall = canvasOf(1, 1), g = wall.getContext("2d");
  wall.className = "st-wall";
  wall.setAttribute("aria-hidden", "true");
  const pads = document.createElement("i"); // (how far a phone's own bars reach in)
  pads.className = "st-inset";
  el.prepend(wall, pads);
  el.classList.add("stone");
  let L = null, M = null, over = null, key = "", drawn = "", stopped = false, st = 3, rtl = false, size = [0, 0], inset = [0, 0];
  const state = { jump: "normal", left: 0, pips: 0, aim: true, boss: false };
  const has = (q) => { const x = el.querySelector(q); return !!x && !x.hidden; };
  /** What the screen shows, in one word. */
  const nowOf = () => (!el.classList.contains("rp-on") ? "fight" : el.querySelector(".lb-quiz.rp-dock:not([hidden]) .lbq") ? "choice" : "card");

  function lay() {
    if (stopped) return;
    const w = el.clientWidth, h = el.clientHeight;
    if (!w || !h) return;
    st = stepOf(window.devicePixelRatio || 1);
    rtl = getComputedStyle(el).direction === "rtl";
    size = [w, h];
    const r = getComputedStyle(pads);
    inset = [Math.ceil((parseFloat(r.paddingTop) || 0) / st), Math.ceil((parseFloat(r.paddingBottom) || 0) / st)];
    const W = Math.floor(w / st), H = Math.floor((h + 2) / st) - inset[0] - inset[1];
    const turn = el.querySelector(".lbq-turn"), now = nowOf();
    L = layoutOf(W, H, { now, wide: isWide(w, h), jump: has(".adv-jump.bar"), aim: has(".lb-aimtog"), pause: el.dataset.pause !== "no", boss: state.boss, turn: turn && turn.classList.contains("foe") ? "foe" : "me", hints: now === "choice" && [...el.querySelectorAll(".lbq-hint")].some((b) => !b.hidden) });
    M = rtl ? mirrored(L) : L;
    el.dataset.stone = now;
    el.dataset.hints = L.hints ? "yes" : "no";
    el.style.setProperty("--st", `${st}px`);
    for (const k of ["me", "foe", "meBar", "foeBar", "pause", "exit", "pic", "jump", "aim", "hand", "status", "card", "dock", "turn", "match", "secs", "hints", "slab", "time"]) {
      const b = M[k];
      if (!b) continue;
      for (const [d, v] of [["x", b.x], ["y", b.y + inset[0]], ["w", b.w], ["h", b.h]]) el.style.setProperty(`--${k}-${d}`, `${v * st}px`);
    }
    if (L.hand) { const px = (L.hand.k * st) / 3; el.style.setProperty("--st-card", `${px}px`); el.style.setProperty("--st-fan", `${handStep(px, L.cw * st - 6)}px`); }
    if (L.prog) el.style.setProperty("--prog-w", `${(L.prog.w - 8) * st}px`);
    if (L.answers) el.style.setProperty("--ans-w", `${L.answers[0].w * st}px`);
    over = null;
    paint(true);
  }

  function paint(all = false) {
    if (!sheet || !L || stopped) return;
    const w = Math.ceil(size[0] / st) + 1, h = Math.ceil(size[1] / st) + 1;
    if (wall.width !== w || wall.height !== h) { wall.width = w; wall.height = h; over = null; }
    wall.style.width = `${w * st}px`;
    wall.style.height = `${h * st}px`;
    const turned = (c, draw) => { c.save(); if (rtl) { c.translate(L.W, inset[0]); c.scale(-1, 1); } else c.translate(0, inset[0]); draw(); c.restore(); };
    const say = JSON.stringify([state, key]);
    if (!over || drawn !== say || all) {
      drawn = say;
      if (!over) over = canvasOf(w, h);
      const o = over.getContext("2d");
      o.clearRect(0, 0, w, h);
      turned(o, () => paintWall(o, L, state));
    }
    const still = calm(), s = Math.floor(performance.now() / 1000);
    g.imageSmoothingEnabled = false;
    if (inset[0]) tiled(g, L.wide ? "ground_name" : "ground_dark", 0, 0, w, inset[0]);
    turned(g, () => paintStone(g, L, w, h, still ? 8 : BREATH[Math.floor(performance.now() / BREATH_MS) % BREATH.length]));
    g.drawImage(over, 0, 0);
    turned(g, () => dustAt(L, still ? 0 : s).forEach((d, i) => { g.fillStyle = DUST[i]; g.fillRect(d.x, d.y, 1, 1); }));
  }

  loadStone(loadImage).then((ok) => {
    if (!ok || stopped) return;
    for (const n of PIECES) el.style.setProperty(`--sp-${n.replace(/_/g, "-")}`, urlOf(n));
    el.classList.add("st-in");
    lay();
  });
  const seen = new ResizeObserver(lay);
  seen.observe(el);
  // (a card opens or closes, a question comes up: laid out before the browser shows it, so the picture never jumps twice)
  const watch = new MutationObserver(() => { const k = shape(); if (k !== key) { key = k; lay(); } });
  watch.observe(el, { attributes: true, attributeFilter: ["class"] });
  const shape = () => `${nowOf()}|${has(".adv-jump.bar")}|${has(".lb-aimtog")}|${state.boss}|${el.dataset.pause || ""}|${el.querySelector(".lbq-turn.foe") ? "foe" : ""}|${el.querySelector(".lbq") ? 1 : 0}`;
  let beat = -1;
  return {
    lay, paint,
    /** For the end card's own piece of wall. */
    step: () => st, loaded: () => !!sheet,
    fill: (side, k) => { const b = L && L[side === "me" ? "meBar" : "foeBar"]; return b ? `${Math.round(Math.max(0, Math.min(1, k)) * (b.w - 2)) * st}px` : `${Math.round(k * 100)}%`; },
    tick(now, v) {
      if (stopped || !sheet) return;
      const j = v && v.adv && v.adv.jump, a = v && v.adv, foe = a && a.engaged != null ? (a.foes || []).find((f) => f.id === a.engaged) : null;
      const next = { jump: !j ? "normal" : j.up ? "pressed" : j.can ? "normal" : "resting", pips: j && j.of > 1 ? j.of : 0, left: j ? Math.max(0, j.of - j.n) : 0, aim: state.aim, boss: !!(foe && (foe.guardian || foe.boss)) || !!(v && v.raid) };
      let changed = false;
      for (const k in next) if (state[k] !== next[k]) { state[k] = next[k]; changed = true; }
      if (Math.floor(now / 250) !== beat || changed) {
        const was = beat;
        beat = Math.floor(now / 250);
        const k = shape();
        if (k !== key) { key = k; lay(); return; }
        // (the light moves in steps, once a second at most: the frames between cost nothing)
        if (changed || (!calm() && Math.floor(was / 4) !== Math.floor(beat / 4))) paint();
      }
    },
    aim(on) { if (state.aim !== on) { state.aim = on; paint(); } },
    stop() { stopped = true; seen.disconnect(); watch.disconnect(); },
  };
}

/** The wall behind a fight's end, from `top` game pixels over its slab down to the foot of the screen: the vine, the slab,
 *  the light, which rises once on a win and stays low on a loss. Returns the way to stop. */
export function endWall(canvas, { W, H, slab, mood, step, calm = false }) {
  if (!sheet) return () => {};
  const g = canvas.getContext("2d"), L = { wide: false, lamp: slab, pool: { x: 0, y: 0, w: W, h: H } };
  canvas.width = W; canvas.height = H;
  canvas.style.width = `${W * step}px`; canvas.style.height = `${H * step}px`;
  const draw = (core) => {
    tiled(g, "ground_pool", 0, 0, W, H);
    within(g, (c) => around(c, slab, core, 2, W, H), () => tiled(g, "ground_core", 0, 0, W, H));
    if (mood === "lose") within(g, (c) => c.rect(0, 0, W, Math.max(0, slab.y - 18)), () => tiled(g, "ground_dark", 0, 0, W, H));
    if (slab.y >= FRIEZE.h + 3) paintVine(g, { x: slab.x, y: slab.y - 17, w: slab.w, h: FRIEZE.h }, mood === "win" ? "lit" : mood === "lose" ? "side" : "");
    paintSlab(g, slab, mood);
  };
  const rise = mood === "win" ? [8, 9, 10, 11, 12, 13, 14] : [mood === "lose" ? 4 : 8];
  draw(calm ? rise[rise.length - 1] : rise[0]);
  if (calm || rise.length === 1) return () => {};
  let i = 0;
  const timer = setInterval(() => { draw(rise[++i]); if (i === rise.length - 1) clearInterval(timer); }, 1000 / (rise.length - 1));
  return () => clearInterval(timer);
}
