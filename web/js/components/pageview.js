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

import { t } from "../i18n.js";
import { fitLine, isWordy } from "../pagelayout.js";

/**
 * Draw `pages` (pagestore.js) into `host`. Returns {slots, close}: slots = [{el, text}] in reading order (page by
 * page, top to bottom), for lessonWords.paint.
 */
export function pageView(host, pages, { lang = "" } = {}) {
  const urls = [];
  const slots = [];
  const wrap = document.createElement("div");
  wrap.className = "pv";
  const sized = [];
  for (const [i, pg] of pages.entries()) {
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
    wrap.append(box);
  }
  host.append(wrap);

  // --pv-k: a thousandth of the page's height in pixels, set from the page's width (the pages keep their shape)
  const setK = () => {
    for (const box of wrap.children) {
      const w = box.clientWidth;
      const pg = pages[[...wrap.children].indexOf(box)];
      if (w && pg) box.style.setProperty("--pv-k", `${(w * pg.h / pg.w) / 1000}px`);
    }
  };
  // Each line filled to its box once (the words are drawn first: their spans change nothing of the width)
  let fitted = false;
  const fit = () => {
    if (fitted) return;
    const boxW = sized.length ? sized[0].line.closest(".pv-page").clientWidth : 0;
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
  const ro = typeof ResizeObserver === "function" ? new ResizeObserver(() => setK()) : null;
  if (ro) ro.observe(wrap); else window.addEventListener("resize", setK);
  setK();
  return {
    slots,
    /** Fit each line to its box: after the words are drawn (lessonWords.paint) and the page is on screen. */
    fit: () => { setK(); fitted = false; requestAnimationFrame(() => fit()); },
    close() {
      if (ro) ro.disconnect(); else window.removeEventListener("resize", setK);
      for (const u of urls) URL.revokeObjectURL(u);
      wrap.remove();
    },
  };
}
