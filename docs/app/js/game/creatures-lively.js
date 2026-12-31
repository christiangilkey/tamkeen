// The Creatures page's list, alive (prototype "creatures_lively"; the owner, 2026-12-23: "I feel like this screen is too
// boring"). Each creature is seen through a small window onto its own element's land (creatureplaces.js: the ground
// the battles are fought on), bigger than it was, breathing, blinking, strolling about and now and then showing
// off with its element's own flourish (attackmotion.js). The one in the habitat has the big window at the top, with
// how it is growing; an egg sits in its land and rocks, harder as it nears hatching, and says how far along it is.
// A tap opens a creature's entry, as before. Only what is on screen is drawn; with "reduce motion" nothing moves.
// Existing art only (the arenas' ground, decals and props, the creatures' own frames, the eggs and their cracks).
import { h } from "../app.js";
import { t } from "../i18n.js";
import { icon as lineIcon } from "../icons.js";
import { landPicture, newLand } from "./landlook.js";
import { pieceOf, rockOf, shadeUnder } from "./newprops.js";
import { DECALS, PROPS, SHEETS, TILE, drawCorners, propCell, tileAt } from "./battlemap.js";
import { motionLength, motionPose, startMotion } from "./attackmotion.js";
import { PLACE_LIGHT, PLACE_LIGHT_DARK, ROOM, WADES, eggCrack, eggLean, growShare, hatchShare, newActor, order, placeMap, showFits, stepActor, windowOf, zoomOf } from "./creatureplaces.js";
import { calm } from "./daylight-ui.js";
import { describe, isGrown, stageOf } from "./genome.js";
import { isHungry } from "./idle.js";
import { hungrySignHtml } from "./hunger-ui.js";
import { elementBadge } from "./movesui.js";
import { newLook } from "./creatureart.js";
import { groundLum, rimWatch } from "./darkrim.js";
import { animAt, composeCreature, dressEgg, drawLiving, eggFile, isDark, loadImage, strideWatch } from "./render.js";

// Screen dots for each of the art's: the one at home twice the art's size; the others about one and a half, so the
// widest creature is wholly inside its window with room to spare (creatureplaces.zoomOf makes it a whole number of the
// device's own dots, so the pixels stay square).
export const ZOOM_HOME = 2, ZOOM_CARD = 1.5;
// On a creature's own page: bigger again, and on a wide screen three times the art's size (its window is taller there).
export const ZOOM_PAGE = 2.5, ZOOM_PAGE_WIDE = 3, PAGE_WIDE = 520;
const BODY_UP = 22;      // a body's middle above its feet, in art px (as the battle screen turns it)
const LEAN_STEPS = 60;   // an egg's rocking is drawn in steps of a sixtieth of a radian (under a pixel at its top)
const SEE_THROUGH = 0.4; // how solid a tree or rock in front of the creature is drawn, so it never hides it
const isEgg = (g) => stageOf(g.growth).id === "egg";
// An egg's bed: pieces of the straw decal [which of its four, dx, dy from the egg's foot], behind it and over its foot.
const BED_BEHIND = [[1, -23, -15], [2, -9, -17], [1, 6, -15], [0, -27, -10], [3, 10, -10], [2, -19, -8], [1, -6, -9], [2, 3, -7]];
const BED_FRONT = [[1, -15, -6], [2, -3, -4], [1, -9, -3]];

/** A picture with a land's light laid over what is drawn of it (PLACE_LIGHT; null: the picture itself). */
function lit(img, light) {
  if (!img || !light) return img;
  const c = document.createElement("canvas");
  c.width = img.width; c.height = img.height;
  const g = c.getContext("2d");
  g.drawImage(img, 0, 0);
  g.globalCompositeOperation = "source-atop";
  g.globalAlpha = light.alpha;
  g.fillStyle = light.color;
  g.fillRect(0, 0, c.width, c.height);
  return c;
}

/** The room a creature's picture takes (art px each side of its middle, and above its feet), from the picture itself, and
 * its outline (`edge`: the first and last dot of each row, from the middle of its feet). */
function roomOf(pic) {
  try {
    const w = pic.width, hgt = pic.height, data = pic.getContext("2d").getImageData(0, 0, w, hgt).data;
    let x1 = w, x2 = -1, y1 = hgt;
    const edge = [];
    for (let y = 0; y < hgt; y++) {
      let a = -1, b = -1;
      for (let x = 0; x < w; x++) if (data[(y * w + x) * 4 + 3] > 16) { if (a < 0) a = x; b = x; }
      if (a < 0) continue;
      if (a < x1) x1 = a;
      if (b > x2) x2 = b;
      if (y < y1) y1 = y;
      edge.push([a - w / 2, y - hgt], [b + 1 - w / 2, y - hgt]);
    }
    if (x2 < 0) return ROOM;
    return { side: Math.ceil(Math.max(w / 2 - x1, x2 + 1 - w / 2)) + 3, head: hgt - y1 + 3, edge };
  } catch { return ROOM; }
}
/** Room enough for two pictures of the same creature (a step reaches further than a stand). */
const widest = (a, b) => (!a ? b : { side: Math.max(a.side, b.side), head: Math.max(a.head, b.head), edge: a.edge || b.edge });

// ---------- drawing a window ----------

/** The ground and what lies on it for window `win` of land `map`, drawn once into a canvas of the window's size. */
async function groundOf(map, win, light = null) {
  const c = document.createElement("canvas");
  c.width = win.w; c.height = win.h;
  const cx0 = Math.floor(win.x0 / TILE), cx1 = Math.ceil((win.x0 + win.w) / TILE) + 1;
  const cy0 = Math.floor(win.y0 / TILE), cy1 = Math.ceil((win.y0 + win.h) / TILE) + 1;
  const cells = [];
  for (let cy = cy0; cy <= cy1; cy++) for (let cx = cx0; cx <= cx1; cx++) cells.push([cx, cy, drawCorners(map, cx, cy)]);
  const decals = (map.decals || []).filter((d) => DECALS[d.id] && d.x > win.x0 - 32 && d.x < win.x0 + win.w + 8 && d.y > win.y0 - 32 && d.y < win.y0 + win.h + 8);
  const files = new Set();
  for (const [, , layers] of cells) for (const l of layers) { const s = SHEETS[l.terrain]; if (s) files.add(l.mask === 15 ? s.fill : s.edges); }
  for (const d of decals) files.add(DECALS[d.id].art);
  const art = new Map(await Promise.all([...files].map(async (f) => [f, await loadImage(f).catch(() => null)])));
  const g = c.getContext("2d");
  g.imageSmoothingEnabled = false;
  g.translate(-win.x0, -win.y0);
  if (newLand() && await landPicture(g, map, win.x0, win.y0, win.w, win.h, loadImage)) return lit(c, light); // (prototype new_ground)
  for (const [cx, cy, layers] of cells) for (const l of layers) {
    const s = SHEETS[l.terrain], whole = l.mask === 15;
    const img = s && art.get(whole ? s.fill : s.edges);
    if (!img) continue;
    const sx = whole ? (l.fill % Math.max(1, Math.round(img.width / TILE))) * TILE : (l.mask % 4) * TILE;
    g.drawImage(img, sx, whole ? 0 : Math.floor(l.mask / 4) * TILE, TILE, TILE, cx * TILE - TILE / 2, cy * TILE - TILE / 2, TILE, TILE);
  }
  for (const d of decals) {
    const img = art.get(DECALS[d.id].art), [w, hgt] = DECALS[d.id].size;
    if (!img) continue;
    g.save();
    g.translate(d.flip ? d.x + w : d.x, d.y);
    if (d.flip) g.scale(-1, 1);
    g.drawImage(img, (d.v || 0) * w, 0, w, hgt, 0, 0, w, hgt);
    g.restore();
  }
  return lit(c, light);
}

/** The trees, rocks and the like that show in a window: [{p, img, fw, baseY}], with their pictures. */
async function propsOf(map, win, light = null) {
  const near = (map.props || []).filter((p) => PROPS[p.id] && (p.x + p.w + 4) * TILE > win.x0 && (p.x - 4) * TILE < win.x0 + win.w && (p.y + 1) * TILE > win.y0 - 8 && (p.y - 7) * TILE < win.y0 + win.h);
  const out = await Promise.all(near.map(async (p) => { // (their pictures asked for together, not one after another)
    const info = PROPS[p.id], piece = pieceOf(p.id, false, { x: p.x, y: p.y, flip: p.flip, alt: p.alt, theme: map.theme }) || rockOf(p.id, false, p), pic = piece && await loadImage(piece.file).catch(() => null);
    if (pic) return { p, shade: piece.shade, img: lit(pic, light), fw: pic.width / piece.looks, baseY: (p.y + 1) * TILE + piece.under };
    const img = await loadImage(p.alt && info.alt ? info.alt : info.art).catch(() => null);
    return img ? { p, img: lit(img, light), fw: img.width / ((info.frames || 1) * (info.variants || 1)), baseY: (p.y + 1) * TILE } : null;
  }));
  return out.filter(Boolean);
}

/**
 * A creature's window: {el, draw(now, dt, still, may)}. `el` is the canvas; `draw` paints the next picture of it (`may()`
 * says whether it may be set up this frame: the page sets up one new window a frame). `zoom`: screen dots for each of
 * the art's, about; the canvas takes its size from the room the page gives it.
 */
function scene(g, zoom = ZOOM_CARD) {
  const el = h(`<canvas class="cl-scene" aria-hidden="true"></canvas>`);
  const look = describe(g);
  const egg = isEgg(g);
  const wade = !egg && WADES.has(g.type);
  let light = PLACE_LIGHT[g.type] || null;
  // (a dark creature in its new look stands on a lighter patch, under a lighter night: known once its picture is in)
  let dark = egg || !newLook(look.beast) ? false : null;
  const rim = rimWatch();
  if (dark === null) isDark(look).then((v) => { dark = v; if (v) light = PLACE_LIGHT_DARK[g.type] || light; it.dirty = true; }, () => { dark = false; it.dirty = true; });
  const alive = !egg && !!(look.tint && look.tint.kind); // (a colouring that shimmers by itself: drawn every frame)
  const it = { el, dirty: true, seen: false, ready: false, draw }; // (`ready`: its land and its own picture are drawn)
  let ctx = null, map = null, win = null, actor = null, ground = null, props = [], shadow = null, eggPic = null, cracks = [], bed = null, clock = 0, groundAt = 0, room = null, shownAs = "";
  const frames = {};
  const strides = strideWatch();
  const frameOf = (pose) => {
    const key = `${pose.anim}|${pose.frame}|${pose.eyes}`;
    if (!(key in frames)) {
      frames[key] = null;
      composeCreature(look, pose).then((f) => { frames[key] = f; if (f) room = widest(room, roomOf(f)); it.dirty = true; }, () => setTimeout(() => { if (frames[key] === null) delete frames[key]; }, 2000));
    }
    return frames[key] || Object.values(frames).find(Boolean) || null;
  };
  // its element's own flourish, as the battle draws its plain shot
  const flourish = egg ? null : startMotion({ kind: "projectile", form: "shot", element: g.type }, 0, { species: look.species });
  const showS = flourish ? motionLength(flourish) : 0.7;
  const showPoses = flourish ? Array.from({ length: 25 }, (_, k) => motionPose(flourish, (k / 24) * showS)) : [];
  /** It shows off only where the whole of it stays in the window: it turns to its other side for that, or lets it be. */
  function showOff() {
    const at = { x: Math.round(actor.x - win.x0), y: Math.round(actor.y - win.y0) };
    const fits = (dir) => !!(room && room.edge) && showFits(room.edge, showPoses, at, dir, win.w, win.h, BODY_UP);
    if (fits(actor.dir)) return;
    if (fits(-actor.dir)) actor.dir = -actor.dir;
    else { actor.show = null; actor.rest = 1; }
  }

  function begin() {
    if (dark === null) return false; // (the next frame asks again)
    const z = zoomOf(zoom, window.devicePixelRatio || 1);
    const w = Math.ceil(el.parentNode.clientWidth / z), hgt = Math.ceil(el.parentNode.clientHeight / z);
    if (w < 8 || hgt < 8) return false;
    el.width = w; el.height = hgt;
    el.style.width = `${w * z}px`; el.style.height = `${hgt * z}px`; // (a hair over its window at most: the window cuts it)
    ctx = el.getContext("2d");
    ctx.imageSmoothingEnabled = false;
    map = placeMap(g.type);
    win = windowOf(map, g.seed, w, hgt, g.type, wade, dark);
    actor = newActor(win, g.seed);
    // (the ground and what stands on it come in together, so the place never changes under the creature's feet)
    Promise.all([groundOf(map, win, light), propsOf(map, win, light).catch(() => [])])
      .then(([c, list]) => { ground = c; props = list; groundAt = clock; it.dirty = true; }).catch(() => {});
    loadImage("fx/shadow_m.png").then((img) => { shadow = img; it.dirty = true; }).catch(() => {});
    if (egg) {
      loadImage(eggFile(g)).then((img) => dressEgg(img, g.equipped)).then((pic) => { eggPic = pic; it.dirty = true; }).catch(() => {});
      Promise.all([1, 2, 3].map((n) => loadImage(`egg/crack_${n}.png`))).then((imgs) => { cracks = imgs; it.dirty = true; }).catch(() => {});
      // something soft under it: a bed of straw (the arenas' own; a nest of its own is in the art brief)
      loadImage("battle/terrain/decal_straw.png").then((img) => { bed = lit(img, light); it.dirty = true; }).catch(() => {});
    }
    return true;
  }

  function drawProp(o, now, still, faint) {
    const col = propCell(o.p, now, still);
    ctx.save();
    if (faint) ctx.globalAlpha = SEE_THROUGH;
    ctx.translate(Math.round((o.p.x + o.p.w / 2) * TILE) - win.x0, o.baseY - win.y0);
    if (o.shade) shadeUnder(ctx, o.shade);
    if (o.p.flip) ctx.scale(-1, 1);
    ctx.drawImage(o.img, col * o.fw, 0, o.fw, o.img.height, -Math.round(o.fw / 2), -o.img.height, o.fw, o.img.height);
    ctx.restore();
  }
  /** Whether a thing standing in front would cover the creature (so it is drawn see-through). */
  function covers(o) {
    const cx = (o.p.x + o.p.w / 2) * TILE, r = room || ROOM;
    return Math.abs(cx - actor.x) < o.fw / 2 + r.side - 6 && o.baseY - o.img.height < actor.y - 6;
  }

  function drawEgg(lean) {
    const x = Math.round(actor.x - win.x0), y = Math.round(actor.y - win.y0);
    const straw = (list) => { if (bed) for (const [v, dx, dy] of list) ctx.drawImage(bed, v * 16, 0, 16, 16, x + dx, y + dy, 16, 16); };
    straw(BED_BEHIND);
    if (!eggPic) return false;
    const share = hatchShare(g);
    ctx.save();
    ctx.translate(x, y);
    if (lean) ctx.rotate(lean); // (it rocks about its base)
    ctx.drawImage(eggPic, -Math.round(eggPic.width / 2), -eggPic.height);
    const n = eggCrack(share);
    if (n > 0 && cracks[n - 1]) ctx.drawImage(cracks[n - 1], -16, -32);
    ctx.restore();
    straw(BED_FRONT); // (a few stalks over its foot: it sits in the straw, not on it)
    return true;
  }

  function drawCreature(pose, now, still) {
    const pic = frameOf(pose);
    const x = Math.round(actor.x - win.x0), y = Math.round(actor.y - win.y0);
    if (shadow) ctx.drawImage(shadow, x - shadow.width / 2, y - 3);
    if (!pic) return false;
    const body = actor.show != null && flourish ? motionPose(flourish, actor.show) : null;
    ctx.save();
    ctx.translate(x, y);
    if (actor.dir < 0) ctx.scale(-1, 1);
    if (body) {
      if (body.alpha != null && body.alpha !== 1) ctx.globalAlpha = body.alpha;
      ctx.translate(Math.round((body.dx || 0) + (body.fwd || 0) * 0.4), -Math.round(body.lift || 0));
      if (body.turn) { ctx.translate(0, -BODY_UP); ctx.rotate(body.turn); ctx.translate(0, BODY_UP); }
      if (body.flip !== 1 || body.sx !== 1 || body.sy !== 1) ctx.scale((body.flip || 1) * (body.sx || 1), body.sy || 1);
    }
    const ground = dark ? groundLum((tx, ty) => tileAt(map, tx, ty), actor.x, actor.y) : 100; // (a rim only when it strolls into real shade)
    drawLiving(ctx, pic, look, still ? 0 : now, dark && rim(ground, now)); // (as drawImage(pic, -FRAME / 2, -FRAME), with a colouring's particles)
    ctx.restore();
    return true;
  }

  function draw(now, dt, still, may = () => true) {
    if (!ctx && !(el.isConnected && may() && begin())) return;
    if (still && !it.dirty) return; // (nothing moves: it is drawn again only when a picture of it arrives)
    const fresh = it.dirty;
    it.dirty = false;
    clock += dt;
    if (!egg) stepActor(actor, dt, map, win, Math.random, still, { showS, room: room || ROOM, wade });
    if (actor.show === 0) showOff();
    // What this frame would show. The same as the last one drawn (a creature standing between two blinks, an egg
    // between two rocks): the picture is left as it is, so a window at rest costs nothing.
    const list = ground ? props : [];
    const pose = egg ? null : (!still && strides("it", look, !!actor.moving, now, frameOf)) || (actor.moving ? animAt(look, "walk", actor.walked) : animAt(look, "idle", still ? 0 : now, g.seed));
    const lean = egg && !still ? Math.round(eggLean(hatchShare(g), clock, g.seed) * LEAN_STEPS) / LEAN_STEPS : 0;
    let cells = 0;
    for (const o of list) cells = cells * 7 + propCell(o.p, now, still);
    const what = egg ? `${lean}|${cells}` : `${Math.round(actor.x)}|${Math.round(actor.y)}|${actor.dir}|${pose.anim}|${pose.frame}|${pose.eyes}|${cells}`;
    if (!fresh && !alive && actor.show == null && what === shownAs) return;
    shownAs = what;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalAlpha = 1;
    ctx.clearRect(0, 0, el.width, el.height);
    if (ground) { // (it comes in over a fifth of a second, once its pictures are here; until then the element's own colour)
      const k = still ? 1 : Math.min(1, (clock - groundAt) / 0.2);
      ctx.globalAlpha = k; ctx.drawImage(ground, 0, 0); ctx.globalAlpha = 1;
      if (k < 1) it.dirty = true;
    }
    // back to front: what stands further up the land is behind; what stands in front of it never hides it
    for (const o of list) if (o.baseY <= actor.y) drawProp(o, now, still, false);
    const drawn = egg ? drawEgg(lean) : drawCreature(pose, now, still);
    it.ready = !!(ground && drawn);
    for (const o of list) if (o.baseY > actor.y) drawProp(o, now, still, covers(o));
  }
  return it;
}

/** Draws the windows that are on screen, each frame, for as long as `root` is in the page. */
function stage(root) {
  const items = new Set();
  let last = 0, shown = false, born = 0;
  const io = typeof IntersectionObserver === "function"
    ? new IntersectionObserver((list) => { for (const e of list) if (e.target.clLive) e.target.clLive.seen = e.isIntersecting; }, { rootMargin: "80px" }) : null;
  const tick = (now) => {
    if (!born) born = now;
    if (root.isConnected) shown = true;
    else if (shown || now - born > 5000) { if (io) io.disconnect(); return; } // (the page was closed or drawn again)
    const dt = last ? Math.min(0.1, (now - last) / 1000) : 0;
    last = now;
    const still = calm();
    let fresh = 1; // (a new window, and its land when it is the first of its element, is set up one a frame)
    const may = () => fresh-- > 0;
    for (const it of items) if (it.seen) { try { it.draw(now, dt, still, may); } catch { /* (one window's trouble is not the page's) */ } }
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
  return {
    add(it) { it.el.clLive = it; it.seen = !io; items.add(it); if (io) io.observe(it.el); return it.el; },
    get size() { return items.size; },
    seen: () => [...items].filter((it) => it.seen).length,
    ready: () => [...items].filter((it) => it.seen && it.ready).length,
  };
}

// ---------- a creature's own page ----------

/**
 * The big window at the top of a creature's own page: the creature in its element's own land, as in the list, only
 * bigger. It draws itself while it is on screen and stops when the page is closed or drawn again.
 */
export function livingPlace(g) {
  const el = h(`<div class="cl-win cl-page tint-${g.type}"></div>`);
  const live = stage(el);
  let wide = 0;
  const fill = () => {
    if (!el.clientWidth || el.clientWidth === wide) return;
    wide = el.clientWidth;
    el.replaceChildren(live.add(scene(g, wide >= PAGE_WIDE ? ZOOM_PAGE_WIDE : ZOOM_PAGE)));
  };
  // (it is made for the width it gets, and made again when that changes: a phone turned on its side)
  if (typeof ResizeObserver === "function") new ResizeObserver(fill).observe(el);
  else requestAnimationFrame(fill);
  el.clLive = live;
  return el;
}

// ---------- the page ----------

/** A thin bar and its number: an egg towards hatching, a creature towards fully grown. */
function growLine(g, word) {
  const egg = isEgg(g), share = egg ? hatchShare(g) : growShare(g), grown = !egg && isGrown(g);
  const row = h(`<span class="cr-grow cl-grow${grown ? " done" : ""}"><span class="small muted"></span><span class="cr-bar"><i></i></span><span class="small cr-pct"></span></span>`);
  row.querySelector(".muted").textContent = !word ? "" : egg ? t("Hatching") : t("Growth");
  row.querySelector(".cr-bar i").style.width = `${Math.round(share * 100)}%`;
  row.querySelector(".cr-pct").textContent = grown ? t("Fully grown") : `${Math.min(99, Math.floor(share * 100))}%`;
  row.setAttribute("aria-label", `${egg ? t("Hatching") : t("Growth")}: ${row.querySelector(".cr-pct").textContent}`);
  return row;
}

/** One creature's card: its window, its name and element; the one at home also where it is and how it is growing. */
function card(live, game, g, home, { title, named, stage: stageName, open }) {
  const egg = isEgg(g);
  const el = h(`<button type="button" class="cl-card${home ? " cl-home" : ""}"><span class="cl-win tint-${g.type}"></span><span class="cl-text"><strong></strong><span class="cl-sub"></span></span></button>`);
  el.querySelector(".cl-win").append(live.add(scene(g, home ? ZOOM_HOME : ZOOM_CARD)));
  const name = el.querySelector("strong");
  name.textContent = title(g);
  if (named(g)) name.setAttribute("translate", "no"); // (a name, not a word of the interface: left as it is)
  const sub = el.querySelector(".cl-sub");
  sub.append(elementBadge(g.type));
  if (home) {
    if (!egg) sub.append(Object.assign(h(`<span class="cr-tag"></span>`), { textContent: stageName(g) }));
    const where = h(`<span class="cl-where">${lineIcon("home", 16)}<span></span></span>`);
    where.querySelector("span").textContent = t("In the habitat");
    el.querySelector(".cl-text").append(where, growLine(g, true));
    el.setAttribute("aria-label", `${title(g)}, ${t("In the habitat")}`);
  } else if (egg) el.querySelector(".cl-text").append(growLine(g, false));
  if (isHungry(g)) el.querySelector(".cl-win").append(h(hungrySignHtml(g))); // (prototype "hunger": what it wants)
  el.onclick = () => open(g);
  return el;
}

/**
 * The list of creatures, alive: a block for the page. `title(g)` is a creature's name and `stage(g)` its stage's, as
 * the page gives them (names live in one place); `named(g)`: its title is a name, which is never translated (left
 * out: when its owner gave it one); `open(g)` opens its entry (what a tap did before).
 */
export function livelyList(game, { title, named = (g) => !!g.name, stage: stageName, open }) {
  const block = h(`<div class="gs-block"><div class="gs-label">Your creatures</div><div class="cl-grid"></div></div>`);
  const live = stage(block);
  const grid = block.querySelector(".cl-grid");
  for (const i of order(game)) grid.append(card(live, game, game.roster[i], i === game.active, { title, named, stage: stageName, open }));
  block.clLive = live; // (for a look from outside: how many windows there are, how many are being drawn)
  return block;
}

export { scene, stage };
