// Draws whatever is built from parts and joints (bossrig.js) on the battle screen's canvas: El Testigo, its
// statue, its disc, the stones of its court and its writing, the Cliff golem and its Chips (prototypes adv_bosses_new, adv_foes_new). Made once
// per battle by adventure-draw.js, which calls it for a foe or a thing that has a rig of its own and does the rest (the
// aim ring, the health bar) as for any other.
//
// The parts are stand-ins painted by code (advboss-parts.js, advfoes2-golem.js), kept as small canvases, so a frame is
// a dozen or so small drawImage calls. DRAWN below switches a rig over to the art chat's strips once they are in.
import { newRig, stepTo, solveRig, solveLimb, setPart, ANGLE_STEP } from "./bossrig.js";
import { STRIPS, WITNESS, WITNESS_DRAWN, limbFor } from "./advboss-witness.js";
import { partPicture, disc } from "./advboss-parts.js";
import { GOLEM_RIG, CHIP_RIG, golemPicture, armOnGround } from "./advfoes2-golem.js";
import { ALICANTO_RIG, alicantoPicture, goldLump } from "./advmini-alicanto.js";
import { DOKKAEBI_POSE, DOKKAEBI_RIG, dokkaebiFx, dokkaebiPicture, hatPrints, hatShape, jellyBowl, magicHat } from "./advmini-dokkaebi.js";
import { OWN_FX } from "./ownfx.js";
import { HIT_R } from "./crowdbattle.js";
import { KUI_POSE, KUI_RIG, kuiFx, kuiPicture, onePrint, thunderHome } from "./advmini-kui.js";
import DAHU from "./advmini-dahu.js";
import KARKADANN from "./advmini-karkadann.js";
import BLUECAP from "./advmini-bluecap.js";
import BERBEROKA from "./advmini-berberoka.js";
import AMPHISBAENA from "./advmini-amphisbaena.js";
import { LEAVES } from "./bossplaces.js";
import { BREACH, strides } from "./bossplace-breach.js";
import { dark, flying, prints, within } from "./bossplace-breach-draw.js";
import { block, goRing, temple, ROCK, LINE } from "./advboss-paint.js";
import { calm as wantsCalm } from "./daylight-ui.js";
import { outlineOf } from "./advfloorlight.js";
import { artPlayer, bossArtFiles, hasArt, hides, HIT_GAP, lightAt, litOf, RESTS, SCENES } from "./bossart.js";
import { feature } from "../prototype.js";
import { miniArt } from "./advmini-art.js";

/** Mini bosses in files of their own: { id, def, pic, tall, light, pose: { move: pose }, fx(ctx, zone, k, left, calm),
 * under(ctx, show, calm) (beneath its body), hidden(ctx, show), things: { kind: { layer, draw } } }. */
const BODIES = [DAHU, KARKADANN, BLUECAP, BERBEROKA, AMPHISBAENA];
/** Rigs whose drawn strips are in web/game-art (bossart.js; prototype adv_boss_art). Off: the stand-ins, as before. */
const DRAWN = { witness: feature("adv_boss_art") };
const RIGS = {
  witness: { def: DRAWN.witness ? WITNESS_DRAWN : WITNESS, pic: partPicture, small: false },
  golem: { def: GOLEM_RIG, pic: golemPicture, small: true },
  chip: { def: CHIP_RIG, pic: golemPicture, small: true },
  alicanto: { def: ALICANTO_RIG, pic: alicantoPicture, small: true, glows: true, tall: 74 },
  dokkaebi: { def: DOKKAEBI_RIG, pic: dokkaebiPicture, small: true, tall: 66 }, kui: { def: KUI_RIG, pic: kuiPicture, small: true, light: "143, 211, 255", tall: 66, under: thunderHome }, // (`glows`: it throws light, never a shadow)
  ...Object.fromEntries(BODIES.map((b) => [b.id, { small: true, ...b }])),
};
export const hasRig = (f) => !!(f && f.show && RIGS[f.show.rig]);
const rgba = (hex, a) => `rgba(${parseInt(hex.slice(1, 3), 16)}, ${parseInt(hex.slice(3, 5), 16)}, ${parseInt(hex.slice(5, 7), 16)}, ${a})`;
const clamp01 = (k) => Math.max(0, Math.min(1, k));

export function rigDrawer({ ctx: screen, want }) {
  let ctx = screen; // (behind() paints a whole body on a sheet of its own, to lay it down half see-through)
  const live = new Map();   // foe id -> { rig, at, key, target, limb, dir }
  const canvases = new WeakMap(), ART = artPlayer({ ctx, want }), MINI = feature("adv_mini_art") ? miniArt({ ctx, want, wantsCalm, puff: (...n) => puff(...n), ring: goRing, litOf }) : null; // (the mini bosses' drawn pictures)
  let dust = [];            // { x, y, dx, up, at, big }
  const canvasOf = (p) => {
    let c = canvases.get(p);
    if (!c) { c = document.createElement("canvas"); c.width = p.w; c.height = p.h; const g = c.getContext("2d"), im = g.createImageData(p.w, p.h); im.data.set(p.data); g.putImageData(im, 0, 0); canvases.set(p, c); }
    return c;
  };
  const clear = new Map(); // (how see-through a stone of the court is: eased, so it never jumps)
  let sheet = null;
  /** A beaten boss that stays where it fell, with the player behind it (`w` x `h`: what it covers, from its foot up): drawn
   * whole on a sheet, then laid down half see-through, so its parts never show through one another. */
  function behind(t, w, h, me, now, draw) {
    const c = clear.get(t.id) || { k: 1, at: now }, to = hides(t, w, h, me) ? 0.5 : 1;
    c.k += Math.max(-1, Math.min(1, to - c.k)) * Math.min(1, Math.max(0, now - c.at) / 120); c.at = now; clear.set(t.id, c);
    if (c.k > 0.98) { draw(); return; }
    const m = screen.getTransform(), W = w + 80, H = h + 60, x0 = Math.round(t.x - W / 2), y0 = Math.round(t.y - H + 24), pw = Math.ceil(W * m.a), ph = Math.ceil(H * m.d);
    fontOf(); sheet = sheet || document.createElement("canvas"); if (sheet.width !== pw || sheet.height !== ph) { sheet.width = pw; sheet.height = ph; }
    const g = sheet.getContext("2d"); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, pw, ph); g.setTransform(m.a, 0, 0, m.d, -x0 * m.a, -y0 * m.d); g.imageSmoothingEnabled = false;
    ctx = g; try { draw(); } finally { ctx = screen; }
    ctx.save(); ctx.globalAlpha *= c.k; ctx.drawImage(sheet, 0, 0, pw, ph, x0, y0, pw / m.a, ph / m.d); ctx.restore();
  }
  let asked = false;
  const askAll = () => { if (!asked && DRAWN.witness) { asked = true; for (const f of bossArtFiles("witness")) want(f); } }; // (all at once as he comes up, so no attack's first picture is late)
  const blit = (p, x, y) => ctx.drawImage(canvasOf(p), Math.round(x) - p.px, Math.round(y) - p.py);
  function shade(x, y, rx, ry) { ctx.fillStyle = "rgba(20, 10, 38, .4)"; ctx.beginPath(); ctx.ellipse(Math.round(x) + 1, Math.round(y) + 1, Math.max(3, rx), Math.max(2, ry), 0, 0, Math.PI * 2); ctx.fill(); }

  const darker = new Map();
  /** A limb turned to stone for good: its four reds as the greys of old stone, the gold in its seams kept (made once each). */
  const STONE_OF = { cd683d: [155, 171, 178], "9e4539": [127, 112, 138], "6e2727": [98, 85, 101] }, stones = new Map();
  function stoneOf(img) {
    let c = stones.get(img);
    if (!c) {
      c = document.createElement("canvas"); c.width = img.width; c.height = img.height;
      const g = c.getContext("2d"); g.drawImage(img, 0, 0); stones.set(img, c);
      try { // (without it the limb only keeps its colour: a picture never stops the fight)
        const im = g.getImageData(0, 0, c.width, c.height), d = im.data;
        for (let i = 0; i < d.length; i += 4) { const to = d[i + 3] && STONE_OF[((d[i] << 16) | (d[i + 1] << 8) | d[i + 2]).toString(16).padStart(6, "0")]; if (to) { d[i] = to[0]; d[i + 1] = to[1]; d[i + 2] = to[2]; } }
        g.putImageData(im, 0, 0);
      } catch { stones.set(img, img); return img; }
    }
    return c;
  }
  /** One strip a frame while he wakes, so that none is made in the moment a word strikes. */
  function stonesReady() { for (const n of ["limb_upper", "limb_lower", "limb_foot", "limb_upper_lit", "limb_lower_lit"]) { const f = `boss/stone_witness/parts/${n}.png`, img = hasArt(f) && want(f); if (img && !stones.has(img)) { stoneOf(img); return; } } }
  /** A part from its drawn strip, or false while the strip isn't in. */
  function drawnPart(it, o, line = false) { // (`line`: only the pale line round it)
    const S = STRIPS[it.part];
    if (!S) return false;
    const worn = it.state === "loose" || it.state === "cracked" ? `${it.part}_${it.state}` : it.part;
    // (a front limb folded away, its words read: gold in its own seams, filling once it lies against the pillar. The back ones are hidden: cutLight's strokes tell theirs)
    const lit = !line && !it.back && o.gold && it.limb in o.gold && it.part !== "limb_foot" && Math.abs(it.ang) === 90 && want(`boss/stone_witness/parts/${it.part}_lit.png`);
    if (lit) { ctx.save(); ctx.translate(it.x, it.y); if (it.flip) ctx.scale(-1, 1); ctx.drawImage(o.stone && o.stone.includes(it.limb) ? stoneOf(lit) : lit, o.gold[it.limb] * S.cell, 0, S.cell, S.cell, -S.at[0], -S.at[1], S.cell, S.cell); ctx.restore(); return true; }
    const file = [worn, it.part].map((n) => `boss/stone_witness/parts/${n}.png`).find(hasArt), img = file && want(file);
    if (!img) return false;
    let i = 0;
    if (S.n) { let a = it.flip ? 180 - it.ang : it.ang; if (a > 180) a -= 360; i = Math.max(0, Math.min(S.n - 1, Math.round((a - S.from) / ANGLE_STEP))); }
    else if (it.part === "limb_foot") i = o.stuck === it.limb ? 2 : it.ang ? 1 : 0; // (flat, hanging, sunk in the ground)
    else if (it.part === "block_chest") i = o.disc === false ? 1 : 0;
    else if (it.part === "block_head") i = o.bowed ? 4 : o.lit ? 2 + (o.turn || 0) : 0;
    let src = img;
    if (o.pale && !it.back && !line) src = litOf(img); // (just hit: one step lighter)
    if (!line && o.flash === it.limb && it.limb) src = litOf(img);
    else if (!line && it.limb && o.stone && o.stone.includes(it.limb)) src = stoneOf(img);
    else if (it.back) { // (the two at the back, one shade darker: made once)
      src = darker.get(img);
      if (!src) { src = document.createElement("canvas"); src.width = img.width; src.height = img.height; const g = src.getContext("2d"); g.drawImage(img, 0, 0); g.globalCompositeOperation = "source-atop"; g.fillStyle = "rgba(46, 34, 47, .3)"; g.fillRect(0, 0, src.width, src.height); darker.set(img, src); }
    }
    ctx.save(); ctx.translate(it.x, it.y); if (it.flip) ctx.scale(-1, 1);
    if (line) ctx.drawImage(outlineOf(img, Math.max(1, Math.round(img.width / S.cell))), i * (S.cell + 2), 0, S.cell + 2, S.cell + 2, -S.at[0] - 1, -S.at[1] - 1, S.cell + 2, S.cell + 2);
    else ctx.drawImage(src, i * S.cell, 0, S.cell, S.cell, -S.at[0], -S.at[1], S.cell, S.cell);
    ctx.restore();
    return true;
  }
  function paint(rig, R, o) {
    if (R.light) for (let i = 0; i <= 1 + (o.glow | 0); i++) { ctx.fillStyle = `rgba(${R.light}, .10)`; ctx.beginPath(); ctx.ellipse(Math.round(rig.x), Math.round(rig.y) + 1, 24 + i * 13, 10 + i * 6, 0, 0, Math.PI * 2); ctx.fill(); } // (the light under the Kui's hide, on the grass)
    if (R.glows) { for (let i = 0; i < 1 + (o.glow | 0); i++) { ctx.fillStyle = o.glow ? "rgba(249, 194, 43, .11)" : "rgba(171, 148, 122, .10)"; ctx.beginPath(); ctx.ellipse(Math.round(rig.x), Math.round(rig.y) + 1, 16 + i * 13, 6 + i * 6, 0, 0, Math.PI * 2); ctx.fill(); } }
    else for (const f of Object.values(rig.limbs)) if (f.state !== "gone" && !(f.fold > 0.5)) shade(f.x, f.y + 2, (R.small ? 8 : 12) - f.z * 0.12, R.small ? 3 : 4);
    if (!R.glows) shade(rig.x, rig.y + 2, R.small ? 15 : 27, R.small ? 5 : 9);
    const drawn = R === RIGS.witness && DRAWN.witness;
    let parts = solveRig(rig);
    if (drawn) { // (a front limb folded away lies against the pillar, behind its head and cap)
      const away = parts.filter((it) => it.limb && !it.back && rig.limbs[it.limb].fold > 0.7), at = parts.findIndex((it) => it.part === "block_head");
      if (away.length && at >= 0) parts = [...parts.slice(0, at), ...away, ...parts.slice(at).filter((it) => !away.includes(it))];
    }
    if (o.rim) { // (a dark level with a second floor, advfloorlight.js: the line round every part first, so only the whole body's edge is left once the parts lie over it)
      const a = ctx.globalAlpha;
      ctx.globalAlpha = a * o.rim;
      for (const it of parts) if (!(drawn && drawnPart(it, o, true))) { const p = R.pic(it, o); ctx.drawImage(outlineOf(canvasOf(p)), Math.round(it.x) - p.px - 1, Math.round(it.y) - p.py - 1); }
      ctx.globalAlpha = a;
    }
    for (const it of parts) if (!(drawn && drawnPart(it, o))) blit(R.pic(it, o), it.x, it.y);
    return rig.top;
  }
  /** One frame of a loose piece (disc, plinth, fallen limb, falling block) from its drawn strip; false while it isn't in. */
  function piece(name, i, w, h, jx, jy, x, y) {
    const file = `boss/stone_witness/${name}.png`, img = DRAWN.witness && hasArt(file) && want(file);
    if (!img) return false;
    ctx.drawImage(img, i * w, 0, w, h, Math.round(x) - jx, Math.round(y) - jy, w, h);
    return true;
  }
  function puff(x, y, n, spread, now) { for (let i = 0; i < n; i++) dust.push({ x: x + (i % 2 ? 1 : -1) * ((i + 1) / n) * spread, y: y + 2, up: 8 + ((i * 7) % 13), at: now, big: i % 3 === 0 }); if (dust.length > 80) dust = dust.slice(-80); }

  /** Where an attack is going (its zone), as a point on the ground. */
  function aimOf(f, v) {
    const z = (v.zones || []).filter((q) => q.foe === f.id && q.move === f.act.move).pop();
    if (!z) return null;
    if (z.kind === "line" || z.kind === "cone") return { x: z.x + z.dx * 80, y: z.y + 4 + z.dy * 80, warn: z.warn };
    return { x: z.x, y: z.y + 4, warn: z.warn };
  }
  const WITNESS_POSE = { witness_stamp: "stamp", witness_sweep: "sweep", witness_disc: "bowl", witness_rocks: "rear" };
  const GOLEM_POSE = { golem_fist: "fist", golem_throw: "throw", golem_drop: "drop", chip_hop: "fist", alicanto_dash: "dash", alicanto_beat: "beat", alicanto_spit: "spit", ...DOKKAEBI_POSE, ...KUI_POSE, ...Object.assign({}, ...BODIES.map((b) => b.pose)) };

  /** The Dokkaebi's hat, on you, as you have taken it. */
  function tookHat(S, me, calm) { if (S.now - S.took.at < 0.9) hatShape(ctx, Math.round(me.x), Math.round(me.y) - 34 - (calm ? 0 : Math.round(Math.sin(Math.min(1, (S.now - S.took.at) * 2.4) * Math.PI) * 14)), S.took.n); }
  /** A foe with a rig, where it is now. Returns how tall it stands (for its health bar). */
  function foe(f, now, v) {
    if (f.show.air >= 0) f = { ...f, hop: Math.round(Math.sin(Math.PI * f.show.air) * 34) }; // (the Kui's own leap: far higher than a foe's hop)
    if (f.show.mid) f = { ...f, x: f.show.mid.x, y: f.show.mid.y }; // (the Amphisbaena: aimed at by its sleeping head, drawn about its middle)
    const S = f.show, R = RIGS[S.rig], calm = wantsCalm();
    if (S.unseen && !f.leaving && !(S.now - S.flash < 0.22)) { live.delete(f.id); return 34; } // (the Dokkaebi under its hat, near enough to be hit: its prints (`marks`), and itself for a blink when a blow finds it)
    if (S.rig === "witness") askAll();
    let e = live.get(f.id);
    if (!e) {
      const first = S.rig === "witness" ? "statue" : S.pose === "boulder" || S.pose === "wake" ? "boulder" : R.tall ? S.pose : null;
      e = { rig: newRig(R.def, { x: f.x, y: f.y, pose: first }), key: null, target: null, limb: null, dir: 1 };
      live.set(f.id, e);
      if (live.size > 24) live.delete(live.keys().next().value);
    }
    const rig = e.rig;
    const gone = S.gone || [];
    for (const id of Object.keys(R.def.limbs)) { const st = gone.includes(id) ? "gone" : S.pose === "down" && S.limb === id ? "loose" : (S.cracked || []).includes(id) ? "cracked" : "whole"; if (rig.limbs[id].state !== st) setPart(rig, id, st); }
    // the pose: what it is doing now
    const inp = { x: f.x, y: f.y, calm, t: S.t || 0, side: S.side, air: S.air ?? -1, show: S };
    let fly = null;
    if (f.leaving) inp.pose = S.rig === "witness" ? "rest" : "fall";
    else if (S.pose && !(MINI && f.act && MINI.acts(S.rig, f.act.move))) { inp.pose = S.pose; if (S.limb) inp.limb = S.limb; if (S.pose === "listen" && v.me) inp.target = { x: v.me.x, y: v.me.y }; }
    else if (f.act && (WITNESS_POSE[f.act.move] || GOLEM_POSE[f.act.move])) {
      if (e.key !== f.act.move || f.act.t < e.was) { // (a new attack: its limb is chosen once)
        e.key = f.act.move; e.target = aimOf(f, v); e.dir = e.target && e.target.x < f.x ? -1 : 1;
        e.limb = S.rig === "witness" ? (f.act.move === "witness_stamp" && S.use) || limbFor(e.target || { x: f.x + f.face, y: f.y + 1 }, f, ["bl", "br", ...S.still, ...(S.stuck ? [S.stuck.limb] : [])]) : (() => { const side = f.face < 0 ? "l" : "r"; return gone.includes(side) ? (side === "l" ? "r" : "l") : side; })();
      }
      e.was = f.act.t;
      const warn = (e.target && e.target.warn) || 1, lead = f.act.move === "golem_throw" ? 0.4 : 0.09;
      Object.assign(inp, { pose: WITNESS_POSE[f.act.move] || GOLEM_POSE[f.act.move], t: f.act.t, at: f.act.warnEnd * (1 - Math.min(0.5, lead / warn)), target: e.target, limb: e.limb, dir: e.dir });
      if (f.act.move === "golem_throw" && f.act.t >= inp.at && !gone.includes(e.limb) && e.target) { // (the arm is on its way: off the shoulder, over in an arc)
        const k = clamp01((f.act.t - inp.at) / Math.max(0.01, f.act.warnEnd - inp.at));
        fly = { x: f.x + (e.target.x - f.x) * k, y: f.y + (e.target.y - f.y) * k, z: 30 * (1 - k) + Math.sin(Math.PI * k) * 34 };
        setPart(rig, e.limb, "gone");
      }
    } else { e.key = null; inp.pose = "stand"; }
    if (f.hop) inp.t = 1;
    if (MINI) {
      if (R.under && !f.leaving && MINI.has(S.rig)) R.under(ctx, S, calm, MINI.hoofs()); // (the water the Berberoka draws in; the ring the Dahu runs)
      ctx.save(); if (f.leaving) ctx.globalAlpha = 1 - Math.max(0, f.leaveT - 0.8) * 5; if (f.hurt && !calm) ctx.translate(Math.floor(now / 40) % 2 ? 1 : -1, 0);
      const h = MINI.foe(f, now, { ...inp, dir: e.dir }, v); ctx.restore();
      if (h) { if (S.took && v.me) tookHat(S, v.me, calm); return h + (f.hop || 0); }
    }
    for (const ev of stepTo(rig, now / 1000, inp)) if (!calm && (ev.hard || !R.small) && !(DRAWN.witness && S.rig === "witness" && S.still.includes(ev.limb))) puff(ev.x, ev.y, ev.hard ? 10 : 3, ev.hard ? 20 : 9, now);
    if (inp.pose === "wake" && !calm && !(DRAWN.witness && S.rig === "witness") && Math.floor(now / 90) !== e.sand) { e.sand = Math.floor(now / 90); if (S.t < 0.7) dust.push({ x: f.x + (((e.sand * 37) % 50) - 25) * (R.small ? 0.6 : 1), y: f.y - (R.small ? 14 : 46) - ((e.sand * 13) % 30), up: -34, at: now, big: e.sand % 2 === 0 }); } // (sand pouring off its ledges)
    const me = v.me, dx = me ? me.x - f.x : 0, still = inp.pose === "statue" || inp.pose === "boulder" || f.leaving;
    const o = { lit: !still && !S.peace && !(inp.pose === "wake" && S.t < 0.1), turn: still || Math.abs(dx) < 18 ? 0 : Math.sign(dx), disc: S.disc, glow: S.glow, side: S.side || -1, laugh: !!S.laugh || f.leaving, shout: inp.pose === "bellow" || inp.pose === "call", dizzy: !!S.dizzy, show: S, rim: f.leaving ? 0 : (v.adv && v.adv.foeRim) || 0 };
    if (DRAWN.witness && S.rig === "witness") {
      const last = S.still[S.still.length - 1], since = (S.now || 0) - (S.foldAt ?? -9);
      o.gold = Object.fromEntries(S.still.map((id) => [id, id === last && !calm && !f.leaving ? Math.max(0, Math.min(4, Math.floor((since - 0.35) * 10))) : 4]).filter(([id]) => id !== last || calm || f.leaving || since >= 0.35));
      if (S.foldAt != null && S.foldAt !== e.folded) { e.folded = S.foldAt; if (!calm && last && since < 0.5) { const l = R.def.limbs[last]; ART.once("fold", rig.x + l.side * (l.back ? 37 : 33), rig.y + (l.back ? -2 : 5), now); } }
      if (inp.pose === "wake" && !e.woke) { e.woke = true; if (!calm) ART.once("wake", f.x, f.y, now); }
      o.rim = Math.max(o.rim, inp.pose === "statue" ? 0 : 0.8 * (f.leaving ? Math.max(0, 1 - f.leaveT) : inp.pose === "wake" ? clamp01(S.t * 2) : 1)); // (red on red: a thin pale line round the whole of him while he is up)
      if (S.pose === "wake") stonesReady();
      const hit = S.struck ? (S.now || 0) - S.struck.at : 9;
      o.stone = S.still; if (!calm ? hit < 0.12 : hit < 0.2) o.flash = S.struck.limb;
      if (S.struck && S.struck.at !== e.struck) { e.struck = S.struck.at; if (hit < 0.5) e.struckAt = now; }
      o.stuck = S.stuck && S.stuck.limb; o.bowed = inp.pose === "bow" || !!S.peace;
      if (f.hurt && !e.hurt && !calm && now - (e.hitAt ?? -1e9) >= HIT_GAP) e.hitAt = now;
      e.hurt = f.hurt; o.pale = lightAt(now - (e.hitAt ?? -1e9));
      if (inp.pose === "sweep" && !calm && inp.t >= inp.at) { const q = rig.limbs[inp.limb]; ART.trailTo("sweep", q.x, q.y + 2, now); }
      if (S.roll && !S.roll.still && !calm) ART.trailTo("disc", S.roll.x, S.roll.y + 6, now);
      if (inp.pose === "bowl" && S.disc && inp.t >= inp.at * 0.35 && inp.t <= f.act.warnEnd + 0.1) { o.disc = false; o.hand = inp.limb; } // (off its chest and into its hand)
    }
    if (R.under && !f.leaving) R.under(ctx, S, calm);
    for (const b of S.bits || []) { shade(b.x, b.y, 14, 4); blit(armOnGround(), b.x, b.y + 3); }
    if (S.rig === "witness" && DRAWN.witness) cutLight(rig, S, f.leaving ? 9 : (S.now || 0) - (S.foldAt ?? -9), calm); // (beside the pillar, behind the limbs he still uses)
    ctx.save();
    if (f.leaving && S.rig !== "witness") ctx.globalAlpha = 1 - Math.max(0, f.leaveT - 0.5) * 2;
    if (f.hop) ctx.translate(0, -f.hop);
    if ((f.hurt || now - (e.struckAt ?? -1e9) < 260) && !calm) ctx.translate(Math.floor(now / 40) % 2 ? 1 : -1, 0);
    const top = paint(rig, R, o);
    if (o.hand) { const q = rig.limbs[o.hand]; piece("disc", 0, 32, 32, 16, 16, q.x, q.y - q.z - 4); }
    ctx.restore();
    if (S.took && v.me) tookHat(S, v.me, calm);
    if (S.rig === "witness" && !f.leaving) cutWords(rig, S, calm);
    if (S.rig === "witness" && !DRAWN.witness) cutLight(rig, S, f.leaving ? 9 : (S.now || 0) - (S.foldAt ?? -9), calm);
    if (fly) { shade(fly.x, fly.y, 8, 3); blit(armOnGround(), fly.x, fly.y - fly.z); }
    if (S.roll) { shade(S.roll.x, S.roll.y + 4, 9, 3); const i = S.roll.still ? 0 : S.roll.turn; if (!piece("disc", i, 32, 32, 16, 16, S.roll.x, S.roll.y - 5)) blit(disc(i), S.roll.x, S.roll.y - 5); }
    return Math.max(Math.round(top) + (DRAWN.witness && S.rig === "witness" ? 7 : 0), R.tall || 0) + (f.hop || 0);
  }

  /** The Alicanto with its light out: two pale eyes going round you, nothing else. */
  function eyesOnly(f, now = 0, v = null) { if (MINI && MINI.hidden(f, now, v)) { live.delete(f.id); return true; } const own = f.show && RIGS[f.show.rig]; if (own && own.hidden) { own.hidden(ctx, f.show, wantsCalm()); live.delete(f.id); return true; } if (f.show && f.show.prints) { live.delete(f.id); return true; } const e = f.show && f.show.eyes; if (!e) return false; for (const dx of [-3, 3]) { ctx.fillStyle = "#c7dcd0"; ctx.fillRect(Math.round(e.x) + dx - 1, Math.round(e.y) - 38, 2, 2); ctx.fillStyle = "#ffffff"; ctx.fillRect(Math.round(e.x) + dx, Math.round(e.y) - 38, 1, 1); } live.delete(f.id); return true; }

  /** What stands in the area because of a boss: its statue asleep (or at rest), its plinth, a broken limb to read. */
  const statues = new Map();
  const plinth = () => { const k = "plinth"; let p = statues.get(k); if (!p) { p = temple(block({ w: 88, h: 20, top: 11, seed: 83, steps: [[8, 10], [0, 10]] })); statues.set(k, p); } return p; };
  const slab = (t) => { if (!piece("plinth", 0, 96, 48, 48, 26, t.x, t.y)) blit(plinth(), t.x, t.y + 9); };
  /** Ten eyes cut into the stack, shut but for `n` of them: in the order they open, two and two, from below. */
  const EYES = [[-10, -22], [10, -22], [0, -31], [-12, -41], [12, -41], [0, -50], [-9, -60], [9, -60], [-7, -74], [7, -74]];
  const eyes = (x, y, n, now, calm) => EYES.forEach(([dx, dy], i) => {
    const X = Math.round(x) + dx, Y = Math.round(y) + dy;
    if (i >= n) { ctx.fillStyle = "#45293f"; ctx.fillRect(X - 4, Y, 9, 1); ctx.fillRect(X - 2, Y + 1, 5, 1); return; }
    const l = ctx.createRadialGradient(X, Y, 1, X, Y, 11); l.addColorStop(0, rgba("#fbb954", calm ? 0.5 : 0.42 + 0.12 * Math.sin(now / 400 + i))); l.addColorStop(1, rgba("#fbb954", 0)); ctx.fillStyle = l; ctx.fillRect(X - 11, Y - 11, 22, 22);
    ctx.fillStyle = "#2e222f"; ctx.fillRect(X - 5, Y - 2, 11, 5); ctx.fillStyle = "#fbb954"; ctx.fillRect(X - 4, Y - 1, 9, 3); ctx.fillStyle = "#fbff86"; ctx.fillRect(X - 2, Y - 2, 5, 5); ctx.fillStyle = "#6e2727"; ctx.fillRect(X, Y - 1, 1, 3);
  });
  /** (prototype walk_in_ways) The figure wakes, strides to the wall and goes through it at its full size (bossplace-breach.js). */
  function breaksOut(p, t, now) {
    const { from } = p.guide, calm = wantsCalm(), on = p.open || p.state === "enter", o = !on ? 0 : p.state === "enter" || p.ready ? BREACH.ends : calm ? 0 : p.o, at = strides(p.breach, from, o);
    slab({ x: from.x, y: from.y }); if (on) prints(ctx, p.breach, from, at.k, now);
    if (o >= BREACH.gone) return;
    let rig = statues.get(t.id); if (!rig) { rig = newRig(RIGS.witness.def, { x: from.x, y: from.y, pose: "statue" }); statues.set(t.id, rig); }
    const pose = !on || o < BREACH.wake ? "statue" : o < BREACH.up ? "wake" : "stand", { x, y } = at;
    for (const ev of stepTo(rig, now / 1000, { x, y, calm, pose, t: clamp01((o - BREACH.wake) / (BREACH.up - BREACH.wake)), side: p.breach.side })) if (!calm && ev.hard) puff(ev.x, ev.y, 6, 14, now);
    ctx.save(); within(ctx, p.breach); // (the rock behind the cleft hides him; nothing fades and nothing shrinks)
    if (pose !== "statue") shade(x, y, 46, 12);
    paint(rig, RIGS.witness, { lit: on, turn: 0, bowed: false });
    if (pose === "statue") eyes(x, y, Math.round((10 * p.got) / Math.max(1, p.need)), now, calm);
    if (o > BREACH.hit) dark(ctx, p.breach); ctx.restore(); if (o > BREACH.hit - 0.05) flying(ctx, p.breach, o, now, want);
  }
  const THINGS = {
    sleeping_boss: { layer: "things", draw(g, t, now, w, v) {
      if (t.from && v && v.adv && v.adv.time < t.from) return; // (the witness itself is still folding up there)
      askAll();
      let rig = statues.get(t.id);
      if (!rig) { rig = newRig(RIGS.witness.def, { x: t.x, y: t.y, pose: "statue" }); statues.set(t.id, rig); }
      if (!t.from) slab(t);
      const whole = () => { paint(rig, RIGS.witness, { lit: false, turn: 0, bowed: !!t.peace, gold: t.peace ? { fl: 4, fr: 4 } : null });
      if (t.peace) { cutLight(rig, { still: ["bl", "br", "fl", "fr"] }, 9, true); if (t.word) wordAt(t.word, t.x, t.y - 9, 50, 15, GOLD_LIT); } }; // (listened to: the last word stays on its chest)
      if (t.from) behind(t, 84, 112, v && v.me, now, whole); else whole();
    } },
    /** The figure at the temple's door as the way in to its own court (bossplaces.js stone_witness): an eye opens with every card;
     * then it gets up, walks off round the temple, and leaves its tracks. */
    stone_guide: { layer: "things", draw(g, t, now, w, v) {
      const p = v && v.adv && v.adv.place; if (!p || p.crossed || !p.guide) return;
      askAll();
      if (p.breach) { breaksOut(p, t, now); return; }
      const { from, to } = p.guide, on = p.open || p.state === "enter", o = p.state === "enter" ? LEAVES.off : on ? p.o : 0, k = clamp01((o - LEAVES.up) / (LEAVES.off - LEAVES.up)), calm = wantsCalm();
      const x = from.x + (to.x - from.x) * Math.min(1, k * 1.15), y = from.y + (to.y - from.y) * Math.max(0, k * 1.3 - 0.3);
      slab({ x: from.x, y: from.y });
      if (on && k > 0) for (let i = 1; i < 11; i++) { const q = i / 11; if (q > k) break; const tx = from.x + (to.x - from.x) * Math.min(1, q * 1.15), ty = from.y + (to.y - from.y) * Math.max(0, q * 1.3 - 0.3); ctx.fillStyle = "rgba(69, 41, 63, 0.5)"; for (const s of [-1, 1]) { ctx.beginPath(); ctx.ellipse(Math.round(tx), Math.round(ty) + s * 13 + (i % 2) * 4, 8, 4, 0, 0, Math.PI * 2); ctx.fill(); } }
      if (k >= 1) return;
      let rig = statues.get(t.id);
      if (!rig) { rig = newRig(RIGS.witness.def, { x: from.x, y: from.y, pose: "statue" }); statues.set(t.id, rig); }
      const pose = !on || o < LEAVES.wake ? "statue" : o < LEAVES.up ? "wake" : "stand";
      for (const ev of stepTo(rig, now / 1000, { x, y, calm, pose, t: clamp01((o - LEAVES.wake) / (LEAVES.up - LEAVES.wake)), side: -1 })) if (!calm && ev.hard) puff(ev.x, ev.y, 6, 14, now);
      ctx.save(); if (k > 0.8) ctx.globalAlpha *= (1 - k) / 0.2;
      if (pose !== "statue") shade(x, y, 40, 10);
      paint(rig, RIGS.witness, { lit: on, turn: 0, bowed: false });
      if (pose === "statue") eyes(x, y, Math.round((10 * p.got) / Math.max(1, p.need)), now, calm);
      ctx.restore();
    } },
    gold_lump: { layer: "things", over(g, t, now, calm) { if (!t.first) return; for (let i = 0; i < 4; i++) { const u = calm ? 0.5 : (now / 900 + i / 4) % 1, q = Math.round(Math.sin(Math.PI * u) * (i % 2 ? 5 : 8)), x = Math.round(t.x + [-13, 9, 15, -4][i]), y = Math.round(t.y + [-8, -17, -3, -22][i]); ctx.fillStyle = LINE; ctx.fillRect(x - q - 1, y - 2, q * 2 + 2, 4); ctx.fillRect(x - 2, y - q - 1, 4, q * 2 + 2); ctx.fillStyle = "#ffffff"; ctx.fillRect(x - q, y - 1, q * 2, 2); ctx.fillRect(x - 1, y - q, 2, q * 2); } }, draw(g, t, now) { if (!t.eaten) { ctx.fillStyle = "rgba(249, 194, 43, .14)"; ctx.beginPath(); ctx.ellipse(t.x, t.y, 19, 8, 0, 0, Math.PI * 2); ctx.fill(); } blit(goldLump(t.eaten), t.x, t.y); if (!t.eaten && (wantsCalm() || Math.floor(now / 160 + t.id * 5) % 14 === 0)) { ctx.fillStyle = "#ffffff"; ctx.fillRect(t.x - 3, t.y - 10, 1, 3); ctx.fillRect(t.x - 4, t.y - 9, 3, 1); } } },
    gold_fleck: { layer: "under", draw(g, t, now) { const on = wantsCalm() || Math.floor(now / 170 + t.id * 3) % 12 < 2; ctx.fillStyle = "#9e4539"; ctx.fillRect(t.x - 1, t.y + 1, 4, 1); ctx.fillStyle = on ? "#fbff86" : "#f9c22b"; ctx.fillRect(t.x, t.y - 1, 2, 2); if (t.look !== 1) ctx.fillRect(t.x + 4, t.y + 2, 1, 1); if (t.look === 2) ctx.fillRect(t.x - 4, t.y, 2, 1); if (on) { ctx.fillStyle = "#ffffff"; ctx.fillRect(t.x, t.y - 3, 1, 5); ctx.fillRect(t.x - 2, t.y - 1, 5, 1); } } }, // (the sign it is about: what it dropped on its way)
    ...Object.fromEntries(BODIES.flatMap((b) => Object.entries(b.things)).map(([k, d]) => [k, { ...d, draw: (g, t, now, w, v) => (MINI && MINI.thing(k, t, v, now)) || d.draw(g, t, now, wantsCalm(), v && v.adv ? v.adv.time : 0) }])),
    jelly_bowl: { layer: "things", draw(g, t, now, w, v) { if (!(MINI && MINI.thing("jelly_bowl", t, v))) jellyBowl(ctx, t, wantsCalm() ? -1 : Math.floor(now / 260 + t.id)); } }, // (the Dokkaebi's sign)
    magic_hat: { layer: "things", draw(g, t, now, w, v) { if (!(MINI && MINI.thing("magic_hat", t, v, now))) magicHat(ctx, t, v && v.adv ? v.adv.time : 0, now, wantsCalm()); } },
    one_print: { layer: "under", draw(g, t, now, w, v) { if (!(MINI && MINI.thing("one_print", t, v))) onePrint(ctx, t, wantsCalm() ? -1 : Math.floor(now / 200 + t.id * 3)); } }, // (the Kui's)
    /** What a boss that came out of something leaves where it stood (bossart.js SCENES): the Marid's lamp; the Mumbler, lying there. */
    boss_rest: { layer: "things", draw(g, t, now, w, v) {
      const A = SCENES[t.rig] || RESTS[t.rig], img = DRAWN.witness && A && !(t.from && v && v.adv && v.adv.time < t.from) && want(t.more && A.rest ? A.rest : A.file);
      if (!img) return;
      shade(t.x, t.y, t.rig === "mumbler" ? 44 : A.shade ?? 30, 6); const pic = () => { ctx.save(); ctx.translate(Math.round(t.x), Math.round(t.y)); if (t.face > 0) ctx.scale(-1, 1); ctx.drawImage(img, (A.i ?? Math.max(0, t.i || 0)) * A.w, 0, A.w, A.h, -A.at[0], -A.at[1], A.w, A.h); ctx.restore(); };
      if (A.hides) behind(t, A.hides[0], A.hides[1], v && v.me, now, pic); else pic();
      if (t.rig === "nasnas" && v && v.adv && v.adv.shine) v.adv.shine.push({ x: t.x, y: t.y - 14, r: 80, k: 0.5 }); // (two pale faces in a dark marsh)
    } },
    boss_plinth: { layer: "under", draw(g, t) { slab(t); } },
    /** A stone of its court (STAND-IN: a plain slab): blank; lit with writing, to be read; or with the word that was read there. */
    court_stone: { layer: "things", draw(g, t, now, w, v) {
      const x = Math.round(t.x), y = Math.round(t.y), calm = wantsCalm(), T = v && v.adv ? v.adv.time : 0, up = !t.secret && !t.lit;
      shade(x, y, 23, 6);
      const own = DRAWN.witness && want("boss/stone_witness/court_stone.png");
      if (own) { // (its lowest 4 px are in the ground, so it stands on its own row)
        const c = clear.get(t.id) || { k: 1, at: now }, to = hides(t, 56, 42, v && v.me, (v && v.zones) || []) ? 0.45 : 1;
        c.k += Math.max(-1, Math.min(1, to - c.k)) * Math.min(1, Math.max(0, now - c.at) / 120); c.at = now; clear.set(t.id, c);
        ctx.globalAlpha = c.k; ctx.drawImage(own, (t.heard ? 2 : up ? 1 : 0) * 64, 0, 64, 42, x - 32, y - 41, 64, 42); ctx.globalAlpha = 1;
        if (t.heard && t.word) wordAt(t.word, x, y - 13, 34, 15, GOLD_LIT, t.peace ? 9 : T - (t.cutAt ?? -9));
        if (up) readMe(x, y, y - 40, now, calm);
        return;
      }
      ctx.fillStyle = LINE; ctx.fillRect(x - 23, y - 31, 46, 33); ctx.fillStyle = "#ab947a"; ctx.fillRect(x - 22, y - 30, 44, 31);
      ctx.fillStyle = "#fdcbb0"; ctx.fillRect(x - 22, y - 30, 44, 4); ctx.fillStyle = "#966c6c"; ctx.fillRect(x - 22, y - 26, 44, 1); ctx.fillRect(x - 22, y - 1, 44, 2);
      ctx.fillStyle = up || t.heard ? "#45293f" : "#966c6c"; ctx.fillRect(x - 19, y - 23, 38, 19); // (the face where words were)
      if (t.heard) { if (t.word) wordAt(t.word, x, y - 13, 36, 15, GOLD_LIT, t.peace ? 9 : T - (t.cutAt ?? -9)); else rows(x, y - 20, 34, 3, GOLD_LIT); if (t.peace) { ctx.fillStyle = "rgba(249, 194, 43, .16)"; ctx.beginPath(); ctx.ellipse(x, y + 1, 32, 11, 0, 0, Math.PI * 2); ctx.fill(); } }
      else if (up) { rows(x, y - 20, 34, 3, "#ffffff"); readMe(x, y, y - 36, now, calm); }
      else rows(x, y - 20, 34, 3, "#7f708a", 0.35);
    } },
    /** Writing on its hand or its chest: only the light and the signs, the stone under it is its own. */
    old_words: { layer: "things", draw(g, t, now) {
      const x = Math.round(t.x), y = Math.round(t.y), top = t.chest ? y - 32 : y - 18;
      const own = DRAWN.witness && !t.chest && want("boss/stone_witness/hand_words.png");
      if (own) { ctx.drawImage(own, 0, 0, 40, 20, x - 20, y - 29, 40, 20); readMe(x, y, y - 35, now, wantsCalm()); return; } // (close above the hand, whose top is 11 px up)
      if (DRAWN.witness && t.chest) { rows(x, top + 2, 34, 3, GOLD_LIT, 1, true); readMe(x, y, y - 34, now, wantsCalm(), x + 29); return; } // (gold in the stone itself, as in the stones of his court)
      ctx.fillStyle = LINE; ctx.fillRect(x - 19, top - 1, 38, 17); ctx.fillStyle = "#45293f"; ctx.fillRect(x - 18, top, 36, 15);
      rows(x, top + 2, 30, 3, "#ffffff"); readMe(x, y, t.chest ? y - 34 : top - 6, now, wantsCalm(), t.chest ? x + 29 : x);
    } },
  };
  const thing = (t) => (t.kind === "stone" && t.look === "limb" ? (t.slab ? THINGS.court_stone : THINGS.old_words) : THINGS[t.kind] || null);

  // El Testigo's writing (STAND-INS: plain strokes, no letters of anybody's; the words themselves are the player's own)
  const GOLD_LIT = "#fbff86";
  /** Rows of short strokes, long and short by turns, like a tally. */
  function rows(x, y, w, n, hex, alpha = 1, cut = false) { // (`cut`: each stroke in a dark groove of its own)
    ctx.globalAlpha = alpha; ctx.fillStyle = hex;
    if (cut) { rows(x - 1, y - 1, w, n, LINE); rows(x + 1, y + 1, w, n, LINE); rows(x + 1, y - 1, w, n, LINE); rows(x - 1, y + 1, w, n, LINE); ctx.fillStyle = hex; }
    for (let r = 0; r < n; r++) for (let u = 0, i = r; u < w - 3; i++) { const l = 3 + ((i * 5 + r * 3) % 4); ctx.fillRect(Math.round(x - w / 2) + u, y + r * 5, Math.min(l, w - u), 2); u += l + 3; }
    ctx.globalAlpha = 1;
  }
  /** Read this: a broken ring to stand in, and an arrow over it. By shape, not only by light. */
  function readMe(x, y, top, now, calm, bx = x) {
    const turn = calm ? 0 : now / 900, hop = calm ? 0 : Math.round(Math.abs(Math.sin(now / 260)) * 4);
    for (const [hex, wide] of [[LINE, 4], ["#fbff86", 2]]) { ctx.strokeStyle = hex; ctx.lineWidth = wide; for (let i = 0; i < 6; i++) { ctx.beginPath(); ctx.ellipse(x, y + 3, 30, 14, 0, turn + i * 1.047, turn + i * 1.047 + 0.62); ctx.stroke(); } }
    const b = top - 17 - hop; x = bx; // (a speech bubble with two lines in it: say these words)
    ctx.fillStyle = LINE; ctx.fillRect(x - 11, b - 1, 23, 15); ctx.fillRect(x - 12, b, 25, 13); ctx.fillRect(x - 3, b + 14, 7, 2); ctx.fillRect(x - 2, b + 16, 5, 2); ctx.fillRect(x - 1, b + 18, 3, 1);
    ctx.fillStyle = "#ffffff"; ctx.fillRect(x - 10, b, 21, 13); ctx.fillRect(x - 11, b + 1, 23, 11); ctx.fillRect(x - 2, b + 13, 5, 2); ctx.fillRect(x - 1, b + 15, 3, 2);
    ctx.fillStyle = LINE; ctx.fillRect(x - 7, b + 4, 15, 2); ctx.fillRect(x - 7, b + 8, 10, 2);
  }
  /** Which way the writing is, while it is far: three small arrows ahead of the player's feet. */
  function wayTo(v, f, now) {
    const t = ((v.adv && v.adv.things) || []).find((q) => q.of === f.id && q.kind === "stone" && !q.secret && !q.lit), m = v.me;
    if (!t || !m || m.fainted) return;
    const n = Math.hypot(t.x - m.x, t.y - m.y); if (n < 62) return;
    const u = (t.x - m.x) / n, w = (t.y - m.y) / n, lit = wantsCalm() ? 3 : Math.floor(now / 220) % 4;
    for (let i = 0; i < 3; i++) for (const [hex, wide] of [[LINE, 5], [i < lit ? "#fbff86" : "#ab947a", 2]]) { const d = 26 + i * 9, x = m.x + u * d, y = m.y - 2 + w * d; ctx.strokeStyle = hex; ctx.lineWidth = wide; ctx.beginPath(); ctx.moveTo(x - u * 5 - w * 5, y - w * 5 + u * 5); ctx.lineTo(x, y); ctx.lineTo(x - u * 5 + w * 5, y - w * 5 - u * 5); ctx.stroke(); }
  }
  let face = null;
  /** The player's own word, cut in the stone: made to fit, smaller when it is long, never cut off. `age`: s since it was read. */
  const fontOf = () => { face = face || (typeof getComputedStyle === "function" && ctx.canvas && ctx.canvas.isConnected && getComputedStyle(ctx.canvas).fontFamily) || "sans-serif"; };
  function wordAt(word, x, y, w, h, hex, age = 9) {
    fontOf();
    const say = String(word).replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim().slice(0, 40);
    ctx.save(); ctx.translate(Math.round(x), Math.round(y)); ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.font = `700 ${h}px ${face}`;
    const k = Math.min(1, w / Math.max(1, ctx.measureText(say).width)) * (age < 0.3 && !wantsCalm() ? 1.6 - 2 * age : 1);
    ctx.scale(k, k); ctx.lineWidth = 3 / k; ctx.strokeStyle = LINE; ctx.lineJoin = "round"; ctx.strokeText(say, 0, 0); ctx.fillStyle = hex; ctx.fillText(say, 0, 0); ctx.restore();
  }
  /** The carving that lights up along each limb folded away: five gold strokes up its side (`age`: s since the last one folded). */
  function cutLight(rig, S, age, calm) {
    (S.still || []).forEach((id, i, all) => {
      if (DRAWN.witness && !WITNESS.limbs[id].back) return; // (its own seams are lit)
      if (DRAWN.witness && !S.peace && !(rig.limbs[id] && rig.limbs[id].fold > 0.5)) return; // (it stands beside him as grey stone, the word cut in it)
      const l = WITNESS.limbs[id], late = i === all.length - 1 ? age : 9, x = Math.round(rig.x + l.side * ((l.back ? 37 : 30) + (rig.def.foldOut || 0)));
      if (late < 0.35) return; // (once it is up against the pillar)
      // (the drawn body: closer together, clear of the word in a stone behind him)
      for (let q = 0; q < 5; q++) { if (!calm && late < 0.35 + q * 0.1) break; const y = Math.round(DRAWN.witness ? rig.y - 12 - q * 6 : rig.y - 16 - q * 9 - (l.back ? 4 : 0)); ctx.fillStyle = LINE; ctx.fillRect(x - 5, y - 1, 10, 4); ctx.fillStyle = late < 1 ? "#fbff86" : GOLD_LIT; ctx.fillRect(x - 4, y, q % 2 ? 5 : 8, 2); }
    });
  }
  /** Where a word is cut in a limb, and how it lies: along the thigh of one at the back, up the pillar's side for one folded there. */
  function cutAt(rig, id) {
    const l = WITNESS.limbs[id], f = rig.limbs[id];
    if (!l.back) return { x: rig.x + l.side * 24, y: rig.y - 40, a: -Math.PI / 2, w: 24 };
    const q = solveLimb(rig, id), a = Math.atan2(q.ky - q.hy, q.kx - q.hx);
    return { x: q.hx + (q.kx - q.hx) * 0.82, y: q.hy + (q.ky - q.hy) * 0.82, a: f.fold > 0.5 ? -Math.PI / 2 : l.side < 0 ? a + Math.PI : a, w: 30 };
  }
  /** Where a limb is when a word strikes it: the hand still in the ground, or where the word will be cut. */
  const limbAt = (f, id) => { const S = f.show, e = live.get(f.id); return S.stuck && S.stuck.limb === id ? { x: S.stuck.x, y: S.stuck.y - 24 } : e && e.rig && e.rig.limbs[id] ? cutAt(e.rig, id) : { x: f.x, y: f.y - 30 }; };
  /** The words read to it, each cut in the limb it turned to stone. */
  function cutWords(rig, S, calm) {
    for (const [id, word] of Object.entries(S.cut || {})) {
      if (!word || !S.still.includes(id)) continue;
      const age = S.struck && S.struck.limb === id ? (S.now || 0) - S.struck.at : 9;
      if (age < 0.35 && !calm) continue; // (once it is up against the pillar)
      if (WITNESS.limbs[id].back && rig.limbs[id].fold > 0.5) continue; // (a pillar again: those two are behind him)
      const c = cutAt(rig, id);
      ctx.save(); ctx.translate(Math.round(c.x), Math.round(c.y)); ctx.rotate(c.a); wordAt(word, 0, 0, c.w, 10, GOLD_LIT, 9); ctx.restore();
    }
  }
  /** A word on its way from where it was read to the limb it turns to stone, and the gold it breaks into there. */
  function wordFlies(f) {
    const S = f.show, h = S.heard, T = S.now || 0, calm = wantsCalm();
    if (!calm && h && h.hit && T < h.hit) {
      const to = limbAt(f, h.limb), k = clamp01((T - h.at) / (h.hit - h.at)), at = (q) => { const e = q * q * (3 - 2 * q); return [h.x + (to.x - h.x) * e, h.y - 24 + (to.y - h.y + 24) * e - Math.sin(Math.PI * q) * 22]; };
      for (let i = 1; i < 8; i++) { const q = k - i * 0.05; if (q > 0) { const [x, y] = at(q); spark(x + ((i * 5) % 7) - 3, y + ((i * 3) % 5) - 2, i / 8, i < 4 ? 2 : 1); } }
      const [x, y] = at(k);
      if (h.word) wordAt(h.word, x, y, 60, 15, "#fbff86"); else rows(Math.round(x), Math.round(y), 24, 2, "#fbff86");
    }
    const k = S.struck ? (T - S.struck.at) / 0.45 : 1;
    if (!calm && k >= 0 && k < 1) { const p = limbAt(f, S.struck.limb); for (let i = 0; i < 16; i++) { const a = i * 0.393 + 0.2, r = (i % 2 ? 30 : 19) * (1 - (1 - k) * (1 - k)); spark(p.x + Math.cos(a) * r, p.y + Math.sin(a) * r * 0.8 + k * k * 10, k, k > 0.6 ? 1 : 2); } }
  }

  const GOLD = ["#fbff86", "#f9c22b", "#f79617", "#cd683d"], spark = (x, y, k, s = 2) => { ctx.fillStyle = GOLD[Math.min(3, Math.floor(k * 4))]; ctx.fillRect(Math.round(x), Math.round(y), s, s); };
  /** The Alicanto's attacks (stand-ins): gold torn off along its run; two bent gusts full of grit; hot ore that comes
   * down whole and breaks into beads. */
  function alicantoFx(z, calm) {
    const k = clamp01((z.t - z.warn) / 0.5);
    if (z.move === "alicanto_spit") {
      const left = z.warn - z.t;
      if (left > 0 && left < 0.4) { const u = left / 0.4, y = z.y - 3 - u ** 1.4 * 130; ctx.fillStyle = "#6e2727"; ctx.fillRect(Math.round(z.x) - 5, Math.round(y) - 6, 10, 10); ctx.fillStyle = "#f79617"; ctx.fillRect(Math.round(z.x) - 4, Math.round(y) - 5, 8, 8); ctx.fillStyle = "#fbff86"; ctx.fillRect(Math.round(z.x) - 3, Math.round(y) - 4, 3, 3); if (!calm) for (let i = 1; i < 4; i++) spark(z.x - 1 + (i % 2) * 2, y - 8 - i * 6, i / 4); }
      else if (left <= 0 && k < 1) for (let i = 0; i < 12; i++) { const a = i * 0.524 + z.id, r = z.r * (0.25 + 0.95 * k) * (i % 2 ? 1 : 0.65); spark(z.x + Math.cos(a) * r, z.y + Math.sin(a) * r * 0.6 - Math.sin(Math.PI * k) * (i % 3 ? 9 : 15), k, k > 0.6 ? 1 : 2); }
      return;
    }
    if (!z.landed || k >= 1 || calm) return;
    if (z.move === "alicanto_dash") for (let i = 0; i < 22; i++) { const u = i / 21, late = clamp01(k * 1.6 - u * 0.5), side = ((i * 37) % 13) - 6, d = u * z.len; if (late > 0 && late < 1) spark(z.x + z.dx * d - z.dy * side * (1 + late), z.y + z.dy * d + z.dx * side * (1 + late) - Math.sin(Math.PI * late) * 10, late, i % 3 ? 1 : 2); }
    else for (const arm of [0.55, 0.8, 1]) { const a0 = Math.atan2(z.dy, z.dx), r = z.r * arm * (0.5 + 0.6 * k); ctx.globalAlpha = (1 - k) * 0.9; for (let i = -9; i <= 9; i++) { const a = a0 + (i / 9) * z.half * 0.9, bend = r - Math.abs(i) * 0.9; ctx.fillStyle = Math.abs(i) < 5 ? "#ffffff" : "#c7dcd0"; if ((i + 9) % 5 !== 4) ctx.fillRect(Math.round(z.x + Math.cos(a) * bend), Math.round(z.y + Math.sin(a) * bend - 6), 2, 1); else spark(z.x + Math.cos(a) * bend, z.y + Math.sin(a) * bend - 9, k, 1); } ctx.globalAlpha = 1; }
  }

  /** The marks their attacks leave and what falls, over the ground and the danger shapes. */
  let falling = null;
  /** What a fight asks you to find on the ground: over the trees, and again over the night (adventure-draw.js `warnings`). */
  function marks(v, now) {
    const adv = v.adv, calm = wantsCalm(); if (!adv) return;
    for (const f of adv.foes) if (f.show && f.show.rig === "dokkaebi" && f.show.unseen && !f.leaving) hatPrints(ctx, f.show, f.show.now, calm, MINI && MINI.prints);
    for (const f of adv.foes) { const b = f.show && !f.leaving && BODIES.find((q) => q.id === f.show.rig); if (b && b.marks) b.marks(ctx, f.show, now, calm); }
    for (const t of adv.things) if (t.kind === "magic_hat") { if (!(MINI && MINI.over(t, now, calm, adv.time || 0))) magicHat(ctx, t, adv.time || 0, now, calm); } else { const d = THINGS[t.kind]; if (d && d.over && !(MINI && MINI.over(t, now, calm, adv.time || 0, (adv.foes.find((f) => f.id === t.of) || {}).show))) d.over(ctx, t, now, calm, adv.time || 0, (adv.foes.find((f) => f.id === t.of) || {}).show); }
  }
  /** (own_effects) The crack that will run on from the stamp (advboss-moves.js BOSS_AFTER.witness_stamp), while the foot is
   * still up: its five places as thin rounds, and splinters of the ground running out along them, again and again. */
  function crackToCome(v, z, calm) {
    const f = ((v.adv && v.adv.foes) || []).find((o) => o.id === z.foe) || ((v.adv && v.adv.foes) || []).find((o) => o.show && o.show.rig === "witness"); if (!f) return;
    const d = Math.hypot(z.x - f.x, z.y - f.y) || 1, ux = (z.x - f.x) / d, uy = (z.y - f.y) / d, u = clamp01(z.t / z.warn), run = calm ? 1 : (z.t / 0.6) % 1;
    for (let i = 1; i <= 5; i++) {
      const x = z.x + ux * (18 + i * 21), y = z.y + uy * (18 + i * 21); if (u * 6 < i * 0.5) continue; // (one after the other, all there by half-way)
      for (let q = 0; q < 18; q++) { const a = (q / 18) * Math.PI * 2, px = Math.round(x + Math.cos(a) * (13 + HIT_R)), py = Math.round(y + Math.sin(a) * (13 + HIT_R)); // (all it strikes, as its own warning)
        ctx.fillStyle = LINE; ctx.fillRect(px - 2, py - 2, 4, 4); ctx.fillStyle = "#e5484d"; ctx.fillRect(px - 1, py - 1, 2, 2); }
    }
    for (let s = 24; s < 24 + 112 * run; s += 6) { const off = ((s * 7) % 11) - 5, x = Math.round(z.x + ux * s - uy * off), y = Math.round(z.y + uy * s + ux * off); ctx.fillStyle = LINE; ctx.fillRect(x - 2, y - 2, 5, 4); ctx.fillStyle = s > 24 + 112 * run - 14 ? "#ffffff" : ROCK[5]; ctx.fillRect(x - 1, y - 1, 3, 2); }
  }
  function fx(v, now) {
    const calm = wantsCalm();
    marks(v, now);
    for (const z of v.zones || []) {
      if (z.move === "witness_rocks" && !z.waiting) { // each circle has its own block coming down
        const q = z.flight || { ux: 0, uy: 0, i: 0 }, size = Math.min(2, q.i);
        if (!falling) falling = [[36, 26, 9], [30, 22, 8], [22, 17, 6]].map(([w, h, top], n) => temple(block({ w, h, top, seed: 91 + n, steps: [[5, top], [0, h - top]] })));
        const left = z.warn - z.t;
        if (left > 0 && left < 0.5 && !calm) { const u = left / 0.5, x = z.x - q.ux * u * 46, y = z.y + 8 - q.uy * u * 46 - Math.round(Math.sin(Math.PI * Math.min(1, u * 1.15)) * (34 - size * 8) + u * u * 60); shade(z.x - q.ux * u * 46, z.y + 6 - q.uy * u * 46, 13 - size * 3, 4); if (!DRAWN.witness || !ART.falling(z, u, x, y)) blit(falling[size], x, y); }
        else if (left <= 0 && !(DRAWN.witness && ART.landed(z, calm))) { const k = clamp01(-left / 0.55); ctx.globalAlpha = 1 - k * k; if (k < 0.45) blit(falling[size], z.x, z.y + 8); for (let i = 0; i < 6; i++) { const a = i * 1.05 + z.id, r = z.r * (0.4 + 0.9 * k), b = 5 - size - Math.round(k * 2); ctx.fillStyle = LINE; ctx.fillRect(Math.round(z.x + Math.cos(a) * r) - 1, Math.round(z.y + 4 + Math.sin(a) * r * 0.6 - Math.sin(Math.PI * k) * 9) - 1, b + 2, b + 2); ctx.fillStyle = i % 2 ? "#fdcbb0" : "#ab947a"; ctx.fillRect(Math.round(z.x + Math.cos(a) * r), Math.round(z.y + 4 + Math.sin(a) * r * 0.6 - Math.sin(Math.PI * k) * 9), b, b); } ctx.globalAlpha = 1; }
      }
      if (OWN_FX && z.move === "witness_stamp" && !z.landed && !z.waiting) crackToCome(v, z, calm);
      if ((z.move === "witness_crack" || z.move === "witness_stamp" || z.move === "golem_drop" || z.move === "golem_fist" || z.move === "golem_throw" || z.move === "chip_hop") && z.landed && !(DRAWN.witness && ART.landed(z, calm))) { // the ground splits
        const k = clamp01((z.t - z.warn) / 0.5); ctx.globalAlpha = 1 - k; ctx.fillStyle = LINE;
        const n = z.move === "witness_crack" ? 4 : 7;
        for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2 + z.id; let x = z.x, y = z.y; for (let s = 0; s < z.r; s += 3) { const w = a + Math.sin(s * 0.7 + i) * 0.7; x += Math.cos(w) * 3; y += Math.sin(w) * 2.1; ctx.fillRect(Math.round(x), Math.round(y), s < z.r * 0.4 ? 3 : 2, 1); } }
        ctx.globalAlpha = 1;
      }
      if (z.move === "witness_sweep" && z.landed && !calm && !DRAWN.witness) { // dust thrown along the arc
        const k = clamp01((z.t - z.warn) / 0.35), a0 = Math.atan2(z.dy, z.dx); ctx.globalAlpha = 1 - k;
        for (let i = 0; i < 9; i++) { const a = a0 - z.half + (i / 8) * 2 * z.half, r = z.r * (0.62 + 0.3 * k); ctx.fillStyle = i % 2 ? ROCK[4] : ROCK[5]; ctx.fillRect(Math.round(z.x + Math.cos(a) * r), Math.round(z.y + Math.sin(a) * r - k * 8), 3, 2); }
        ctx.globalAlpha = 1;
      }
    }
    if (DRAWN.witness) ART.trails(now);
    for (const z of v.zones || []) if (/^alicanto_/.test(z.move || "") && !z.waiting && !(MINI && MINI.fx(z, clamp01((z.t - z.warn) / 0.5), z.warn - z.t, calm, v))) alicantoFx(z, calm); // (its own three)
    for (const z of v.zones || []) if (!z.waiting && !(MINI && MINI.fx(z, clamp01((z.t - z.warn) / 0.5), z.warn - z.t, calm, v))) { const by = /^dokkaebi_/.test(z.move || "") ? dokkaebiFx : /^kui_/.test(z.move || "") ? kuiFx : (BODIES.find((b) => (z.move || "").startsWith(`${b.id}_`)) || {}).fx; if (by) by(ctx, z, clamp01((z.t - z.warn) / 0.5), z.warn - z.t, calm); }
    for (const f of (v.adv && v.adv.foes) || []) if (f.show && f.show.rig === "witness") { wayTo(v, f, now); if (f.show.peace && f.show.word) wordAt(f.show.word, f.x, f.y - 9, 50, 15, GOLD_LIT); }
    dust = dust.filter((d) => now - d.at < 420);
    for (const d of dust) { const k = (now - d.at) / 420; ctx.fillStyle = k < 0.5 ? ROCK[5] : ROCK[4]; const s = d.big && k < 0.6 ? 2 : 1; ctx.fillRect(Math.round(d.x), Math.round(d.y - k * d.up), s, s); }
  }
  /** Over the dark: the words on their way to the witness. */
  const bright = (v) => { for (const f of (v.adv && v.adv.foes) || []) if (f.show && f.show.rig === "witness") wordFlies(f); };
  return { foe, thing, fx, bright, marks, eyesOnly, has: hasRig };
}
