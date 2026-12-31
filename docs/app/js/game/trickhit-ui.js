// A boss's own trick has just struck it (a stone down on its back, its thunder back at it): that has to be the biggest hit
// there is (Chris, 2026-12-30, of the Karkadann: "It's not clear to me what having him break these stones does to him"; till
// then such a blow took a fifth of its health without a number or a sound). And its opposite: a blow that glances off.
//   trick   the picture holds a moment and shakes, dust and splinters, a number twice as big, and the piece of its health bar
//           it has just lost flashes white before it is gone
//   glance  a clink, a spark, and the number small and grey, as much as it really took
import { h } from "../app.js";
import { t } from "../i18n.js";
import { asksOf } from "./advtrick.js";

export const HOLD = 0.12, SHAKE = 0.35; // s
export const CSS = `
.th-lost { position: absolute; z-index: 1; top: 0; bottom: 0; background: #ffffff; pointer-events: none; animation: th-lost .8s steps(1) forwards; }
@keyframes th-lost { 0%, 24%, 48% { opacity: 1; } 12%, 36% { opacity: .35; } 60% { opacity: .7; } 80% { opacity: .35; } 100% { opacity: 0; } }
@media (prefers-reduced-motion: reduce) { .th-lost { animation: none; } }`;
/** Is the hide of the one fought broken just now? Then no blow is called weak, whatever its element. */
export const brokenOpen = (v) => { const a = v && v.adv, f = a && (a.foes || []).find((o) => o.id === a.engaged); return !!(f && f.show && f.show.pose === "broken"); };
let styled = false, said = -1e9;
export function trickHit(ev, { el, x, y, numbers, play, sfx, calm, hold }) {
  if (!styled) { styled = true; document.head.append(h(`<style>${CSS}</style>`)); }
  numbers.push({ text: `-${ev.dmg}`, x, y: y - 56, t: 0, color: "#fbff86", big: true });
  play("burst", "stone", x, y - 30); sfx("break_stone"); sfx("lucky");
  for (let j = 0; j < 6; j++) play("dust", null, x + Math.cos(j * 1.05) * 30, y + Math.sin(j * 1.05) * 11);
  if (!calm) hold(HOLD, SHAKE);
  const bar = el.querySelector(".lb-card.foe .hud-bar"); if (!bar || !ev.aimed || !(ev.from > ev.to)) return;
  bar.querySelector(".th-lost")?.remove();
  const lost = h(`<span class="th-lost"></span>`); lost.style.insetInlineStart = `${ev.to * 100}%`; lost.style.width = `${(ev.from - ev.to) * 100}%`;
  bar.append(lost); setTimeout(() => lost.remove(), 820);
}
export function glance(ev, { x, y, numbers, play, sfx, float }) {
  const n = numbers.filter((q) => q.t === 0 && Math.abs(q.x - x) < 40).pop(); if (n) Object.assign(n, { text: `-${ev.dmg}`, color: "#9babb2" }); // (the number it was struck with, before its hide)
  play("impact", "spark", x, y - 30); sfx("knock");
  const now = performance.now(), asks = asksOf(ev.boss); if (!asks || !asks.float || now - said < 2600) return;
  said = now; float(t(asks.float), x, y - 78, "weak");
}
