// Three lines on the first visit (prototype "first_lines"). The owner, 2026-12-01: "instead of flooding them with
// boxes on sections showing them what things do, there could be like 3 lines".
//
// The first time the Games screen shows on a device, the page dims, the tabs stay bright, and three lines point at
// them: Content "Get words here", Vocab "Manage words here", Games "Play games here". One tap anywhere closes it, and a
// tap on a tab also goes there. With it on, Games, Content, Vocab and Friends no longer open their guides by themselves;
// the "?" still shows each one (tour.js).
//
// The lines find the tabs wherever they are: the phones' and web app's tab bar at the bottom, the computer's top bar.
// They step away from the bar one row each (the first tab's label farthest), so no line crosses another label, and they
// mirror in right-to-left languages.

import { h } from "../app.js";
import { t } from "../i18n.js";

const KEY = "tamkeenFirstLines";
// In the tabs' order: Games, Content, Vocab.
const LINES = [["home", "Play games here"], ["library", "Get words here"], ["vocab", "Manage words here"]];
const SVG = "http://www.w3.org/2000/svg";

function seen() { try { return localStorage.getItem(KEY) === "1"; } catch { return true; } } // (no storage: never)
function markSeen() { try { localStorage.setItem(KEY, "1"); } catch { /* storage unavailable */ } }
/** Settings' "Show the guides again" (tour.js resetTours): the lines show again too. */
export function forgetFirstLines() { try { localStorage.removeItem(KEY); } catch { /* storage unavailable */ } }

const visible = (el) => !!el && el.getClientRects().length > 0 && el.getBoundingClientRect().width > 0;

/** The tab links on the screen now, with the bar they sit in, or null. */
function findTabs() {
  for (const bar of [document.querySelector(".tabbar"), document.querySelector(".topbar")]) {
    if (!visible(bar)) continue;
    const tabs = LINES.map(([key]) => [...bar.querySelectorAll(`[data-nav="${key}"]`)].find(visible));
    if (tabs.every(Boolean)) return { bar, tabs };
  }
  return null;
}

let open = null;

/** Show the three lines if this device hasn't seen them. Waits for any popup on the screen to go first. */
export function firstLines() {
  if (seen() || open) return;
  let tries = 0;
  const attempt = () => {
    if (seen() || open || !location.hash.match(/^#?\/?$/)) return; // (left the Games screen)
    if (document.querySelector(".modal-back, .lex-offer-back, .tour, .game-sheet-wrap")) {
      if (++tries < 20) setTimeout(attempt, 700); // (a popup first: the lines wait for it)
      return;
    }
    if (show()) markSeen();
  };
  setTimeout(attempt, 500);
}

function show() {
  const found = findTabs();
  if (!found) return false;
  const { bar, tabs } = found;
  const rtl = getComputedStyle(document.documentElement).direction === "rtl";
  const layer = h(`<div class="first-lines" role="dialog" aria-label="${t("What's where")}">
    <div class="fl-dim"></div>
    <svg class="fl-svg" aria-hidden="true"></svg>
    <p class="fl-hint">${t("Tap anywhere to start")}</p>
  </div>`);
  const labels = LINES.map(([, text]) => {
    const p = h(`<p class="fl-label"></p>`);
    p.textContent = t(text);
    layer.append(p);
    return p;
  });
  document.body.append(layer);
  open = layer;

  let drawn = false; // (the lines draw themselves once; a resize just moves them)
  const place = () => {
    const W = innerWidth, H = innerHeight;
    const barBox = bar.getBoundingClientRect();
    const atBottom = barBox.top + barBox.height / 2 > H / 2;
    // The dim: everything but the bar the lines point at.
    const dim = layer.querySelector(".fl-dim");
    dim.style.top = atBottom ? "0px" : `${barBox.bottom}px`;
    dim.style.bottom = atBottom ? `${H - barBox.top}px` : "0px";
    // Where each line ends: just off the bar, over the tab's icon (phones) or under the tab's name (the computer).
    const ends = tabs.map((a) => {
      const box = (a.querySelector(".ico") || a).getBoundingClientRect();
      return { x: box.left + box.width / 2, y: atBottom ? barBox.top - 8 : barBox.bottom + 8 };
    });
    // The tab nearest the start of the line (left, or right in RTL) gets the label farthest from the bar.
    const order = ends.map((e, i) => i).sort((a, b) => (rtl ? ends[b].x - ends[a].x : ends[a].x - ends[b].x));
    const svg = layer.querySelector(".fl-svg");
    svg.setAttribute("viewBox", `0 0 ${W} ${H}`);
    svg.replaceChildren();
    const edge = 16;
    let reach = atBottom ? barBox.top - 56 : barBox.bottom + 56; // the nearest label's edge on the bar's side
    for (let k = order.length - 1; k >= 0; k--) {
      const i = order[k];
      const label = labels[i];
      const { x, y } = ends[i];
      // The label starts at its line and runs toward the inline end. When it would run off the screen it moves back
      // toward the start, but never over the line before it; only then does it wrap.
      Object.assign(label.style, { maxWidth: "none", whiteSpace: "nowrap", left: "0px", right: "auto" });
      const w = label.getBoundingClientRect().width;
      label.style.whiteSpace = "";
      const before = k > 0 ? ends[order[k - 1]].x : null; // (the line of the tab before this one)
      if (rtl) {
        let end = Math.max(x + 4, edge + w); // the label's right edge
        end = Math.min(end, before === null ? W - edge : before - 12);
        Object.assign(label.style, { left: "auto", right: `${W - end}px`, maxWidth: `${end - edge}px` });
      } else {
        let start = Math.min(x - 4, W - edge - w);
        start = Math.max(start, before === null ? edge : before + 12);
        Object.assign(label.style, { left: `${start}px`, right: "auto", maxWidth: `${W - edge - start}px` });
      }
      const lh = label.getBoundingClientRect().height;
      const top = atBottom ? reach - lh : reach;
      label.style.top = `${top}px`;
      const from = atBottom ? top + lh + 8 : top - 8;
      const line = document.createElementNS(SVG, "path");
      line.setAttribute("d", `M ${x} ${from} L ${x} ${y}`);
      line.setAttribute("class", "fl-line");
      line.style.setProperty("--len", `${Math.abs(y - from)}`);
      if (drawn) line.style.animation = "none"; // (redrawn for a new size: no replay)
      const dot = document.createElementNS(SVG, "circle");
      dot.setAttribute("cx", x); dot.setAttribute("cy", y); dot.setAttribute("r", 4);
      dot.setAttribute("class", "fl-dot");
      svg.append(line, dot);
      reach = atBottom ? top - 32 : top + lh + 32; // the next label one row farther from the bar
    }
    // "Tap anywhere to start": centred, a row beyond the farthest label.
    const hint = layer.querySelector(".fl-hint");
    const hh = hint.getBoundingClientRect().height;
    hint.style.top = `${atBottom ? Math.max(16, reach - hh - 16) : Math.min(H - hh - 16, reach + 16)}px`;
    drawn = true;
  };
  place();

  const close = () => {
    if (!open) return;
    open = null;
    layer.classList.add("closing");
    setTimeout(() => layer.remove(), 160);
    document.removeEventListener("pointerdown", onDown, true);
    document.removeEventListener("keydown", close, true);
    removeEventListener("hashchange", close);
    removeEventListener("resize", place);
  };
  // A tap on the dimmed page only closes the lines; a tap on a tab (bright) also opens it.
  const onDown = (e) => { if (e.target.closest(".fl-dim, .first-lines")) { e.preventDefault(); e.stopPropagation(); } close(); };
  layer.addEventListener("click", (e) => { e.preventDefault(); e.stopPropagation(); }); // (nothing under the dim is pressed)
  document.addEventListener("pointerdown", onDown, true);
  document.addEventListener("keydown", close, true);
  addEventListener("hashchange", close);
  addEventListener("resize", place);
  return true;
}
