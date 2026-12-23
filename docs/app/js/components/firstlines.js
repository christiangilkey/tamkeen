// Three lines on the first visit (prototype "first_lines"). The owner, 2026-12-01: "instead of flooding them with
// boxes on sections showing them what things do, there could be like 3 lines", and then, on the first try: "I don't like
// how it blacks out the background and says tap here to start ... instead maybe it should be animated, automatic and
// temporary (like 4 seconds)".
//
// The first time the Games screen shows on a device, three small labels point at the tabs, one after the other: Games
// "Play games here", Content "Get words here", Vocab "Manage words here". It takes about four seconds and goes away on its
// own. Nothing dims and nothing catches a tap: the app works underneath the whole time. With it on, Games, Content, Vocab
// and Friends no longer open their guides by themselves; the "?" still shows each one (tour.js).
//
// They never cover the page (2026-12-19: stacked above the bar, they sat on the game tiles and their names; a strip kept
// free for them hid a row of tiles on a small phone). With the bottom tabs they show inside the bar itself: each takes the
// place of the tabs' names, under its own tab's icon, and the names come back after. Under the computer's top bar they
// hang in the page's own top margin.

import { h } from "../app.js";
import { t } from "../i18n.js";
import { busyScreen } from "./ordinary.js";

const KEY = "tamkeenFirstLines";
const EACH = 1500; // ms each label shows: the three together "like 4 seconds" (the owner)
// In the tabs' order: Games, Content, Vocab.
const LINES = [["home", "Play games here"], ["library", "Get words here"], ["vocab", "Manage words here"]];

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
// Anything that asks for the screen first (ordinary.js): a popup, a guide, the day's stamp, a review, any of the games.
// The labels wait for it, and step aside if one opens while they are up, coming back for their full time once it has gone.
const onGames = () => /^#?\/?$/.test(location.hash);

/** Show the three lines if this device hasn't seen them. Waits for any popup on the screen to go first. */
export function firstLines() {
  if (seen() || open) return;
  let tries = 0;
  const attempt = () => {
    if (seen() || open || !onGames()) return; // (left the Games screen)
    if (busyScreen()) {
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

/** Where label `w` wide goes over or under its tab (`x`: the tab's middle), whole on a screen `W` wide. */
function labelLeft(x, w, W, edge = 8) {
  return Math.round(Math.max(edge, Math.min(x - w / 2, W - edge - w)));
}

function show(interrupted) {
  const found = findTabs();
  if (!found) return false;
  const { bar, tabs } = found;
  const layer = h(`<div class="first-lines" role="status" aria-label="${t("What's where")}"></div>`);
  const labels = LINES.map(([, text]) => {
    const p = h(`<p class="fl-label"></p>`);
    p.textContent = t(text);
    layer.append(p);
    return p;
  });
  const line = h(`<span class="fl-line" aria-hidden="true"></span>`);
  layer.append(line);
  document.body.append(layer);
  open = layer;

  let at = 0;
  const place = () => {
    const barBox = bar.getBoundingClientRect();
    const atBottom = barBox.top + barBox.height / 2 > innerHeight / 2;
    layer.classList.toggle("under", !atBottom);
    document.body.classList.toggle("fl-tabs", atBottom); // (the tabs' names make way)
    const icon = tabs[at].querySelector(".ico");
    const tab = (atBottom && icon ? icon : tabs[at]).getBoundingClientRect();
    const x = tab.left + tab.width / 2;
    const box = labels[at].getBoundingClientRect();
    const top = atBottom ? tab.bottom + 4 : barBox.bottom - 4;
    Object.assign(labels[at].style, { left: `${labelLeft(x, box.width, innerWidth)}px`, top: `${top}px` });
    // The line: along the bar's edge over the tab, as the one that marks the tab you are on.
    Object.assign(line.style, { left: `${x - 26}px`, top: `${atBottom ? barBox.top + 1 : barBox.bottom - 6}px` });
    tabs.forEach((el, i) => el.classList.toggle("fl-at", i === at));
  };
  const turn = () => {
    labels.forEach((p, i) => p.classList.toggle("on", i === at));
    line.classList.remove("on");
    place();
    void line.offsetWidth; // (the line draws again for each tab)
    line.classList.add("on");
  };
  turn();

  // Gone by themselves after the third; at once if the screen changes. Nothing here takes a tap.
  let timer = 0, watch = 0;
  const close = () => {
    if (!open) return;
    open = null;
    clearInterval(timer);
    clearInterval(watch);
    layer.classList.add("closing");
    document.body.classList.remove("fl-tabs");
    tabs.forEach((el) => el.classList.remove("fl-at"));
    setTimeout(() => layer.remove(), 250);
    removeEventListener("hashchange", close);
    removeEventListener("resize", place);
  };
  timer = setInterval(() => { if (++at < labels.length) turn(); else close(); }, EACH);
  watch = setInterval(() => { if (busyScreen()) { layer.remove(); close(); interrupted(); } }, 100);
  addEventListener("hashchange", close);
  addEventListener("resize", place);
  return true;
}
