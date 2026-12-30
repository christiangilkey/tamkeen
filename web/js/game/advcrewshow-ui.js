// What the Muffles walking with you do, made plain (Chris, 2026-12-30: "It's not clear to me what having the muffle following
// you even does"). Till then a Muffle's hit left no mark at all on the screen: no number, no sound. No rule is in here:
//   freed     a small panel in the game window: its picture, its name, one plain line; the fight holds still for it
//   each act  its hit on the foe with a teal number and its own little face; a dazzled foe's "Miss!"; "Finish it!" where it stops
//   always    beside Jump a face for each, its frame filling till it acts again; a tap says who it is and what it does
import { h } from "../app.js";
import { t } from "../i18n.js";
import { KINDS } from "./advcrew.js";
import { bossLine, joinLine, nameOf } from "./advcrew-ui.js";
import { stripFile } from "./mufflewalk.js";
import { feature } from "../prototype.js";

export const STAY = 5000; // ms the panel stays when nobody taps it
export const TEAL = "#30e1b9", HEAD = { x: 12, y: 1, w: 18, h: 21 }; // (its head in the first frame of its strip)
const fileOf = (who) => stripFile(KINDS[who].art, feature("muffles_new"));
const CSS = `
.live-wrap .cw-faces { position: absolute; left: var(--crew-x); top: var(--crew-y); width: var(--crew-w); height: var(--crew-h); display: flex; gap: calc(2 * var(--st)); z-index: 2; }
.live-wrap .cw-faces[hidden], .live-wrap:not([data-stone="fight"]) .cw-faces { display: none; }
.live-wrap .cw-face { flex: 1; min-width: 0; min-height: 0; margin: 0; padding: var(--st); border: 0; border-radius: 0; background: conic-gradient(${TEAL} calc(var(--k, 0) * 1turn), #7f708a 0); }
.live-wrap .cw-face canvas { display: block; width: 100%; height: 100%; background: #2e222f; image-rendering: pixelated; }
.live-wrap .cw-face.sits { background: #625565; }
.live-wrap .cw-face.sits canvas { opacity: .5; }
.live-wrap .cw-moment { position: absolute; z-index: 8; inset-inline: var(--s-12); bottom: var(--s-12); display: grid; grid-template-columns: auto 1fr; align-items: center; gap: var(--s-4) var(--s-12); padding: var(--s-12); margin: 0; border: 3px solid ${TEAL}; border-radius: 0; background: #2e222f; color: #ffffff; text-align: start; font: inherit; line-height: 1.2; white-space: normal; height: auto; }
.live-wrap .cw-moment canvas { grid-row: 1 / 3; width: 80px; height: 80px; image-rendering: pixelated; }
.live-wrap .cw-moment b { align-self: end; font-size: var(--fs-20); color: ${TEAL}; }
.live-wrap .cw-moment span { align-self: start; font-size: var(--fs-14); line-height: 1.35; text-wrap: pretty; }`;

/** Its head beside a number in the world, one dot a pixel. */
export function faceBy(ctx, img, x, y) { if (img && img.width) ctx.drawImage(img, HEAD.x, HEAD.y + 5, HEAD.w, 15, Math.round(x), Math.round(y), HEAD.w, 15); }

/** The effects over the world; true when the event was one of theirs. `o`: livebattle-ui's own numbers, play, sfx, float. */
export function crewFx(ev, x, y, { numbers, play, sfx, float, face }) {
  if (ev.kind === "crew-hit") {
    numbers.push({ text: `-${ev.dmg}`, x: x + 10, y: y - 58, t: 0, color: TEAL, face: face(fileOf(ev.who)) });
    play("impact", ev.who === "till" ? "plain" : "stone", x, y - 22);
    for (const d of [-14, 0, 14]) play("dust", null, x + d, y + 2);
    sfx(ev.who === "till" ? "knock" : "common");
  } else if (ev.kind === "crew-bread") { play("heal", null, x, y); numbers.push({ text: `+${ev.amount}`, x: x + 10, y: y - 46, t: 0, color: "#91db69", face: face(fileOf(ev.who)) }); sfx("common"); }
  else if (ev.kind === "crew-stops") { float(t("Finish it!"), x, y - 52, "cw-say"); }
  else if (ev.kind === "dazzled" && ev.crew) { play("impact", "spark", x, y - 30); sfx("lucky"); }
  else if (ev.kind === "dazzle-miss") { play("miss", null, x, y - 8); float(t("Miss!"), x, y - 54, "cw-say"); }
  else return false;
  return true;
}

/** Their lines for the pause page: [[name, what it does]]. */
export const crewLines = (list) => (list || []).flatMap((c) => [joinLine(c.kind), bossLine(c.kind)].filter(Boolean));

/** On one run. `say(text, ms)`: the place for lines; `hold()`: holds the fight, or null while it can't be held. */
export function crewShow({ wrap, say, hold }) {
  document.head.querySelector("#cw-css") || document.head.append(h(`<style id="cw-css">${CSS} .lb-float.cw-say { color: ${TEAL}; }</style>`));
  const row = h(`<div class="cw-faces" hidden></div>`), pics = new Map();
  let key = "", next = null, open = null;
  const picture = (canvas, who, part) => {
    const draw = (img) => { canvas.width = part.w; canvas.height = part.h; canvas.getContext("2d").drawImage(img, part.x, part.y, part.w, part.h, 0, 0, part.w, part.h); };
    let img = pics.get(who);
    if (!img) { img = new Image(); img.src = `game-art/${fileOf(who)}`; pics.set(who, img); }
    if (img.complete && img.width) draw(img); else img.addEventListener("load", () => draw(img), { once: true });
  };
  function moment(who) {
    const go = hold(); if (!go) return false;
    const box = h(`<button type="button" class="cw-moment" aria-live="polite"><canvas aria-hidden="true"></canvas><b translate="no"></b><span></span></button>`);
    picture(box.querySelector("canvas"), who, { x: 0, y: 0, w: 40, h: 40 });
    box.querySelector("b").textContent = nameOf(who); box.querySelector("span").textContent = joinLine(who); if (bossLine(who)) { box.querySelector("span").append(h(`<br>`), bossLine(who)); }
    const shut = () => { if (open !== shut) return; open = null; clearTimeout(timer); box.remove(); go(); };
    const timer = setTimeout(shut, STAY);
    open = shut; box.onclick = shut;
    (wrap.querySelector(".lb-arena") || wrap).append(box); box.focus({ preventScroll: true });
    return true;
  }
  return {
    joined(who) { next = who; },
    stop() { if (open) open(); next = null; row.remove(); },
    /** Each picture of the run. `list`: advcrew.js view().list; `quiet`: a card is still up. */
    tick(list, quiet = false) {
      if (next && !open && !quiet && moment(next)) next = null;
      const who = (list || []).map((c) => c.kind).join();
      if (who !== key) {
        key = who; row.replaceChildren(); wrap.dataset.crew = String((list || []).length); row.hidden = !who;
        for (const c of list || []) {
          const b = h(`<button type="button" class="cw-face"><canvas aria-hidden="true"></canvas></button>`);
          b.setAttribute("aria-label", joinLine(c.kind)); b.title = nameOf(c.kind); b.onclick = () => say([joinLine(c.kind), bossLine(c.kind)].filter(Boolean).join(" "), 5600);
          picture(b.firstChild, c.kind, HEAD); row.append(b);
        }
        const jump = wrap.querySelector(".adv-jump.bar"); if (jump && !row.isConnected) jump.after(row);
      }
      (list || []).forEach((c, i) => { const b = row.children[i], k = String(Math.round(c.ready * 16) / 16); if (b.dataset.k !== k) { b.dataset.k = k; b.style.setProperty("--k", k); } if (b.classList.contains("sits") !== !!c.winded) b.classList.toggle("sits", !!c.winded); });
    },
  };
}
