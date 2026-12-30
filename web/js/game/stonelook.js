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
import { ART, handStep, inArt, isWide, layoutOf, mirrored, stepOf } from "./stonelayout.js";

export const FILE = "battle/ui/stone.png";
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
/** The raised tablet with a face to press (the owner, 2026-12-29: "needs to be our brands blue when a pressable button shows
 *  up"): the same bronze, its stone in the brand's teal, lit from above and shaded at its foot; and the same pushed in. */
export const TEAL = { up: { edge: "#8ff8e2", face: "#2bb8c6", foot: "#0b8a8f" }, down: { edge: "#0b8a8f", face: "#1fa3b0", foot: "#2bb8c6" } };
function tealOf(k) {
  const name = `teal_${k}`;
  if (!urls.has(name)) {
    const [x, y, w, h] = STONE.tablet_raised_near, c = canvasOf(w, h), q = c.getContext("2d");
    q.drawImage(sheet, x, y, w, h, 0, 0, w, h);
    for (const [part, top, tall] of [["edge", 2, 1], ["face", 3, h - 6], ["foot", h - 3, 1]]) { q.fillStyle = TEAL[k][part]; q.fillRect(2, top, w - 4, tall); }
    urls.set(name, `url("${c.toDataURL()}")`);
  }
  return urls.get(name);
}

/** How many pixels of a piece are its corner: they go with the sheet. */
export const CUT = { tablet: 4, bar: 2, button: 4, main: 5, frame: 8, slab: 6, jump: 30, clasp: 2 };
const sizeOf = (name) => ({ w: STONE[name][2], h: STONE[name][3] });

// ----- drawing, in pixels of the pieces (a layout's own numbers times L.k) -----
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
  const u = (n) => Math.round(n * (L.k || 1));
  if (!L.wide) tiled(g, "ground_name", 0, 0, W, u(10));
  const p = L.pool;
  within(g, (c) => around(c, p, 0, 3, W, H), () => tiled(g, "ground_pool", p.x - 3, p.y - 3, p.w + 6, p.h + 6));
  const l = L.lamp, r = u(core) + 2;
  within(g, (c) => around(c, l, u(core), 2, W, H), () => tiled(g, "ground_core", l.x - r, l.y - r, l.w + 2 * r, l.h + 2 * r));
}
/** Bronze by the light: `draw("near" | "mid" | "far")`, each where it belongs. */
function bronze(g, L, r, draw) {
  const p = L.pool, k = L.k || 1, near = (x0, y0) => Math.hypot(Math.max(p.x - x0, 0, x0 - p.x - p.w + 1), Math.max(p.y - y0, 0, y0 - p.y - p.h + 1));
  const cx = [Math.max(r.x, Math.min(p.x, r.x + r.w - 1)), r.x, r.x + r.w - 1], cy = [Math.max(r.y, Math.min(p.y, r.y + r.h - 1)), r.y, r.y + r.h - 1];
  const all = cx.flatMap((x) => cy.map((y) => near(x, y))), zone = (d) => (d <= 3.4 * k ? 0 : d <= 46.7 * k ? 1 : 2), from = zone(Math.min(...all)), to = zone(Math.max(...all));
  if (to === 2) draw("far");
  for (const [z, name, far] of [[1, "mid", Math.round(46.7 * k)], [0, "near", Math.round(3.4 * k)]]) {
    if (z > to || z < from) continue;
    if (from === to || z === to) draw(name);
    else within(g, (c) => c.rect(p.x - far, p.y - far, p.w + 2 * far, p.h + 2 * far), () => draw(name));
  }
}
const JUMP = (g, name, r) => {
  const [sx, sy, w, h] = STONE[name], c = CUT.jump;
  g.drawImage(sheet, sx, sy, c, h, r.x, r.y, c, h);
  for (let x = c; x < r.w - c; x++) g.drawImage(sheet, sx + c, sy, 1, h, r.x + x, r.y, 1, h);
  g.drawImage(sheet, sx + w - c, sy, c, h, r.x + r.w - c, r.y, c, h);
};
/** The vine along `r`, brightest over the lamp; `mood` "lit" on a win, "side" (quiet all along) on a loss. */
export function paintVine(g, r, mood = "", k = 1) {
  const long = sizeOf("frieze_mid").w;
  const strip = (name, x0, x1, dots) => within(g, (c) => {
    if (!dots) c.rect(x0, r.y, x1 - x0, r.h);
    else for (let y = r.y; y < r.y + r.h; y++) for (let x = x0; x < x1; x++) if (((x >> 1) + (y >> 1)) % 2 === 0) c.rect(x, y, 1, 1);
  }, () => { for (let x = r.x; x < r.x + r.w; x += long) put(g, name, x, r.y); });
  if (mood) { strip(`frieze_${mood}`, r.x, r.x + r.w); return; }
  const mid = r.x + Math.floor(r.w / 2), a = Math.max(r.x, mid - Math.round(34 * k)), b = Math.min(r.x + r.w, mid + Math.round(35 * k));
  strip("frieze_side", r.x, r.x + r.w);
  strip("frieze_mid", a, b);
  strip("frieze_mid", Math.max(r.x, a - 4), a, true);
  strip("frieze_mid", b, Math.min(r.x + r.w, b + 4), true);
}
/** Everything but the stone itself. `s`: how Jump and Auto aim stand. */
export function paintWall(g, L, s) {
  const k = L.k || 1, u = (n) => Math.round(n * k);
  let cracks = 0;
  const tablet = (r, kind = "sunk") => {
    if (!r) return;
    bronze(g, L, r, (z) => nine(g, `tablet_${kind}_${z}`, r.x, r.y, r.w, r.h, CUT.tablet));
    const n = cracks++, c0 = CUT.tablet, cw = sizeOf("tablet_cracks_1").w; // (no two beside each other alike: another of the three, turned round, further along)
    if (r.w < cw) return;
    within(g, (c) => c.rect(r.x + c0, r.y + c0, r.w - 2 * c0, r.h - 2 * c0), () => {
      const name = `tablet_cracks_${(n % 3) + 1}`, x = n % 2 ? r.x + r.w - cw - 3 : r.x + 3, up = n % 4 > 1;
      g.save(); g.translate(n % 2 ? x + cw : x, up ? r.y + r.h - c0 : r.y + c0); g.scale(n % 2 ? -1 : 1, up ? -1 : 1); put(g, name, 0, 0); g.restore();
    });
  };
  const rail = (r) => { if (r) bronze(g, L, r, (z) => nine(g, `bar_frame_${z}`, r.x, r.y, r.w, r.h, CUT.bar)); };
  const small = (r) => { if (r) nine(g, "button_small", r.x, r.y, r.w, r.h, CUT.button); };
  const f = L.frame;
  bronze(g, L, f, (z) => nine(g, `frame_${z}`, f.x, f.y, f.w, f.h, CUT.frame, true));
  const q = sizeOf("clasp_tl_mid"), o4 = CUT.clasp;
  for (const [c, x, y] of [["tl", f.x - o4, f.y - o4], ["tr", f.x + f.w - q.w + o4, f.y - o4], ["bl", f.x - o4, f.y + f.h - q.h + o4], ["br", f.x + f.w - q.w + o4, f.y + f.h - q.h + o4]]) bronze(g, L, { x, y, ...q }, (z) => put(g, `clasp_${c}_${z}`, x, y));
  g.fillStyle = "#2e222f";
  g.fillRect(L.pic.x, L.pic.y, L.pic.w, L.pic.h);
  (L.reliefs || []).forEach((r, i) => { g.save(); if (i) { g.translate(r.x + r.w, r.y); g.scale(-1, 1); put(g, "wall_relief", 0, 0); } else put(g, "wall_relief", r.x, r.y); g.restore(); });
  rail(L.meBar); rail(L.foeBar);
  small(L.pause); small(L.exit); small(L.undo); small(L.gear);
  if (L.frieze) paintVine(g, L.frieze, "", k);
  tablet(L.status); tablet(L.prog); tablet(L.clock);
  if (L.prog) rail(L.progBar);
  tablet(L.head); tablet(L.turn, "raised"); tablet(L.match); tablet(L.secs);
  if (L.jump) {
    JUMP(g, `jump_${s.jump}`, L.jump);
    const o = s.jump === "pressed" ? 1 : 0, r = L.jump;
    put(g, "jump_feather", r.x + Math.floor(r.w / 2) - u(L.crew ? 20 : 22), r.y + u(4) + o);
    for (let i = 0; i < s.pips; i++) put(g, i < s.left ? "jump_pip" : "jump_pip_used", r.x + Math.floor(r.w / 2) + u(L.crew ? 17 : 25) + i * u(L.crew ? 7 : 8), r.y + u(6) + o);
  }
  if (L.aim) put(g, s.aim ? "aim_on" : "aim_off", L.aim.x, L.aim.y);
  if (L.slab) { paintSlab(g, L.slab); rail(L.time); }
}
export function paintSlab(g, r, mood = "") {
  nine(g, `slab${mood && `_${mood}`}`, r.x, r.y, r.w, r.h, CUT.slab);
  const [sx, sy, sw, sh] = STONE.slab_face, c = CUT.slab;
  for (let y = 0; y < r.h - 2 * c; y += sh) for (let x = 0; x < r.w - 2 * c; x += sw) { const w = Math.min(sw, r.w - 2 * c - x), h = Math.min(sh, r.h - 2 * c - y); g.drawImage(sheet, sx, sy, w, h, r.x + c + x, r.y + c + y, w, h); }
}

/** The parts whose size is a piece's own: the picture lies just inside the frame, a bar is as high as its fill and a line round it. */
export function fitted(A) {
  const c = CUT.frame, f = A.frame, h = sizeOf("fill_progress").h + 2, u = Math.round(3 * (A.k || 1));
  const M = { ...A, pic: { x: f.x + c, y: f.y + c, w: f.w - 2 * c, h: f.h - 2 * c } };
  if (A.prog) M.progBar = { x: A.prog.x + u, y: A.prog.y + Math.floor((A.prog.h - h) / 2), w: A.prog.w - 2 * u, h };
  if (A.time) M.time = { ...A.time, y: A.time.y + Math.floor((A.time.h - h) / 2), h };
  for (const k of ["meBar", "foeBar"]) M[k] = { ...A[k], h: sizeOf("fill_health").h + 2 };
  return M;
}

// ----- the light -----
export const BREATH = [6, 8, 10, 8], BREATH_MS = 1500; // (how far the core reaches; still at 8 with less movement)
const DUST = ["#e4d2aa", "#c7dcd0", "#e4d2aa", "#c7dcd0"];
/** Where the four bits of dust are after `s` seconds: a pixel a second, up and to the side, over the stone round the lamp. */
export const dustAt = (L, s) => DUST.map((_, i) => ({ x: L.lamp.x + ((i * 37 + 11 + Math.floor((s + i * 5) / 3)) % Math.max(1, L.lamp.w)), y: L.lamp.y + L.lamp.h + 6 - ((s + i * 23) % Math.max(12, L.lamp.h)) }));

/** What the stylesheet needs as pictures of their own: what lies on the battle's picture, or changes size with its words. */
const PIECES = ["tablet_sunk_mid", "tablet_raised_near", "tablet_pressed_near", "bar_frame_mid", "fill_health", "fill_health_low", "fill_progress", "button_plain", "button_main", "answer_right", "answer_wrong", "answer_pressed",
  "sign_tick", "sign_cross", "sign_letters", "team_dot", "team_dot_out", "slot_empty", "slot_filled", "slot_rare", "slab", "slab_face", "icon_pause", "icon_close", "icon_clock", "icon_undo", "icon_sliders"];

export function stoneLook(el, { loadImage, calm = () => false }) {
  const wall = canvasOf(1, 1), g = wall.getContext("2d");
  wall.className = "st-wall";
  wall.setAttribute("aria-hidden", "true");
  const pads = document.createElement("i"); // (how far a phone's own bars reach in)
  pads.className = "st-inset";
  el.prepend(wall, pads);
  el.classList.add("stone");
  let L = null, A = null, over = null, key = "", drawn = "", stopped = false, st = 3, art = ART, rtl = false, size = [0, 0], inset = [0, 0];
  const state = { jump: "normal", left: 0, pips: 0, aim: true, boss: false };
  const has = (q) => { const x = el.querySelector(q); return !!x && !x.hidden; };
  /** What the screen shows, in one word. */
  const nowOf = () => (el.classList.contains("st-page") && !el.classList.contains("rp-on") ? "page" : !el.classList.contains("rp-on") ? "fight" : el.querySelector(".lb-quiz.rp-dock:not([hidden]) .lbq") ? "choice" : "card");

  const held = new Map();
  /** A value of the screen's own, set only when it is another one. */
  const put = (k, v) => { if (held.get(k) === v) return; held.set(k, v); el.style.setProperty(k, v); };
  /** What the stylesheet needs to draw with the pieces, on `node`: the screen itself, or a box over it (the pause). */
  function dress(node) {
    const set = node === el ? put : (k, v) => node.style.setProperty(k, v);
    set("--st", `${st}px`);
    set("--art", `${art}px`);
    for (const [n, c] of Object.entries(CUT)) set(`--cut-${n}`, `${c}`);
    for (const n of PIECES) {
      const k = n.replace(/_/g, "-"), { w, h } = sizeOf(n);
      set(`--sw-${k}`, `${w * art}px`);
      set(`--sh-${k}`, `${h * art}px`);
      if (sheet) set(`--sp-${k}`, urlOf(n));
    }
    if (sheet) { set("--act-teal-up", tealOf("up")); set("--act-teal-down", tealOf("down")); }
  }
  /** `known`: the screen has the size it had (a card opens or closes), so nothing is asked of the page: each question then, and
   *  each value set once more, had the whole fight styled anew, some 50 ms on a phone. */
  function lay(known) {
    if (stopped) return;
    const same = known === true && size[0] > 0, w = same ? size[0] : el.clientWidth, h = same ? size[1] : el.clientHeight;
    if (!w || !h) return;
    st = stepOf(window.devicePixelRatio || 1);
    art = stepOf(window.devicePixelRatio || 1, ART);
    if (!same) {
      rtl = getComputedStyle(el).direction === "rtl";
      size = [w, h];
      const r = getComputedStyle(pads);
      inset = [Math.ceil((parseFloat(r.paddingTop) || 0) / st), Math.ceil((parseFloat(r.paddingBottom) || 0) / st)];
    }
    const W = Math.floor(w / st), H = Math.floor((h + 2) / st) - inset[0] - inset[1];
    const turn = el.querySelector(".lbq-turn"), now = nowOf();
    L = layoutOf(W, H, { now, count: el.classList.contains("rp-count"), wide: isWide(w, h), jump: has(".adv-jump.bar"), aim: has(".lb-aimtog"), crew: Number(el.dataset.crew) || 0, pause: el.dataset.pause !== "no", boss: state.boss, turn: turn && turn.classList.contains("foe") ? "foe" : "me", hints: now === "choice" && [...el.querySelectorAll(".lbq-hint")].some((b) => !b.hidden) });
    if (el.classList.contains("words-up")) { L.undo = null; L.gear = null; } // (the card's own stones: an edge of them stood out beside the words' window)
    A = fitted(inArt(L, st / art));
    const M = rtl ? mirrored(A) : A, down = Math.round((inset[0] * st) / art);
    el.dataset.stone = now;
    el.dataset.hints = L.hints ? "yes" : "no";
    dress(el);
    for (const k of ["me", "foe", "meBar", "foeBar", "pause", "exit", "frame", "pic", "jump", "crew", "aim", "hand", "status", "card", "dock", "turn", "match", "secs", "hints", "slab", "time", "frieze", "head", "shut"]) {
      const b = M[k];
      if (!b) continue;
      for (const [d, v] of [["x", b.x], ["y", b.y + down], ["w", b.w], ["h", b.h]]) put(`--${k}-${d}`, `${v * art}px`);
    }
    if (L.hand) { const fan = handStep(art, (L.hand.w - 3) * st); put("--st-fan", `${fan}px`); el.classList.toggle("st-tight", fan < 43 * art); }
    if (A.progBar) { const b = A.progBar; for (const [k, v] of [["in", b.x - A.dock.x + 1], ["top", b.y - A.dock.y + 1], ["w", b.w - 2], ["h", b.h - 2]]) put(`--prog-${k}`, `${v * art}px`); }
    if (A.answers) { const a = A.answers; put("--ans-w", `${a[0].w * art}px`); put("--ans-h", `${a[0].h * art}px`); put("--ans-y", `${(a[0].y - A.dock.y) * art}px`); put("--ans-gap", `${(a[2].y - a[0].y - a[0].h) * art}px`); }
    el.dataset.boss = L.notches.length ? "yes" : "no";
    el.dataset.roomy = L.wide && L.H >= 187 ? "yes" : "no";
    L.notches.forEach((x, i) => put(`--notch-${i + 1}`, `${(Math.round((x * st) / art) - A.foeBar.x - 1) * art}px`));
    over = null;
    paint(true);
  }

  function paint(all = false) {
    if (!sheet || !L || stopped) return;
    const w = Math.ceil(size[0] / art) + 1, h = Math.ceil(size[1] / art) + 1, down = Math.round((inset[0] * st) / art);
    if (wall.width !== w || wall.height !== h) { wall.width = w; wall.height = h; over = null; }
    wall.style.width = `${w * art}px`;
    wall.style.height = `${h * art}px`;
    const turned = (c, draw) => { c.save(); if (rtl) { c.translate(A.W, down); c.scale(-1, 1); } else c.translate(0, down); draw(); c.restore(); };
    const say = JSON.stringify([state, key]);
    if (!over || drawn !== say || all) {
      drawn = say;
      if (!over) over = canvasOf(w, h);
      const o = over.getContext("2d");
      o.clearRect(0, 0, w, h);
      turned(o, () => paintWall(o, A, state));
    }
    const still = calm(), s = Math.floor(performance.now() / 1000);
    g.imageSmoothingEnabled = false;
    if (down) tiled(g, A.wide ? "ground_name" : "ground_dark", 0, 0, w, down);
    turned(g, () => paintStone(g, A, w, h, still ? 8 : BREATH[Math.floor(performance.now() / BREATH_MS) % BREATH.length]));
    g.drawImage(over, 0, 0);
    turned(g, () => dustAt(A, still ? 0 : s).forEach((d, i) => { if (A.slab && d.y > A.slab.y) return; // (not over the words of a slab)
      g.fillStyle = DUST[i]; g.fillRect(d.x, d.y, 1, 1); }));
  }

  loadStone(loadImage).then((ok) => {
    if (!ok || stopped) return;
    el.classList.add("st-in");
    lay();
  });
  const seen = new ResizeObserver(lay);
  seen.observe(el);
  // (a card opens or closes, a question comes up: laid out before the browser shows it, so the picture never jumps twice)
  const watch = new MutationObserver(() => { const k = shape(); if (k !== key) { key = k; lay(true); } });
  watch.observe(el, { attributes: true, attributeFilter: ["class", "data-crew"] });
  /** (the end card is up: the wall behind it stays as it was, whatever the battle takes away) */
  const shape = () => (has(".lb-end") ? key : `${nowOf()}|${el.classList.contains("rp-count")}|${has(".adv-jump.bar")}|${has(".lb-aimtog")}|${el.classList.contains("words-up")}|${el.dataset.crew || 0}|${state.boss}|${el.dataset.pause || ""}|${el.querySelector(".lbq-turn.foe") ? "foe" : ""}|${el.querySelector(".lbq") ? 1 : 0}`);
  let beat = -1;
  return {
    lay, paint, dress, again: () => lay(true),
    /** For the end card's own piece of wall. */
    step: () => art, loaded: () => !!sheet,
    fill: (side, k) => { const b = A && A[side === "me" ? "meBar" : "foeBar"]; return b ? `${Math.round(Math.max(0, Math.min(1, k)) * (b.w - 2)) * art}px` : `${Math.round(k * 100)}%`; },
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
        if (k !== key) { key = k; lay(true); return; }
        // (the light moves in steps, once a second at most: the frames between cost nothing)
        if (changed || (!calm() && Math.floor(was / 4) !== Math.floor(beat / 4))) paint();
      }
    },
    aim(on) { if (state.aim !== on) { state.aim = on; paint(); } },
    stop() { stopped = true; seen.disconnect(); watch.disconnect(); },
  };
}

/** The wall behind a fight's end, from a little over its slab down to the foot of the screen, in pixels of the pieces: the vine, the slab,
 *  the light, which rises once on a win and stays low on a loss. Returns the way to stop. */
export function endWall(canvas, { W, H, slab, mood, step, calm = false }) {
  if (!sheet) return () => {};
  const g = canvas.getContext("2d"), k = 3 / ART, vine = sizeOf("frieze_mid").h, over = vine + Math.round(3 * k), L = { wide: false, lamp: slab, pool: { x: 0, y: 0, w: W, h: H } };
  canvas.width = W; canvas.height = H;
  canvas.style.width = `${W * step}px`; canvas.style.height = `${H * step}px`;
  const draw = (core) => {
    tiled(g, "ground_pool", 0, 0, W, H);
    within(g, (c) => around(c, slab, Math.round(core * k), 2, W, H), () => tiled(g, "ground_core", 0, 0, W, H));
    if (mood === "lose") within(g, (c) => c.rect(0, 0, W, Math.max(0, slab.y - over - 1)), () => tiled(g, "ground_dark", 0, 0, W, H));
    if (slab.y >= over) paintVine(g, { x: slab.x, y: slab.y - over, w: slab.w, h: vine }, mood === "win" ? "lit" : mood === "lose" ? "side" : "", k);
    paintSlab(g, slab, mood);
  };
  const rise = mood === "win" ? [8, 9, 10, 11, 12, 13, 14] : [mood === "lose" ? 4 : 8];
  draw(calm ? rise[rise.length - 1] : rise[0]);
  if (calm || rise.length === 1) return () => {};
  let i = 0;
  const timer = setInterval(() => { draw(rise[++i]); if (i === rise.length - 1) clearInterval(timer); }, 1000 / (rise.length - 1));
  return () => clearInterval(timer);
}
