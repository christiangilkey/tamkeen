// The run's ending in the Archive: the presses (prototype last_ending; its parts: advending.js). A tap goes on to the next part;
// holding skips all of it. In its first second nothing counts, so the taps of the fight never skip it. Seen before: a Skip
// button from the start.
import { t } from "../i18n.js";
import { sfx } from "./game.js";

export const DEAF_S = 1, HOLD_S = 0.7;
const STYLE = `
.live-wrap.end-on .lb-side > *, .live-wrap.end-on .adv-foot, .live-wrap.end-on .lb-walk, .live-wrap.end-on .lb-mini, .live-wrap.end-on .adv-act, .live-wrap.end-on .adv-jump, .live-wrap.end-on .st-say { visibility: hidden !important; }
.live-wrap .end-bar { position: absolute; z-index: 31; left: 0; right: 0; bottom: 18%; display: flex; flex-direction: column; align-items: center; gap: 12px; pointer-events: none; font: 15px/1.4 var(--fun-font); color: #fff; text-align: center; text-shadow: 0 2px #2e222f; }
.end-bar i { display: block; width: 120px; height: 6px; background: #2e222f; visibility: hidden; } .end-bar i.on { visibility: visible; } .end-bar i b { display: block; height: 100%; width: 0; background: #f9c22b; }
.live-wrap .end-bar button { pointer-events: auto; min-height: 44px; min-width: 96px; font: inherit; }
`;
/** For the battle in `wrap`. `scene()`: the ending playing now, or null; `next()`, `skip()`: on, or to its end; `seen`: watched
 * once already. `tick()` at every picture, `off()` with the screen. */
export function endingKeys({ wrap, scene, next, skip, seen = false }) {
  let bar = null, down = null, began = 0, gone = false;
  const s = () => performance.now() / 1000, deaf = () => s() - began < DEAF_S;
  const press = (e) => { if (!bar || e.target.closest(".end-bar button")) return; e.preventDefault(); e.stopPropagation(); if (!deaf()) down = s(); };
  const lift = (e) => { if (!bar) return; if (e.type === "pointerup") e.stopPropagation(); const at = down; down = null; if (at != null && s() - at < HOLD_S) next(); };
  const key = (e) => { if (!bar || e.repeat && down != null) { if (bar) { e.preventDefault(); e.stopPropagation(); } return; } if (e.target.closest && e.target.closest(".end-bar button") && /^(Enter| )$/.test(e.key)) return; if (e.key === "Tab") return; e.preventDefault(); e.stopPropagation(); if (e.key === "Escape") { if (!deaf()) all(); } else if (!deaf() && down == null) down = s(); };
  const keyup = (e) => { if (bar && down != null) { e.preventDefault(); lift({ type: "keyup" }); } };
  const all = () => { if (gone) return; gone = true; down = null; sfx("tick"); skip(); };
  const open = () => {
    if (!document.getElementById("end-style")) { const q = document.createElement("style"); q.id = "end-style"; q.textContent = STYLE; document.head.append(q); }
    began = s(); gone = false; down = null; bar = document.createElement("div"); bar.className = "end-bar"; const say = document.createElement("span"), i = document.createElement("i"); i.append(document.createElement("b")); say.textContent = t("Tap to go on. Hold to skip."); bar.append(say, i);
    if (seen) { const b = document.createElement("button"); b.type = "button"; b.className = "adv-end-skipall"; b.textContent = t("Skip"); b.addEventListener("click", all); bar.append(b); }
    wrap.append(bar); wrap.classList.add("end-on"); addEventListener("pointerdown", press, true); addEventListener("pointerup", lift, true); addEventListener("pointercancel", cancel, true); addEventListener("keydown", key, true); addEventListener("keyup", keyup, true);
  };
  const cancel = () => { down = null; };
  const off = () => { if (!bar) return; bar.remove(); bar = null; wrap.classList.remove("end-on"); removeEventListener("pointerdown", press, true); removeEventListener("pointerup", lift, true); removeEventListener("pointercancel", cancel, true); removeEventListener("keydown", key, true); removeEventListener("keyup", keyup, true); };
  return {
    tick() {
      if (!scene()) { off(); return; }
      if (!bar) open();
      const i = bar.querySelector("i"), k = down == null ? 0 : Math.min(1, (s() - down) / HOLD_S); i.classList.toggle("on", k > 0.25); i.firstChild.style.width = `${Math.round(k * 100)}%`;
      if (k >= 1) all();
    },
    off,
  };
}
