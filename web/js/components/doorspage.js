// Content's first screen as doors (prototype "content_doors", doors.js): what was played or read last with one big
// Continue, then the doors. With nothing to continue, the next common words take its place, so a new learner has one
// clear thing to start with. Also the "⋯" at the top of Content's pages, which holds the top bar's rarer buttons there.
// Shared by every version.

import { api, h } from "../app.js";
import { icon } from "../icons.js";
import { feature } from "../prototype.js";
import { t, uiLanguage } from "../i18n.js";
import { langAttrs } from "../languages.js";
import { fraction, leftLabel } from "../progress.js";
import { basicsId, progress, unitsOf } from "../coursedata.js";
import { courseFileUrl } from "../coursecards.js";
import { knownOf } from "./courseknown.js";
import { inProgress } from "./continuecard.js";
import { openModal } from "./modal.js";
import { isNetflix } from "../netflix.js";
import { bigCover, doorHref, lineOf } from "../doors.js";

/** One door: its icon, its name, and what is behind it. */
function doorLink(d, names) {
  const a = h(`<a class="door${d.wide ? " wide" : ""}" data-door="${d.key}" href="${doorHref(d)}">
    ${icon(d.icon, 24)}<span class="door-text"><span class="door-name"></span><span class="door-in"></span></span></a>`);
  a.querySelector(".door-name").textContent = t(d.label);
  if (names.length) a.querySelector(".door-in").textContent = lineOf(names, uiLanguage());
  else a.querySelector(".door-in").remove();
  return a;
}

/** What to carry on with: its picture, its title, what is left, and the screen's one main button. */
function continueBand(item) {
  const el = h(`<section class="dr-go"><a class="dr-pic" tabindex="-1" aria-hidden="true"></a>
    <div class="dr-line"><div class="dr-text"><h2 dir="auto"></h2><p class="dr-left"></p><div class="progress"><i></i></div></div>
      <a class="btn primary">${icon("play", 20)} <span>${t("Continue")}</span></a></div></section>`);
  for (const a of el.querySelectorAll("a")) a.href = `#/episode/${item.id}`;
  el.querySelector("h2").textContent = item.title || "";
  el.querySelector(".dr-left").textContent = leftLabel(item);
  el.querySelector("i").style.width = `${Math.round(fraction(item) * 100)}%`;
  const pic = el.querySelector(".dr-pic");
  if (!item.cover) { pic.remove(); return el; } // (a web page with no picture: its title is enough)
  const img = h(`<img alt="" referrerpolicy="no-referrer">`);
  img.onload = () => pic.classList.toggle("whole", img.naturalWidth / img.naturalHeight < 1.3); // (a square cover is shown whole)
  img.onerror = () => { if (img.getAttribute("src") !== item.cover) img.src = item.cover; else pic.remove(); };
  img.src = bigCover(item.cover);
  pic.append(img);
  return el;
}

/** A smaller line for something else in progress (a wide screen has room for two). */
function alsoRow(item) {
  const a = h(`<a class="dr-also" href="#/episode/${item.id}"><span class="dr-thumb"></span><span><b dir="auto"></b><small></small></span></a>`);
  if (item.cover) { const img = h(`<img alt="" referrerpolicy="no-referrer">`); img.src = item.cover; a.querySelector(".dr-thumb").append(img); }
  else a.querySelector(".dr-thumb").innerHTML = icon(item.kind === "page" ? "page" : item.kind === "video" ? "video" : "podcast", 24);
  a.querySelector("b").textContent = item.title || "";
  a.querySelector("small").textContent = leftLabel(item);
  return a;
}

/** The common words of the language: how many are known or in the cards, and the next set's first word (null: no list). */
async function wordsNow(lang, variety) {
  const id = basicsId(lang, variety);
  const r = await fetch(courseFileUrl(`${id}/course.json`), { cache: "no-cache" });
  if (!r.ok) return null;
  const course = await r.json();
  const p = progress(course, await api("/vocab").catch(() => []));
  const have = new Set(p.have);
  if (feature("course_known")) { try { for (const n of await knownOf(course.words || [], lang, course, id)) have.add(n); } catch { /* the cards alone */ } }
  const next = unitsOf(course).find((u) => u.ready && u.words.length && u.words.some((w) => !have.has(w.n)));
  return { have: have.size, planned: p.planned, next: next && next.n, word: next && next.words.find((w) => !have.has(w.n)) };
}

/** The next common words, for somebody with nothing to carry on with. */
function wordsBand(w, lang) {
  const el = h(`<section class="dr-words"><p class="dr-word" ${langAttrs(lang)} translate="no"></p><p class="dr-means" translate="no"></p>
    <h2></h2><a class="btn primary" href="#/library?show=courses&unit=next"></a></section>`);
  el.querySelector(".dr-word").textContent = w.word.word;
  el.querySelector(".dr-means").textContent = w.word.meaning || w.word.translation || "";
  const head = el.querySelector("h2");
  if (w.have) head.remove(); else head.textContent = t("Start with your first 50 words");
  el.querySelector("a").textContent = w.have ? t("Continue: Frequency {0}", w.next) : t("Start");
  return el;
}

/**
 * Draw the first screen into `box`. `doors`: the learner's doors (doors.js doorsFor), `nameOf(kind)`: a section's name,
 * `lang`: the language being learned, `variety`: the kind of Arabic chosen for Words. `dli`: a DLI student's own language
 * (their start is their course, whose door comes first: no common words on top). `movies`: Movies/TV is there to carry on.
 */
export async function doorsPage(box, { doors, nameOf, lang, variety = "", dli = false, movies = true }) {
  const going = (await inProgress(movies ? 3 : 12).catch(() => [])).filter((x) => movies || !isNetflix(x.ep)).slice(0, 3);
  const page = h(`<div class="dr-page"><div class="dr-top"></div><nav class="doors" aria-label="${t("Content")}"></nav></div>`);
  const top = page.querySelector(".dr-top");
  for (const d of doors) page.querySelector(".doors").append(doorLink(d, (d.holds || d.kinds).map(nameOf)));
  if (going.length) {
    top.append(continueBand(going[0]));
    if (going.length > 1) {
      const also = h(`<section class="dr-others"><h2></h2><div></div></section>`);
      also.querySelector("h2").textContent = t("Also in progress");
      also.querySelector("div").append(...going.slice(1).map(alsoRow));
      top.append(also);
    }
  } else if (!dli) top.classList.add("waiting"); // (the words' place is kept while they arrive, so the doors don't jump)
  box.replaceChildren(page);
  const learn = page.querySelector('[data-door="learn"]');
  if (!learn && going.length) return;
  const w = learn ? await wordsNow(lang, variety).catch(() => null) : null;
  if (learn && w && w.planned) {
    const bar = h(`<span class="door-bar" role="progressbar" aria-valuemin="0" aria-valuemax="${w.planned}" aria-valuenow="${w.have}"><i></i></span>`);
    bar.querySelector("i").style.width = `${Math.min(100, Math.max(w.have ? 1 : 0, (w.have / w.planned) * 100))}%`;
    bar.setAttribute("aria-label", t("Words"));
    learn.append(bar);
  }
  if (!going.length) {
    top.classList.remove("waiting");
    if (w && w.word && !dli) top.append(wordsBand(w, lang)); else top.remove();
  }
}

/** The "⋯" in the top bar, shown on Content's own pages only (libraryhome.css): the buttons it stands for stay in the
 *  bar, out of sight there, and are pressed from its sheet, so each does what it always did. */
export function mountMore() {
  const bar = document.querySelector(".topbar");
  if (!bar || bar.querySelector(".top-more")) return;
  const b = h(`<button type="button" class="ghost icon top-more" title="More" aria-label="More" aria-haspopup="menu">${icon("more", 24)}</button>`);
  b.onclick = () => {
    const box = openModal({ cls: "item-sheet-back", cross: false });
    const list = h(`<div class="is-acts" role="menu"></div>`);
    for (const [sel, ic] of [[".top-help", icon("question", 24)], [".top-refresh", icon("refresh", 24)], [".top-install", ""]]) {
      // (the computer app has no sync button at the top: it was under the side list, so the page's own is pressed)
      const button = bar.querySelector(sel) || (sel === ".top-refresh" && document.querySelector(".library.as-doors #refresh"));
      if (!button) continue;
      const row = h(`<button type="button" role="menuitem" class="is-act">${ic || button.querySelector("svg")?.outerHTML || ""}<span></span></button>`);
      row.querySelector("span").textContent = button.getAttribute("aria-label") || button.title;
      row.onclick = () => { box.close(); button.click(); };
      list.append(row);
    }
    box.body.append(list);
    list.querySelector("button")?.focus({ preventScroll: true });
  };
  bar.append(b);
}
