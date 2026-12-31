// The game's menus as scenes (prototype "game_menus", the owner's picks of 2026-12-19: Raid A "The boss looms",
// Cookbook A "Kitchen table" in a bakery, Game words B "Your creature is ready"). Only how the three menus look: what
// they do (joining and starting a raid, cooking, picking the words) stays in raid-ui.js, farm-ui.js and battle-ui.js,
// which hand their own functions in. Nothing here pays, prices or sends anything.
import { h } from "../app.js";
import { t } from "../i18n.js";
import { openModal } from "../components/modal.js";
import { loadImage } from "./render.js";
import { bossPicture } from "./raidpic.js";
import { landPicture, newLand } from "./landlook.js";
import { drawPiece, pieceOf, quietFiles, rockOf } from "./newprops.js";
import { drawCorners, generateMap, PROPS, SHEETS, DECALS, TILE } from "./battlemap.js";
import { fmt } from "./screenparts.js";

const ART = new URL("../../game-art/", import.meta.url).href;
const still = () => { try { return matchMedia("(prefers-reduced-motion: reduce)").matches; } catch { return false; } };

// ---------- small shared parts ----------

/** Make a label smaller until it fits its box (from `max` if given, never under `min`): the panel keeps its size. */
export function shrinkLine(el, min = 8, max = 0) {
  el.style.fontSize = max ? `${max}px` : "";
  if (!el.clientWidth) return;
  const css = getComputedStyle(el), text = document.createRange();
  text.selectNodeContents(el);
  const room = el.clientWidth - parseFloat(css.paddingLeft) - parseFloat(css.paddingRight);
  const scale = el.getBoundingClientRect().width / el.offsetWidth || 1; // the popup may still be growing open
  const wide = () => text.getBoundingClientRect().width / scale;
  for (let size = parseFloat(css.fontSize); size > min && wide() > room + 0.5;) el.style.fontSize = `${size = Math.max(min, size - 0.5)}px`;
}

/** Where a name with no spaces goes on to a second line: after the "_" or "." nearest its middle, or at its middle. */
export function halves(name) {
  const mid = Math.ceil(name.length / 2);
  let at = mid, off = Infinity;
  for (let i = 2; i < name.length - 1; i++) if (/[_.]/.test(name[i - 1]) && Math.abs(i - mid) < off) { at = i; off = Math.abs(i - mid); }
  if (off > name.length / 4) at = mid;
  return [name.slice(0, at), name.slice(at)];
}

/** A player's name, always whole (the owner's rule: smaller, never cut): smaller on one line while it can still be
 * read, then on two lines. Its plate is the same height either way. Text only, never HTML. */
export function fitName(el, name) {
  el.classList.remove("two");
  el.textContent = name;
  shrinkLine(el, 10);
  if (!el.clientWidth || el.scrollWidth <= el.clientWidth) return;
  const [a, b] = halves(name);
  el.classList.add("two");
  el.replaceChildren(a, document.createElement("br"), b);
  shrinkLine(el, 5, 10); // (two lines of 10px fill the plate)
}

/** Do `fit` now and once the game's font has arrived (it is wider than the stand-in). */
function fitted(el, fit) {
  requestAnimationFrame(() => { if (el.isConnected) fit(); });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { if (el.isConnected) fit(); });
}

/**
 * Several versions of one thing in the same place, one showing: the place is as tall as the tallest, so picking
 * another never moves what is under it. `set(i)` shows version i.
 */
export function stack(nodes, cls = "") {
  const el = h(`<div class="gm-stack ${cls}"></div>`);
  el.append(...nodes);
  return { el, set(i) { nodes.forEach((n, k) => { n.classList.toggle("on", k === i); n.setAttribute("aria-hidden", String(k !== i)); }); } };
}
const textNode = (tag, text) => { const n = document.createElement(tag); n.textContent = text; return n; };

/** The menu's title, moved out of the popup's head and into its scene. */
function titleInto(m, scene) {
  const title = m.el.querySelector(".modal-head h2");
  if (title) { scene.append(title); fitted(title, () => shrinkLine(title, 14)); }
  return title;
}

// ---------- the arena behind a scene ----------

const maps = new Map();
/** The part of a battle arena (the game's own ground, `seed` and `theme` as a battle's) whose top left is tile (x, y),
 * drawn once into `canvas` (its width and height in art pixels). Until its pictures are here the scene keeps its plain
 * colour. */
export async function paintArena(canvas, { seed = 5, theme = "desert", x = 0, y = 0 } = {}) {
  const key = `${theme}:${seed}`;
  if (!maps.has(key)) maps.set(key, generateMap(seed, { theme }));
  const map = maps.get(key);
  const cols = Math.ceil(canvas.width / TILE) + 1, rows = Math.ceil(canvas.height / TILE) + 1;
  const cells = [];
  for (let cy = y; cy <= y + rows; cy++) for (let cx = x; cx <= x + cols; cx++) cells.push([cx, cy, drawCorners(map, cx, cy)]);
  const near = (p, far) => p.x >= x - far && p.x <= x + cols + far && p.y >= y - 1 && p.y <= y + rows + far;
  const decals = (map.decals || []).filter((d) => DECALS[d.id] && near({ x: d.x / TILE, y: d.y / TILE }, 3)); // (a decal's place is in pixels)
  const props = (map.props || []).filter((p) => PROPS[p.id] && near(p, 5)).sort((a, b) => a.y - b.y);
  const propArt = (p) => (p.alt && PROPS[p.id].alt ? PROPS[p.id].alt : PROPS[p.id].art);
  const files = new Set();
  for (const [, , layers] of cells) for (const l of layers) { const s = SHEETS[l.terrain]; if (s) files.add(l.mask === 15 ? s.fill : s.edges); }
  for (const d of decals) files.add(DECALS[d.id].art);
  for (const p of props) for (const f of quietFiles(p.id).length ? quietFiles(p.id) : [propArt(p)]) files.add(f); // (prototype new_ground: only the new picture)
  const art = new Map(await Promise.all([...files].map(async (f) => [f, await loadImage(f)])));
  const g = canvas.getContext("2d");
  if (!g) return;
  g.imageSmoothingEnabled = false;
  g.translate(-x * TILE, -y * TILE);
  const laid = newLand() && await landPicture(g, map, x * TILE, y * TILE, canvas.width, canvas.height, loadImage); // (prototype new_ground)
  if (!laid)
  for (const [cx, cy, layers] of cells) for (const l of layers) {
    const s = SHEETS[l.terrain], whole = l.mask === 15;
    const img = s && art.get(whole ? s.fill : s.edges);
    if (!img) continue;
    const sx = whole ? (l.fill % Math.max(1, Math.round(img.width / TILE))) * TILE : (l.mask % 4) * TILE;
    const sy = whole ? 0 : Math.floor(l.mask / 4) * TILE;
    g.drawImage(img, sx, sy, TILE, TILE, cx * TILE - TILE / 2, cy * TILE - TILE / 2, TILE, TILE);
  }
  if (!laid) for (const d of decals) {
    const img = art.get(DECALS[d.id].art), [w, hgt] = DECALS[d.id].size;
    if (!img) continue;
    g.save();
    g.translate(d.flip ? d.x + w : d.x, d.y);
    if (d.flip) g.scale(-1, 1);
    g.drawImage(img, (d.v || 0) * w, 0, w, hgt, 0, 0, w, hgt);
    g.restore();
  }
  for (const p of props) {
    const piece = pieceOf(p.id, false, { x: p.x, y: p.y, flip: p.flip, alt: p.alt, theme: map.theme }) || rockOf(p.id, false, p), pic = piece && art.get(piece.file);
    if (pic) { drawPiece(g, pic, piece, (p.x + p.w / 2) * TILE, (p.y + 1) * TILE, { flip: p.flip }); continue; }
    const info = PROPS[p.id], img = art.get(propArt(p));
    if (!img) continue;
    const fw = img.width / ((info.frames || 1) * (info.variants || 1));
    g.save();
    g.translate(Math.round((p.x + p.w / 2) * TILE), (p.y + 1) * TILE);
    if (p.flip) g.scale(-1, 1);
    g.drawImage(img, 0, 0, fw, img.height, -Math.round(fw / 2), -img.height, fw, img.height);
    g.restore();
  }
  canvas.classList.add("on");
}
/** A scene's arena: a canvas of `w` x `h` art pixels, shown at twice their size. */
function arena(w, hgt, at) {
  const c = h(`<canvas class="gm-arena" width="${w}" height="${hgt}" aria-hidden="true"></canvas>`);
  paintArena(c, at).catch(() => {}); // (no pictures: the plain colour stays)
  return c;
}

// ---------- the raid's gathering: the boss looms ----------

const clock = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;

/** What the raid's main button says and whether it can be pressed: only the one who opened it starts it, with at least
 * `min` players. */
export function startWords({ host, players, min }) {
  if (players < min) {
    const more = min - players;
    return { text: more === 1 ? t("Needs 1 more player") : t("Needs {0} more players", more), ready: false };
  }
  return host ? { text: t("Start with {0} players", players), ready: true } : { text: t("Waiting for the start"), ready: false };
}

/**
 * The gathering of a raid as a scene: the boss tall over the players' creatures, the time left, Leave and
 * Start. `read()` gives { raid, problem }; `bossOf(id)` its { name, version } (no move: the owner, 2026-12-19); `creature(member)` a
 * portrait element, or null (a shadow) while or when it isn't known; `left()` runs when the learner closes it, `start()`
 * when they press Start. → { redraw, close } as screenparts' details gives.
 */
export function raidGathering({ read, bossOf, creature, left, start, gatherS, max, min }) {
  let done = false, parts = null, tick = 0, seen = null, seenAt = 0;
  const m = openModal({ title: t("Raid"), cls: "gs-game gm-back gm-raid", onClose: () => { clearInterval(tick); if (!done) { done = true; left(); } } });
  const say = (text) => {
    parts = null;
    const head = m.el.querySelector(".modal-head");
    const title = m.el.querySelector("h2");
    if (head && title && !head.contains(title)) head.prepend(title);
    const box = h(`<div class="gm-say"><p></p><div class="gm-buttons"><button type="button" class="gm-main"></button></div></div>`);
    box.querySelector("p").textContent = text;
    const b = box.querySelector("button");
    b.textContent = t("Close");
    b.onclick = () => m.close();
    m.body.replaceChildren(box);
  };
  const build = (raid) => {
    const boss = bossOf(raid.boss);
    const scene = h(`<div class="gm-scene gm-raid-scene"><span class="gm-shade"></span><span class="gm-boss-shadow"></span><span class="gm-boss${still() ? " still" : ""}" role="img"></span><ul class="gm-players"></ul></div>`);
    scene.prepend(arena(256, 256, { x: 4, y: 4 }));
    const pic = scene.querySelector(".gm-boss");
    bossPicture(pic, raid.boss, boss.version); // (the version you will fight, never the normal boss)
    pic.setAttribute("aria-label", boss.name);
    const slots = Array.from({ length: max }, () => h(`<li><span class="gm-who"></span><span class="gm-name" dir="auto"></span></li>`));
    scene.querySelector(".gm-players").append(...slots);
    const time = h(`<div class="gm-clock" role="timer"><img src="${ART}icon/clock.png" alt="" width="32" height="32"><span class="gm-bar"><i></i></span><b></b></div>`);
    const buttons = h(`<div class="gm-buttons"><button type="button" class="gm-quiet"></button><button type="button" class="gm-main"></button></div>`);
    const [leave, go] = buttons.children;
    leave.textContent = t("Leave");
    leave.onclick = () => m.close();
    go.onclick = () => start();
    const title = titleInto(m, scene);
    title.textContent = boss.name;
    m.body.replaceChildren(scene, time, buttons);
    parts = { slots, time, go, shown: slots.map(() => undefined) };
    if (!tick) tick = setInterval(paintTime, 1000); // (the clock runs between two looks at the server)
  };
  const paintTime = () => {
    if (!parts || !seen) return;
    if (!m.el.isConnected) { clearInterval(tick); return; }
    const secs = Math.min(gatherS, Math.max(0, Math.round(gatherS - seen.age - (performance.now() - seenAt) / 1000)));
    parts.time.querySelector("b").textContent = clock(secs);
    parts.time.querySelector("i").style.inlineSize = `${(secs / gatherS) * 100}%`;
    parts.time.setAttribute("aria-label", t("{0} s left to gather", secs));
  };
  const paintPlayers = (members) => parts.slots.forEach((li, i) => {
    const who = members[i] || null;
    const pic = who ? creature(who) : null;
    const key = who ? `${who.id || who.username}|${pic ? 1 : 0}` : "";
    if (parts.shown[i] === key) return; // (a creature already standing isn't drawn again: no flicker)
    parts.shown[i] = key;
    li.classList.toggle("free", !who);
    li.querySelector(".gm-who").replaceChildren(pic || h(`<img class="gm-hidden" src="${ART}hall/champion_hidden.png" alt="" width="48" height="48">`));
    const name = li.querySelector(".gm-name");
    name.textContent = !who ? t("Empty") : who.me ? t("You") : who.username;
    if (who && !who.me) name.setAttribute("translate", "no"); else name.removeAttribute("translate");
    fitted(name, who && !who.me ? () => fitName(name, who.username) : () => shrinkLine(name));
  });
  const redraw = () => {
    const { raid, problem } = read();
    if (done) return;
    if (problem) { say(problem); return; }
    if (!raid) { say(t("Loading…")); return; }
    if (!parts) build(raid);
    if (seen !== raid) { seen = raid; seenAt = performance.now(); }
    paintPlayers(raid.members);
    paintTime();
    const go = startWords({ host: raid.host, players: raid.members.length, min });
    if (parts.go.textContent !== go.text) { parts.go.textContent = go.text; fitted(parts.go, () => shrinkLine(parts.go, 12)); }
    parts.go.disabled = !go.ready;
  };
  redraw();
  return { redraw, close() { if (done) return; done = true; clearInterval(tick); m.close(); } };
}

// ---------- the Cookbook: the bakery's table ----------

/**
 * The Cookbook as a scene: the dish picked lies on the bakery's table, under it what it does, what goes in it and one
 * button; every dish in a grid below. `dishes()` gives for each { name, text, big, icon (its two pictures, 80 and 48 px),
 * needs: [{ name, icon(px), have, n }], ok, why }; `cook(i, done)` cooks dish i and calls `done` when something changed. Drawn into
 * `box`, as a popup or inside the market.
 */
export function cookbookScene(box, { dishes, cook }) {
  let at = -1;
  box.innerHTML = `<div class="gm-scene gm-bakery"><span class="gm-dish"></span></div><div class="gm-about"></div><div class="gm-buttons"><button type="button" class="gm-main"></button></div><div class="gm-dishes"></div>`;
  box.querySelector(".gm-bakery").style.backgroundImage = `url("${ART}farm/bakery.png")`;
  const go = box.querySelector(".gm-main"), grid = box.querySelector(".gm-dishes"), dish = box.querySelector(".gm-dish");
  let list = [], stacks = [];
  const pick = (i) => {
    at = i;
    const d = list[i];
    for (const s of stacks) s.set(i);
    dish.innerHTML = d.big;
    [...grid.children].forEach((b, k) => { b.classList.toggle("on", k === i); b.setAttribute("aria-pressed", String(k === i)); });
    go.disabled = !d.ok;
  };
  const build = () => {
    list = dishes();
    const focus = [...grid.children].indexOf(document.activeElement);
    const name = stack(list.map((d) => textNode("strong", d.name)), "gm-dish-name");
    const text = stack(list.map((d) => textNode("p", d.text)), "gm-dish-text");
    const needs = stack(list.map((d) => {
      const row = h(`<ul class="gm-needs"></ul>`);
      for (const n of d.needs) {
        const li = h(`<li class="${n.have < n.n ? "short" : ""}">${n.icon(48)}<b><bdi dir="ltr">${fmt(Math.min(n.have, 999))}/${fmt(n.n)}</bdi></b><span></span></li>`);
        li.lastElementChild.textContent = n.name;
        row.append(li);
      }
      return row;
    }), "gm-need-rows");
    const word = stack(list.map((d) => textNode("span", d.ok ? t("Cook") : d.why)), "gm-cook-word");
    stacks = [name, text, needs, word];
    box.querySelector(".gm-about").replaceChildren(name.el, text.el, needs.el);
    go.replaceChildren(word.el);
    grid.replaceChildren(...list.map((d, i) => {
      const b = h(`<button type="button" class="gm-pick${d.ok ? "" : " no"}">${d.icon}</button>`);
      b.setAttribute("aria-label", d.name);
      b.title = d.name;
      b.onclick = () => pick(i);
      return b;
    }));
    pick(at >= 0 ? at : Math.max(0, list.findIndex((d) => d.ok)));
    if (focus >= 0) grid.children[focus].focus({ preventScroll: true });
  };
  go.onclick = () => cook(at, () => build());
  build();
  return box;
}

// ---------- Game words: your creature is ready ----------

/** The Game words scene: the creature out (`pic`, a portrait, or null: a shadow) on its ground in the arena, beside it
 * how many words the games will ask and what they give. → { el, set(count, strength) }; `m` is the popup. */
export function wordsScene(m, pic) {
  const el = h(`<div class="gm-scene gm-words-scene"><span class="gm-shade"></span><img class="gm-pad" src="${ART}battle/pad_player.png" alt="" width="192" height="48"><span class="gm-ready"></span><div class="gm-count" aria-live="polite"><b></b><span></span><em></em></div></div>`);
  el.prepend(arena(256, 128, { x: 26, y: 12 }));
  el.querySelector(".gm-ready").append(pic || h(`<img class="gm-hidden" src="${ART}hall/champion_hidden.png" alt="" width="96" height="96">`));
  titleInto(m, el);
  const [n, unit, strength] = el.querySelector(".gm-count").children;
  return { el, set(count, power) {
    n.textContent = fmt(count);
    unit.textContent = count === 1 ? t("word") : t("words");
    strength.textContent = "";
    strength.hidden = power == null;
    if (power == null) return;
    const [before, after = ""] = t("Strength {0}", "|").split("|");
    const times = h(`<bdi dir="ltr"></bdi>`);
    times.textContent = power;
    strength.append(before, times, after);
  } };
}

/** One choice of Game words: a round tick, its name (and a line under it), how many words it holds. */
export function wordsRow({ name, sub = "", own = false, count, on, opens = false, pick }) {
  const b = h(`<button type="button" class="gm-row${on ? " on" : ""}" aria-pressed="${on}"><span class="gm-tick" aria-hidden="true"></span><span class="gm-row-text"><strong></strong><span></span></span><b></b>${opens ? `<span class="gm-more" aria-hidden="true"></span>` : ""}</button>`);
  b.querySelector("strong").textContent = name;
  const line = b.querySelector(".gm-row-text > span");
  line.textContent = sub;
  line.hidden = !sub;
  if (own) line.setAttribute("translate", "no"); // (the learner's own folder names)
  b.querySelector(":scope > b").textContent = fmt(count);
  b.onclick = pick;
  return b;
}
