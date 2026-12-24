// Draws a jointed boss (web/js/game/bossrig.js) moving, without a browser: raw frames for a clip or a sheet.
//
//   node tools/game_art/boss-rig-preview.mjs <out folder> [clip|sheet|shapes|golem|alicanto|dokkaebi|kui|dahu|karkadann|bluecap|berberoka|amphisbaena|angles]
//
// Writes frames.rgba (every frame one after another) and frames.json { w, h, n, fps }; tools/game_art/boss_rig_gif.py
// lays them on a ground tile and saves the GIF or PNG. Same rig, same poses, same stand-in parts as the game.
import { mkdirSync, writeFileSync } from "node:fs";
import { newRig, stepRig, solveRig, setPart, noteAngles } from "../../web/js/game/bossrig.js";
import { WITNESS, limbFor } from "../../web/js/game/advboss-witness.js";
import { partPicture, disc, SPECS } from "../../web/js/game/advboss-parts.js";
import { GOLEM_RIG, CHIP_RIG, golemPicture, armOnGround } from "../../web/js/game/advfoes2-golem.js";
import { ALICANTO_RIG, alicantoPicture, goldLump } from "../../web/js/game/advmini-alicanto.js";
import { DOKKAEBI_RIG, dokkaebiPicture } from "../../web/js/game/advmini-dokkaebi.js";
import { KUI_RIG, kuiPicture } from "../../web/js/game/advmini-kui.js";
import DAHU from "../../web/js/game/advmini-dahu.js";
import KARKADANN from "../../web/js/game/advmini-karkadann.js";
import BLUECAP from "../../web/js/game/advmini-bluecap.js";
import BERBEROKA from "../../web/js/game/advmini-berberoka.js";
import AMPHISBAENA from "../../web/js/game/advmini-amphisbaena.js";
import { picture, stamp } from "../../web/js/game/advboss-paint.js";

const [out = ".", mode = "clip"] = process.argv.slice(2);
mkdirSync(out, { recursive: true });
const FPS = 25, DT = 1 / 100;
export function paintRig(rig, frame, o = {}) {
  for (const f of Object.entries(rig.limbs)) if (f[1].state !== "gone") shade(frame, f[1].x, f[1].y + 2, Math.max(4, (o.small ? 8 : 12) - f[1].z * 0.12), o.small ? 3 : 4);
  if (!o.noShade) shade(frame, rig.x, rig.y + 2, o.small ? 15 : 26, o.small ? 5 : 9);
  const items = solveRig(rig);
  for (const it of items) stamp(frame, (o.pic || partPicture)(it, o), it.x, it.y);
  return items;
}
export function shade(frame, x, y, rx, ry) {
  for (let j = -ry; j <= ry; j++) for (let i = -rx; i <= rx; i++) if ((i * i) / (rx * rx) + (j * j) / (ry * ry) <= 1) {
    const X = Math.round(x + i), Y = Math.round(y + j); if (X < 0 || Y < 0 || X >= frame.w || Y >= frame.h) continue;
    const k = (Y * frame.w + X) * 4; if (!frame.data[k + 3]) { frame.data[k] = 20; frame.data[k + 1] = 10; frame.data[k + 2] = 38; frame.data[k + 3] = 100; }
  }
}
const save = (frames, w, h, extra = {}) => { writeFileSync(`${out}/frames.rgba`, Buffer.concat(frames.map((f) => Buffer.from(f.data.buffer)))); writeFileSync(`${out}/frames.json`, JSON.stringify({ w, h, n: frames.length, fps: FPS, ...extra })); };

if (mode === "clip" || mode === "angles") {
  const W = 300, H = 210, frames = [], seen = {}, notes = [];
  const rig = newRig(WITNESS, { x: 92, y: 156, pose: "statue" });
  let x = 92, y = 156, t = 0, roll = null, dust = [];
  /** [seconds, pose, options, where it walks to] */
  const script = [
    [0.7, "statue"], [2.3, "wake", { wake: true }], [0.2, "stand"], [1.9, "stand", {}, [196, 156]], [0.2, "stand"],
    [1.3, "sweep", { target: { x: 150, y: 190 }, limb: "fl", dir: 1, at: 0.6 }], [0.3, "stand"],
    [1.3, "stamp", { target: { x: 268, y: 172 }, limb: "fr", at: 0.7 }], [0.3, "stand"],
    [1.0, "down", { limb: "br", crack: "br" }], [0.8, "down", { limb: "bl", crack: "bl", off: "br" }], [0.3, "haul", { off: "bl", drop: true }], [2.2, "haul", {}, [100, 156]], [0.4, "haul"],
  ];
  let clock = 0, next = 0;
  for (const [secs, pose, o = {}, to] of script) {
    if (o.crack) setPart(rig, o.crack, "loose");
    if (o.off) setPart(rig, o.off, "gone");
    if (o.drop) setPart(rig, "base", "gone");
    const x0 = x, y0 = y;
    for (let s = 0; s < secs; s += DT) {
      const k = Math.min(1, s / secs);
      if (to) { x = x0 + (to[0] - x0) * k; y = y0 + (to[1] - y0) * k; }
      for (const e of stepRig(rig, { x, y, pose, t: k, ...o }, DT)) for (let i = 0; i < (e.hard ? 9 : 3); i++) dust.push({ x: e.x + (i - 4) * (e.hard ? 4 : 5) * (i % 2 ? 1 : -1), y: e.y + 3, t: 0, v: 10 + i * 3 });
      noteAngles(seen, solveRig(rig));
      clock += DT;
      if (clock >= next) {
        next += 1 / FPS;
        const fr = picture(W, H);
        const awake = !(pose === "statue" || (o.wake && k < 0.12));
        paintRig(rig, fr, { lit: awake, turn: to ? Math.sign(to[0] - x0) : o.target ? Math.sign(o.target.x - x) : 0 });
        for (const d of dust) { d.t += 1 / FPS; const r = d.t < 0.12 ? 2 : 1; for (let j = 0; j < r; j++) for (let i = 0; i < r; i++) { const X = Math.round(d.x + i), Y = Math.round(d.y - d.t * d.v + j); if (X >= 0 && X < W && Y >= 0 && Y < H) { const q = (Y * W + X) * 4; fr.data.set([230, 144, 78, 255], q); } } }
        dust = dust.filter((d) => d.t < 0.35);
        frames.push(fr);
      }
      t += DT;
    }
    void t; void roll; void notes;
  }
  if (mode === "clip") save(frames, W, H);
  console.log(JSON.stringify(Object.fromEntries(Object.entries(seen).map(([k, v]) => [k, [...v].sort((a, b) => a - b)]))));
}
if (mode === "sheet") { // single stills: the pillar, waking, walking, each attack, one limb down, hauling
  const W = 170, H = 170, frames = [];
  const still = (pose, o = {}, secs = 0.8, prep = null) => {
    const rig = newRig(WITNESS, { x: 85, y: 130, pose: pose === "statue" || pose === "wake" ? "statue" : null });
    if (prep) prep(rig);
    for (let s = 0; s < secs; s += DT) stepRig(rig, { x: 85 + (o.vx ? (s - secs) * o.vx : 0), y: 130, pose, t: o.t ?? Math.min(1, s / secs), ...o }, DT);
    const fr = picture(W, H); paintRig(rig, fr, { lit: pose !== "statue", turn: o.turn || 0, disc: o.disc }); frames.push(fr);
  };
  still("statue"); still("wake", { t: 0.5 }, 0.9); still("stand", { vx: 45, turn: 1 }, 1.13);
  still("stamp", { t: 0.6, target: { x: 150, y: 140 }, limb: "fr", turn: 1 }); still("sweep", { t: 0.5, target: { x: 60, y: 160 }, limb: "fl", dir: -1, turn: -1 });
  still("rear", { t: 0.7 }); still("bowl", { t: 0.6, target: { x: 150, y: 140 }, limb: "fr", turn: 1, disc: false });
  still("down", { limb: "br" }, 0.9, (r) => setPart(r, "br", "loose"));
  still("haul", { vx: 40, turn: 1 }, 1.02, (r) => { setPart(r, "br", "gone"); setPart(r, "bl", "gone"); setPart(r, "base", "gone"); });
  save(frames, W, H);
}
if (mode === "shapes") { // the three bodies thought about (the owner picks): each asleep, then awake, made with the same parts system
  const W = 190, H = 180, frames = [];
  const show = (def, pose, o = {}, lit = true) => {
    const rig = newRig(def, { x: 95, y: 146, pose: pose === "statue" ? "statue" : null });
    for (let s = 0; s < 1.1; s += DT) stepRig(rig, { x: 95 + (o.vx ? (s - 1.1) * o.vx : 0), y: 146, pose, t: o.t ?? s / 1.1, ...o }, DT);
    const fr = picture(W, H); paintRig(rig, fr, { lit, turn: o.turn || 0 }); frames.push(fr);
  };
  const short = (id, len) => { const S = SPECS[id], k = len / S.len; SPECS[`${id}_${len}`] = { ...S, len, bands: S.bands.map((b) => b * k), marks: [], shape: S.shape.map(([u, v]) => [u > 0 ? u * k : u, v]) }; return `${id}_${len}`; };
  // A: a seated giant that stands up, two legs and two hanging arms
  const G = (side, block, hip, home, l1, l2, pair) => ({ side, back: false, pair, block, hip, home, upper: "limb_upper", lower: "limb_lower", foot: "limb_foot", stump: "limb_stump", l1, l2, ankle: 8 });
  const giant = { stack: [{ id: "base", part: "block_base", h: 18 }, { id: "chest", part: "block_chest", h: 28 }, { id: "head", part: "block_head", h: 33 }, { id: "cap", part: "block_cap", h: 14 }],
    limbs: { bl: { ...G(-1, "base", [-12, 6], [-17, 4], 28, 30, "a"), upper: short("limb_upper", 28), lower: short("limb_lower", 30), back: true }, br: { ...G(1, "base", [12, 6], [17, 4], 28, 30, "b"), upper: "limb_upper_28", lower: "limb_lower_30", back: true }, fl: G(-1, "chest", [-27, 20], [-44, 10], 38, 43, "b"), fr: G(1, "chest", [27, 20], [44, 10], 38, 43, "a") },
    lift: 42, stride: 16, swing: 0.24, step: 12,
    poses: { statue: (r) => ({ lift: 2, feet: { bl: [r.x - 22, r.y + 14, 0], br: [r.x + 22, r.y + 14, 0], fl: [r.x - 24, r.y + 12, 16], fr: [r.x + 24, r.y + 12, 16] } }), stand: (r) => ({ feet: { fl: [r.x - 46, r.y + 6, 22], fr: [r.x + 40, r.y + 10, 58] } }) } };
  // C: a carved beast on four short legs, its head low in front of a long back
  const B = (side, back, hip, home, pair) => ({ side, back, pair, block: "base", hip, home, upper: short("limb_upper", 22), lower: short("limb_lower", 24), foot: "limb_foot", stump: "limb_stump", l1: 22, l2: 24, ankle: 8 });
  const beast = { stack: [{ id: "base", part: "block_chest", h: 24 }, { id: "chest", part: "block_cap", h: 6 }, { id: "head", part: "block_head", h: 10 }],
    limbs: { bl: B(-1, true, [-22, 12], [-38, -18], "b"), br: B(1, true, [22, 12], [38, -18], "a"), fl: B(-1, false, [-20, 8], [-30, 20], "a"), fr: B(1, false, [20, 8], [30, 20], "b") },
    lift: 20, stride: 14, swing: 0.2, step: 10,
    poses: { statue: (r) => ({ lift: 0, blocks: { head: [-26, -18] }, feet: { bl: [r.x - 34, r.y - 10, 0], br: [r.x + 34, r.y - 10, 0], fl: [r.x - 38, r.y + 16, 0], fr: [r.x + 30, r.y + 16, 0] } }), stand: () => ({ blocks: { head: [-34, -14] } }) } };
  show(giant, "statue", {}, false); show(giant, "stand", {}); show(WITNESS, "statue", {}, false); show(WITNESS, "stand", { vx: 45, turn: 1 }); show(beast, "statue", {}, false); show(beast, "stand", { vx: -40, turn: -1 });
  save(frames, W, H);
}
if (mode === "golem") { // the Cliff golem: asleep, waking, walking, its fist, its throw, armless, dropping, beaten; a Chip; its arm on the ground
  const W = 90, H = 90, frames = [], T = { x: 80, y: 72 };
  const still = (def, pose, o = {}, secs = 0.8, gone = []) => {
    const rig = newRig(def, { x: 45, y: 70, pose: pose === "boulder" || pose === "wake" ? "boulder" : null });
    for (const g of gone) setPart(rig, g, "gone");
    for (let s = 0; s < secs; s += DT) stepRig(rig, { x: 45 + (o.vx ? (s - secs) * o.vx : 0), y: 70, pose, t: o.t ?? Math.min(1, s / secs), ...o }, DT);
    const fr = picture(W, H); paintRig(rig, fr, { pic: golemPicture, small: true, lit: pose !== "boulder", turn: o.turn || 0 }); frames.push(fr);
  };
  still(GOLEM_RIG, "boulder"); still(GOLEM_RIG, "wake", { t: 0.5 }); still(GOLEM_RIG, "stand", { vx: 30, turn: 1 }, 1.05); still(GOLEM_RIG, "fist", { t: 0.6, target: T, turn: 1 }); still(GOLEM_RIG, "fist", { t: 0.95, target: T, turn: 1 }, 0.5);
  still(GOLEM_RIG, "throw", { t: 0.6, target: T, turn: 1 }); still(GOLEM_RIG, "stand", { vx: 40, turn: 1 }, 0.9, ["r"]); still(GOLEM_RIG, "drop", { t: 0.7 }, 0.8, ["l", "r"]); still(GOLEM_RIG, "fall"); still(CHIP_RIG, "stand", { vx: 40, turn: 1 }, 0.9);
  stamp(frames[6], armOnGround(), 30, 84);
  save(frames, W, H);
}
if (mode === "alicanto") { // eating, hungry, running, dragging, each attack drawn back and let go, beaten
  const W = 110, H = 110, frames = [];
  const still = (pose, glow, o = {}, secs = 1) => {
    const rig = newRig(ALICANTO_RIG, { x: 55, y: 88, pose: pose === "eat" ? "eat" : null, seed: 3 });
    for (let s = 0; s < secs; s += DT) stepRig(rig, { x: 55 + (o.vx ? (s - secs) * o.vx : 0), y: 88, pose, t: o.t ?? 0, at: 0.8, ...o }, DT);
    const fr = picture(W, H); if (pose === "eat") stamp(fr, goldLump(false), 55 + 22, 96);
    paintRig(rig, fr, { pic: alicantoPicture, small: true, noShade: true, glow, turn: o.turn ?? 1 }); frames.push(fr);
  };
  still("eat", 3); still("stand", 0, { vx: 40 }); still("run", 0, { vx: 80 }); still("drag", 3); still("drag", 1, { vx: -14, turn: 0 });
  still("dash", 0, { t: 0.5, dir: 1 }); still("dash", 0, { t: 0.9, dir: 1 }, 0.35); still("beat", 0, { t: 0.5 }); still("beat", 0, { t: 0.95 }, 0.4); still("spit", 2, { t: 0.95 }, 0.5);
  save(frames, W, H);
}
const MINI = { // the other mini bosses: each pose once, attacks drawn back and let go
  dokkaebi: [DOKKAEBI_RIG, dokkaebiPicture, [["rest"], ["stand", {}, { turn: 1 }], ["stand", { side: 1 }], ["slam", { t: 0.6 }], ["slam", { t: 0.95 }], ["stones", { t: 0.7 }], ["rush", { t: 0.95 }], ["grab", { t: 0.4 }], ["down"], ["fall", {}, { laugh: true }]]],
  kui: [KUI_RIG, kuiPicture, [["rest", {}, { glow: 1 }], ["stand", {}, { glow: 0 }], ["hop", { t: 0.7 }, { glow: 1 }], ["hop", { air: 0.5 }, { glow: 1 }], ["land", {}, { glow: 2 }], ["bellow", { t: 0.5 }, { shout: true, glow: 2 }], ["bellow", { t: 0.95 }, { shout: true, glow: 2 }], ["call", { t: 0.6 }, { shout: true, glow: 3 }], ["wobble", {}, { dizzy: true }], ["fall"]]],
  dahu: [DAHU.def, DAHU.pic, [["rest"], ["stand"], ["run", {}, { turn: 1 }], ["charge", { t: 0.6 }], ["charge", { t: 0.95 }], ["kick", { t: 0.5 }], ["down", {}, { dizzy: true }], ["fall"]]],
  karkadann: [KARKADANN.def, KARKADANN.pic, [["rest"], ["stand"], ["charge", { t: 0.6 }], ["charge", { t: 0.95 }], ["stamp", { t: 0.6 }], ["stamp", { t: 0.95 }], ["rake", { t: 0.5 }], ["rake", { t: 0.95 }], ["stuck", {}, { show: { soft: true } }], ["fall"]]],
  bluecap: [BLUECAP.def, BLUECAP.pic, [["rest"], ["stand"], ["push", { t: 0.6 }], ["push", { t: 0.95 }], ["throw", { t: 0.6 }], ["throw", { t: 0.95 }], ["knock", { t: 0.5 }], ["caught", {}, { dizzy: true }], ["fall"]]],
  berberoka: [BERBEROKA.def, BERBEROKA.pic, [["rest", {}, { show: { full: 0 } }], ["stand", {}, { show: { full: 1 } }], ["slap", { t: 0.6 }, { show: { full: 1 } }], ["slap", { t: 0.95 }, { show: { full: 1 } }], ["sling", { t: 0.95 }, { show: { full: 1 } }], ["drink", {}, { show: { full: 1, drink: true } }], ["drink", {}, { show: { full: 3, drink: true } }], ["pour", { t: 0.5 }, { show: { full: 4 } }], ["pour", { t: 0.95 }, { show: { full: 1 } }], ["empty", {}, { show: { full: 0 } }]]],
  amphisbaena: [AMPHISBAENA.def, AMPHISBAENA.pic, ["rest", "stand", "lunge", "lunge2", "coil", "spit", "hoop", "swap", "dizzy", "stand2"].map((n) => { const p = n.replace("2", ""), show = { ang: n === "stand2" ? 130 : 20, end: n === "stand2" ? -1 : 1, awake: p !== "rest" && p !== "swap", dizzy: p === "dizzy" }; return [p, { t: n === "lunge2" ? 0.95 : 0.6, show }, { show, dizzy: p === "dizzy" }]; })],
}[mode];
if (MINI) {
  const [def, pic, list] = MINI, W = 110, H = 110, frames = [];
  for (const [pose, inp = {}, o = {}] of list) {
    const rig = newRig(def, { x: 55, y: 90, seed: 3 }), fr = picture(W, H), up = inp.air >= 0 ? 24 : 0;
    for (let s = 0; s < 0.9; s += DT) stepRig(rig, { x: 55, y: 90, pose, at: 0.8, side: -1, dir: 1, target: { x: 78, y: 104 }, ...inp }, DT);
    if (up) { shade(fr, 55, 92, 10, 3); rig.y -= up; for (const l of Object.values(rig.limbs)) l.y -= up; }
    paintRig(rig, fr, { pic, small: true, noShade: !!up, side: inp.side || -1, ...o }); frames.push(fr);
  }
  save(frames, W, H);
}
void limbFor; void disc;
