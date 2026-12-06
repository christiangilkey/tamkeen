// Three lines on the first visit (prototype "first_lines"). The owner, 2026-12-01: "instead of flooding them with
// boxes on sections showing them what things do, there could be like 3 lines", and then, on the first try: "I don't like
// how it blacks out the background and says tap here to start ... instead maybe it should be animated, automatic and
// temporary (like 4 seconds)".
//
// The first time the Games screen shows on a device, three lines draw themselves toward the tabs and their labels fade
// in: Content "Get words here", Vocab "Manage words here", Games "Play games here". They stay about four seconds and fade
// away on their own. Nothing dims and nothing catches a tap: the app works underneath the whole time. With it on, Games,
// Content, Vocab and Friends no longer open their guides by themselves; the "?" still shows each one (tour.js).
//
// The lines find the tabs wherever they are: the phones' and web app's tab bar at the bottom, the computer's top bar.
// They step away from the bar one row each (the first tab's label farthest), so no line crosses another label, and they
// mirror in right-to-left languages.

import { h } from "../app.js";
import { t } from "../i18n.js";

const KEY = "tamkeenFirstLines";
const STAY = 4000; // ms on the screen before they fade (the owner: "like 4 seconds")
const STAGGER = 150; // ms between one line starting to draw and the next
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
// Anything that asks for the screen first: a popup, a sheet, a guide, the day's stamp (game/stamps-ui.js). The lines wait
// for it, and step aside if one opens while they are up, coming back for their full time once it has gone.
const POPUPS = ".modal-back, .lex-offer-back, .tour, .game-sheet-wrap, .st-join, [role=dialog][aria-modal=true]";
const onGames = () => /^#?\/?$/.test(location.hash);

/** Show the three lines if this device hasn't seen them. Waits for any popup on the screen to go first. */
export function firstLines() {
  if (seen() || open) return;
  let tries = 0;
  const attempt = () => {
    if (seen() || open || !onGames()) return; // (left the Games screen)
    if (document.querySelector(POPUPS)) {
      if (++tries < 60) setTimeout(attempt, 700); // (a popup first: the lines wait for it)
      return;
    }
    const shown = show(() => { // (a popup opened over them: shown again once it has gone)
      forgetFirstLines();
      tries = 0;
      setTimeout(attempt, 700);
    });
    if (shown) markSeen();
  };
  setTimeout(attempt, 500);
}

function show(interrupted) {
  const found = findTabs();
  if (!found) return false;
  const { bar, tabs } = found;
  const rtl = getComputedStyle(document.documentElement).direction === "rtl";
  const layer = h(`<div class="first-lines" role="status" aria-label="${t("What's where")}">
    <svg class="fl-svg" aria-hidden="true"></svg>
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
      // (the first tab's line draws first, then the next: each label fades in as its line starts)
      const delay = `${order.indexOf(i) * STAGGER}ms`;
      line.style.setProperty("--delay", delay);
      label.style.setProperty("--delay", delay);
      if (drawn) line.style.animation = "none"; // (redrawn for a new size: no replay)
      const dot = document.createElementNS(SVG, "circle");
      dot.setAttribute("cx", x); dot.setAttribute("cy", y); dot.setAttribute("r", 4);
      dot.setAttribute("class", "fl-dot");
      dot.style.setProperty("--delay", delay);
      svg.append(line, dot);
      reach = atBottom ? top - 32 : top + lh + 32; // the next label one row farther from the bar
    }
    drawn = true;
  };
  place();

  // Gone by themselves after about four seconds; at once if the screen changes. Nothing here takes a tap.
  let timer = 0, watch = 0;
  const close = () => {
    if (!open) return;
    open = null;
    clearTimeout(timer);
    clearInterval(watch);
    layer.classList.add("closing");
    setTimeout(() => layer.remove(), 450);
    removeEventListener("hashchange", close);
    removeEventListener("resize", place);
  };
  timer = setTimeout(close, STAY);
  watch = setInterval(() => { if (document.querySelector(POPUPS)) { close(); interrupted(); } }, 250);
  addEventListener("hashchange", close);
  addEventListener("resize", place);
  return true;
}
