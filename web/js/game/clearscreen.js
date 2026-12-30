// The clear screen (Chris, 2026-12-30: "it should have an actual clear screen", "and also a real reward, like a cosmetic"): what the end card
// shows once the Word Collector is beaten. It lies on the end's own slab (livebattle-ui.js endSlab, stone.css .st-clear): the win's
// name, the team that won in a burst of light, the freed letters unveiled on them (halo.js) with a button that puts them on at
// once, the run in four numbers, what was found, how many kinds of creature have done it, and the pay.
// The letters are already in the save by then (adventure-ui.js, at his last blow), so closing the app here loses nothing.

import { h } from "../app.js";
import { t } from "../i18n.js";
import { sfx } from "./game.js";
import { studyLanguage } from "../languages.js";
import { FRAME, animAt, composeCreature, drawLiving, flareGlass, loadImage } from "./render.js";
import { describe } from "./genome.js";
import { BEASTS } from "./beasts.js";
import { haloOf, wearHalo, winners } from "./halo.js";
import { asSkin, skinName } from "./halo-ui.js";

/** "1 coin", "4 coins". */
export const coinsSay = (n) => (n === 1 ? t("1 coin") : t("{0} coins", n));
/** The time played, from minutes: "24 min", "1 h 05 min". */
export const timeSay = (minutes) => { const m = Math.max(1, Math.round(Number(minutes) || 0)); return m < 60 ? t("{0} min", m) : t("{0} h {1} min", Math.floor(m / 60), String(m % 60).padStart(2, "0")); };
const SHOW_AT = 900, AFTER = 350, SHOWN = 8; // ms until the light comes, and the letters after it; the most finds shown, the rest as a number
// The light behind the team, a step darker right round each body, and a dark line between them: three black creatures side by side would melt
// into one otherwise. Whole pixels, the light's own colours.
const DIM = { "143,248,226": [48, 225, 185], "48,225,185": [14, 175, 155], "14,175,155": [11, 138, 143], "11,138,143": [11, 94, 101], "11,94,101": [46, 34, 47] }, GAP = "#2e222f", ROUND = 7;
const blank = (w, h) => { const c = document.createElement("canvas"); c.width = w; c.height = h; return c; };
function dimmed(img) {
  const c = blank(img.width, img.height), q = c.getContext("2d"); q.drawImage(img, 0, 0);
  const d = q.getImageData(0, 0, c.width, c.height), p = d.data;
  for (let i = 0; i < p.length; i += 4) { const to = p[i + 3] && DIM[`${p[i]},${p[i + 1]},${p[i + 2]}`]; if (to) [p[i], p[i + 1], p[i + 2]] = to; }
  q.putImageData(d, 0, 0); return c;
}
const grownBy = new WeakMap();
/** A frame's shape in the gap's colour, `r` px larger all round (made once a frame). */
function grown(frame, r) {
  let m = grownBy.get(frame); if (!m) grownBy.set(frame, m = {});
  if (!m[r]) {
    const c = m[r] = blank(frame.width + 2 * r, frame.height + 2 * r), q = c.getContext("2d");
    for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) if (x * x + y * y <= r * r + 1) q.drawImage(frame, x + r, y + r);
    q.globalCompositeOperation = "source-in"; q.fillStyle = GAP; q.fillRect(0, 0, c.width, c.height);
  }
  return m[r];
}
const still = () => typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;

/**
 * Fill the end card `card` with it. `game`: the save; `team`: the creatures that won, the one that was out first; `facts`: {stages, minutes, foes, cards}; `finds`: elements, one a kind; `news`: lines to say
 * (a card back, a skin); `pay`: {xp, coins}; `changed()`: after they are put on or taken off (saves the game).
 */
export function clearScreen(card, { game, team, facts, finds = [], news = [], pay = {}, changed = () => {} }) {
  card.classList.add("st-clear");
  card.querySelector("h2").textContent = t("You beat the Word Collector!");
  const lines = card.querySelector(".lb-end-lines");
  const page = h(`<div class="cl"><canvas class="cl-team" height="92" role="img"></canvas>
    <div class="cl-prize"><b dir="auto"></b><button type="button" class="cl-wear"></button></div>
    <dl class="cl-facts"></dl><div class="cl-finds"></div><p class="cl-won" dir="auto"></p><p class="cl-pay" dir="auto"></p></div>`);
  // the prize, by name and on the creatures
  const named = team.find((c) => c.name), prize = page.querySelector(".cl-prize b"), wear = page.querySelector(".cl-wear"), lang = studyLanguage();
  prize.textContent = asSkin() ? t("New skin: {0}", skinName()) : team.length === 1 ? (named ? t("Freed letters for {0}", named.name) : t("Freed letters for your creature")) : t("Freed letters for your team");
  const on = () => team.every((c) => haloOf(c));
  const say = () => { const worn = on(); wear.textContent = asSkin() ? (worn ? t("Take it off") : t("Put it on")) : worn ? t("Take them off") : t("Put them on"); wear.classList.toggle("on", worn); };
  wear.onclick = () => { const put = !on(); for (const c of team) wearHalo(c, put ? lang : ""); sfx(put ? "lucky" : "tick"); changed(); say(); };
  say();
  // the run
  for (const [name, value] of [[t("Stages"), facts.stages], [t("Time"), timeSay(facts.minutes)], [t("Foes"), facts.foes], [t("Flashcards"), facts.cards]]) {
    const cell = h(`<div><dt></dt><dd translate="no"></dd></div>`);
    cell.firstChild.textContent = name; cell.lastChild.textContent = String(value);
    page.querySelector(".cl-facts").append(cell);
  }
  const box = page.querySelector(".cl-finds");
  box.append(...finds.slice(0, finds.length > SHOWN ? SHOWN - 1 : SHOWN));
  if (finds.length > SHOWN) { const more = h(`<span class="cl-more"></span>`); more.textContent = `+${finds.length - SHOWN + 1}`; box.append(more); }
  box.hidden = !finds.length;
  const w = winners(game, BEASTS.length);
  page.querySelector(".cl-won").textContent = w.won === 1 ? t("1 of {0} kinds of creature has beaten him", w.of) : t("{0} of {1} kinds of creature have beaten him", w.won, w.of);
  page.querySelector(".cl-pay").textContent = [`+${pay.xp || 0} XP`, ...(pay.coins ? [coinsSay(pay.coins)] : [])].join(" · ");
  for (const line of news.filter(Boolean)) { const p = h(`<p class="cl-news" dir="auto"></p>`); p.textContent = line; page.append(p); }
  lines.replaceChildren(page);
  scene(page.querySelector(".cl-team"), team, lang);
}

/** The team in the light: the one that was out large in the middle, the others beside it; after a moment the light, and in it the letters, which
 * go round for good. */
function scene(canvas, team, lang) {
  const n = Math.min(3, team.length), W = n > 1 ? 160 : 132, H = 92, g = canvas.getContext("2d"), frames = new Map(), at = performance.now(), calm = still();
  canvas.width = W; canvas.height = H; canvas.style.aspectRatio = `${W} / ${H}`; canvas.style.setProperty("--cl-w", `${W * 2}px`); // (two screen pixels to one of its own, where there is room)
  canvas.setAttribute("aria-label", asSkin() ? t("Your creature in its new skin") : t("Your creature, with freed letters circling it"));
  const places = [[W / 2, H - 6, 1], [31, H - 12, 1], [W - 31, H - 12, -1]].slice(0, n), looks = team.slice(0, 3).map((c) => ({ ...describe({ ...c, cw: 1, halo: haloOf(c) || lang }) }));
  const plain = asSkin() ? team.slice(0, 3).map((c) => describe({ ...c, halo: "" })) : looks; // (as it was: until the light comes, when the skin takes its place)
  let light = null, dim = null, rang = false;
  const near = blank(W, H), ng = near.getContext("2d");
  loadImage("adventure/fx/win_light.png").then((i) => { dim = dimmed(i); light = i; }).catch(() => {});
  const pic = (i, look, pose) => { const k = `${i}|${pose.anim}|${pose.frame}|${pose.eyes}`; if (!frames.has(k)) { frames.set(k, null); composeCreature(look, { mouth: "smile", ...pose }).then((c) => frames.set(k, c), () => {}); } return frames.get(k) || [...frames].find(([q, v]) => v && q.startsWith(`${i}|`))?.[1] || null; };
  const paint = () => {
    if (!canvas.isConnected) return;
    const now = performance.now(), t0 = now - at;
    g.imageSmoothingEnabled = false; g.clearRect(0, 0, W, H);
    const out = calm || t0 >= SHOW_AT; let around = null;
    if (out && !rang) { rang = true; sfx("lucky"); for (const l of looks) flareGlass(l, now + (calm ? 0 : AFTER)); }
    if (light && out) { g.globalAlpha = calm ? 0.8 : Math.min(1, (t0 - SHOW_AT) / 260) * (Math.floor(now / 480) % 2 ? 0.95 : 0.8); const lx = Math.round(W / 2 - light.width / 2), ly = Math.round(H - 44 - light.height / 2), strong = g.globalAlpha; g.drawImage(light, lx, ly); g.globalAlpha = 1; around = { lx, ly, strong }; }
    const team3 = [];
    for (const i of [2, 1, 0]) {
      if (i >= n) continue;
      const [x, y, way] = places[i], shown = calm || t0 > SHOW_AT + AFTER, look = shown ? looks[i] : plain[i], hop = calm || t0 < SHOW_AT || t0 > SHOW_AT + 900 ? 0 : Math.round(Math.abs(Math.sin(((t0 - SHOW_AT) / 450) * Math.PI)) * 7), frame = pic(shown || plain === looks ? i : `plain${i}`, look, calm ? { anim: "idle", frame: 0, eyes: "open" } : animAt(look, "idle", now, i + 1));
      if (!frame) continue;
      team3.push({ x, y: y - hop, way, frame, look: shown ? look : { ...look, halo: null } });
    }
    const put = (q, c, one) => { q.save(); q.translate(one.x, one.y); if (one.way < 0) q.scale(-1, 1); c(q); q.restore(); };
    const shape = (q, one, r) => put(q, () => q.drawImage(grown(one.frame, r), -one.frame.width / 2 - r, -FRAME - r), one);
    if (around) { // (where the shapes are, the light a step darker)
      ng.globalCompositeOperation = "source-over"; ng.clearRect(0, 0, W, H); for (const one of team3) shape(ng, one, ROUND);
      ng.globalCompositeOperation = "source-in"; ng.drawImage(dim, around.lx, around.ly);
      g.globalAlpha = around.strong; g.drawImage(near, 0, 0); g.globalAlpha = 1;
    }
    for (const one of team3) { shape(g, one, 2); put(g, () => drawLiving(g, one.frame, one.look, now), one); }
    if (!calm) requestAnimationFrame(paint); else if ([...frames.values()].some((f) => !f) || !light) setTimeout(paint, 120);
  };
  paint();
}
