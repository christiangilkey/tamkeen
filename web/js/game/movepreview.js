// A small moving picture of one attack: the player's own creature using it on a practice creature, over and over
// (the free pick's sheet, prototype "move_meet": movegift-ui.js). Nothing is acted out by hand: a real battle is
// run in miniature (livebattle.js, on a small empty field, nobody answering and nobody fighting back), and the
// creature is posed by the same code the battle screen uses (motiondraw.js), so the picture is what the attack does.
// Plain surfaces, drawn in code: no art but the creatures' own.
import { TILE, newLiveBattle, step, useNow, view } from "./livebattle.js";
import { rng } from "./genome.js";
import { attackDrawer } from "./drawnattack.js";
import { motionDrawer } from "./motiondraw.js";
import { FRAME, animAt, composeCreature, dashOf, drawLiving, drawingOf, strideWatch } from "./render.js";

export const COLS = 15, ROWS = 7;             // the field, in the battle's own squares (three of them fit a phone's sheet)
export const FIELD = { w: COLS * TILE, h: ROWS * TILE };
export const START_S = 0.5;                   // it stands for this long, then attacks
export const LOOP_S = 3.2;                    // ...and the whole thing starts again after this long at most
export const REST_S = 0.7;                    // (sooner: this long after the attack has landed and its user is on its feet)
export const FADE_S = 0.2;                    // the picture dips to plain grass for this long as it starts again
export const GAP = 104;                       // px between the two (inside every moving attack's reach)
const BODY_UP = 22, SKY = 70;                 // (as the battle screen draws a body and a stock sky dive)
const GROUND = "#3f7d4f", GROUND_LINE = "#356b44", SHADOW = "rgba(20, 10, 38, 0.32)";

/** The small field every preview is played on: flat grass, the two a little apart on its middle line. */
export function previewMap() {
  const tiles = Array.from({ length: COLS * ROWS }, () => "grass");
  const y = Math.round(FIELD.h * 0.74), mid = FIELD.w / 2;
  return { seed: 1, theme: "meadow", cols: COLS, rows: ROWS, width: FIELD.w, height: FIELD.h, base: "grass", tiles, props: [], propTiles: tiles.map(() => null),
           starts: { me: { x: Math.round(mid - GAP / 2), y }, foe: { x: Math.round(mid + GAP / 2), y } } };
}

/** The battle a preview plays: `mine` (one fighter, battle.js fighter()) with only this attack, against `target`
 * (a fighter that is never brought down and never fights back). `v2`: the rebalanced moves, as the app has them. */
export function previewBattle(mine, target, moveId, { v2 = true } = {}) {
  const b = newLiveBattle({ mine: [{ ...mine, moves: [moveId] }], theirs: [{ ...target, max: 99999, hp: 99999, moves: ["guard"] }], map: previewMap(), rand: rng(7), v2, aimMoment: false });
  b.ai.foe = null; // (the practice creature stands still)
  return b;
}

/**
 * Play `moveId` in `canvas` for as long as it is in the page: {stop}. `mine` and `target` are fighters (battle.js);
 * `looks`: prototype "battle_motion" is on (the preview shows the attack as the battle would); `calm()`: the
 * device asks for less movement (then one still frame of the two is drawn, and nothing plays); `delay`: seconds
 * before its first go (a sheet of several starts them one after another, so they do not all move at once).
 */
export function playPreview(canvas, mine, target, moveId, { v2 = true, looks = false, calm = () => false, delay = 0, now = () => performance.now(), frame = (fn) => requestAnimationFrame(fn) } = {}) {
  canvas.width = FIELD.w; canvas.height = FIELD.h;
  const ctx = canvas.getContext("2d");
  ctx.imageSmoothingEnabled = false;
  const frames = new Map();
  const strides = strideWatch();
  const frameOf = (side, look, pose) => { // (render.js composes a creature with what it wears, once per pose)
    const key = `${side}|${pose.anim}|${pose.frame}|${pose.eyes || ""}`;
    if (!frames.has(key)) { frames.set(key, null); composeCreature(look, pose).then((c) => frames.set(key, c)).catch(() => {}); }
    const got = frames.get(key);
    if (got) return got;
    for (const [k, v] of frames) if (v && k.startsWith(`${side}|`)) return v;
    return null;
  };
  let b = null, MD = null, DA = null, clock = 0, used = false, last = null, stopped = false, puffs = [], hitAt = -1, first = true, endAt = LOOP_S;
  const play = (kind, element, x, y) => { puffs.push({ kind, x, y, t0: clock }); if (puffs.length > 24) puffs.shift(); };
  const begin = () => {
    b = previewBattle(mine, target, moveId, { v2 });
    DA = attackDrawer({ time: () => b.time });
    MD = motionDrawer({ looks, play, calm, time: () => b.time, index: () => 0, species: (side) => (side === "me" ? mine : target).look.species, drawn: (side) => !!drawingOf((side === "me" ? mine : target).look).anims.attack, ctx,
      surface: () => "ground", sky: (y) => y + 12, fx: () => view(b).fx });
    clock = first ? -Math.max(0, delay) : 0; first = false; used = false; puffs = []; hitAt = -1; endAt = LOOP_S;
  };
  const show = (events) => { for (const ev of events || []) { MD.on(ev); DA.on(ev); if (ev.kind === "hit" && ev.target === "foe") { hitAt = clock; play("impact", null, ev.x, ev.y - BODY_UP); } } };

  function creature(v, side, f, ms) {
    const c = v[side];
    const anims = drawingOf(f.look).anims;
    const winged = looks && !!anims.fly;
    const body = MD.pose(side, c, { winged, face: c.face });
    if (c.under && !(body && body.dig)) return;
    const blow = DA.pose(side, f.look, c, 0, body);
    const turn = strides(side, f.look, blow || c.air || c.dashing || (body && body.fly) ? null : !!c.moving, ms, (p) => frameOf(side, f.look, p));
    const pose = blow || turn || (body && body.fly && winged ? animAt(f.look, "fly", ms) : c.air ? animAt(f.look, dashOf(f.look), ms)
      : c.moving ? animAt(f.look, c.dashing ? dashOf(f.look) : "walk", ms) : animAt(f.look, "idle", ms, side === "me" ? 0 : 1));
    const img = frameOf(side, f.look, pose);
    let lift = 0;
    if (c.air && !(body && body.own)) { const t = c.air.t, rise = c.air.rise || 0.5, sky = c.air.h || SKY; lift = t < rise ? sky * (1 - (1 - t / rise) ** 2) : sky * (1 - ((t - rise) / (1 - rise)) ** 2); }
    const stamp = (g) => { // an afterimage, or the faint copy left on its spot
      ctx.save(); ctx.globalAlpha = g.alpha; ctx.translate(Math.round(g.x), Math.round(g.y));
      if (g.face < 0) ctx.scale(-1, 1);
      ctx.translate(Math.round(g.dx || 0), -Math.round(g.lift));
      if (g.turn) { ctx.translate(0, -BODY_UP); ctx.rotate(g.turn); ctx.translate(0, BODY_UP); }
      if (g.sx !== 1 || g.sy !== 1) ctx.scale(g.sx, g.sy);
      drawLiving(ctx, img, f.look, ms); ctx.restore();
    };
    if (body && img) for (const g of body.ghosts) stamp(g);
    ctx.save();
    ctx.translate(Math.round(c.x + (body ? body.wx : 0)), Math.round(c.y + (body ? body.wy : 0)));
    const shade = body ? body.shade : 1;
    if (shade > 0) { ctx.fillStyle = SHADOW; ctx.beginPath(); ctx.ellipse(0, 0, 13 * shade, 4 * shade, 0, 0, Math.PI * 2); ctx.fill(); }
    if (side === "foe" && hitAt >= 0 && clock - hitAt < 0.16) ctx.translate(Math.round(Math.sin((clock - hitAt) * 80) * 2), 0); // (it flinches as it is hit)
    if (body && (body.bx || body.by)) ctx.translate(Math.round(body.bx), Math.round(body.by));
    if (lift) ctx.translate(0, -Math.round(lift));
    if (body && body.sink > 0) { ctx.beginPath(); ctx.rect(-FRAME, -FRAME * 2, FRAME * 2, FRAME * 2); ctx.clip(); ctx.translate(0, Math.round(body.sink)); }
    if ((body && body.face ? body.face : c.face) < 0) ctx.scale(-1, 1);
    if (body) {
      if (body.alpha !== 1) ctx.globalAlpha *= body.alpha;
      ctx.translate(Math.round(body.dx), -Math.round(body.lift));
      if (body.turn) { ctx.translate(0, -BODY_UP); ctx.rotate(body.turn); ctx.translate(0, BODY_UP); }
      if (body.flip !== 1 || body.sx !== 1 || body.sy !== 1) ctx.scale(body.flip * body.sx, body.sy);
    }
    if (img && !(body && body.hide)) drawLiving(ctx, img, f.look, ms);
    ctx.restore();
  }

  function draw(ms) {
    const v = view(b);
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalAlpha = 1;
    ctx.fillStyle = GROUND; ctx.fillRect(0, 0, FIELD.w, FIELD.h);
    ctx.fillStyle = GROUND_LINE; ctx.fillRect(0, 0, FIELD.w, 2);
    MD.ground(v); // (a burrow's crack, a sky dive's shadow on the spot)
    for (const p of puffs) { // dust and a hit, drawn plainly: a few pale dots that spread and fade
      const u = (clock - p.t0) / (p.kind === "impact" ? 0.22 : 0.4);
      if (u < 0 || u >= 1) continue;
      ctx.globalAlpha = 0.7 * (1 - u);
      ctx.fillStyle = p.kind === "impact" ? "#fff6d8" : p.kind === "burrow" ? "#88583c" : "#d9d2c4";
      for (let i = 0; i < 5; i++) { const a = i * 1.26 + (p.kind === "impact" ? 0 : Math.PI), r = (p.kind === "impact" ? 5 + 12 * u : 3 + 8 * u); ctx.fillRect(Math.round(p.x + Math.cos(a) * r), Math.round(p.y + Math.sin(a) * r * 0.6), 2, 2); }
      ctx.globalAlpha = 1;
    }
    const order = v.me.y <= v.foe.y ? ["me", "foe"] : ["foe", "me"]; // (the nearer one over the further)
    for (const side of order) creature(v, side, side === "me" ? mine : target, ms);
    if (hitAt >= 0 && endAt === LOOP_S && clock - hitAt > 0.1 && !v.me.air && !v.me.under && !v.me.dash) endAt = Math.min(LOOP_S, clock + REST_S);
    const dip = Math.max(clock < 0 ? 0 : 1 - clock / FADE_S, 1 - (endAt - clock) / FADE_S); // (out to grass, and in again)
    if (dip > 0 && !calm()) { ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = Math.min(1, dip); ctx.fillStyle = GROUND; ctx.fillRect(0, 2, FIELD.w, FIELD.h - 2); ctx.globalAlpha = 1; }
  }

  function tick() {
    if (stopped) return;
    if (!canvas.isConnected) { stopped = true; return; }
    const ms = now();
    const dt = last == null ? 0 : Math.min(0.05, Math.max(0, (ms - last) / 1000));
    last = ms;
    if (calm()) { if (!b) begin(); draw(0); frame(tick); return; } // (less movement asked for: the two stand there, one still picture)
    if (!b || clock >= endAt) begin();
    clock += dt;
    if (!used && clock >= START_S) { used = true; show(useNow(b, "me", moveId)); }
    show(step(b, dt));
    draw(ms);
    frame(tick);
  }
  frame(tick);
  return { stop: () => { stopped = true; } };
}
