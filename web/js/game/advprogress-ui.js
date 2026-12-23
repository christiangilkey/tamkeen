// Adventure mode: the cards' progress pop-up over the arena (prototype "adv_progress"; the owner, 2026-12-23: "a little
// pop-up screen, which looks like our gamified font and is visually interesting on the top part ... where our game
// screen is ... saying like this many till chest is open"). What it says and when it changes is advprogress.js; this
// draws it: the game's stepped gold frame (ui/panel_step_dark.png, at twice its size), the pixel font, what is being
// done, the cards still to answer with the number large, and the battle screen's own pips (ui/pip_on.png), one a card.
//
// Its words come translated from advprogress.js (t), so the page's own translating leaves it alone (translate="no").
// It never takes a tap (the arena under it still walks the creature), never changes the arena's size (it lies over the
// picture), and has one size from the first card to the last: a longer line steps down in size instead (fitSteps).
// With "reduce motion" asked for it only fades.
import { h } from "../app.js";
import { fitSteps } from "../components/steady.js";
import { ART } from "./render.js";
import * as P from "./advprogress.js";

const STYLE = `
.advp { position: absolute; z-index: 3; box-sizing: border-box; width: min(320px, calc(100% - var(--s-12))); padding: 0 var(--s-4) var(--s-4);
  border: 6px solid transparent; border-image: url("${ART}ui/panel_step_dark.png") 3 fill / 6px stretch; image-rendering: pixelated;
  display: grid; grid-template-columns: minmax(0, 1fr); row-gap: var(--s-4); pointer-events: none; font-family: var(--fun-font); color: var(--game-on); line-height: 1.2;
  animation: advp-in .18s ease-out both; }
.advp[hidden] { display: none; }
.advp-what { display: block; height: 17px; overflow: hidden; white-space: nowrap; text-align: start; font-size: var(--fs-14); font-weight: 600; }
.advp-what[data-fit="1"] { font-size: var(--fs-12); line-height: 17px; }
.advp-what[data-fit="2"] { font-family: var(--ui-font); font-size: var(--fs-12); line-height: 17px; }
.advp-what[data-fit="3"] { font-family: var(--ui-font); font-size: var(--fs-12); line-height: 17px; letter-spacing: -.04em; }
.advp-row { display: flex; align-items: center; justify-content: space-between; column-gap: var(--s-8); height: 20px; }
.advp-pips { flex: none; display: flex; align-items: center; }
.advp-pips i { flex: none; width: 16px; height: 16px; background: url("${ART}ui/pip_off.png") 0 0 / 100% 100% no-repeat; image-rendering: pixelated; }
.advp-pips i.on { background-image: url("${ART}ui/pip_on.png"); }
.advp-pips.small i { width: 8px; height: 8px; }
.advp-pips i.pop { animation: advp-pop .42s ease-out; }
.advp-bar { flex: 1 1 0; height: 8px; overflow: hidden; background: var(--game-night-3); }
.advp-bar i { display: block; height: 100%; width: 0; background: url("${ART}ui/bar_fill.png") 0 0 / 8px 8px repeat-x; image-rendering: pixelated; transition: width .25s ease-out; }
.advp-count { flex: none; max-width: 100%; white-space: nowrap; font-size: var(--fs-14); line-height: 20px; color: var(--gold); text-align: end; }
.advp-count b { display: inline-block; font-size: var(--fs-20); font-weight: 700; line-height: 20px; vertical-align: top; }
.advp-count[data-fit="1"] { font-size: var(--fs-12); }
.advp-count[data-fit="2"] { font-size: var(--fs-12); }
.advp-count[data-fit="2"] b { font-size: var(--fs-16); }
.advp-count[data-fit="3"] { font-family: var(--ui-font); font-size: var(--fs-12); letter-spacing: -.04em; }
.advp-count[data-fit="3"] b { font-size: var(--fs-14); }
.advp-count[data-tight] b { font-size: 1.15em; }
.advp-count b.bump { animation: advp-bump .36s ease-out; }
.advp.done .advp-what { color: var(--gold); }
.advp.done .advp-count { visibility: hidden; }
.advp.done { animation: advp-done .5s ease-out; }
.advp.out, .advp.done.out { animation: advp-out .2s ease-in both; }
.advp.done .advp-pips i { animation: advp-pop .42s ease-out both; animation-delay: calc(var(--i) * 30ms); }
/* (with the pop-up up it says what the cards' own line under the arena said, so that line gives its room to the arena) */
.live-wrap.advp-on .rp-bar { display: none !important; }
@keyframes advp-in { from { opacity: 0; transform: translateY(6px) scale(.96); } to { opacity: 1; transform: none; } }
@keyframes advp-out { to { opacity: 0; } }
@keyframes advp-pop { 0% { transform: scale(.6); filter: brightness(2.2); } 55% { transform: scale(1.45); filter: brightness(1.5); } 100% { transform: none; filter: none; } }
@keyframes advp-bump { 0% { transform: translateY(-5px) scale(1.5); } 60% { transform: translateY(1px) scale(.94); } 100% { transform: none; } }
@keyframes advp-done { 0% { filter: brightness(1.9); transform: scale(1.05); } 100% { filter: none; transform: none; } }
@keyframes advp-fade { from { opacity: .35; } to { opacity: 1; } }
@media (prefers-reduced-motion: reduce) {
  .advp { animation: advp-fade .2s ease-out both; }
  .advp.done { animation: none; }
  .advp-pips i.pop, .advp.done .advp-pips i, .advp-count b.bump { animation: advp-fade .3s ease-out both; animation-delay: 0s; }
  .advp-bar i { transition: none; }
}
`;
function addStyle() {
  if (document.getElementById("advp-style")) return;
  const s = document.createElement("style");
  s.id = "advp-style";
  s.textContent = STYLE;
  document.head.append(s);
}

/**
 * The pop-up for one arena. `arena`: the arena's box (.lb-arena, a positioned box); `canvas`: its picture; `wrap`: the
 * battle page (.live-wrap). Returns:
 *   show(task)       the task now (advprogress.js taskOf), or null: comes up, ticks, says done, or goes (P.change)
 *   place(points, o) keeps it clear of `points` ([{y, soft}], px from the picture's top; P.sideFor); `o.foot`: px kept
 *                    free at the picture's foot (a line of the run's lying there); `o.scale`: screen px to one of the
 *                    world's (how tall a creature stands in the picture); `o.hold`: it keeps the side it has
 *   side()           "foot" or "top", or null while it is away
 *   box()            its place in the arena ({top, bottom}), or null while it is away
 *   stop()           the run's screen is going: gone, with its rule on the page
 */
export function progressPop({ arena, canvas, wrap }) {
  addStyle();
  const el = h(`<div class="advp" role="status" aria-live="polite" translate="no" hidden><span class="advp-what" dir="auto"></span><div class="advp-row"><span class="advp-pips" aria-hidden="true"></span><span class="advp-count" dir="auto"></span></div></div>`);
  const what = el.querySelector(".advp-what"), pips = el.querySelector(".advp-pips"), count = el.querySelector(".advp-count"), row = el.querySelector(".advp-row");
  arena.append(el);
  if (wrap) wrap.classList.add("advp-on");
  let cur = null, side = "foot", goTimer = 0, outTimer = 0, stopped = false;

  const again = (node, cls) => { node.classList.remove(cls); void node.offsetWidth; node.classList.add(cls); }; // (an animation played once more)
  /** A line too long for its place steps down in size (fitSteps), and past the last step is made just small enough to
   * fit: the pop-up keeps its size, and nothing is cut off (the owner, 2026-12-18: "change the size of the text"). */
  function fitLine(line, over, width, room) {
    line.style.fontSize = "";
    delete line.dataset.tight;
    fitSteps(line, over);
    if (!over()) return;
    const size = parseFloat(getComputedStyle(line).fontSize) || 12;
    line.dataset.tight = "1";
    line.style.fontSize = `${Math.max(7, Math.floor(size * (room() / Math.max(1, width())) * 10) / 10)}px`;
  }
  function fit() {
    if (el.hidden) return;
    fitLine(what, () => what.scrollWidth > what.clientWidth + 1, () => what.scrollWidth, () => what.clientWidth);
    fitLine(count, () => row.scrollWidth > row.clientWidth + 1, () => count.offsetWidth, () => count.offsetWidth - (row.scrollWidth - row.clientWidth));
  }
  /** One pip a card (the battle screen's own), or one bar past PIPS_MAX. */
  function build(task) {
    pips.replaceChildren();
    const bar = task.need > P.PIPS_MAX;
    pips.className = bar ? "advp-bar" : `advp-pips${task.need > P.PIPS_BIG ? " small" : ""}`;
    for (let i = 0; i < (bar ? 1 : task.need); i++) { const p = document.createElement("i"); p.style.setProperty("--i", String(i)); pips.append(p); }
  }
  function paint(task, fx) {
    el.classList.toggle("done", task.done);
    what.textContent = task.done ? P.doneOf(task) : P.titleOf(task);
    const [before, n, after] = P.numberIn(P.countOf(task));
    const num = document.createElement("b");
    num.textContent = n;
    count.replaceChildren(before, ...(n ? [num] : []), after);
    if (n && fx === "tick") again(num, "bump");
    el.setAttribute("aria-label", P.spoken(task));
    if (pips.classList.contains("advp-bar")) pips.firstChild.style.width = `${(task.got / task.need) * 100}%`;
    else [...pips.children].forEach((p, i) => { const on = i < task.got; if (on && !p.classList.contains("on") && fx !== "open") again(p, "pop"); p.classList.toggle("on", on); });
    fit();
  }
  const gone = () => { clearTimeout(goTimer); clearTimeout(outTimer); el.hidden = true; el.classList.remove("out", "done"); };
  /** Away, with a short fade. */
  function leave() {
    clearTimeout(goTimer); clearTimeout(outTimer);
    if (el.hidden) return;
    el.classList.add("out");
    outTimer = setTimeout(gone, 220);
  }

  function show(task) {
    if (stopped) return;
    const fx = P.change(cur, task);
    if (!fx) return;
    if (fx === "cancel") { cur = null; leave(); return; }
    if (fx === "close") { cur = null; return; } // (its "done" line stays its moment: the timer below)
    if (fx === "open") {
      gone();
      side = "foot"; // (each task starts at the foot; place() moves it if the creature is there)
      build(task);
      el.hidden = false; // (shown anew, its coming-up plays again)
    }
    paint(task, fx);
    if (task.done) { clearTimeout(goTimer); goTimer = setTimeout(leave, P.DONE_MS); }
    cur = { ...task };
  }

  function place(points, { foot = 0, scale = 1, hold = false } = {}) {
    if (el.hidden || stopped) return;
    seen = { foot, scale };
    const top0 = canvas ? canvas.offsetTop : 0, left0 = canvas ? canvas.offsetLeft : 0;
    const w = canvas ? canvas.offsetWidth : arena.clientWidth, hgt = (canvas ? canvas.offsetHeight : arena.clientHeight) - foot;
    const mine = el.offsetHeight;
    const wide = Math.min(320, w - 12);
    const x = left0 + (w - wide) / 2;
    // its top place: beside the mini-map where the picture is wide enough for both (a computer), else just under it
    const mini = arena.querySelector(".lb-mini:not([hidden])");
    const beside = !mini || x + wide + 6 <= mini.offsetLeft;
    const topY = beside ? 6 : mini.offsetTop - top0 + mini.offsetHeight + 6;
    if (!hold) side = P.sideFor(points, { height: hgt, pop: mine, top: topY, now: side, tall: 40 * scale, under: 12 * scale });
    if (el.dataset.side !== side) el.dataset.side = side;
    const y = side === "top" ? top0 + topY : top0 + hgt - mine - 6;
    const css = `${Math.round(wide)}px|${Math.round(x)}px|${Math.round(Math.max(0, y))}px`;
    if (el.dataset.at === css) return;
    el.dataset.at = css;
    [el.style.width, el.style.left, el.style.top] = css.split("|");
    fit();
  }

  // (the picture changes its size as the cards come up and go: it keeps its side and follows at once, not a frame late)
  let seen = null;
  const sized = canvas && typeof ResizeObserver !== "undefined" ? new ResizeObserver(() => { if (seen) place([], { ...seen, hold: true }); }) : null;
  if (sized) sized.observe(canvas);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { if (!stopped) fit(); }).catch(() => {});
  return {
    show, place,
    side: () => (el.hidden ? null : side),
    box: () => (el.hidden ? null : { top: el.offsetTop, bottom: el.offsetTop + el.offsetHeight }),
    stop() { stopped = true; if (sized) sized.disconnect(); gone(); el.remove(); if (wrap) wrap.classList.remove("advp-on"); },
  };
}
