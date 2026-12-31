// The run's ending in the Archive: the presses (prototype last_ending; its parts: advending.js). A tap goes on to the next part;
// holding skips all of it. In its first second nothing counts, so the taps of the fight never skip it.
import { t } from "../i18n.js";
import { sfx } from "./game.js";

export const DEAF_S = 1, HOLD_S = 0.7;
/** The picture of it, in the game's own pixels: as wide as the screen lets it be, at a whole zoom. */
export const CINE = { w: 224, h: 178, under: 118 };
const STYLE = `
.live-wrap.end-on, .live-wrap.end-on > .lb { background: #2e222f !important; border-image: none !important; }
.live-wrap.end-on::before, .live-wrap.end-on::after, .live-wrap.end-on > .lb::before, .live-wrap.end-on > .lb::after { display: none !important; }
.live-wrap.end-on > :not(.lb, .end-bar), .live-wrap.end-on > .lb > :not(.lb-stage), .live-wrap.end-on .lb-stage .lb-arena > :not(canvas:first-child) { visibility: hidden !important; }
.live-wrap.end-on :is(.lb-pause, .lb-exit, .lb-mini, .adv-act, .adv-jump, .st-say, .adv-say)::after { display: none; }
.live-wrap.end-on.end-on.end-on.end-on > .lb > .lb-stage { position: absolute; left: calc(50% - var(--cine-w) / 2); top: var(--cine-y); width: var(--cine-w); height: var(--cine-h); visibility: visible; }
.live-wrap.end-on.end-on.end-on > .lb > .lb-end:not([hidden]) { visibility: visible !important; }
.live-wrap .end-bar { position: absolute; z-index: 31; left: 16px; right: 16px; top: calc(var(--cine-y) + var(--cine-h) + 12px); display: flex; flex-direction: column; align-items: center; gap: 8px; pointer-events: none; font: 13px/1.35 var(--fun-font); color: #c7dcd0; text-align: center; font-variant-ligatures: none; }
.end-bar .end-line { min-height: 40px; display: grid; place-items: center; font-size: 16px; color: #fff; text-wrap: balance; }
.end-bar i { display: block; width: 120px; height: 4px; background: #45293f; visibility: hidden; } .end-bar i.on { visibility: visible; } .end-bar i b { display: block; height: 100%; width: 0; background: #30e1b9; }
.live-wrap .end-bar button { pointer-events: auto; min-height: 44px; min-width: 88px; font: inherit; }
`;
/** For the battle in `wrap`. `stays()`: the picture stays as it is when it is over, under the end card (the way home: the fight's own screen never comes back). `scene()`: the ending playing now, or null; `next()`, `skip()`: on, or to its end; `leaves(canvas)`: it is over, its last picture is still there. `tick()` at every picture, `off()` with the screen. */
export function endingKeys({ wrap, scene, next, skip, leaves = null, stays = null }) {
  let bar = null, down = null, began = 0, gone = false;
  const s = () => performance.now() / 1000, deaf = () => s() - began < DEAF_S;
  const press = (e) => { if (!bar || e.target.closest(".end-bar button")) return; e.preventDefault(); e.stopPropagation(); if (!deaf()) down = s(); };
  const lift = (e) => { if (!bar) return; if (e.type === "pointerup") e.stopPropagation(); const at = down; down = null; if (at != null && s() - at < HOLD_S) next(); };
  const key = (e) => { if (!bar || e.repeat && down != null) { if (bar) { e.preventDefault(); e.stopPropagation(); } return; } if (e.target.closest && e.target.closest(".end-bar button") && /^(Enter| )$/.test(e.key)) return; if (e.key === "Tab") return; e.preventDefault(); e.stopPropagation(); if (e.key === "Escape") { if (!deaf()) all(); } else if (!deaf() && down == null) down = s(); };
  const keyup = (e) => { if (bar && down != null) { e.preventDefault(); lift({ type: "keyup" }); } };
  const all = () => { if (gone || deaf()) return; gone = true; down = null; sfx("tick"); skip(); };
  /** How large the picture can be: a whole number of the screen's own dots for each of the game's. */
  const measure = () => { const d = window.devicePixelRatio || 1, W = wrap.clientWidth, H = wrap.clientHeight, z = Math.max(1, Math.floor(Math.min((W * d) / CINE.w, ((H - CINE.under) * d) / CINE.h))), w = (CINE.w * z) / d, h = (CINE.h * z) / d; wrap.dataset.cine = z; for (const [k, v] of [["w", w], ["h", h], ["y", Math.max(6, (H - CINE.under - h) / 2)]]) wrap.style.setProperty(`--cine-${k}`, `${Math.round(v * d) / d}px`); };
  const open = () => {
    if (!document.getElementById("end-style")) { const q = document.createElement("style"); q.id = "end-style"; q.textContent = STYLE; document.head.append(q); }
    began = s(); gone = false; down = null; bar = document.createElement("div"); bar.className = "end-bar"; const said = document.createElement("span"), say = document.createElement("span"), i = document.createElement("i"); said.className = "end-line"; bar.append(said); i.append(document.createElement("b")); say.textContent = t("Tap to go on. Hold to skip."); bar.append(say, i);
    { const b = document.createElement("button"); b.type = "button"; b.className = "adv-end-skipall"; b.textContent = t("Skip"); b.addEventListener("click", all); bar.append(b); } // (once seen, or not: the picture is the only other thing there)
    measure(); addEventListener("resize", measure); wrap.append(bar); wrap.classList.add("end-on"); addEventListener("pointerdown", press, true); addEventListener("pointerup", lift, true); addEventListener("pointercancel", cancel, true); addEventListener("keydown", key, true); addEventListener("keyup", keyup, true);
  };
  const cancel = () => { down = null; };
  const off = (closing = false) => { if (!bar) return; if (!closing && leaves) leaves(wrap.querySelector(".lb-stage canvas")); bar.remove(); bar = null; if (closing || !stays || !stays()) { wrap.classList.remove("end-on"); delete wrap.dataset.cine; } removeEventListener("resize", measure); removeEventListener("pointerdown", press, true); removeEventListener("pointerup", lift, true); removeEventListener("pointercancel", cancel, true); removeEventListener("keydown", key, true); removeEventListener("keyup", keyup, true); };
  return {
    /** What he says, under the picture. */
    line(text) { if (bar) bar.querySelector(".end-line").textContent = text; },
    tick() {
      if (!scene()) { off(); return; }
      if (!bar) open();
      const i = bar.querySelector("i"), k = down == null ? 0 : Math.min(1, (s() - down) / HOLD_S); i.classList.toggle("on", k > 0.25); i.firstChild.style.width = `${Math.round(k * 100)}%`;
      if (k >= 1) all();
    },
    off: () => off(true),
  };
}
