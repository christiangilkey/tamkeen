// Rows that scroll sideways (the Library's kinds and status pills, Trending's topics, ...) show
// that they do, in three quiet ways, and only while they really have more than fits:
//   1. a peek: the spacing is nudged so the item at the right edge is cut part-way, never exactly
//      at a gap (a row that ends at a gap looks complete);
//   2. a fade over the edge where more is hidden (both edges once scrolled; gone at the end);
//   3. a nudge: the first time a row appears after the app starts, it slides a little to the left
//      and back. Not for people who asked their device for less motion.
// And with a mouse, which can't swipe (the owner, 2026-11-29, of Content's row of kinds on a computer: "You should be
// able to click and drag this bar ... as it stands, you can't go past the far left. There's no way."): a row is dragged
// sideways (a drag is never a click on the chip under it), the wheel scrolls it sideways while over it, and a small
// arrow sits at each end with more beyond it. The chip chosen, and one reached with Tab, scroll into view. Touch is as
// it was: a finger swipes the row itself, and the arrows show only for a mouse (media.css).
// Shared by the desktop app and the phone. Rows are found by the selectors below (or the class
// "hscroll"), so pages don't have to call anything.

import { icon } from "./icons.js";

const ROWS = ".hscroll, .lib-bar .tabs, .lib-bar .kind-row, .library .feed-list.sub-list, .disc-cats, .topbar .nav";
const PEEK_MIN = 0.25;  // the cut item shows between a quarter ...
const PEEK_MAX = 0.65;  // ... and two thirds of itself
const GAP_RANGE = [-4, 14]; // px the spacing may shrink or grow to get there (else the fade alone shows it)
const PAD_RANGE = [-4, 4];  // px each item's side padding may change, if the gaps alone can't do it
const NUDGE_PX = 34;
const FADE_EDGE = 4;    // px of slack before an edge counts as "more to see"
const DRAG_PX = 6;      // px a mouse must move with its button down before it is a drag, not a click
const KEEP_CLEAR = 36;  // px kept between a chip brought into view and the row's edge (where the fade and arrow are)

const nudged = new Set(); // rows already nudged since the app started (by name)
const known = new WeakSet();
const pending = new Set(); // rows waiting for their nudge

/** True when the row really scrolls sideways and has more than fits (a row that wraps never does). */
const overflows = (row) => /auto|scroll/.test(getComputedStyle(row).overflowX) && row.scrollWidth > row.clientWidth + 2;
const calm = () => typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;

/** A row's name for "already nudged": the same row redrawn (new elements) keeps its name. */
function nameOf(row) {
  return row.dataset.hint || row.id || [...row.classList].filter((c) => !c.startsWith("hs-")).join(".");
}

/** Show the fade on whichever edge has more beyond it. */
function shade(row) {
  const more = overflows(row);
  const left = more && row.scrollLeft > FADE_EDGE;
  const right = more && row.scrollLeft + row.clientWidth < row.scrollWidth - FADE_EDGE;
  row.classList.toggle("hs-back", left);
  row.classList.toggle("hs-more", right);
  const arrows = arrowsOf.get(row);
  if (arrows) { arrows[0].classList.toggle("on", left); arrows[1].classList.toggle("on", right); }
}

// ---------------------------------------------------------------- with a mouse

const arrowsOf = new WeakMap(); // row -> [back, more]
let anchors = 0;

/** Scroll the row so `el` is in view, clear of the faded edges; `centre` puts it in the middle instead, at once (the
 * chosen chip, while the row may still be settling: a smooth scroll can be cut short). True when it is in view now. */
function bringIntoView(row, el, centre = false) {
  if (!el || !row.contains(el) || !overflows(row)) return true;
  const r = row.getBoundingClientRect(), e = el.getBoundingClientRect();
  let by = 0;
  if (centre && (e.left < r.left + KEEP_CLEAR || e.right > r.right - KEEP_CLEAR)) by = (e.left + e.width / 2) - (r.left + r.width / 2);
  else if (e.left < r.left + KEEP_CLEAR) by = e.left - r.left - KEEP_CLEAR;
  else if (e.right > r.right - KEEP_CLEAR) by = e.right - r.right + KEEP_CLEAR;
  if (!by) return true;
  if (centre) {
    row.scrollLeft += by;
    const now = el.getBoundingClientRect();
    return now.left >= r.left - 1 && now.right <= r.right + 1;
  }
  row.scrollBy({ left: by, behavior: calm() ? "auto" : "smooth" });
  return true;
}

/** The chip shown as chosen in a row (its own way of saying so), or null. */
const pickedIn = (row) => { try { return row.querySelector(":scope > :is([aria-selected=\"true\"], [aria-current]:not([aria-current=\"false\"]), [aria-pressed=\"true\"], .on, .active)"); } catch { return null; } };

function mouse(row) {
  // dragging: the button down on the row, then moved: the row follows; the click that ends a drag goes nowhere
  let down = null, dragged = false;
  const move = (e) => {
    if (!down) return;
    const dx = e.clientX - down.x;
    if (!dragged && Math.abs(dx) < DRAG_PX) return;
    if (!dragged) { dragged = true; row.classList.add("hs-drag"); window.getSelection?.()?.removeAllRanges(); }
    row.scrollLeft = down.left - dx;
  };
  const up = () => {
    window.removeEventListener("pointermove", move);
    window.removeEventListener("pointerup", up);
    window.removeEventListener("pointercancel", up);
    down = null;
    row.classList.remove("hs-drag");
    setTimeout(() => { dragged = false; }, 0); // (after the click that ends it, which is swallowed below)
  };
  row.addEventListener("pointerdown", (e) => {
    if (e.pointerType !== "mouse" || e.button !== 0 || !overflows(row)) return;
    down = { x: e.clientX, left: row.scrollLeft };
    dragged = false;
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", up);
  });
  row.addEventListener("click", (e) => { if (dragged) { e.preventDefault(); e.stopPropagation(); dragged = false; } }, true);
  row.addEventListener("dragstart", (e) => { if (down) e.preventDefault(); }); // (a link or picture isn't dragged away)
  // the wheel: up and down over the row moves it sideways, until its end (then the page scrolls as before)
  row.addEventListener("wheel", (e) => {
    if (e.ctrlKey || !overflows(row) || Math.abs(e.deltaX) >= Math.abs(e.deltaY)) return;
    const d = e.deltaY * (e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? row.clientWidth : 1);
    const max = row.scrollWidth - row.clientWidth;
    if ((d < 0 && row.scrollLeft <= 0) || (d > 0 && row.scrollLeft >= max - 1)) return;
    e.preventDefault();
    row.scrollLeft += d;
  }, { passive: false });
  // Tab onto a chip out of sight: it scrolls into view
  row.addEventListener("focusin", (e) => bringIntoView(row, e.target));
  // the arrows, beside the row (not in it: its fade would hide them), held to its ends by CSS anchor positioning
  const name = `--hs-row-${++anchors}`;
  row.style.setProperty("anchor-name", name);
  const arrows = ["back", "more"].map((side) => {
    const b = document.createElement("button");
    b.type = "button";
    b.className = `hs-arrow ${side}`;
    b.tabIndex = -1; // (Tab reaches the chips themselves)
    b.setAttribute("aria-hidden", "true");
    b.innerHTML = icon("chevron", 16);
    b.style.setProperty("position-anchor", name);
    b.addEventListener("click", (e) => {
      e.stopPropagation();
      row.scrollBy({ left: (side === "back" ? -1 : 1) * Math.max(80, row.clientWidth * 0.7), behavior: calm() ? "auto" : "smooth" });
    });
    return b;
  });
  arrowsOf.set(row, arrows);
  row.after(...arrows);
}

/** Space the items so the one at the right edge is cut part-way: first by changing the gaps between
 * them a little, then, if that is not enough, the items' own side padding a little too. */
function peek(row) {
  const items = [...row.children].filter((c) => c.offsetParent !== null);
  for (const item of items) item.style.paddingLeft = item.style.paddingRight = "";
  row.style.columnGap = "";
  if (!overflows(row) || items.length < 2) return;
  const base = parseFloat(getComputedStyle(row).columnGap) || 0;
  const pads = items.map((item) => {
    const cs = getComputedStyle(item);
    return [parseFloat(cs.paddingLeft) || 0, parseFloat(cs.paddingRight) || 0];
  });
  const shown = (gap, pad) => {
    row.style.columnGap = `${base + gap}px`;
    items.forEach((item, i) => {
      item.style.paddingLeft = pad ? `${pads[i][0] + pad}px` : "";
      item.style.paddingRight = pad ? `${pads[i][1] + pad}px` : "";
    });
    const edge = row.getBoundingClientRect().left + row.clientWidth;
    for (const item of items) {
      const r = item.getBoundingClientRect();
      if (r.right > edge) return r.left >= edge ? 0 : (edge - r.left) / r.width;
    }
    return 1;
  };
  // The smallest change that works, the gaps first: 0, +1, -1, +2, -2, ...
  const tries = [];
  for (let pad = PAD_RANGE[0]; pad <= PAD_RANGE[1]; pad++) {
    for (let gap = GAP_RANGE[0]; gap <= GAP_RANGE[1]; gap++) {
      if (base + gap < 4 || pads.some(([l, r]) => l + pad < 4 || r + pad < 4)) continue;
      // Tighter gaps look cramped sooner than slightly tighter items, so they cost more.
      tries.push([gap, pad, (gap < 0 ? 3 : 1) * Math.abs(gap) + 2 * Math.abs(pad)]);
    }
  }
  tries.sort((a, b) => a[2] - b[2]);
  for (const [gap, pad] of tries) {
    const f = shown(gap, pad);
    if (f >= PEEK_MIN && f <= PEEK_MAX) return; // keep this spacing
  }
  shown(0, 0); // nothing in range: the row as it was (the fade alone shows there is more)
  row.style.columnGap = "";
}

/** The first appearance since the app started: slide left a little, then back. */
function nudge(row) {
  const name = nameOf(row);
  if (nudged.has(name) || pending.has(row) || calm() || !overflows(row)) return;
  pending.add(row);
  let touched = false;
  const stop = () => { touched = true; };
  row.addEventListener("pointerdown", stop, { once: true, passive: true });
  row.addEventListener("wheel", stop, { once: true, passive: true });
  setTimeout(() => {
    pending.delete(row);
    // A row redrawn meanwhile (a new element with the same name) gets the nudge instead.
    if (!row.isConnected || !row.getClientRects().length || nudged.has(name)) return;
    nudged.add(name);
    const from = row.scrollLeft;
    const room = row.scrollWidth - row.clientWidth - from;
    if (touched || room < 8) return; // already being scrolled by hand: no need to show it
    row.scrollTo({ left: from + Math.min(NUDGE_PX, room), behavior: "smooth" });
    setTimeout(() => { if (!touched && row.isConnected) row.scrollTo({ left: from, behavior: "smooth" }); }, 420);
  }, 650);
}

function attach(row) {
  if (known.has(row)) return;
  known.add(row);
  // A timer, not an animation frame: frames pause while the app is hidden.
  let timer = 0;
  let picked = null; // the chip last brought into view as the chosen one
  let seen = false; // (the chosen chip has been in full view since it was chosen: the learner's own scrolling is then left alone)
  const showPicked = () => { const p = pickedIn(row); if (p && (p !== picked || !seen)) { picked = p; seen = bringIntoView(row, p, true); } };
  const refresh = () => {
    clearTimeout(timer);
    timer = setTimeout(() => {
      if (!row.isConnected) return;
      peek(row); shade(row); nudge(row);
      seen = false; showPicked(); // (the row laid out again, its spacing too: the chosen chip may have moved off)
      const arrows = arrowsOf.get(row); // (the row drawn again elsewhere: its arrows follow it)
      if (arrows && arrows[0].previousElementSibling !== row) row.after(...arrows);
    }, 30);
  };
  row.addEventListener("scroll", () => shade(row), { passive: true });
  mouse(row);
  new ResizeObserver(refresh).observe(row);
  new MutationObserver(refresh).observe(row, { childList: true });
  // (a chip chosen later, without the row being drawn again: brought into view too)
  new MutationObserver(showPicked).observe(row, { subtree: true, attributes: true, attributeFilter: ["class", "aria-selected", "aria-current", "aria-pressed"] });
  refresh();
}

// ---------------------------------------------------------------- areas that scroll up and down
// The owner, 2026-11-29, of the Session complete screen, whose numbers were cut off above its Keep playing and Done
// buttons: "where it cuts off the UI that's scrollable, it should show like a fading, so that way the user knows it's
// scrollable". So a column that scrolls fades out at the bottom while there is more below, and at the top once scrolled
// (media.css .vs-more / .vs-back), as the rows above do sideways; at the end, the fade goes. Only the columns below
// (sheets, popups and lists, mostly above buttons that stay put), or any element with the class "vscroll"; never one
// with a background of its own, which would fade too.

const COLUMNS = ".vscroll, .rv-docked .rv-panel-body, .rv-panel, .game-sheet-body, .modal-body, .sel-sheet-list, .sp-list, "
  + ".bt-folder-list, .se-results, .cb-have-list";

/** True when the column really scrolls up and down and has more than fits. */
const overflowsY = (col) => /auto|scroll/.test(getComputedStyle(col).overflowY) && col.scrollHeight > col.clientHeight + 2;

/** Fade whichever end has more beyond it: the bottom while there is more below, the top once scrolled down. */
export function shadeColumn(col) {
  const more = overflowsY(col);
  col.classList.toggle("vs-back", more && col.scrollTop > FADE_EDGE);
  col.classList.toggle("vs-more", more && col.scrollTop + col.clientHeight < col.scrollHeight - FADE_EDGE);
}

const knownCols = new WeakSet();
function attachColumn(col) {
  if (knownCols.has(col)) return;
  knownCols.add(col);
  let timer = 0;
  const sizes = new ResizeObserver(() => refresh());
  // (its own size, and its children's: what is in it can grow without the column changing size, a picture loading)
  const watch = () => { sizes.disconnect(); sizes.observe(col); for (const c of col.children) sizes.observe(c); };
  function refresh() {
    clearTimeout(timer);
    timer = setTimeout(() => { if (col.isConnected) shadeColumn(col); }, 30);
  }
  col.addEventListener("scroll", () => shadeColumn(col), { passive: true });
  new MutationObserver(() => { watch(); refresh(); }).observe(col, { childList: true, subtree: true });
  watch();
  refresh();
}

/** Watch the page for sideways rows and up-and-down columns (once, when the app starts). */
export function initScrollHints(root = document.body) {
  const scan = (node) => {
    if (!(node instanceof Element)) return;
    if (node.matches(ROWS)) attach(node);
    for (const row of node.querySelectorAll(ROWS)) attach(row);
    if (node.matches(COLUMNS)) attachColumn(node);
    for (const col of node.querySelectorAll(COLUMNS)) attachColumn(col);
  };
  scan(root);
  new MutationObserver((changes) => {
    for (const c of changes) for (const n of c.addedNodes) scan(n);
  }).observe(root, { childList: true, subtree: true });
}
