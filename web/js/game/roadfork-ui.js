// The stone buttons of the fork in the road (prototype road_fork; the scene: roadfork-run.js, roadfork-draw.js): under the
// game's window, one for each road with its word, what the word means, the place and its chests, and "Change words" below them.
import { t } from "../i18n.js";
import { h } from "../app.js";
import { sfx } from "./game.js";
import { paintStone } from "./stonelook.js";
import { pickRoad } from "./roadfork-run.js";
import { shownFile } from "./artgate.js";
import * as AB from "./advbattle.js";
import * as battlemap from "./battlemap.js";
import { registerGround, registerProps } from "./advareas.js";
import { calm } from "./daylight-ui.js";
import { feature } from "../prototype.js";

const STYLE = `
.live-wrap.fork-on .lb-side, .live-wrap.fork-on .adv-foot, .live-wrap.fork-on .lb-walk, .live-wrap.fork-on .lb-mini, .live-wrap.fork-on .adv-act, .live-wrap.fork-on .adv-jump, .live-wrap.fork-on .st-say { visibility: hidden !important; }
.live-wrap .rf { position: absolute; z-index: 30; overflow: hidden; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 10px; padding: 8px 12px; box-sizing: border-box; }
.live-wrap .rf[hidden] { display: none; }
.rf > canvas { position: absolute; left: 0; top: 0; image-rendering: pixelated; pointer-events: none; }
.rf-q { position: relative; font: 16px/1.3 var(--fun-font); color: #fff; text-shadow: 0 2px #2e222f; text-align: center; }
.rf-row { position: relative; display: flex; gap: 8px; width: 100%; max-width: 560px; flex: 0 1 200px; min-height: 120px; }
.rf-row.four { display: grid; grid-template-columns: 1fr 1fr; flex-basis: 236px; }
.live-wrap .rf button.rf-b.rf-b.rf-b, .live-wrap .rf button.rf-s.rf-s.rf-s { box-sizing: border-box; border: 12px solid transparent; border-image: var(--sp-tablet-raised-near) var(--cut-tablet) fill / calc(var(--cut-tablet) * var(--art)) stretch; background: none; border-radius: 0; clip-path: none; box-shadow: none; image-rendering: pixelated; font-family: var(--fun-font); padding: 0; margin: 0; cursor: pointer; }
.live-wrap .rf button.rf-b.rf-b.rf-b { border-image-source: var(--act-teal-up, var(--sp-tablet-raised-near)); color: #2e222f; flex: 1 1 0; min-width: 0; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 4px; white-space: normal; text-align: center; line-height: 1.2; overflow: hidden; }
.live-wrap .rf button.rf-b.rf-b.rf-b:active, .live-wrap .rf button.rf-b.rf-b.rf-b.on { border-image-source: var(--act-teal-down, var(--sp-tablet-raised-near)); }
.live-wrap .rf button:disabled { opacity: 1; } .live-wrap .rf button.rf-b.rf-b.rf-b:disabled:not(.on) { filter: brightness(.55); }
.live-wrap .rf button.rf-s.rf-s.rf-s { position: relative; border-width: 6px; min-height: 44px; padding: 0 18px; color: #c7dcd0; font-size: 14px; }
.rf-b:focus-visible, .rf-s:focus-visible { outline: 2px solid #fbff86; outline-offset: -4px; }
.rf-w { font-size: 26px; overflow-wrap: anywhere; } .rf-w.ar { font-family: var(--ar-font); font-size: 38px; line-height: 1.2; } .rf-n { font-size: 18px; } .rf-m, .rf-z { font-size: 15px; }
.rf-c { display: flex; align-items: center; gap: 5px; font-size: 14px; } .rf-c img { width: 32px; height: 32px; image-rendering: pixelated; }
.rf-row.three .rf-w, .rf-row.four .rf-w { font-size: 18px; } .rf-row.three .rf-w.ar, .rf-row.four .rf-w.ar { font-size: 26px; } .rf-row.three .rf-n, .rf-row.four .rf-n { font-size: 14px; } .rf-row.three :is(.rf-m, .rf-z, .rf-c), .rf-row.four :is(.rf-m, .rf-z, .rf-c) { font-size: 12px; } .rf-row.three .rf-c { flex-direction: column; gap: 0; } .rf-row.four .rf-c img { width: 16px; height: 16px; } .live-wrap .rf .rf-row.four button.rf-b.rf-b.rf-b { flex-flow: row wrap; align-content: center; gap: 2px 8px; border-width: 9px; } .rf-row.four .rf-n { flex: 1 0 100%; }
`;
const AR = /[\u0590-\u08ff\ufb1d-\ufdff\ufe70-\ufeff]/;
let plain = null;
/** The ground the fork is laid on: grass, made once, a copy each time. */
function ground() { const art = feature("adv_level_art"); registerGround(battlemap, art); registerProps(battlemap, art); // (every zone's own ground and pictures, not their stand-ins: no area may have been made yet)
  plain = plain || battlemap.generateMap(11, { theme: "meadow", cols: 50, rows: 40 }); const all = (v) => plain.tiles.map(() => v); return { ...plain, tiles: all("grass"), under: all(null), advTiles: all("grass"), propTiles: all(null), props: [], advProps: [], decals: [], ornaments: [], hazards: [], secrets: [], roofs: [], light: "day" }; }
/** The choice as the battle screen plays it: an area with nothing on it but the fork (advbattle.js `fork`). */
export const forkArea = ({ run, roads, labels, ...o }) => AB.newArea({ area: "willow", ...o, run: JSON.parse(JSON.stringify(run)), map: ground(), cardMode: feature("adv_cards"), fork: { roads, labels, still: calm() } });
/** Puts them on the battle screen `net` runs on; they go with it. `cards`: advdoors-ui.js doorCards, in the roads' order. */
export function forkPanel(net, { cards, words }) {
  if (!document.getElementById("rf-style")) { const s = document.createElement("style"); s.id = "rf-style"; s.textContent = STYLE; document.head.append(s); }
  let box = null, wrap = null, size = "", state = "", tries = 0;
  const span = (cls, text) => { const e = document.createElement("span"); e.className = cls; e.dir = "auto"; e.textContent = text; return e; };
  const build = () => {
    box = h(`<div class="rf" role="group"></div>`); box.setAttribute("aria-label", t("Which road?"));
    const row = h(`<div class="rf-row"></div>`); if (cards.length > 2) row.classList.add(cards.length > 3 ? "four" : "three");
    cards.forEach((c, i) => {
      const b = h(`<button type="button" class="rf-b"></button>`), title = span(c.word ? "rf-w" : "rf-n", c.title); if (c.word) title.setAttribute("translate", "no"); if (AR.test(c.title)) title.classList.add("ar"); b.append(title);
      if (c.meaning) b.append(span("rf-m", c.meaning));
      if (c.kind === "arch" && c.word) b.append(span("rf-z", c.name));
      if (c.kind === "fog") b.append(span("rf-m", t("Nobody knows where it goes. A harder boss.")));
      else if (c.kind === "sealed") b.append(span("rf-m", c.cards === 1 ? t("1 flashcard opens it") : t("{0} flashcards open it", c.cards)));
      else if (c.kind === "portal") b.append(span("rf-m", t("Fog portal")));
      if (c.chests) { const q = h(`<span class="rf-c"><img alt="" src="game-art/${shownFile("adventure/ui/satchel.png")}"></span>`); q.firstChild.addEventListener("error", (e) => e.target.remove(), { once: true }); q.append(span("", t("{0} chests", c.chests))); b.append(q); }
      b.addEventListener("click", () => { if (net.battle && pickRoad(net.battle, i)) { b.classList.add("on"); sfx("tick"); } });
      row.append(b);
    });
    const sw = h(`<button type="button" class="rf-s" dir="auto"></button>`); sw.textContent = t("Change words"); sw.addEventListener("click", () => words());
    box.append(document.createElement("canvas"), ...(cards.length > 1 ? [span("rf-q", t("Which road?"))] : []), row, sw); wrap.append(box);
  };
  const lay = () => {
    const W = wrap.getBoundingClientRect(), side = wrap.querySelector(".lb-side"), stage = wrap.querySelector(".lb-stage"), S = side ? side.getBoundingClientRect() : W, st = stage ? stage.getBoundingClientRect() : W;
    const beside = S.left >= st.right - 8 && S.width > 100, x = Math.round(beside ? S.left - W.left : 0), y = Math.round(beside ? 0 : Math.max(0, st.bottom - W.top)), w = Math.round(W.width - x), H = Math.round(W.height - y), key = `${x},${y},${w},${H}`;
    if (key === size || w < 40 || H < 40) return;
    size = key; Object.assign(box.style, { left: `${x}px`, top: `${y}px`, width: `${w}px`, height: `${H}px` });
    const c = box.querySelector("canvas"), k = 3; c.width = Math.ceil(w / k); c.height = Math.ceil(H / k); c.style.width = `${c.width * k}px`; c.style.height = `${c.height * k}px`;
    try { paintStone(c.getContext("2d"), { pool: { x: 6, y: 14, w: c.width - 12, h: 70 }, lamp: { x: 14, y: 26, w: c.width - 28, h: 48 } }, c.width, c.height, 6); } catch { size = ""; box.style.background = "#313638"; } // (its picture isn't in yet)
  };
  const tick = () => {
    if (!box) { const w = document.querySelector(".live-wrap"); if (w && net.battle && net.battle.fork) { wrap = w; build(); } else { if (++tries < 1200) requestAnimationFrame(tick); return; } }
    if (!wrap.isConnected) return; // (the screen has closed)
    const f = net.battle.fork; lay();
    if (f.st !== state) {
      const was = state; state = f.st; const on = state === "rolls" || state === "asks", shut = state === "seal"; box.hidden = shut; wrap.classList.toggle("fork-on", !shut);
      for (const b of box.querySelectorAll("button")) { b.disabled = !on; if (on) b.classList.remove("on"); }
      if (shut && was !== "seal") { let n = 0; const open = () => { const b = wrap.querySelector(".adv-act"); if (state !== "seal" || !wrap.isConnected) return; if (b && !b.hidden) b.click(); else if (++n < 60) setTimeout(open, 50); }; setTimeout(open, 60); } // (at the sealed door: its cards open by themselves)
    }
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}
