// An added file shown as its real pages (prototype file_pages): each page's picture, kept without its print
// (pagefiles.js), with every line of its text laid back in the same place, at about the same size and in the same
// colour, as Tamkeen's own text. The lines are handed to the lesson page's words (components/lessonwords.js) as
// slots, so a tap gives the usual popup, saving, read-aloud and purple never-looked-up words.
//
// Sizes follow the page: a line's box and letter size are kept in thousandths of the page (pagelayout.js), and the
// page sets --pv-h (its height in pixels, thousandths: --pv-k) as it is drawn, so the text grows and shrinks with it.
// Each line is then stretched a little (or its letters made smaller) to fill its box, measured once.
// A line the text reader wasn't sure of (a scan) keeps the page's print: its text is laid there invisibly, still tappable.
// Right-to-left lines sit against the right of their box. Shared by every version.
//
// On a phone (the owner's 3B, 19B, 20A, 21A) a double-tap zooms the block of text there to the screen's width, and a
// double-tap again or the floating "Whole page" button goes back. While the whole page shows, a tap on a word opens
// its popup about a third of a second later (it might be the start of a double-tap); zoomed in, at once. Two fingers
// zoom the pages on any touch screen (the app itself doesn't zoom: nozoom.js). Tablets and computers keep their taps as they were.
//
// The places to answer can be changed by hand (the owner's 7A, 23B, 24A, 25B): in editing (edit(true)) each shows an
// × to take it off (at once, with Undo) and a corner to size it, and is dragged to move it; add() puts a new one,
// one line high, in the middle of the part of the page on screen.
//
// A lesson made of several files (the owner's 10B, 5A) keeps them in the order they were added: each PDF's pages,
// each photo as a page, and a Word or text file (no page to show) as its paragraphs of text between them
// ({kind: "text", name, text: [{t, para, heading}]}), with the same tappable words, no places to answer.

import { toast } from "../app.js";
import { t } from "../i18n.js";
import { icon } from "../icons.js";
import { blockAt, dirOf, fieldsOf, fitLine, isWordy, linePitch, moveField, newField, nextFieldId, pinchZoom, zoomFor } from "../pagelayout.js";

const TAP_WAIT = 330; // ms: a word's popup on the whole page waits this long for a second tap

/** A phone: a touch screen whose short side is a phone's (not a tablet's). */
export function isPhone() {
  try {
    return !!(window.matchMedia && matchMedia("(pointer: coarse)").matches) && Math.min(screen.width, screen.height) < 600;
  } catch { return false; }
}

/** The element whose scrolling moves `el` up and down (the app scrolls an inner part, not always the window). */
function scrollerOf(el) {
  for (let p = el.parentElement; p; p = p.parentElement) {
    const o = getComputedStyle(p).overflowY;
    if ((o === "auto" || o === "scroll") && p.scrollHeight > p.clientHeight) return p;
  }
  return document.scrollingElement || document.documentElement;
}

/**
 * Draw `pages` (pagestore.js) into `host`. Returns {slots, fit, set, edit, add, close}: slots = [{el, text}] in reading
 * order (page by page, top to bottom), for lessonWords.paint. Each page's places for answers (pagelayout.js
 * findFields, or `fields[page]` where the student changed them: fieldsOf) get a typing box (a tick box: a button)
 * holding `answers[id]`; `onAnswer(id, text)` hears each change ("" = emptied), `onFields(page, list)` each change to
 * a page's places.
 */
export function pageView(host, all, { lang = "", answers = {}, onAnswer = () => {}, fields = {}, onFields = () => {} } = {}) {
  const pages = all.filter((pg) => pg.kind !== "text"); // (the pages with a picture: `boxes` in the same order)
  const urls = [];
  const slots = [];
  const wrap = document.createElement("div");
  wrap.className = "pv";
  const sized = [];
  const boxes = [];
  const edits = { ...fields };
  let editing = false;
  for (const pg of all) {
    if (pg.kind === "text") { wrap.append(textPart(pg)); continue; }
    const i = boxes.length;
    const box = document.createElement("div");
    box.className = "pv-page";
    box.style.aspectRatio = `${pg.w} / ${pg.h}`;
    box.setAttribute("aria-label", t("Page {0}", pg.n || i + 1));
    const img = document.createElement("img");
    img.alt = "";
    img.decoding = "async";
    img.loading = i < 2 ? "eager" : "lazy";
    img.draggable = false;
    if (pg.img) { const u = URL.createObjectURL(pg.img); urls.push(u); img.src = u; }
    box.append(img);
    // reading order: top to bottom; lines beside each other by their direction's start
    const lines = [...(pg.lines || [])].sort((a, b) => (Math.abs(a.y0 - b.y0) > Math.min(a.size, b.size) * 0.5 ? a.y0 - b.y0
      : a.dir === "rtl" ? b.x1 - a.x1 : a.x0 - b.x0));
    for (const l of lines) {
      const line = document.createElement("div");
      line.className = `pv-line${l.unsure ? " pv-keep" : ""}`;
      line.dir = l.dir === "rtl" ? "rtl" : "ltr";
      if (lang && l.dir === "rtl") line.lang = lang;
      const s = line.style;
      s.left = `${l.x0 / 10}%`;
      s.width = `${Math.max(0.5, (l.x1 - l.x0) / 10)}%`;
      s.top = `${l.y0 / 10}%`;
      s.height = `${Math.max(0.5, (l.y1 - l.y0) / 10)}%`;
      s.setProperty("--pv-s", String(l.size || 10));
      if (l.color && !l.unsure) s.color = l.color;
      const text = document.createElement("span");
      text.className = "pv-t";
      text.textContent = l.t;
      line.append(text);
      box.append(line);
      if (isWordy(l.t)) slots.push({ el: text, text: l.t });
      sized.push({ line, text });
    }
    // the page's own ink (the colour most of its lines were printed in): the lines drawn again under answers. The
    // answers themselves are pen blue (--pen, the owner's 14B)
    const inks = new Map();
    for (const l of pg.lines || []) if (l.color) inks.set(l.color, (inks.get(l.color) || 0) + 1);
    const ink = [...inks].sort((p, q) => q[1] - p[1])[0];
    if (ink) box.style.setProperty("--pv-ink", ink[0]);
    boxes.push(box);
    wrap.append(box);
  }
  host.append(wrap);
  /** A Word or text file among the pages: its name, then its paragraphs, their words tappable as the pages' are. */
  function textPart(part) {
    const el = document.createElement("section");
    el.className = "pv-text";
    if (lang) el.lang = lang;
    const name = document.createElement("div");
    name.className = "pv-text-name";
    name.textContent = part.name || "";
    el.append(name);
    let para = null;
    for (const l of part.text || []) {
      if (!para || l.para || l.heading) {
        para = document.createElement(l.heading ? "h3" : "p");
        el.append(para);
      } else para.append(document.createElement("br"));
      const span = document.createElement("span");
      span.textContent = l.t;
      span.dir = "auto";
      para.append(span);
      if (isWordy(l.t)) slots.push({ el: span, text: l.t });
    }
    return el;
  }
  const out = document.createElement("button");
  out.type = "button";
  out.className = "btn pv-out";
  out.hidden = true;
  out.innerHTML = `${icon("page", 18)} <span></span>`;
  out.lastElementChild.textContent = t("Whole page");
  host.append(out);

  /** Page `i`'s places to answer drawn again: typing boxes, or while editing, boxes to move, size and take off. */
  function drawFields(i) {
    const box = boxes[i];
    for (const el of box.querySelectorAll("[data-field]")) el.remove();
    for (const f of fieldsOf(pages[i], edits)) box.append(editing ? editEl(i, f) : fieldEl(f));
  }
  /** Page `i`'s places changed to `list`: kept (onFields) and drawn. */
  function setFields(i, list) {
    const n = String(pages[i].n);
    edits[n] = list;
    onFields(n, list);
    drawFields(i);
  }

  const place = (el, f) => {
    el.style.left = `${f.x0 / 10}%`;
    el.style.top = `${f.y0 / 10}%`;
    el.style.width = `${Math.max(1, (f.x1 - f.x0) / 10)}%`;
    el.style.height = `${Math.max(1, (f.y1 - f.y0) / 10)}%`;
    el.dataset.field = f.id;
    return el;
  };

  /** A place to answer: a box to type in over the page's own line, box or cell, or a box to tick. */
  function fieldEl(f) {
    if (f.kind === "tick") {
      const b = place(document.createElement("button"), f);
      b.type = "button";
      b.className = "pv-tick";
      const paint = () => { const on = answers[f.id] === "x"; b.setAttribute("aria-pressed", String(on)); b.textContent = on ? "✓" : ""; };
      b.setAttribute("aria-label", t("Tick box"));
      b.onclick = () => { answers[f.id] = answers[f.id] === "x" ? "" : "x"; paint(); onAnswer(f.id, answers[f.id]); };
      paint();
      return b;
    }
    const area = place(document.createElement("textarea"), f);
    area.className = `pv-field pv-${f.kind}${f.ruled ? " pv-ruled" : ""}`;
    const lines = Math.max(1, f.lines || 1);
    area.rows = lines;
    area.dir = f.dir === "rtl" ? "rtl" : "ltr";
    if (lang) area.lang = lang;
    area.spellcheck = false;
    area.setAttribute("autocomplete", "off");
    area.setAttribute("aria-label", t("Your answer"));
    // one line of writing a line of the page: the letters sit on the page's own line
    area.style.setProperty("--pv-pitch", String((f.y1 - f.y0) / lines));
    area.value = answers[f.id] || "";
    const direction = () => { const d = dirOf(area.value); if (d) area.dir = d; };
    direction();
    area.addEventListener("input", () => { direction(); answers[f.id] = area.value; onAnswer(f.id, area.value); });
    area.addEventListener("keydown", (e) => {
      if (e.key !== "Enter" || e.shiftKey || lines > 1) return;
      e.preventDefault(); // (a one-line blank: Enter goes on to the next place to answer)
      const all = [...wrap.querySelectorAll(".pv-field")];
      const next = all[all.indexOf(area) + 1];
      if (next) next.focus(); else area.blur();
    });
    return area;
  }

  /** A place to answer while editing: drag it to move it, its corner to size it, × to take it off. */
  function editEl(i, f) {
    const el = place(document.createElement("div"), f);
    el.className = `pv-edit${f.own ? " pv-own" : ""}${f.kind !== "tick" && f.lines > 1 ? " pv-ruled" : ""}`;
    el.style.setProperty("--pv-pitch", String((f.y1 - f.y0) / Math.max(1, f.lines || 1)));
    const said = answers[f.id];
    if (said && said !== "x") {
      const tx = document.createElement("span");
      tx.className = "pv-edit-t";
      tx.dir = dirOf(said) || (f.dir === "rtl" ? "rtl" : "ltr");
      if (lang) tx.lang = lang;
      tx.textContent = said;
      el.append(tx);
    } else if (said === "x") el.append("✓");
    const del = document.createElement("button");
    del.type = "button";
    del.className = "pv-del";
    del.innerHTML = icon("close", 14);
    del.setAttribute("aria-label", t("Remove this answer space"));
    del.onclick = (e) => { e.stopPropagation(); remove(i, f); };
    const corner = document.createElement("span");
    corner.className = "pv-size";
    corner.setAttribute("aria-hidden", "true");
    el.append(del, corner);
    // (a drag: in thousandths of the page, from how far the finger or mouse went; kept when let go)
    el.addEventListener("pointerdown", (e) => {
      if (e.button > 0 || e.target === del || del.contains(e.target)) return;
      e.preventDefault();
      const size = e.target === corner;
      const r = boxes[i].getBoundingClientRect();
      const x = e.clientX, y = e.clientY;
      const pitch = (f.y1 - f.y0) / Math.max(1, f.lines || 1);
      let now = f;
      const id = e.pointerId;
      el.classList.add("pv-moving");
      // (the moves are heard on the window, so a fast drag that leaves the box still moves it)
      const move = (m) => {
        if (m.pointerId !== id) return;
        now = moveField(f, ((m.clientX - x) / r.width) * 1000, ((m.clientY - y) / r.height) * 1000, { size, pitch });
        place(el, now);
        el.classList.toggle("pv-ruled", now.kind !== "tick" && now.lines > 1);
      };
      const up = (m) => {
        if (m.pointerId !== id) return;
        window.removeEventListener("pointermove", move);
        window.removeEventListener("pointerup", up);
        window.removeEventListener("pointercancel", up);
        el.classList.remove("pv-moving");
        if (now === f) return;
        setFields(i, fieldsOf(pages[i], edits).map((g) => (g.id === f.id ? now : g)));
      };
      window.addEventListener("pointermove", move);
      window.addEventListener("pointerup", up);
      window.addEventListener("pointercancel", up);
    });
    return el;
  }

  /** Take place `f` off page `i` at once, its answer with it; Undo puts both back. */
  function remove(i, f) {
    const before = fieldsOf(pages[i], edits);
    const said = answers[f.id];
    setFields(i, before.filter((g) => g.id !== f.id));
    if (said) { answers[f.id] = ""; onAnswer(f.id, ""); }
    toast(t("Answer space removed"), { action: { label: t("Undo"), run: () => {
      const now = fieldsOf(pages[i], edits);
      // (a place added since may have its id: the one put back gets a new one, with its answer)
      const id = now.some((g) => g.id === f.id) ? nextFieldId(pages[i].n, pages[i].fields, now, before) : f.id;
      setFields(i, [...now, { ...f, id }].sort((a, b) => a.y0 - b.y0 || a.x0 - b.x0));
      if (said) { answers[id] = said; onAnswer(id, said); drawFields(i); }
    } } });
  }

  // --pv-k: a thousandth of the page's height in pixels, set from the page's width (the pages keep their shape)
  const setK = () => {
    for (const [i, box] of boxes.entries()) {
      const w = box.clientWidth;
      const pg = pages[i];
      if (w && pg) box.style.setProperty("--pv-k", `${(w * pg.h / pg.w) / 1000}px`);
    }
  };
  // Each line filled to its box once (the words are drawn first: their spans change nothing of the width)
  let fitted = false;
  const fit = () => {
    if (fitted) return;
    const boxW = boxes.length ? boxes[0].clientWidth : 0;
    if (!boxW) return;
    fitted = true;
    for (const { line, text } of sized) {
      text.style.transform = "";
      const want = line.clientWidth;
      const got = text.getBoundingClientRect().width;
      const { stretch, shrink } = fitLine(want, got);
      if (shrink !== 1) line.style.setProperty("--pv-shrink", String(shrink));
      text.style.transform = `scaleX(${stretch})`;
    }
  };

  // ---------------------------------------------------------------- double-tap zoom, phones only
  let zoom = 1;
  /** Zoom to `z` (1: the whole page), keeping the point (`x`, `y`) on page `i` (`fx`, `fy`: its share of the page)
   *  where it was on screen; `left` (thousandths) puts that part of the page at the screen's left edge instead. */
  function zoomTo(z, i, fx, fy, x, y, left = null) {
    zoom = z;
    wrap.classList.toggle("pv-zoomed", z > 1);
    wrap.style.setProperty("--pv-zoom", String(z));
    out.hidden = z <= 1;
    setK();
    const r = boxes[i].getBoundingClientRect();
    const sc = scrollerOf(wrap);
    sc.scrollTop += r.top + fy * r.height - y;
    // (the pages start at the left of what scrolls across)
    wrap.scrollLeft = left === null ? wrap.scrollLeft + r.left + fx * r.width - x : (left / 1000) * r.width;
  }
  /** Where (`x`, `y`) on screen falls: the page and its share across and down. */
  const pointAt = (x, y) => {
    for (const [i, box] of boxes.entries()) {
      const r = box.getBoundingClientRect();
      if (y >= r.top && y <= r.bottom) return { i, fx: (x - r.left) / r.width, fy: (y - r.top) / r.height };
    }
    return null;
  };
  function toggleZoom(x, y) {
    const at = pointAt(x, y);
    if (!at) return;
    if (zoom > 1) { zoomTo(1, at.i, at.fx, at.fy, x, y); return; }
    const b = blockAt(pages[at.i].lines, at.fx * 1000, at.fy * 1000);
    zoomTo(zoomFor(b), at.i, at.fx, at.fy, x, y, b ? Math.max(0, b.x0 - 20) : null);
  }
  out.onclick = () => {
    const w = wrap.getBoundingClientRect();
    const sc = scrollerOf(wrap);
    const mid = Math.min(window.innerHeight / 2, sc === document.scrollingElement ? window.innerHeight / 2 : sc.getBoundingClientRect().top + sc.clientHeight / 2);
    const at = pointAt(w.left + w.width / 2, mid);
    if (at) zoomTo(1, at.i, at.fx, at.fy, w.left + w.width / 2, mid); else zoomTo(1, 0, 0, 0, 0, 0);
  };

  // Two fingers zoom the pages, up to 5 times, around the point between them (the app itself never zooms).
  let pinch = null; // {d, z, i, fx, fy, frame}
  const spread = (ts) => Math.hypot(ts[0].clientX - ts[1].clientX, ts[0].clientY - ts[1].clientY);
  const between = (ts) => [(ts[0].clientX + ts[1].clientX) / 2, (ts[0].clientY + ts[1].clientY) / 2];
  wrap.addEventListener("touchstart", (e) => {
    if (editing || e.touches.length !== 2) { pinch = null; return; }
    const at = pointAt(...between(e.touches));
    if (last) { clearTimeout(last.timer); last = null; }
    pinch = at ? { d: Math.max(1, spread(e.touches)), z: zoom, ...at, frame: 0 } : null;
  }, { passive: true });
  wrap.addEventListener("touchmove", (e) => {
    if (!pinch || e.touches.length !== 2) return;
    if (e.cancelable) e.preventDefault();
    const z = pinchZoom(pinch.z, spread(e.touches) / pinch.d);
    const [x, y] = between(e.touches);
    cancelAnimationFrame(pinch.frame);
    const p = pinch;
    p.frame = requestAnimationFrame(() => zoomTo(z, p.i, p.fx, p.fy, x, y));
  }, { passive: false });

  const phone = isPhone();
  let last = null; // the tap before: {at, x, y, timer, el}
  let replaying = false;
  const onTap = (e) => {
    if (replaying || editing || !phone) return;
    if (e.target.closest(".pv-field, .pv-tick")) return; // (a place to answer: its own taps)
    const now = Date.now();
    if (last && now - last.at < TAP_WAIT && Math.hypot(e.clientX - last.x, e.clientY - last.y) < 40) {
      clearTimeout(last.timer);
      last = null;
      e.stopPropagation(); e.preventDefault();
      toggleZoom(e.clientX, e.clientY);
      return;
    }
    if (last) clearTimeout(last.timer);
    const word = e.target.closest(".w");
    last = { at: now, x: e.clientX, y: e.clientY, timer: 0 };
    if (!word || zoom > 1) return; // (zoomed in: a word's popup opens at once, as everywhere else)
    // the whole page: the popup waits a moment, in case this is the start of a double-tap
    e.stopPropagation(); e.preventDefault();
    const { clientX, clientY } = e;
    last.timer = setTimeout(() => {
      last = null;
      if (!word.isConnected) return;
      replaying = true;
      try { word.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true, clientX, clientY, detail: 1 })); } finally { replaying = false; }
    }, TAP_WAIT);
  };
  if (phone) {
    wrap.classList.add("pv-phone");
    wrap.addEventListener("click", onTap, true);
    wrap.addEventListener("dblclick", (e) => { if (!e.target.closest(".pv-field")) e.preventDefault(); });
  }

  for (const i of boxes.keys()) drawFields(i); // (the places to answer, once all they use is set up)
  const ro = typeof ResizeObserver === "function" ? new ResizeObserver(() => setK()) : null;
  if (ro) ro.observe(wrap); else window.addEventListener("resize", setK);
  setK();
  return {
    slots,
    /** Fit each line to its box: after the words are drawn (lessonWords.paint) and the page is on screen. */
    fit: () => { setK(); fitted = false; requestAnimationFrame(() => fit()); },
    /** The answer in place `id` changed from outside (a choice's other box, 17B): kept and shown. */
    set(id, value) {
      answers[id] = value;
      const el = [...wrap.querySelectorAll("[data-field]")].find((x) => x.dataset.field === id);
      if (!el || editing) return;
      if (el.classList.contains("pv-tick")) { el.setAttribute("aria-pressed", String(value === "x")); el.textContent = value === "x" ? "✓" : ""; }
      else if (document.activeElement !== el) el.value = value || "";
    },
    /** Editing the places to answer (true) or answering in them (false). */
    edit(on) {
      editing = !!on;
      if (editing && zoom > 1) zoomTo(1, 0, 0, 0, 0, 0);
      wrap.classList.toggle("pv-editing", editing);
      for (const i of boxes.keys()) drawFields(i);
    },
    /** A new place to answer in the middle of the part of the pages on screen (the page most in view). */
    add() {
      const sc = scrollerOf(wrap);
      const top = sc === document.scrollingElement ? 0 : sc.getBoundingClientRect().top;
      const bottom = sc === document.scrollingElement ? window.innerHeight : top + sc.clientHeight;
      let best = null;
      for (const [i, box] of boxes.entries()) {
        const r = box.getBoundingClientRect();
        const seen = Math.min(r.bottom, bottom, window.innerHeight) - Math.max(r.top, top, 0);
        if (seen > 0 && (!best || seen > best.seen)) best = { i, r, seen, mid: (Math.max(r.top, top, 0) + Math.min(r.bottom, bottom, window.innerHeight)) / 2 };
      }
      if (!best) best = { i: 0, r: boxes[0].getBoundingClientRect(), mid: boxes[0].getBoundingClientRect().top + 100 };
      const { i, r } = best;
      const list = fieldsOf(pages[i], edits);
      const f = newField(pages[i], 500, ((best.mid - r.top) / r.height) * 1000, list);
      setFields(i, [...list, f]);
      return f;
    },
    close() {
      if (ro) ro.disconnect(); else window.removeEventListener("resize", setK);
      if (last) clearTimeout(last.timer);
      for (const u of urls) URL.revokeObjectURL(u);
      wrap.remove();
      out.remove();
    },
  };
}
