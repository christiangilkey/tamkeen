// "What's new" after an update (prototype notes_card; Chris, 2026-12-30: "I also think our release notes section pop up
// should be remade and look better more flashy and non intrusive"). In place of versionbanner.js's bar:
//   the card   one small card at the edge (a phone: above the tabs; a computer: the lower right corner), a boss moving in his
//              own place. It waits until one is on a main page with nothing under way. It covers no button: on a phone it
//              has a place of its own between the page and the tabs (the page is that much shorter while it is there), on a
//              computer it floats where nothing to press lies under it. It goes by itself after 12 s, with its x or with a
//              swipe. It comes once, never again by itself.
//   the page   "See what's new": the scene wide on top, the first three lines big with a picture, the rest as a list.
//              Afterwards it is found in Settings, Changelog (components/changelog.js).
// Pictures and styles are loaded only when one of the two shows (screenshots/notes, game-art/notes, css/notescard.css).

import { h } from "./app.js";
import { icon } from "./icons.js";
import { t } from "./i18n.js";
import { busyReason } from "./webupdate.js";
import { linesOf, whatsNew } from "./whatsnew.js";

const WAITS = "tamkeenNotesCard"; // (the version before the update, kept until the card has been seen)
export const STAY_MS = 12000;     // it goes by itself after this long (not while touched or pointed at)
const LOOK_MS = 600;              // how often a calm moment is looked for
const QUIET_MS = 2000;            // the card comes, and goes by itself, only when nothing was touched for this long
const MAIN = /^#?\/?(library|vocab|friends)?$/; // Games, Content, Vocab, Friends
const PRESSED = "a, button, input, textarea, select, label, summary, [role=button], [role=tab], [role=link], [tabindex]:not([tabindex='-1'])";

/** What a version shows: `line` on the card; `scene` and the pictures beside its first lines, from the game. */
const LOOKS = {
  "1.0.0": { line: "12 bosses, a rebuilt combat system and a mountain of new textures.", pics: ["main", "combat", "textures"] },
};
const SCENE = "scene", BOSS = "boss"; // (the ground of the Ifrit's ring in Ember Springs, and he himself: 8 frames of 128)
// (he is drawn art, in game-art; the others are screenshots of the running game, with its light: web/screenshots/README.md)
const art = (name) => new URL(name === BOSS ? "../game-art/notes/boss.png" : `../screenshots/notes/${name}.webp`, import.meta.url).href;
const still = () => typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;

// The last touch, key or scroll: the page's lower edge moves when the card comes or goes, and no tap may land on something else for it.
let touched = 0;
const TOUCHES = ["pointerdown", "pointermove", "pointerup", "touchmove", "wheel", "keydown", "scroll"];
const touch = () => { touched = performance.now(); };
const listen = (on) => { for (const k of TOUCHES) document[on ? "addEventListener" : "removeEventListener"](k, touch, { capture: true, passive: true }); };
const quiet = () => performance.now() - touched >= QUIET_MS;

/** Is this a moment for the card? A main page, in front, nothing under way: no card, fight, call, popup, typing, playing. */
export function calm(doc = document, hash = location.hash) {
  if (!MAIN.test(hash) || doc.visibilityState === "hidden" || doc.fullscreenElement || busyReason(doc)) return false;
  if (doc.querySelector(".vc-full, .version-banner, .toast")) return false;
  for (const e of doc.querySelectorAll("[role=dialog], [role=menu], .lvh-status")) if (e.getClientRects().length) return false;
  const a = doc.activeElement;
  return !(a && (/^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName) || a.isContentEditable));
}

let styled = null;
function styles() {
  return styled ||= new Promise((done) => {
    const l = document.createElement("link");
    l.rel = "stylesheet"; l.href = new URL("../css/notescard.css", import.meta.url).href;
    l.onload = l.onerror = done;
    document.head.append(l);
  });
}
const ready = (name) => new Promise((done) => { const i = new Image(); i.onload = () => done(true); i.onerror = () => done(false); i.src = art(name); });

/** The living picture: a boss's place drifting slowly, the boss breathing in it. */
function scene() {
  const el = h(`<div class="nc-scene" aria-hidden="true"><div class="nc-place"></div><div class="nc-boss"></div></div>`);
  el.querySelector(".nc-place").style.backgroundImage = `url("${art(SCENE)}")`;
  const b = el.querySelector(".nc-boss");
  b.style.backgroundImage = `url("${art(BOSS)}")`;
  return el;
}

/** After an update from `last` to `version`: remember it until seen, and wait for a calm moment. */
export function offerNotes(version, last, { store = globalThis.localStorage } = {}) {
  try { if (last) store.setItem(WAITS, last); last = store.getItem(WAITS); } catch { return; }
  if (!last) return;
  let calmFor = 0, tries = 0, busy = false;
  touch(); listen(true);
  const timer = setInterval(async () => {
    calmFor = calm() && quiet() ? calmFor + 1 : 0;
    if (calmFor < 2 || busy) return;
    busy = true;
    const [, a, b] = await Promise.all([styles(), ready(SCENE), ready(BOSS)]);
    // (offline, something began meanwhile, or a computer's page with no free spot: later; after a while it takes its own place there too)
    const card = a && b && calm() && quiet() ? showCard(version, whatsNew(last, version), { own: innerWidth < 600 || ++tries > 24 }) : null;
    busy = false;
    if (!card) return;
    clearInterval(timer);
    try { store.removeItem(WAITS); } catch { /* storage off */ }
  }, LOOK_MS);
}

/** Would `box` {left, top, right, bottom} lie over something one can press? */
function covers(box, own) {
  for (const e of document.querySelectorAll(PRESSED)) {
    if (own.contains(e)) continue;
    const r = e.getBoundingClientRect();
    if (r.width < 2 || r.height < 2 || r.right <= box.left || r.left >= box.right || r.bottom <= box.top || r.top >= box.bottom) continue;
    if (e.checkVisibility && !e.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true })) continue;
    return true;
  }
  return false;
}

/** The card itself, or null when every spot for it would lie over a button. `own`: a place of its own under the page instead. */
export function showCard(version, lines, { own = innerWidth < 600 } = {}) {
  document.querySelector(".nc-card")?.remove();
  const el = h(`<section class="nc-card"><div class="nc-words"><strong class="nc-name" translate="no"></strong><p class="nc-line" role="status"></p>
    <button type="button" class="primary nc-see"></button></div><button type="button" class="nc-x">${icon("close", 20)}</button></section>`);
  const $ = (s) => el.querySelector(s), look = LOOKS[version], said = look ? t(look.line) : t("Updated to version {0}", version);
  $(".nc-line").textContent = said; // (its size is measured with it)
  el.setAttribute("aria-label", t("What's new"));
  el.prepend(scene());
  $(".nc-name").textContent = `Tamkeen ${version}`;
  setTimeout(() => { $(".nc-line").textContent = said; }, 60); // (put in once it is there: then a screen reader says it)
  $(".nc-see").textContent = t("See what's new");
  $(".nc-x").setAttribute("aria-label", t("Close"));
  el.style.visibility = "hidden";
  const view = document.getElementById("view"); own = own && !!view;
  el.classList.toggle("own", own);
  if (own) view.after(el); else document.body.append(el);

  // floating: where it covers nothing, over the lower edge at either side, else a little higher
  const bar = document.querySelector(".tabbar"), top = document.querySelector(".topbar"), gap = 12, b = bar && bar.getBoundingClientRect();
  const floor = b && b.height ? b.top : innerHeight, roof = top ? top.getBoundingClientRect().bottom : 0, w = el.offsetWidth, tall = el.offsetHeight;
  const rtl = getComputedStyle(el).direction === "rtl", ends = [innerWidth - w - gap, gap]; if (rtl) ends.reverse();
  let spot = own ? { left: el.getBoundingClientRect().left } : null;
  for (let up = 0; !spot && floor - gap - tall - up > roof + gap && up <= innerHeight * 0.4; up += 16) for (const left of ends) {
    const y = floor - gap - tall - up;
    if (!covers({ left, top: y, right: left + w, bottom: y + tall }, el)) { spot = { left, y }; break; }
  }
  if (!spot) { el.remove(); return null; }
  if (!own) { el.style.left = `${spot.left}px`; el.style.top = `${spot.y}px`; }
  el.style.visibility = ""; listen(true);
  const side = own ? (rtl ? -1 : 1) : spot.left > innerWidth - spot.left - w ? 1 : -1;
  if (!still() && el.animate) el.animate([{ transform: `translateX(${side * (w + gap * 2)}px)` }, { transform: "none" }], { duration: 320, easing: "cubic-bezier(.2, .9, .3, 1)" });

  el.inert = true; setTimeout(() => { el.inert = false; }, 400); // (a tap already on its way presses nothing on it)
  let left = STAY_MS, held = false, gone = false;
  const watch = setInterval(() => {
    if (!calm() && !el.contains(document.activeElement)) { go(); return; } // (something began: out of the way at once)
    if (!held && !el.contains(document.activeElement)) left -= 250;
    if (left <= 0 && quiet()) go();
  }, 250);
  function go(dir = side) {
    if (gone) return; gone = true; clearInterval(watch); document.removeEventListener("keydown", key);
    if (still() || !el.animate) { leave(); return; }
    el.animate([{}, { transform: `translateX(${dir * (w + gap * 2)}px)`, opacity: 0 }], { duration: 200, easing: "ease-in", fill: "forwards" }).onfinish = leave;
  }
  /** Gone, and nothing on the page moves: scrolled to its end, it keeps the room under it until one scrolls up; and for a
   * moment nothing can be pressed where the card was, so a second tap on its x doesn't open what lies there now. */
  function leave() {
    listen(false);
    if (!own) { el.remove(); return; }
    const top = view.scrollTop, r = el.getBoundingClientRect(), lid = document.createElement("div");
    const at = { top: view.getBoundingClientRect().bottom, bottom: r.bottom + gap };
    el.remove();
    const short = top - (view.scrollHeight - view.clientHeight);
    if (short > 0) {
      const room = document.createElement("div"); room.className = "nc-room"; room.style.height = `${Math.ceil(short)}px`; view.append(room); view.scrollTop = top;
      const fit = () => { const need = view.scrollTop - (view.scrollHeight - room.offsetHeight - view.clientHeight); if (need <= 0 || !room.isConnected) { room.remove(); view.removeEventListener("scroll", fit); } };
      view.addEventListener("scroll", fit, { passive: true });
    }
    lid.className = "nc-lid"; lid.style.top = `${at.top}px`; lid.style.height = `${at.bottom - at.top}px`;
    document.body.append(lid); setTimeout(() => lid.remove(), 450);
  }
  const key = (e) => { if (e.key === "Escape" && el.contains(document.activeElement)) { e.preventDefault(); go(); } };
  document.addEventListener("keydown", key);
  el.onpointerenter = () => { held = true; }; el.onpointerleave = () => { held = false; };
  let from = null;
  el.onpointerdown = (e) => { from = e.target.closest("button") ? null : { x: e.clientX, id: e.pointerId }; if (from) { held = true; el.setPointerCapture(e.pointerId); } };
  el.onpointermove = (e) => { if (from) el.style.translate = `${e.clientX - from.x}px`; };
  el.onpointerup = el.onpointercancel = (e) => {
    if (!from) return; const by = e.clientX - from.x; from = null; held = false;
    if (e.type === "pointerup" && Math.abs(by) > 60) go(Math.sign(by)); else el.style.translate = "";
  };
  $(".nc-x").onclick = () => go();
  $(".nc-see").onclick = () => { go(); openNotes(version, lines); };
  return el;
}

/** The whole notes as a page over the app. `lines`: what is new (none given: this version's own). */
export async function openNotes(version, lines = linesOf(version)) {
  const [{ openModal }] = await Promise.all([import("./components/modal.js"), styles()]);
  const before = document.activeElement, look = LOOKS[version] || { pics: [] };
  const box = openModal({ cls: "nc-back", onClose: () => { (before && before.isConnected && before !== document.body && !before.closest(".nc-card") ? before : document.getElementById("view"))?.focus({ preventScroll: true }); } });
  const page = box.el.querySelector(".modal-box"), head = page.querySelector(".modal-head h2"), x = page.querySelector("[data-close]");
  page.setAttribute("aria-label", t("What's new in Tamkeen {0}", version));
  x.innerHTML = icon("close", 24); x.title = x.ariaLabel = t("Close");
  head.remove(); // (the page has its own, in the scene)
  const top = h(`<header class="nc-top"><div class="nc-title"><p></p><h2 translate="no"></h2></div></header>`);
  top.prepend(scene());
  top.querySelector("p").textContent = t("What's new"); top.querySelector("h2").textContent = `Tamkeen ${version}`;
  const big = h(`<ol class="nc-big"></ol>`), rest = h(`<ul class="nc-rest"></ul>`), n = look.pics.length;
  lines.forEach((line, i) => {
    const li = document.createElement("li"), p = document.createElement("p");
    // (a note in brackets at the end stands under its line, smaller)
    const s = t(line), m = i < n && /^(.*?[.。!?؟।]?)\s*([(（][^()（）]+[)）])\s*$/s.exec(s);
    p.textContent = m ? m[1] : s; li.append(p);
    if (i < n) {
      const img = document.createElement("img"); img.alt = ""; img.src = art(look.pics[i]); li.prepend(img);
      if (m) p.append(Object.assign(document.createElement("small"), { textContent: m[2] }));
      big.append(li);
    } else rest.append(li);
  });
  box.body.append(top);
  if (n) box.body.append(big);
  if (rest.children.length) { if (n) box.body.append(Object.assign(document.createElement("h3"), { textContent: t("Also new") })); box.body.append(rest); }
  page.addEventListener("keydown", (e) => { // (Tab stays in the page: the x, and the text, which the arrow keys then move)
    if (e.key !== "Tab") return; e.preventDefault(); (document.activeElement === x ? box.body : x).focus();
  });
  box.body.tabIndex = 0; x.focus({ preventScroll: true });
  if (!still()) sparkle(top);
  return box;
}

/** One short burst of teal light as the page opens; then it is gone. */
function sparkle(on) {
  const el = h(`<div class="nc-spark" aria-hidden="true"></div>`);
  on.append(el); setTimeout(() => el.remove(), 1200); // (in the page first: what isn't there yet doesn't move)
  for (let i = 0; i < 18; i++) {
    const s = document.createElement("i"), a = (i / 18) * Math.PI * 2, far = 60 + (i * 37) % 90;
    el.append(s);
    s.animate?.([{ transform: "translate(0, 0) scale(1)", opacity: 0 }, { opacity: 1, offset: 0.25 }, { transform: `translate(${Math.cos(a) * far * 1.6}px, ${Math.sin(a) * far}px) scale(.5)`, opacity: 0 }],
      { duration: 650 + (i % 5) * 60, delay: 120, easing: "ease-out", fill: "both" });
  }
}
