// What the cards are going to and how many more it takes, on the rail under the battle's picture (prototype calm_finds; the
// owner, 2026-12-29: the pop-ups "are like kind of intrusive and they block things"). The same task, words and moments as
// the pop-up over the arena (advprogress.js; advprogress-ui.js draws that one), as a small tablet let into the frame: it
// lies on no creature and no warning, and takes no tap. The finds show beside it (calmfinds.js); while a rare one's plate
// is up, the tablet makes room.
import { h } from "../app.js";
import * as P from "./advprogress.js";

/** Up to this many cards each is a pip; more, and one bar fills. */
export const PIPS = 8;
const STYLE = `
.live-wrap.stone.stone.stone .rt { position: absolute; z-index: 5; box-sizing: border-box; left: var(--pic-x); width: 184px; height: calc(12 * var(--st)); top: min(calc(var(--frame-y) + var(--frame-h) - 5 * var(--st)), calc(100% - 12 * var(--st)));
  padding: 0 4px; border: 4px solid transparent; border-image: var(--sp-tablet-sunk-mid) var(--cut-tablet) fill / calc(var(--cut-tablet) * var(--art)) stretch; image-rendering: pixelated; pointer-events: none;
  display: grid; grid-template: 14px 14px / minmax(0, 1fr); font-family: var(--fun-font); font-weight: 600; color: #fff; line-height: 14px; }
[dir="rtl"] .live-wrap.stone.stone.stone .rt { left: calc(var(--pic-x) + var(--pic-w) - 184px); }
.live-wrap.stone.stone.stone .rt[hidden], .live-wrap.stone.stone.stone.cf-up .rt, .live-wrap.stone.stone.stone:has(.lb-end:not([hidden])) .rt { display: none; }
.live-wrap .rt * { transition: none !important; }
.rt-what, .rt-count { overflow: hidden; white-space: nowrap; font-size: 13px; }
.rt-row { display: flex; align-items: center; gap: 6px; min-width: 0; }
.rt-pips { flex: none; display: flex; gap: 2px; } .rt-pips i { width: 8px; height: 8px; box-sizing: border-box; background: #45293f; border: 2px solid #7f708a; } .rt-pips i.on { background: #f9c22b; border-color: #fbff86; }
.rt-pips.bar { flex: 1 1 40px; height: 8px; background: #45293f; } .rt-pips.bar i { width: 0; border: 0; background: #f9c22b; }
.rt-count { flex: 0 1 auto; min-width: 0; margin-inline-start: auto; color: #f9c22b; font-size: 12px; }
.rt.done .rt-what { color: #f9c22b; } .rt.done .rt-count { visibility: hidden; }
.live-wrap.advp-on .rp-bar { display: none !important; }
`;
/** The same as progressPop (advprogress-ui.js) for a battle on stone. side() and box() are null: it is never over the picture. */
export function railTask({ wrap }) {
  if (!document.getElementById("rt-style")) document.head.append(Object.assign(document.createElement("style"), { id: "rt-style", textContent: STYLE }));
  const el = h(`<div class="rt" role="status" aria-live="polite" translate="no" hidden><span class="rt-what" dir="auto"></span><div class="rt-row"><span class="rt-pips" aria-hidden="true"></span><span class="rt-count" dir="auto"></span></div></div>`);
  const what = el.querySelector(".rt-what"), pips = el.querySelector(".rt-pips"), count = el.querySelector(".rt-count");
  wrap.append(el);
  wrap.classList.add("advp-on");
  let cur = null, timer = 0;
  const gone = () => { clearTimeout(timer); el.hidden = true; el.classList.remove("done"); wrap.classList.remove("rt-on"); };
  const shrink = (e, from) => { for (let s = from; s >= 7; s--) { e.style.fontSize = `${s}px`; e.style.fontFamily = s < 11 ? "var(--ui-font)" : ""; if (e.scrollWidth <= e.clientWidth + 1) return; } };
  return {
    show(task) {
      const fx = P.change(cur, task);
      if (!fx) return;
      if (fx === "cancel") { cur = null; gone(); return; }
      if (fx === "close") { cur = null; return; }
      if (fx === "open") {
        gone();
        const bar = task.need > PIPS;
        pips.className = `rt-pips${bar ? " bar" : ""}`;
        pips.replaceChildren(...Array.from({ length: bar ? 1 : task.need }, () => document.createElement("i")));
        el.hidden = false;
        wrap.classList.add("rt-on");
      }
      el.classList.toggle("done", task.done);
      what.textContent = task.done ? P.doneOf(task) : P.titleOf(task);
      count.textContent = P.countOf(task);
      el.setAttribute("aria-label", P.spoken(task));
      if (pips.classList.contains("bar")) pips.firstChild.style.cssText = `display:block;height:8px;width:${Math.round((task.got / task.need) * 100)}%`;
      else [...pips.children].forEach((p, i) => p.classList.toggle("on", i < task.got));
      shrink(what, 13); shrink(count, 12);
      if (task.done) { clearTimeout(timer); timer = setTimeout(gone, P.DONE_MS); }
      cur = { ...task };
    },
    place() {}, side: () => null, box: () => null, up: () => !el.hidden,
    stop() { gone(); el.remove(); wrap.classList.remove("advp-on"); },
  };
}
