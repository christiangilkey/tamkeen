// Draws creatures and effects on a canvas from the art in web/game-art/.
// A creature is a finished drawing with frame animations made from it (idle, walk and, for the winged ones,
// fly: tools/game_art/anim.py), each frame with its eyelids and where worn things sit; worn things go on its
// own sockets.

import { drawHalo } from "./halo.js";
import { FLARE, GLASS, brighterRim, flareOf, glassLight, glassParts, keepRim, rimDots } from "./glass.js";
import { SLOTS, TYPES, beastById, canWear, eggCanWear, itemById } from "./data.js";
import { eggArt, newDir, newLook, shirtsFit } from "./creatureart.js";
import { beastOf } from "./genome.js";
import { FORM_KINDS, formFinish, formParticles, formPixels, formRows, formSweep, seedOf } from "./forms.js";
import { PALETTE, finishSkin, paintSkin, readMap, skinAlive } from "./skins.js";
import { clothOf, layShirt } from "./shirtfit.js";
import { DARK_SHARE, darkShare, rimPixels } from "./darkrim.js";
import { hitRim, lightenBody } from "./hitlook.js";
import { appAway } from "./away.js";
import { loreDone, loreWait } from "./loreload.js";
import { artWaits, shownFile } from "./artgate.js";

export const ART = new URL("../../game-art/", import.meta.url).href;
const images = new Map();   // file -> Promise<HTMLImageElement | null>

// Pictures that fail to load are tried again: on a phone's network, or when a battle asks for hundreds at once, a
// few downloads can fail for a moment, and each used to stay blank until the app was reopened (the owner saw it on
// learntamkeen.com, "especially with battles"). Waits between the tries (ms); the last goes round any cached failure.
export const RETRY_MS = [600, 2000, 6000];
export const AT_ONCE = 12;      // pictures downloading at the same time (the rest wait their turn)
export const FORGET_MS = 20000; // a picture the server says is missing is asked for afresh after this long
// A picture that failed for want of a network (the server never said it was missing) isn't given up on: it is asked
// for again whenever the connection, the tab or the window comes back (healArt), and every PATIENCE.ms meanwhile, up
// to PATIENCE.tries times. The owner, desktop Chrome on learntamkeen.com (2026-11-25): every picture new to the
// Creatures screen failed at once (the element icons, the egg, two creatures' bodies) and stayed blank for good,
// while those loaded before showed.
export const PATIENCE = { ms: 15000, tries: 40 };
let busy = 0;
const waiting = [];
const failedAt = new Map(); // file -> when it last failed every try
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const fresh = (url) => `${url.replace(/[?&]retry=\d+$/, "")}?retry=${Date.now()}`;

/** Is the picture at `url` really missing (the server answers 404 or 410)? False when the server couldn't be asked:
 * then it is only late, and is asked for again. */
export async function isMissing(url) {
  try {
    const res = await fetch(url.replace(/[?&]retry=\d+$/, ""), { method: "HEAD", cache: "no-store" });
    return res.status === 404 || res.status === 410;
  } catch {
    return false;
  }
}

let healWaiters = []; // loadImage rounds waiting for the network to come back
const stuck = new Set(); // pictures in the page (<img>) waiting for the network to come back
let stuckTimer = null;
/** The next chance to ask again: the network, the tab or the window coming back (healArt), or PATIENCE.ms. */
const healed = () => new Promise((resolve) => {
  const done = () => { clearTimeout(timer); healWaiters = healWaiters.filter((f) => f !== done); resolve(); };
  const timer = setTimeout(done, PATIENCE.ms);
  healWaiters.push(done);
});
function askStuckAgain() {
  for (const img of [...stuck]) {
    stuck.delete(img);
    if (img.isConnected && !(img.complete && img.naturalWidth)) img.src = fresh(img.src);
  }
  if (!stuck.size && stuckTimer) { clearInterval(stuckTimer); stuckTimer = null; }
}
/** Ask again, now, for every picture still waiting for the network (the browser is back online, the tab is shown
 * again, the window has the focus). */
export function healArt() {
  for (const done of healWaiters) done();
  askStuckAgain();
}

// Pictures fetched ahead, for scenes not on screen yet (warmArt): their own line, served only while nothing a scene
// is drawing waits, AHEAD_AT_ONCE at a time, so they never hold up what is being looked at.
export const AHEAD_AT_ONCE = 4;
let aheadBusy = 0;
const aheadWaiting = []; // [{src, run, promote}]
function nextTurn() {
  if (waiting.length) waiting.shift()();
  else if (aheadWaiting.length && busy < AT_ONCE && aheadBusy < AHEAD_AT_ONCE) aheadWaiting.shift().run();
}

/** One download of a picture, waiting its turn so only AT_ONCE run at a time (`ahead`: fetched ahead, behind every
 * other). The picture is decoded before it is handed over, so the first frame that draws it doesn't stall on that.
 * Resolves to the image or null. */
function fetchImage(src, ahead = false) {
  return new Promise((resolve) => {
    const go = (asAhead) => {
      busy++;
      if (asAhead) aheadBusy++;
      const img = new Image();
      const done = (ok) => {
        img.onload = img.onerror = null;
        busy--;
        if (asAhead) aheadBusy--;
        nextTurn();
        resolve(ok ? img : null);
      };
      img.onload = () => {
        if (typeof img.decode !== "function") { done(true); return; }
        img.decode().then(() => done(true), () => done(true)); // (one that won't decode ahead still draws: kept)
      };
      img.onerror = () => done(false);
      img.src = src;
    };
    if (!ahead) { if (busy < AT_ONCE) go(false); else waiting.push(() => go(false)); return; }
    const entry = { src, run: () => go(true), promote: () => go(false) };
    if (busy < AT_ONCE && !waiting.length && aheadBusy < AHEAD_AT_ONCE) entry.run(); else aheadWaiting.push(entry);
  });
}
/** A picture still in the line of those fetched ahead, now wanted on screen: to the front of the main line. */
function hurry(file) {
  const k = aheadWaiting.findIndex((e) => e.src === ART + file);
  if (k < 0) return;
  const [e] = aheadWaiting.splice(k, 1);
  artStats.warm.delete(file);
  if (busy < AT_ONCE) e.promote(); else waiting.unshift(e.promote);
}

const NOT_YET = Promise.resolve(null);
const settled = new Map(); // file -> the picture, or null when it couldn't be had (each loadImage, once it ends)
/** Where a game-art picture stands: "ready" (loaded), "missing" (given up on: drawn without), "loading", or "none"
 * (never asked for). */
export function artState(file) {
  if (settled.has(file)) return settled.get(file) ? "ready" : "missing";
  return images.has(file) ? "loading" : "none";
}
/** What the timing checks read (the owner's slow scenes, 2026-11-30): the pictures fetched ahead (not asked for by
 * what was on screen), and how many frames a scene held back for want of its pictures (sceneGate). */
export const artStats = { warm: new Set(), held: 0, came: 0 }; // (`came`: when the last picture came in, performance.now())

/** A picture from game-art/ (cached: the same promise for the same file). Resolves to null only when the server
 * says the file is missing (a gap rather than a broken scene; asked for afresh FORGET_MS later) or after
 * PATIENCE.tries more tries for want of a network; until then the drawing waiting for it waits. `ahead`: for a scene
 * not on screen yet (warmArt): fetched only when nothing else waits; asked for again without, it moves up. */
export function loadImage(file, ahead = false) {
  file = shownFile(file);
  if (artWaits(file)) { settled.set(file, null); return NOT_YET; } // (a new level picture whose switch is off: as if it weren't there; artgate.js)
  const failed = failedAt.get(file);
  if (images.has(file) && !(failed && Date.now() - failed > FORGET_MS)) {
    if (!ahead) hurry(file);
    return images.get(file);
  }
  failedAt.delete(file);
  settled.delete(file);
  if (ahead) artStats.warm.add(file);
  const p = (async () => {
    for (let i = 0; i <= RETRY_MS.length; i++) {
      if (i) await wait(RETRY_MS[i - 1]);
      const img = await fetchImage(ART + file + (i === RETRY_MS.length ? `?retry=${Date.now()}` : ""), ahead && i === 0);
      if (img) return img;
    }
    for (let round = 0; round < PATIENCE.tries && !(await isMissing(ART + file)); round++) {
      await healed();
      const img = await fetchImage(fresh(ART + file));
      if (img) return img;
    }
    failedAt.set(file, Date.now());
    return null;
  })();
  images.set(file, p);
  p.then((img) => { if (img) artStats.came = performance.now(); if (images.get(file) === p) settled.set(file, img); });
  return p;
}

/** Fetch these game-art pictures ahead, for a scene that may be opened soon (the next place, the pond, a battle's
 * ground): behind everything on screen, a few at a time, so the scene is whole the moment it opens. */
export function warmArt(files) {
  for (const f of files) if (f && !images.has(f)) loadImage(f, true);
}
/** Let go of pictures whose pixels have been read and that nothing draws any more (the new ground's large pictures: they
 * were some 4 MB a fight, kept until the app was closed). Whoever asks for one again has it fetched anew. */
export function releaseArt(files) { for (const f of files) { const file = shownFile(f); if (settled.get(file)) { images.delete(file); settled.delete(file); } } }
/** True once every one of `files` has loaded (or been given up on), asking for any not asked for yet. */
export function artReady(files) {
  let ok = true;
  for (const f of files) {
    const s = artState(f);
    if (s === "none") { loadImage(f); ok = false; } else if (s === "loading") { hurry(f); ok = false; }
  }
  return ok;
}

/**
 * A cache of game-art pictures for a scene drawn every frame: `get(file)` gives the picture once it has loaded (null
 * until then) and, after a load that failed (a network blip outlasting loadImage's own tries), asks for it again a
 * little after loadImage forgets the failure, so nothing stays missing until a reload. `loaded(file, img)` runs as
 * each arrives (to redraw what was drawn without it). `missed(file)` runs each time it gives null for a picture still on
 * its way (sceneGate's miss: the frame isn't whole); not for one given up on.
 */
export function artCache(loaded = () => {}, missed = () => {}) {
  const got = new Map(), failed = new Map(); // file -> picture; file -> when it failed (0: being asked for)
  return (file) => {
    const img = got.get(file);
    if (img) return img;
    if (settled.get(file)) { got.set(file, settled.get(file)); failed.delete(file); return got.get(file); } // (in already: fetched ahead)
    const when = failed.get(file);
    if (when === undefined || (when > 0 && Date.now() - when > FORGET_MS + 1000)) {
      failed.set(file, 0);
      loadImage(file).then((im) => { if (im) { got.set(file, im); failed.delete(file); loaded(file, im); } else failed.set(file, Date.now()); })
        .catch(() => failed.set(file, Date.now()));
    }
    if (failed.get(file) === 0) missed(file);
    return null;
  };
}

/**
 * Never a scene with half its pictures (the owner, 2026-11-30: his creature stood on the water at Lantern Bay, the
 * dock not drawn yet; "this is a problem everywhere it seems"). Wraps each frame drawn on `canvas`:
 *   gate.begin(scene, now)  before drawing: which scene this is (any string; a new one starts its wait)
 *   gate.miss()             while drawing: something this frame needed is still on its way
 *   gate.end(now)           after drawing: a frame with a miss is taken back (the last whole frame stays up, or
 *                           nothing before the first), so a half-drawn scene is never seen; once whole, a scene that
 *                           had to wait comes in with a short fade from what was there. True if this frame showed.
 * `holdMs`: how long, or a function that says when it has been long enough (a level: clearview.js waitedOut).
 * After HOLD_MS of waiting (a network that has gone) the scene shows with what it has, rather than not at all.
 * Costs one copy of the canvas a frame (the last whole frame, kept to put back).
 */
export const HOLD_MS = 6000, FADE_MS = 200;
export function sceneGate(canvas, holdMs = HOLD_MS) {
  const kept = document.createElement("canvas");
  let have = false, scene = null, since = 0, missing = 0, waited = false, shown = null, fade = null; // fade: {from, at}
  const raw = (c) => { const g = c.getContext("2d"); g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = "source-over"; g.filter = "none"; return g; };
  return {
    begin(key, now = performance.now()) {
      missing = 0;
      if (key !== scene) { scene = key; since = now; waited = false; }
    },
    miss() { missing++; },
    get waiting() { return missing > 0; },
    /** The scene has shown whole and any fade in is over: if no frame of it can miss again, the caller may stop asking
     * the gate (and save its copy of every frame). */
    get settled() { return scene !== null && shown === scene && !fade; },
    /** Its copy of the last whole frame is let go of: for a caller that won't ask it again. */
    rest() { if (kept.width > 1) { kept.width = kept.height = 1; have = false; } },
    end(now = performance.now()) {
      const g = canvas.getContext("2d");
      g.save();
      const c = raw(canvas);
      try {
        if (missing && !(typeof holdMs === "function" ? holdMs(now) : now - since >= holdMs)) { // take this frame back
          artStats.held++;
          waited = true;
          c.clearRect(0, 0, canvas.width, canvas.height);
          if (have && shown !== null) c.drawImage(kept, 0, 0);
          else loreWait(canvas); // (nothing to show yet: a line from the story over it, prototype lore_loading)
          return false;
        }
        if (shown !== scene) { // the first whole frame of this scene
          loreDone(canvas);
          if (waited) {
            const from = have ? document.createElement("canvas") : null;
            if (from) { from.width = kept.width; from.height = kept.height; raw(from).drawImage(kept, 0, 0); }
            fade = { from, at: now };
          } else fade = null;
          shown = scene;
        }
        // keep this frame, before the fade goes over it, to put back if a later one isn't whole
        if (kept.width !== canvas.width || kept.height !== canvas.height) { kept.width = canvas.width; kept.height = canvas.height; }
        const k = raw(kept);
        k.globalCompositeOperation = "copy"; // (in place of what was kept: one pass, no clearing first)
        k.drawImage(canvas, 0, 0);
        have = true;
        if (fade) {
          const t = (now - fade.at) / FADE_MS;
          if (t >= 1) fade = null;
          else if (fade.from) { c.globalAlpha = 1 - t; c.drawImage(fade.from, 0, 0); }
          else { c.globalCompositeOperation = "destination-out"; c.fillStyle = `rgba(0,0,0,${1 - t})`; c.fillRect(0, 0, canvas.width, canvas.height); }
        }
        return true;
      } finally { g.restore(); }
    },
  };
}

/** A picture from game-art/ written straight into the page (icon(), the egg, move buttons, shop items) failed to
 * load: it is set to load again after RETRY_MS, then, unless the server says it is missing, whenever the network or
 * the tab comes back and every PATIENCE.ms, up to PATIENCE.tries times. */
export function artImageFailed(img) {
  if (!img || !String(img.src || "").startsWith(ART)) return;
  const n = Number(img.dataset.artRetry || 0);
  if (n < RETRY_MS.length) {
    img.dataset.artRetry = String(n + 1);
    setTimeout(() => { if (img.isConnected) img.src = fresh(img.src); }, RETRY_MS[n]);
    return;
  }
  const rounds = Number(img.dataset.artRounds || 0);
  if (rounds >= PATIENCE.tries) return;
  img.dataset.artRounds = String(rounds + 1);
  isMissing(img.src).then((gone) => {
    if (gone) return;
    stuck.add(img);
    if (!stuckTimer) stuckTimer = setInterval(askStuckAgain, PATIENCE.ms);
  });
}

if (typeof document !== "undefined") {
  document.addEventListener("error", (e) => { if (e.target instanceof HTMLImageElement) artImageFailed(e.target); }, true); // (error events don't bubble: caught on the way down)
  document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible") healArt(); });
}
if (typeof window !== "undefined" && typeof window.addEventListener === "function") {
  window.addEventListener("online", healArt);
  window.addEventListener("focus", healArt);
  window.addEventListener("pageshow", healArt);
}

/** The HTML for a small pixel-art picture from game-art/: icon("coin"), or a path such as icon("ui/pip_on", 8).
 * `px` is the size to show it at: the art's own size (icons are 16x16) or a whole multiple of it, so the
 * pixels stay square. */
export function icon(id, px = 16, alt = "") {
  const file = String(id).includes("/") ? String(id) : `icon/${id}`;
  const size = Math.round(Number(px)) || 16;
  // (escaped, so a name that came from somewhere else can never close the attribute and add its own)
  return `<img class="px-icon" alt="${attr(alt)}" width="${size}" height="${size}" src="${attr(ART + file)}.png">`;
}

const attr = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

/** The same picture as icon(), made as an element (no HTML is parsed). */
export function iconEl(id, px = 16, alt = "") {
  const img = document.createElement("img");
  img.className = "px-icon";
  img.alt = alt;
  img.width = img.height = Math.round(Number(px)) || 16;
  img.src = `${ART}${String(id).includes("/") ? id : `icon/${id}`}.png`;
  return img;
}

export const FRAME = 88; // creatures are composed in a square this size, feet on its bottom edge (room above for hats)

// ---------- colour changes for the special forms ----------

function toHsl(r, g, b) {
  r /= 255; g /= 255; b /= 255;
  const max = Math.max(r, g, b), min = Math.min(r, g, b);
  const l = (max + min) / 2;
  if (max === min) return [0, 0, l];
  const d = max - min;
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  const h = max === r ? (g - b) / d + (g < b ? 6 : 0) : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return [h * 60, s, l];
}

function toRgb(h, s, l) {
  const k = (n) => (n + h / 30) % 12;
  const a = s * Math.min(l, 1 - l);
  const f = (n) => Math.round(255 * (l - a * Math.max(-1, Math.min(k(n) - 3, 9 - k(n), 1))));
  return [f(0), f(8), f(4)];
}

/** The hue `h` moved part of the way (`by`, 0..1) toward `to`, the short way round. */
const toward = (h, to, by) => { const d = ((to - h + 540) % 360) - 180; return (h + d * by + 360) % 360; };

/** A layer in a special form's colours: the Nocturne form is moonlit (hues drawn toward violet, a little
 * darker; glints and glows kept), a Twin wears its companion's hue on its light parts. */
export function tintPixels(px, tint) {
  for (let i = 0; i < px.length; i += 4) {
    if (!px[i + 3]) continue;
    let [h, s, l] = toHsl(px[i], px[i + 1], px[i + 2]);
    if (tint.kind === "nocturne") {
      if (l > 0.86) continue;
      h = toward(h, 265, 0.45); s *= 0.85; l *= 0.82;
    } else if (tint.kind === "twin") {
      if (l < 0.55 || s < 0.15) continue;
      h = tint.hue;
    } else continue;
    [px[i], px[i + 1], px[i + 2]] = toRgb(h, s, l);
  }
}

const layers = new Map(); // file + tint -> canvas

// The colourings earned by feats (forms.js) colour a layer in its drawing's own coordinates: the drawing (drawingOf)
// is looked up by its folder, so an animation's sheet is coloured frame by frame.
const drawn = new Map(); // a drawing's folder -> the drawing (set by composeCreature)
function formLayer(px, w, h, kind, file) {
  const dir = file.slice(0, file.lastIndexOf("/") + 1);
  const name = file.slice(dir.length).replace(/\.png$/, "");
  const b = drawn.get(dir);
  formPixels(px, w, h, kind, b ? b.box : undefined, b && b.anims && b.anims[name] ? b.anims.cell : null);
}

/** One of a creature's layers, in its special form's colours if it has one. */
async function layer(file, tint) {
  const id = `${file}|${tint ? JSON.stringify(tint) : ""}`;
  if (layers.has(id)) return layers.get(id);
  const img = await loadImage(file);
  if (!img) return null;
  const c = document.createElement("canvas");
  c.width = img.width;
  c.height = img.height;
  const ctx = c.getContext("2d", { willReadFrequently: true });
  ctx.drawImage(img, 0, 0);
  if (tint && tint.kind !== "champion") {
    const data = ctx.getImageData(0, 0, c.width, c.height);
    if (FORM_KINDS.has(tint.kind)) formLayer(data.data, c.width, c.height, tint.kind, file);
    else tintPixels(data.data, tint);
    ctx.putImageData(data, 0, 0);
  }
  layers.set(id, c);
  return c;
}

// ---------- the skins on the creatures drawn afresh (skins.js) ----------
/** Whether `look` is a new drawing in a skin: then skins.js paints it, whatever the skin; else null. */
const skinOf = (look) => (look.tint && newLook(look.beast) ? look.tint : null);
// Sheets painted in a skin are kept, up to this many bytes: the ones unused for longest go first (a phone may show
// several creatures with many frames each; a sheet is painted again in a few milliseconds when it is wanted).
const SKIN_BYTES = 12 * 1024 * 1024;
const skinSheets = new Map(); // key -> {pic, bytes}, the least recently used first
let skinBytes = 0;
function keepSkin(key, pic) {
  const bytes = pic.width * pic.height * 4;
  if (skinSheets.has(key)) { skinBytes -= skinSheets.get(key).bytes; skinSheets.delete(key); }
  skinSheets.set(key, { pic, bytes });
  skinBytes += bytes;
  for (const [k, v] of skinSheets) {
    if (skinBytes <= SKIN_BYTES || k === key) break;
    skinSheets.delete(k);
    skinBytes -= v.bytes;
  }
  return pic;
}
function keptSkin(key) {
  const got = skinSheets.get(key);
  if (!got) return null;
  skinSheets.delete(key);
  skinSheets.set(key, got); // (used now: the last to go)
  return got.pic;
}
/** How much the painted sheets hold now: {sheets, bytes, most} (for tests and measuring). */
export const skinMemory = () => ({ sheets: skinSheets.size, bytes: skinBytes, most: SKIN_BYTES });

/** Action `name`'s sheet of drawing `b` (drawingOf), as `look` shows it: in its skin, or its own colours. */
async function sheetOf(b, name, look) {
  const file = `${b.dir}${name}.png`, tint = look.tint || null;
  if (!skinOf(look)) return layer(file, tint);
  const key = `${file}|${JSON.stringify(tint)}`, kept = keptSkin(key);
  if (kept) return kept;
  const [img, map] = await Promise.all([loadImage(file), loadImage(`${b.dir}${name}_skin.png`)]);
  if (!img) return null;
  if (!map || map.width !== img.width || map.height !== img.height * 3) return layer(file, null); // (its own colours, until it is there)
  const c = document.createElement("canvas");
  c.width = img.width;
  c.height = img.height;
  const ctx = c.getContext("2d", { willReadFrequently: true });
  ctx.drawImage(img, 0, 0);
  const data = ctx.getImageData(0, 0, c.width, c.height);
  paintSkin(data.data, readMap(pixelsOf(map), c.width, c.height), c.width, c.height, tint, { cell: b.anims.cell, box: b.box, marks: b.marks, colours: b.colours, twin: b.twin, key: b.key });
  ctx.putImageData(data, 0, 0);
  return keepSkin(key, c);
}

const pixelsOf = (img) => {
  const g = document.createElement("canvas").getContext("2d", { willReadFrequently: true });
  g.canvas.width = img.width;
  g.canvas.height = img.height;
  g.drawImage(img, 0, 0);
  return g.getImageData(0, 0, img.width, img.height).data;
};

/** The drawing a creature is shown with: its hatchling look while it is a hatchling (if it has one), else its
 * juvenile look. Both have a box, hover, legs, shirt and sockets; `dir` is where its layers are. A kind drawn afresh
 * (creatureart.js) is shown with its new drawing, or its old one where the new is still missing (its baby). */
export function drawingOf(look) {
  const b = beastById(look.beast);
  const n = newLook(b.id);
  if (n && (look.size !== "s" || n.young)) {
    const dir = newDir(b.id);
    return look.size === "s" ? { ...n.young, id: b.id, dir: `${dir}hatchling/`, key: `new/${b.id}/s`, baby: true }
      : { ...b, ...n, dir, key: `new/${b.id}` };
  }
  if (look.size === "s" && b.young) return { ...b.young, id: b.id, dir: `creature/beast/${b.id}/hatchling/`, key: `${b.id}/s`, baby: true };
  return { ...b, dir: `creature/beast/${b.id}/`, key: b.id };
}

/** How much a shirt pixel is lit: the body's brightness there against the torso's middle tone, kept within bounds. */
export const shirtShade = (bodyLum, mid) => Math.max(0.6, Math.min(1.35, bodyLum / (mid || 1)));

/** The middle tone of a look's torso: the median brightness of the pixels under its shirt mask in its still pose
 * (the idle animation's first frame), in its special form's colours. */
async function torsoTone(form, look) {
  const id = `${form.key}|tone|${look.tint ? JSON.stringify(look.tint) : ""}`;
  if (layers.has(id)) return layers.get(id);
  const [sheet, mask] = await Promise.all([sheetOf(form, "idle", look), loadImage(`${form.dir}idle_shirt.png`)]);
  if (!sheet || !mask) return 1;
  const [cw, ch] = form.anims.cell;
  const sp = pixelsOf(sheet), mp = pixelsOf(mask);
  const under = [];
  for (let y = 0; y < ch; y++) {
    for (let x = 0; x < cw; x++) {
      const i = (y * sheet.width + x) * 4, j = (y * mask.width + x) * 4;
      if (mp[j + 3]) under.push(0.299 * sp[i] + 0.587 * sp[i + 1] + 0.114 * sp[i + 2]);
    }
  }
  under.sort((a, b) => a - b);
  const mid = under[under.length >> 1] || 1;
  layers.set(id, mid);
  return mid;
}

/** Animation `name`'s frames wearing a shirt. The mask (<name>_shirt.png) marks each shirt pixel with the drawing
 * pixel it came from (red = x, green = y), so the pattern sits on the body as it moves. The body's light and shade
 * stay on the shirt (each pixel as much lighter or darker than the torso's middle tone, torsoTone, as the body was
 * there), so it reads as cloth round the body, not a flat patch. Only the frames row changes (the eyelids row stays). */
async function shirtedFrames(sheet, name, form, look) {
  const shirt = look.equipped && look.equipped.shirt;
  if (!sheet || !shirt || !form.shirt) return sheet;
  const skin = skinOf(look);
  const id = `${form.key}|${name}|shirt|${shirt}|${look.tint ? JSON.stringify(look.tint) : ""}`;
  if (skin ? keptSkin(id) : layers.has(id)) return skin ? keptSkin(id) : layers.get(id);
  const [tile, mask, mid] = await Promise.all([loadImage(`item/${shirt}.png`), loadImage(`${form.dir}${name}_shirt.png`), torsoTone(form, look)]);
  if (!tile || !mask) return sheet;
  const tp = pixelsOf(tile);
  const mp = pixelsOf(mask);
  const c = document.createElement("canvas");
  c.width = sheet.width;
  c.height = sheet.height;
  const ctx = c.getContext("2d", { willReadFrequently: true });
  ctx.drawImage(sheet, 0, 0);
  const data = ctx.getImageData(0, 0, c.width, c.height);
  const px = data.data;
  for (let y = 0; y < mask.height; y++) {
    for (let x = 0; x < mask.width; x++) {
      const i = (y * c.width + x) * 4, k = (y * mask.width + x) * 4;
      if (!mp[k + 3]) continue;
      const j = ((mp[k + 1] % tile.height) * tile.width + (mp[k] % tile.width)) * 4;
      if (!tp[j + 3]) continue;
      const f = shirtShade(0.299 * px[i] + 0.587 * px[i + 1] + 0.114 * px[i + 2], mid);
      px[i] = Math.min(255, Math.round(tp[j] * f)); px[i + 1] = Math.min(255, Math.round(tp[j + 1] * f)); px[i + 2] = Math.min(255, Math.round(tp[j + 2] * f));
    }
  }
  ctx.putImageData(data, 0, 0);
  if (skin) keepSkin(id, c); else layers.set(id, c);
  return c;
}

/** The fabric of the shirt a new look wears cut to fit (shirtfit.js; prototype "creature_shirts"), or null: then it wears
 * it as before (shirtedFrames), or has none on. */
const fittedCloth = (form, look) => (form.shirt && form.key.startsWith("new/") && shirtsFit() ? clothOf(look.equipped && look.equipped.shirt) : null);

/** Animation `name`'s frames (`sheet`, kept under `id`) in the shirt cut to fit them. The creature's mane, wings and
 * near legs are left free by the mask itself, so nothing is drawn again on top. */
async function fittedFrames(sheet, name, form, look, id) {
  if (!sheet) return sheet;
  const key = `${id}|fit|${look.equipped.shirt}`, kept = keptSkin(key);
  if (kept) return kept;
  const map = await loadImage(`${form.dir}${name}_fit_shirt.png`), ch = form.anims.cell[1];
  if (!map || map.width !== sheet.width || map.height !== ch * 3) return sheet;
  const c = document.createElement("canvas");
  c.width = sheet.width; c.height = sheet.height;
  const ctx = c.getContext("2d", { willReadFrequently: true });
  ctx.drawImage(sheet, 0, 0);
  const data = ctx.getImageData(0, 0, c.width, c.height);
  layShirt(data.data, c.width, ch, pixelsOf(map), clothOf(look.equipped.shirt), PALETTE);
  ctx.putImageData(data, 0, 0);
  return keepSkin(key, c);
}

// A drawing that carries things of its own (Minairó: a needle in the paw, a case on the back) makes room for what it is
// given to hold or to wear there: <name>_cuts.png marks, in three colours (tools/game_art/anim.py CUTS), what goes when
// it holds something, what goes when it wears something on its back, and what that hangs in front of (its tail).
/** Which mark a pixel of a cuts picture is: "held", "back", "behind", or "" for none. */
export const cutOf = (r, g, b, a) => (!a ? "" : r > g && r > b ? "held" : g > b ? "back" : "behind");
/** Picture `img` without the pixels `cuts` marks as one of `marks`. `id`: its name in the kept layers. */
function cutFrames(img, cuts, marks, id, skin = null) {
  const key = `${id}|cut|${marks.join()}`;
  if (skin ? keptSkin(key) : layers.has(key)) return skin ? keptSkin(key) : layers.get(key);
  const c = document.createElement("canvas");
  c.width = img.width; c.height = img.height;
  const ctx = c.getContext("2d", { willReadFrequently: true });
  ctx.drawImage(img, 0, 0);
  const data = ctx.getImageData(0, 0, c.width, cuts.height), mp = pixelsOf(cuts);
  for (let i = 0; i < mp.length; i += 4) if (marks.includes(cutOf(mp[i], mp[i + 1], mp[i + 2], mp[i + 3]))) data.data[i + 3] = 0;
  ctx.putImageData(data, 0, 0);
  if (skin) keepSkin(key, c); else layers.set(key, c);
  return c;
}

// What a creature does when it lacks the action asked for (mini-games can ask for actions not drawn yet): one that
// gets somewhere walks, anything else stands breathing. (The built-in actions: idle, walk, and fly for the winged.)
const ACTION_FALLBACK = { fly: "walk", run: "walk", swim: "walk", climb: "walk", hop: "walk", glide: "walk" };
/** The action a creature's drawing plays for `name`: its own, or the fallback. */
export const actionOf = (anims, name) => (anims[name] ? name : anims[ACTION_FALLBACK[name]] ? ACTION_FALLBACK[name] : "idle");
/** What a creature plays while it dashes or is up in the air in a fight: its leap when it has one drawn (Kasturi's new
 * look), else "fly" (the winged fly, the others walk). */
export const dashOf = (look) => (drawingOf(look).anims.leap ? "leap" : "fly");

/**
 * The pose for action `name` ("idle", "walk", "fly", or any other: see ACTION_FALLBACK) at `ms` milliseconds:
 * {anim, frame, eyes, done}. The idle loop blinks: the eyes shut for 150 ms at the start of about one loop in three.
 * `seed` (any whole number) puts creatures out of step with each other; `speed` plays it faster (2 = twice as
 * fast). An action that plays once (`once` in beasts.js) holds its last frame afterwards, with `done` true.
 */
export function animAt(look, name, ms, seed = 0, speed = 1) {
  const anims = drawingOf(look).anims;
  const anim = actionOf(anims, name);
  const a = anims[anim];
  const total = a.ms.reduce((s, v) => s + v, 0);
  const t0 = Math.floor(ms * speed) + (a.once ? 0 : seed * 1777);
  if (a.once && t0 >= total) return { anim, frame: a.frames - 1, eyes: "open", done: true };
  let t = ((t0 % total) + total) % total;
  let frame = 0;
  while (frame < a.frames - 1 && t >= a.ms[frame]) t -= a.ms[frame++];
  const loop = Math.floor(t0 / total);
  const blink = anim === "idle" && frame === 0 && t < 150 && (((loop + seed) % 3) + 3) % 3 === 0;
  return { anim, frame, eyes: blink ? "blink" : "open", done: false };
}

/**
 * For a creature that stands in another shape than it walks in (Cuelebre: coiled up, then stretched out): its in-between
 * frames (`uncoil` in beasts_new.js), forwards as it sets off and backwards as it stops. Only the picture: it moves at
 * once. Turned round halfway, it goes back from the frame it is at. One watch for each scene:
 *   watch(who, look, moving, now, frameOf)   the pose to show now, or null: show its usual one
 * `moving` null: it is doing something else (hit, flying, a blow) and is simply coiled up again after it. `frameOf(pose)`: the
 * scene's own picture of a pose, or nothing while that is being made; they are asked for the first time it is seen, and
 * until they are all there it goes on without them. Every other creature: always null.
 */
export function strideWatch() {
  const all = new Map(); // who -> {at: how far uncoiled, ms; last; ready}
  return (who, look, moving, now, frameOf) => {
    const a = look && look.stage !== "egg" && drawingOf(look).anims.uncoil;
    if (!a) return null;
    const total = a.ms.reduce((s, v) => s + v, 0), end = moving ? total : 0;
    let s = all.get(who);
    if (!s || s.look !== look || !(now >= s.last && now - s.last < 500)) all.set(who, (s = { look, at: end, last: now, ready: !!(s && s.look === look && s.ready) }));
    const dt = now - s.last;
    s.last = now;
    if (!s.ready) s.ready = a.ms.map((_, frame) => frameOf({ anim: "uncoil", frame, eyes: "open" })).every(Boolean);
    if (moving == null) s.at = 0;
    if (moving == null || !s.ready) { if (moving != null) s.at = end; return null; }
    const from = s.at;
    s.at = end > from ? Math.min(end, from + dt) : Math.max(end, from - dt);
    if (s.at === end) return null;
    let t = s.at, frame = 0;
    while (frame < a.frames - 1 && t >= a.ms[frame]) t -= a.ms[frame++];
    return { anim: "uncoil", frame, eyes: "open", done: false };
  };
}

/**
 * The pose for something a game has the creature do (`name`: "cast", "reel", "cheer"...) that began at `since`, at
 * `now`. An action it has a drawing for plays from its start. One it has none for (the mini-games ask for actions not
 * drawn yet: it stands breathing) keeps to the one clock its idle runs on, so that going from one such action to the
 * next changes nothing: begun again at each, its breathing jumped back to the first frame and its eyes shut every time
 * (the blink is at the start of the first loop), which at the pond beside the cards was about five blinks a card (the
 * owner, 2026-12-08: "The creature is flickering a lot in this screen").
 */
export function actionPose(look, name, now, since = 0, seed = 0) {
  const own = actionOf(drawingOf(look).anims, name) !== "idle";
  return animAt(look, name, own ? now - since : now, seed);
}

/** A gold edge round everything drawn so far (the Champion form). */
function goldEdge(ctx) {
  const { width: w, height: h } = ctx.canvas;
  const data = ctx.getImageData(0, 0, w, h);
  const px = data.data;
  const solid = (x, y) => x >= 0 && y >= 0 && x < w && y < h && px[(y * w + x) * 4 + 3] > 0;
  const edge = [];
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (!solid(x, y) && (solid(x + 1, y) || solid(x - 1, y) || solid(x, y + 1) || solid(x, y - 1))) edge.push((y * w + x) * 4);
    }
  }
  for (const i of edge) { px[i] = 255; px[i + 1] = 210; px[i + 2] = 72; px[i + 3] = 255; }
  ctx.putImageData(data, 0, 0);
}

/** Where a creature's drawing goes in the frame: centred, standing on the bottom edge (a floater above it). */
export function beastOrigin(form) {
  const [x0, , x1, y1] = form.box;
  return [Math.round(FRAME / 2 - (x0 + x1 + 1) / 2), FRAME - (y1 + 1) - form.hover];
}

/** How tall a creature stands, from the ground to the top of its head (for what is shown above it). */
export function beastHeight(look, anim = null) {
  const f = drawingOf(look);
  // (taller while doing `anim` if that reaches well above the drawing: the forest stag standing up to walk)
  const a = anim && f.anims && f.anims[actionOf(f.anims, anim)];
  const top = a && Number.isInteger(a.top) ? Math.min(f.box[1], a.top) : f.box[1];
  return f.box[3] - top + 1 + f.hover;
}

const SHUT = new Set(["blink", "sleepy", "happy"]);

// ---------- a dressed egg ----------
// An egg wears a hat and anything on its back (data.eggCanWear; the owner: "because that's funny"): the small versions
// a baby wears, a hat on its crown and a back item peeking out on the egg's left, its back (the hat's brim faces
// right). Wings (`wings: true`) go on as a pair, the picture on the left and its mirror on the right: one alone hid
// behind the egg. Where they sit on the 32 x 32 egg (egg/<type>.png, and a kind's own egg on the same outline):
const EGG_SOCKETS = { hat: [16, 7], back: [9, 22] };
/** How much bigger a dressed egg's picture is than the egg, in its pixels: room above for the hat and each side
 * for the wings. */
export const EGG_TOP = 8;
export const EGG_SIDE = 4;
const eggWears = (equipped) => ["back", "hat"].filter((slot) => equipped && equipped[slot] && eggCanWear(itemById(equipped[slot])));

/** Egg picture `egg` (32 x 32) with what it wears (`equipped`): a canvas (32 + 2 EGG_SIDE) x (32 + EGG_TOP) with
 * the egg at the middle of its foot, or `egg` itself when it wears no hat and no wings. */
export async function dressEgg(egg, equipped) {
  const slots = eggWears(equipped);
  if (!egg || !slots.length) return egg;
  const worn = await Promise.all(slots.map(async (slot) => [slot,
    (await loadImage(`item/small/${equipped[slot]}.png`)) || (await loadImage(`item/${equipped[slot]}.png`))]));
  const c = document.createElement("canvas");
  c.width = 32 + 2 * EGG_SIDE;
  c.height = 32 + EGG_TOP;
  const ctx = c.getContext("2d");
  ctx.imageSmoothingEnabled = false;
  const put = (slot) => {
    const img = (worn.find(([s]) => s === slot) || [])[1];
    if (!img) return;
    const [sx, sy] = EGG_SOCKETS[slot], [ax, ay] = SLOTS[slot].anchor;
    const y = EGG_TOP + sy - ay;
    ctx.drawImage(img, EGG_SIDE + sx - ax, y);
    if (slot !== "back" || !(itemById(equipped[slot]) || {}).wings) return;
    // the other wing: mirrored, as far right of the middle as the first is left of it
    const x = EGG_SIDE + 32 - sx - (img.width - ax);
    ctx.save();
    ctx.scale(-1, 1);
    ctx.drawImage(img, -(x + img.width), y);
    ctx.restore();
  };
  put("back");
  ctx.drawImage(egg, EGG_SIDE, EGG_TOP);
  put("hat");
  return c;
}

/** The egg picture (a game-art file) of a creature, given its genome or its look (describe): its kind's own egg if it
 * has one, else its element's. Every egg on screen comes from here. */
export const eggFile = (g) => eggArt((g && g.beast) || beastOf(g || {}).id, TYPES[g && g.type] ? g.type : "ember");

/** Creature `genome`'s egg as an element: the egg picture `size` px wide, or, when it wears a hat or wings, a canvas
 * of the dressed egg with the egg the same size (so the picture is a little bigger, for the hat and wings). `cls`:
 * its class. */
export function eggPicture(genome, size, cls = "cr-egg") {
  const file = eggFile(genome);
  const on = (genome && genome.equipped) || {};
  if (!eggWears(on).length) {
    const img = new Image(size, size);
    img.className = cls;
    img.alt = "";
    img.src = ART + file;
    return img;
  }
  const c = document.createElement("canvas");
  c.className = cls;
  c.width = 32 + 2 * EGG_SIDE;
  c.height = 32 + EGG_TOP;
  c.style.width = `${Math.round((size * c.width) / 32)}px`;
  c.style.height = `${Math.round((size * c.height) / 32)}px`;
  c.style.imageRendering = "pixelated";
  loadImage(file).then((img) => dressEgg(img, on)).then((pic) => {
    if (!pic) return;
    const ctx = c.getContext("2d");
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(pic, (c.width - pic.width) / 2, c.height - pic.height);
  });
  return c;
}

// ---------- turned items ----------
// A socket may carry an angle ([x, y, degrees] in rig.json, clockwise): the item is turned that much about its anchor,
// taking the nearest pixel so it stays crisp (the firefly's cap tilts forward with its head). Same as
// tools/game_art/beasts.py rotated(), pixel for pixel.
/** Pixels `src` ({width, height, data: RGBA}) turned `deg` degrees clockwise about pixel (ax, ay): {width, height,
 * data, anchor}, square, with the anchor in the middle. */
export function turnPixels(src, ax, ay, deg) {
  const t = (deg * Math.PI) / 180;
  const c = Math.cos(t), s = Math.sin(t);
  const { width: w, height: h, data } = src;
  let r = 0;
  for (const x of [0, w]) for (const y of [0, h]) r = Math.max(r, Math.hypot(x - ax, y - ay));
  r = Math.ceil(r);
  const size = 2 * r + 1;
  const out = new Uint8ClampedArray(size * size * 4);
  for (let j = 0; j < size; j++) {
    for (let i = 0; i < size; i++) {
      const dx = i - r, dy = j - r;
      const sx = Math.floor(ax + 0.5 + dx * c + dy * s), sy = Math.floor(ay + 0.5 - dx * s + dy * c);
      if (sx < 0 || sy < 0 || sx >= w || sy >= h) continue;
      const from = (sy * w + sx) * 4, to = (j * size + i) * 4;
      for (let k = 0; k < 4; k++) out[to + k] = data[from + k];
    }
  }
  return { width: size, height: size, data: out, anchor: [r, r] };
}
const turned = new Map(); // "src|anchor|deg" -> {pic, anchor}: each item turned once per angle
function turnItem(img, anchor, deg) {
  const key = `${img.src}|${anchor}|${deg}`;
  if (!turned.has(key)) {
    const c0 = document.createElement("canvas");
    c0.width = img.width;
    c0.height = img.height;
    const x0 = c0.getContext("2d", { willReadFrequently: true });
    x0.drawImage(img, 0, 0);
    const p = turnPixels(x0.getImageData(0, 0, img.width, img.height), anchor[0], anchor[1], deg);
    const pic = document.createElement("canvas");
    pic.width = p.width;
    pic.height = p.height;
    pic.getContext("2d").putImageData(new ImageData(p.data, p.width, p.height), 0, 0);
    turned.set(key, { pic, anchor: p.anchor });
  }
  return turned.get(key);
}

/**
 * Compose one frame of a creature. `look` comes from describe(genome); `pose` is
 *   {anim: "idle" | "walk" | "fly" (or any action: a missing one plays its fallback, actionOf) and frame: which of
 *     its frames (animAt gives both for a moment in time; a creature without wings walks instead of flying),
 *   eyes: "open" or a shut look ("blink", "sleepy", "happy"), lift: px off the ground,
 *   act: "lunge" | "hurt" | "faint", with t: 0..1 how far along it is -
 *     lunge: the whole creature darts forward (up to 5px at t = 0.5) and back,
 *     hurt: knocked back 3px easing to 0, eyes shut, flashing white for the first third (the creatures drawn afresh:
 *       only with `hit`, "light" or "rim", hitlook.js),
 *     faint: eyes shut, sinking 4px and fading out}.
 * Returns a canvas FRAME x FRAME with the creature facing right, feet at the bottom centre (wider, by as much on each
 * side, for a drawn blow that reaches further: `right` in beasts_new.js; drawLiving draws either).
 */
const actOffset = (act, t) => {
  if (act === "lunge") return [Math.round(5 * Math.sin(Math.PI * t)), 0];
  if (act === "hurt") return [-Math.round(3 * (1 - t)), 0];
  if (act === "faint") return [0, Math.round(4 * t)];
  return [0, 0];
};
// Dark creatures (darkrim.js; only with the new looks): which ones are, by their own standing picture in their own
// colours, and which composed frames may get a rim on dark ground. A colouring with an edge or a finish of its own
// (the champion's gold, forms.js) keeps to that.
const darkOnes = new Map(); // a drawing's key and colouring -> whether it is dark
const mayRim = new WeakSet(), rims = new WeakMap(); // composed frames; a frame -> the same with its rim
/** Whether a creature is a dark one (false for every old look). */
export async function isDark(look) {
  const b = drawingOf(look), kind = look.tint && look.tint.kind;
  if (!newLook(look.beast) || kind === "champion" || kind === "nocturne" || kind === GLASS || FORM_KINDS.has(kind)) return false;
  const id = `${b.dir}|${look.tint ? JSON.stringify(look.tint) : ""}`;
  if (!darkOnes.has(id)) {
    drawn.set(b.dir, b);
    const sheet = await sheetOf(b, "idle", look);
    if (!sheet) return false; // (not here yet: asked again with the next frame)
    darkOnes.set(id, darkShare(pixelsOf(sheet), sheet.width, b.anims.cell[1], b.anims.cell[0]) >= DARK_SHARE);
  }
  return darkOnes.get(id);
}
function rimmed(frame) {
  if (!mayRim.has(frame)) return frame;
  if (!rims.has(frame)) {
    const c = document.createElement("canvas");
    c.width = frame.width; c.height = frame.height;
    const g = c.getContext("2d", { willReadFrequently: true });
    g.drawImage(frame, 0, 0);
    const data = g.getImageData(0, 0, c.width, c.height);
    rimPixels(data.data, c.width, c.height);
    g.putImageData(data, 0, 0);
    rims.set(frame, c);
  }
  return rims.get(frame);
}

/** An egg in a creature's own square, at the middle of its foot. What will hatch from it is never drawn (the owner, 2026-12-29: "Even
 * though I have an egg, the creature still shows in words"), so composeCreature gives this for every look that is still an egg. */
async function composeEgg(look) {
  const pic = await loadImage(eggFile(look)).then((img) => dressEgg(img, look.equipped)), c = document.createElement("canvas");
  c.width = c.height = FRAME;
  const ctx = c.getContext("2d", { willReadFrequently: true });
  ctx.imageSmoothingEnabled = false;
  if (pic) ctx.drawImage(pic, Math.round((FRAME - pic.width) / 2), FRAME - pic.height);
  return c;
}

export async function composeCreature(look, pose = {}) {
  if (look.stage === "egg") return composeEgg(look);
  const b = drawingOf(look);
  const dir = b.dir;
  drawn.set(dir, b); // (for the colourings' layers: formLayer)
  const tint = look.tint || null;
  const t = Math.max(0, Math.min(1, pose.t || 0));
  const shut = SHUT.has(pose.eyes) || pose.act === "hurt" || pose.act === "faint";
  // Which action and frame (a missing action plays its fallback: actionOf), and how far each socket has moved in it.
  const act = actionOf(b.anims, pose.anim || "idle");
  // (what it carries round its neck in the drawing, Renart's eels, comes off for a scarf: the same action, drawn bare)
  const neck = look.equipped && look.equipped.neck && look.stage !== "egg" && canWear(look.beast, itemById(look.equipped.neck));
  const name = neck && b.anims[`${act}_bare`] ? `${act}_bare` : act;
  const anim = b.anims[name];
  const frame = Number.isInteger(pose.frame) && act === (pose.anim || "idle") ? ((pose.frame % anim.frames) + anim.frames) % anim.frames : 0;
  const cloth = fittedCloth(b, look), bare = await sheetOf(b, name, look);
  const whole = cloth ? bare : await shirtedFrames(bare, name, b, look);
  const worn = {};
  for (const slot of Object.keys(SLOTS)) {
    const id = look.equipped && look.equipped[slot];
    // A baby wears small versions of what it wears (item/small/<slot>/<id>.png: tools/game_art/small_items.py).
    const file = b.baby ? `item/small/${id}.png` : `item/${id}.png`;
    // (nothing in its hand while it strikes with the thing it was drawn with: `own` in beasts_new.js)
    // (never wings on a creature with wings of its own: a friend's saved before that was refused, say)
    worn[slot] = id && slot !== "shirt" && !(slot === "held" && anim.own) && look.stage !== "egg" && canWear(look.beast, itemById(id)) ? await loadImage(file) : null;
  }

  // (its own needle, case... make room for what it is given: only a drawing that says so has a cuts picture)
  const cuts = b.cuts && whole && (worn.held || worn.back) ? await loadImage(`${dir}${name}_cuts.png`) : null;
  const gone = ["held", "back"].filter((s) => worn[s]), id = `${dir}${name}|${JSON.stringify([tint, !cloth && b.shirt && look.equipped.shirt])}`;
  const free = cuts ? cutFrames(whole, cuts, gone, id, skinOf(look)) : whole;
  // (a shirt cut to fit goes on last: it covers what has made room, and no hole is cut in it)
  const sheet = cloth ? await fittedFrames(free, name, b, look, `${id}|${cuts ? gone.join() : ""}`) : free;

  const [ox1, oy0] = beastOrigin(b);
  // (a blow that reaches beyond the frame gets a wider one, by as much on both sides: its middle stays where it was)
  const wide = anim.right ? Math.max(0, ox1 + anim.right + 4 - FRAME) : 0;
  const ox0 = ox1 + wide;
  const c = document.createElement("canvas");
  c.width = FRAME + 2 * wide;
  c.height = FRAME;
  const ctx = c.getContext("2d", { willReadFrequently: true });
  ctx.imageSmoothingEnabled = false;
  const [dx, dy] = actOffset(pose.act, t);
  const ox = ox0 + dx;
  const oy = oy0 - (pose.lift || 0) + dy;
  if (pose.act === "faint") ctx.globalAlpha = 1 - t;
  // Where a worn thing sits: its socket on this creature, moved by the item's own `shift` and `offset`, and turned
  // by the socket's angle if it has one (the nudge turns with it).
  const item = (slot) => {
    const img = worn[slot];
    if (!img) return;
    const [mx, my, turn = 0] = anim.at[slot][frame]; // (where its socket has moved in this frame, and any turn)
    const it = itemById(look.equipped[slot]);
    const shift = (it && it.shift) || [0, 0];
    const a = b.baby ? shift.map((v) => Math.round(v * 0.75)) : shift; // the small item's own nudge
    const o = (it && it.offset && it.offset[look.size]) || [0, 0];
    const [sx, sy, deg0 = 0] = b.sockets[slot];
    const deg = deg0 + turn;
    let pic = img, [ax, ay] = SLOTS[slot].anchor, [nx, ny] = [a[0] + o[0], a[1] + o[1]];
    if (deg) {
      ({ pic, anchor: [ax, ay] } = turnItem(img, SLOTS[slot].anchor, deg));
      const t = (deg * Math.PI) / 180;
      [nx, ny] = [Math.round(nx * Math.cos(t) - ny * Math.sin(t)), Math.round(nx * Math.sin(t) + ny * Math.cos(t))];
    }
    ctx.drawImage(pic, ox + sx - ax + nx + mx, oy + sy - ay + ny + my);
  };
  // the frame, and its eyelids (the row below) when the eyes are shut
  const [cw, ch, cx, cy] = b.anims.cell;
  if (sheet) ctx.drawImage(sheet, frame * cw, 0, cw, ch, ox - cx, oy - cy, cw, ch);
  if (sheet && shut) ctx.drawImage(sheet, frame * cw, ch, cw, ch, ox - cx, oy - cy, cw, ch);
  if (skinOf(look)) finishFrame(ctx, tint.kind);
  else if (tint && tint.kind === "champion") goldEdge(ctx);
  else if (tint && FORM_KINDS.has(tint.kind)) finishForm(ctx, tint.kind, ox, oy, b.box); // (its edge, pattern or echoes)
  if (newLook(look.beast)) { // (hit: lighter in its own colours, or a rim; who, when and how often: hitlook.js)
    if (pose.hit) await showHit(ctx, pose.hit, `${dir}${name}`, frame, shut, [cw, ch], ox - cx, oy - cy);
  } else if (pose.act === "hurt" && t < 1 / 3) { // a white flash over the creature (not what it wears)
    ctx.globalCompositeOperation = "source-atop";
    ctx.fillStyle = "rgba(255, 255, 255, 0.85)";
    ctx.fillRect(0, 0, c.width, FRAME);
    ctx.globalCompositeOperation = "source-over";
  }
  // Capes and packs hang behind the creature: drawn now, underneath what is there.
  if (worn.back && cuts && pose.act !== "faint") { // in front of its tail, behind the rest of it
    const front = document.createElement("canvas");
    front.width = c.width;
    front.height = FRAME;
    const g = front.getContext("2d");
    g.drawImage(c, 0, 0);
    g.globalCompositeOperation = "destination-out";
    g.drawImage(cutFrames(cuts, cuts, ["held", "back"], `${dir}${name}|behind`), frame * cw, 0, cw, ch, ox - cx, oy - cy, cw, ch);
    item("back");
    ctx.drawImage(front, 0, 0);
  } else if (worn.back) {
    ctx.globalCompositeOperation = "destination-over";
    item("back");
    ctx.globalCompositeOperation = "source-over";
  }
  item("hat");
  item("face");
  item("neck");
  item("held");
  ctx.globalAlpha = 1;
  if (tint && tint.kind === GLASS && skinOf(look) && pose.act !== "faint") await glassOf(ctx, `${dir}${name}`, b.key, frame, [cw, ch], ox - cx, oy - cy, act === "attack" ? flareOf(frame, anim.frames) : 0);
  if (pose.act !== "faint" && newLook(look.beast) && await isDark(look)) mayRim.add(c);
  return c;
}

const hitMaps = new WeakMap(); // a skin map's picture -> the same read (skins.js readMap)
/** Frame `frame` of a skin map's picture laid where the creature is drawn, its cell at (x, y) of `w` x `h` (`rows`: 1 also the eyelids). */
function mapHere(img, frame, [cw, ch], x, y, w, h, rows) {
  if (!hitMaps.has(img)) hitMaps.set(img, readMap(pixelsOf(img), img.width, img.height / 3));
  const map = hitMaps.get(img), here = new Uint8ClampedArray(w * h * 4);
  for (const row of rows) for (let j = 0; j < ch; j++) for (let i = 0; i < cw; i++) {
    const k = ((row * ch + j) * img.width + frame * cw + i) * 4, X = x + i, Y = y + j;
    if (map[k + 3] && X >= 0 && Y >= 0 && X < w && Y < h) here.set(map.subarray(k, k + 4), (Y * w + X) * 4);
  }
  return here;
}
// The skin for beating the final boss (glass.js): what shines on each composed frame, and which creatures flare just now (a win).
const glassy = new WeakMap(), flares = new WeakMap(); // a composed frame -> {parts, flare}; a look -> since when
async function glassOf(ctx, file, id, frame, cell, x, y, flare) {
  const { width: w, height: h } = ctx.canvas, img = await loadImage(`${file}_skin.png`).catch(() => null);
  if (!img) return;
  const px = ctx.getImageData(0, 0, w, h).data, map = mapHere(img, frame, cell, x, y, w, h, [0]);
  glassy.set(ctx.canvas, { flare, parts: glassParts(px, map, w, h, id) }); keepRim(ctx.canvas, rimDots(px, map, w, h));
}
/** All the light in a creature's glass flares once, from `now` on (it has won): nothing for one that doesn't wear that skin. */
export function flareGlass(look, now = performance.now()) { if (look && look.tint && look.tint.kind === GLASS) flares.set(look, now); }
function drawGlass(ctx, frame, look, now) {
  const g = glassy.get(frame);
  if (!g) return;
  const calm = lessMotion(), since = flares.has(look) ? now - flares.get(look) : -1, flare = calm ? 0 : Math.max(g.flare, since >= 0 && since < FLARE ? (since < FLARE * 0.65 ? 1 : 0.4) : 0);
  const ox = -frame.width / 2, last = ctx.fillStyle;
  for (const [colour, dots] of glassLight(g.parts, now, { seed: seedOf(look.beast), flare, still: calm })) {
    ctx.fillStyle = colour;
    for (const [x, y] of dots) ctx.fillRect(ox + x, y - FRAME, 1, 1);
  }
  ctx.fillStyle = last;
}

/** A new drawing that has just been hit (hitlook.js), before what it wears goes on: its frame's cell at (x, y). */
async function showHit(ctx, hit, file, frame, shut, [cw, ch], x, y) {
  const { width: w, height: h } = ctx.canvas;
  const img = hit === "light" ? await loadImage(`${file}_skin.png`) : null;
  const data = ctx.getImageData(0, 0, w, h);
  if (hit === "rim") hitRim(data.data, w, h);
  else if (img) {
    lightenBody(data.data, mapHere(img, frame, [cw, ch], x, y, w, h, shut ? [0, 1] : [0]));
  }
  ctx.putImageData(data, 0, 0);
}

// ---------- the colourings earned by feats, alive (forms.js) ----------
/** The whole creature finished in colouring `kind` (forms.formFinish), before what it wears goes on. */
function finishForm(ctx, kind, ox, oy, box) {
  const { width: w, height: h } = ctx.canvas;
  const data = ctx.getImageData(0, 0, w, h);
  formFinish(data.data, w, h, kind, ox, oy, box);
  ctx.putImageData(data, 0, 0);
}

/** The same for a new drawing in a skin (skins.finishSkin). */
function finishFrame(ctx, kind) {
  const { width: w, height: h } = ctx.canvas;
  const data = ctx.getImageData(0, 0, w, h);
  finishSkin(data.data, w, h, kind);
  ctx.putImageData(data, 0, 0);
}
const lessMotion = () => typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;

let scratch = null; // one spare frame-sized canvas for a shine across a creature
/** The creature's box in its frame: [x0, y0, x1, y1]. */
function frameBox(look) {
  const b = drawingOf(look);
  const [ox, oy] = beastOrigin(b);
  return [ox + b.box[0], oy + b.box[1], ox + b.box[2], oy + b.box[3]];
}

/**
 * Draw a composed creature `frame` (composeCreature) with its feet at (0, 0) of `ctx`'s current transform, as
 * `ctx.drawImage(frame, -FRAME / 2, -FRAME)` does, plus what moves in a colouring earned by a feat: a ripple or a
 * glitch, a shine, and its particles (forms.js). `now`: milliseconds (performance.now()). Cheap: a handful of
 * rectangles, and a few more drawImage calls while a ripple or glitch is on. `dark`: it stands against dark ground, so
 * a dark creature gets its rim (darkrim.js; nothing for the others, nor for any old look).
 */
export function drawLiving(ctx, frame, look, now = performance.now(), dark = false) {
  if (!frame) return;
  if (look && look.halo && look.stage !== "egg") { // (the freed letters circling it, those behind it first: halo.js)
    const { halo, ...bare } = look, box = frameBox(look), calm = lessMotion();
    drawHalo(ctx, look, box, FRAME, now, false, calm); drawLiving(ctx, frame, bare, now, dark); drawHalo(ctx, look, box, FRAME, now, true, calm);
    return;
  }
  const kind = look && look.tint && look.tint.kind;
  if (!FORM_KINDS.has(kind)) { ctx.drawImage(dark ? rimmed(frame) : frame, -frame.width / 2, -FRAME); if (kind === GLASS) { if (dark) brighterRim(ctx, frame, -frame.width / 2, -FRAME); drawGlass(ctx, frame, look, now); } return; }
  const seed = seedOf(look.beast);
  const alive = skinOf(look) ? skinAlive(kind, now, frameBox(look), seed, frame.height, lessMotion()) : null; // (a new drawing's)
  const rows = alive ? alive.rows : formRows(kind, now, seed, frame.height);
  const drawRows = (g, ox, oy) => { // the frame, each run of rows shifted as `rows` says
    if (!rows) { g.drawImage(frame, ox, oy); return; }
    for (let y = 0; y < frame.height;) {
      let y2 = y + 1;
      while (y2 < frame.height && rows[y2] === rows[y]) y2++;
      g.drawImage(frame, 0, y, frame.width, y2 - y, ox + rows[y], oy + y, frame.width, y2 - y);
      y = y2;
    }
  };
  const sweep = alive ? alive.sweep : formSweep(kind, now, seed, FRAME);
  if (sweep) { // the creature with a shine across it, made on the spare canvas (the shine only where the creature is)
    if (!scratch) { scratch = document.createElement("canvas"); scratch.width = scratch.height = FRAME; }
    if (scratch.width !== frame.width) scratch.width = frame.width; // (which clears it)
    const g = scratch.getContext("2d");
    g.globalCompositeOperation = "source-over";
    g.clearRect(0, 0, frame.width, FRAME);
    drawRows(g, 0, 0);
    g.globalCompositeOperation = "source-atop";
    g.globalAlpha = sweep.alpha;
    g.fillStyle = "#ffffff";
    if (sweep.kind === "band") {
      g.beginPath();
      g.moveTo(sweep.x, 0);
      g.lineTo(sweep.x + sweep.width, 0);
      g.lineTo(sweep.x + sweep.width + sweep.slope * FRAME, FRAME);
      g.lineTo(sweep.x + sweep.slope * FRAME, FRAME);
      g.closePath();
      g.fill();
    } else g.fillRect(0, sweep.y, frame.width, 2);
    g.globalAlpha = 1;
    g.globalCompositeOperation = "source-over";
    ctx.drawImage(scratch, -frame.width / 2, -FRAME);
  } else drawRows(ctx, -frame.width / 2, -FRAME);
  const alpha = ctx.globalAlpha;
  for (const p of alive ? alive.particles : formParticles(kind, now, frameBox(look), seed)) {
    ctx.globalAlpha = alpha * p.a;
    ctx.fillStyle = p.c;
    ctx.fillRect(-FRAME / 2 + p.x, -FRAME + p.y, p.w, p.h);
  }
  ctx.globalAlpha = alpha;
}

// Portraits (battle-ui.js portrait) of a creature in a colouring that moves: one shared loop, about 12 times a second,
// redraws them while they are on the page, and stops when none is left.
const living = new Set(); // {canvas, frame, look, born}
let livingTimer = 0;
function paintLiving() {
  livingTimer = 0;
  const now = performance.now();
  for (const p of living) {
    if (!p.canvas.isConnected) { if (p.seen || now - p.born > 10000) living.delete(p); continue; } // (gone, or never shown)
    p.seen = true;
    if (appAway()) continue; // (game/away.js: never stuck on a "hidden" the phone didn't take back)
    const ctx = p.canvas.getContext("2d");
    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, p.canvas.width, p.canvas.height);
    ctx.save();
    ctx.translate(FRAME / 2, FRAME);
    drawLiving(ctx, p.frame, p.look, now);
    ctx.restore();
  }
  if (living.size) livingTimer = setTimeout(paintLiving, 85);
}
/** Keep portrait `canvas` (FRAME x FRAME, showing `frame`) alive when `look` has a colouring that moves. */
export function animatePortrait(canvas, frame, look) {
  if (!frame || !look || !(look.halo || (look.tint && (look.tint.kind === GLASS || FORM_KINDS.has(look.tint.kind))))) return;
  living.add({ canvas, frame, look, born: performance.now(), seen: false });
  if (!livingTimer) livingTimer = setTimeout(paintLiving, 0);
}

/** Draw frame `i` of a horizontal strip of square frames, centred on (x, y). */
export function drawSheet(ctx, img, frames, i, x, y, scale = 1) {
  if (!img) return;
  const size = img.height;
  const f = Math.max(0, Math.min(frames - 1, Math.floor(i)));
  ctx.drawImage(img, f * size, 0, size, size, Math.round(x - (size * scale) / 2), Math.round(y - (size * scale) / 2), size * scale, size * scale);
}
