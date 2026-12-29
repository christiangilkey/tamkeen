// The first egg on the screen (prototype "first_egg"; the rules are firstegg.js): the box under the scene that says how far
// the egg is and what to do next, the six places waiting behind a lock, the answer anything else gives that would open one
// of them, and the moment it hatches. habitat.js draws the egg itself.

import { api, h, state as app, toast } from "../app.js";
import { gameOn } from "../components/gameswitch.js";
import { busyScreen } from "../components/ordinary.js";
import { feature } from "../prototype.js";
import { startWords } from "../review/startwords.js";
import { dliStart } from "../review/startlist.js";
import { studyLanguage } from "../languages.js";
import { t } from "../i18n.js";
import { cardsLeft, eggFirst, eggShare, everHatched, keepOpen, nextStep } from "./firstegg.js";
import { getGame, onGame, saveGame, sfx } from "./game.js";
import { iconEl } from "./render.js";
import { appAway } from "./away.js";
import { calm } from "./daylight-ui.js";

const WAITS = "tamkeen.game.firstEgg"; // this device has shown the egg waiting: its hatching is still to be seen here
const mark = (on) => { try { if (on) localStorage.setItem(WAITS, "1"); else localStorage.removeItem(WAITS); } catch { /* no storage: no moment */ } };
const marked = () => { try { return localStorage.getItem(WAITS) === "1"; } catch { return false; } };

const HOLD_MS = 1000;   // the egg rocks hard this long, then it hatches
const LOCKS_MS = 1350;  // then the locks come off
const SAID_MS = 3800;   // and the box gives its place to the level

/** Whether the games wait for the first egg now. */
export const eggLocked = () => feature("first_egg") && gameOn() && eggFirst(getGame());

let studying = false; // (the box's own flashcards are open: they close by themselves when it hatches)
let box = null; // the one on the screen (Games), or null
/** For everything that opens one of the six places: true (and the answer is given) while the first egg is still to hatch. */
export function hatchFirst() {
  if (!eggLocked()) return false;
  if (box && box.shown() && !busyScreen()) { box.nudge(); return true; }
  const here = /^#?\/?$/.test(location.hash);
  toast(t("Hatch your egg first"), here ? {} : { action: { label: t("Show me"), run: () => { location.hash = "#/"; } } });
  return true;
}

/** What the box says for a step (firstegg.js nextStep): [heading, line, button]. The number is always what is still needed,
 * never the size of a list or of the day's pile (the owner, 2026-12-29). */
export function wordsFor(step) {
  const one = step.n === 1, n = step.n;
  const near = step.near ? t("Your egg is about to hatch") : "";
  switch (step.id) {
    case "words": return [t("Learn words to hatch your egg"), one ? t("Just 1 flashcard to go.") : t("Just {0} flashcards to go.", n), t("Get my first words")];
    case "cards": return [near || t("Study cards to hatch your egg"), one ? t("1 flashcard to go") : t("{0} flashcards to go", n), t("Study flashcards")];
    case "save": return [near || t("Save words to hatch your egg"), one ? t("1 new word to go, as you read or listen") : t("{0} new words to go, as you read or listen", n), t("Find something to read")];
    default: return [near || t("Your egg hatches when you study"), t("Look up words as you read or listen."), t("Find something to read")];
  }
}

/**
 * The box, in the habitat's card. `el`: the card; `hud`: what is under the scene; `hatch()`: play the hatching in the scene;
 * `repaint()`: draw the counters again. Returns {update, holding, nudge, active, dispose}; null with the switch off.
 */
export function mountFirstEgg({ el, hud, hatch, repaint }) {
  if (!feature("first_egg")) return null;
  const game = getGame();
  if (!eggFirst(game) && !marked()) return null;
  if (!eggFirst(game) && !everHatched(game)) { // (in use already: open, and kept so)
    mark(false);
    if (keepOpen(game)) saveGame();
    return null;
  }

  const egg = h(`<div class="fe" tabindex="-1">
    <div class="hud-bar fe-bar" role="progressbar" aria-valuemin="0" aria-valuemax="100"><i></i></div>
    <strong class="fe-head"></strong><p class="fe-line"></p><div class="fe-do"></div>
    <span class="fe-nudge" hidden></span><span class="sr-only fe-live" role="status"></span></div>`);
  const $ = (q) => egg.querySelector(q);
  const bar = $(".fe-bar"), head = $(".fe-head"), line = $(".fe-line"), act = $(".fe-do"), nudgeEl = $(".fe-nudge");
  bar.setAttribute("aria-label", t("Hatching"));
  nudgeEl.textContent = t("Hatch your egg first");
  hud.prepend(egg);
  const tiles = [...hud.querySelectorAll(".hud-tile")];
  let gone = false, ready = 0, shown = "", busy = false, again = false, timers = [];
  const later = (fn, ms) => timers.push(setTimeout(() => { if (!gone) fn(); }, ms));

  for (const b of tiles) {
    const lock = iconEl("lock", 16);
    lock.classList.add("tile-lock");
    lock.style.setProperty("--k", String(tiles.indexOf(b)));
    b.append(lock);
  }
  // (before the places' own answers to a tap: none of them hears it while the egg is still to hatch)
  hud.addEventListener("click", (e) => { if (e.target.closest(".hud-tile") && hatchFirst()) { e.stopPropagation(); e.preventDefault(); } }, true);
  function lock(on) {
    el.classList.toggle("egg-first", on);
    for (const b of tiles) {
      const name = b.querySelector(".tile-word").textContent;
      if (on) { b.setAttribute("aria-disabled", "true"); b.setAttribute("aria-label", t("{0}: opens when your egg hatches", t(name))); }
      else { b.removeAttribute("aria-disabled"); b.removeAttribute("aria-label"); }
    }
  }

  function paintBar(share) {
    bar.classList.toggle("none", !(share > 0));
    bar.querySelector("i").style.width = `${Math.round(share * 100)}%`;
    bar.setAttribute("aria-valuenow", String(Math.min(99, Math.floor(share * 100))));
  }
  const goTo = (hash) => { location.hash = hash; };
  // The flashcards it still needs, then back here (review/reviewhere.js `egg`).
  const study = async () => {
    studying = true;
    const done = () => { studying = false; if (!gone) refresh(); };
    const { reviewHere } = await import("../review/reviewhere.js");
    const open = await reviewHere({ onClose: done, egg: () => (eggFirst(game) ? cardsLeft(game) : 0) });
    if (!open) done();
  };
  let list = true; // (a ready-made list is on offer here)

  function say(step) {
    const lang = studyLanguage();
    const [a, b, c] = wordsFor(step);
    head.textContent = a;
    line.textContent = b;
    fit();
    const key = `${step.id === "words" ? `words:${lang}` : c}`;
    if (key === shown) return; // (its button is there already)
    shown = key;
    if (step.id === "words") {
      act.replaceChildren(startWords({
        text: c,
        onStart: () => study(),
        onNone: () => { if (list) { list = false; refresh(); } },
      }));
      return;
    }
    const go = h(`<button type="button" class="primary"></button>`);
    go.textContent = c;
    go.onclick = step.id === "save" || step.id === "later" ? () => goTo("#/library") : study;
    act.replaceChildren(go);
  }

  /** Long words get smaller before they take a second line (small phones keep the places on the screen). */
  function fit() {
    for (const e of [head, line]) {
      e.classList.remove("long");
      e.classList.toggle("long", e.getClientRects().length > 0 && e.offsetHeight > parseFloat(getComputedStyle(e).lineHeight) * 1.5);
    }
  }
  /** What there is to do now: the words and the answers, read again. */
  async function refresh() {
    if (gone || ready) return;
    if (busy) { again = true; return; }
    busy = true;
    try {
      const [words, log, review] = await Promise.all([api("/vocab"), api("/reviews").then((r) => (r && r.reviews) || {}), import("../pages/review.js")]);
      if (gone || ready) return;
      const o = review.overview(words, log);
      const cards = o.due + o.waiting; // (new words the day's allowance holds back too: review/deck.js eggCards opens them for this)
      // (just finished: the day's payout comes a moment after the last card, review/flame.js; it is asked for now, so the
      // box never asks for more when that hatches it)
      if (!cards && feature("one_streak") && !game.day.done && game.day.cards > 0) { await (await import("../review/flame.js")).myStreak().catch(() => {}); if (gone || ready) return; }
      const dli = dliStart(studyLanguage(), (app.status && app.status.settings) || {});
      say(nextStep(game, { words: words.length, list: list && !dli, cards }));
    } catch {
      if (!gone && !shown) { // (they couldn't be read: still true, and still a way on)
        head.textContent = t("Your egg hatches when you study");
        const go = h(`<button type="button" class="primary"></button>`);
        go.textContent = t("Open Vocab");
        go.onclick = () => goTo("#/vocab");
        act.replaceChildren(go);
      }
    } finally { busy = false; if (again) { again = false; refresh(); } }
  }

  /** The end of it: the box goes, the level and the counters are back. */
  function finish() {
    if (gone) return;
    const inside = egg.contains(document.activeElement);
    dispose();
    lock(false);
    el.classList.remove("egg-open");
    for (const b of tiles) b.querySelector(".tile-lock")?.remove();
    egg.remove();
    repaint();
    if (inside && tiles[0]) tiles[0].focus({ preventScroll: true });
  }
  /** It has hatched, and the player is looking: the egg rocks, breaks open, and the locks come off. */
  function moment() {
    ready = 2;
    mark(false);
    if (keepOpen(game)) saveGame();
    const still = calm();
    const open = () => { lock(false); el.classList.add("egg-open"); };
    const said = () => {
      head.textContent = $(".fe-live").textContent = t("Your egg hatched!");
      line.textContent = t("Your games are open.");
      hatch();
    };
    if (still) { said(); open(); later(finish, SAID_MS); return; }
    sfx("pet");
    later(() => { ready = 3; said(); }, HOLD_MS);
    later(open, LOCKS_MS);
    later(finish, SAID_MS);
  }
  /** The egg isn't one any more (or the games are in use on another device): the moment, once nothing covers it. */
  function opened() {
    if (ready) return;
    if (!everHatched(game) || !game.creature || eggShare(game) < 1) { mark(false); if (keepOpen(game)) saveGame(); finish(); return; }
    ready = 1;
    paintBar(1);
    head.textContent = t("Your egg is about to hatch");
    line.textContent = "\u00a0";
    egg.classList.add("done", "hatching"); // (ordinary.js: no offer opens over it)
    const wait = setInterval(() => {
      if (gone) { clearInterval(wait); return; }
      if (appAway() || !egg.isConnected || busyScreen()) return;
      clearInterval(wait);
      later(moment, 350);
    }, 200);
  }

  function update() {
    if (gone || ready) return;
    if (!eggFirst(game)) { opened(); return; }
    mark(true);
    const share = eggShare(game);
    paintBar(share);
    hud.querySelector(".hud-wallet").hidden = !(game.coins > 0 || game.gems > 0);
    refresh();
  }
  let nudgeT = 0;
  function nudge() {
    sfx("tick");
    egg.scrollIntoView({ block: "nearest", behavior: calm() ? "auto" : "smooth" });
    nudgeEl.hidden = false;
    $(".fe-live").textContent = "";
    setTimeout(() => { if (!gone) $(".fe-live").textContent = t("Hatch your egg first"); }, 30);
    egg.classList.remove("bump");
    void egg.offsetWidth;
    egg.classList.add("bump");
    clearTimeout(nudgeT);
    nudgeT = setTimeout(() => { nudgeEl.hidden = true; egg.classList.remove("bump"); }, 2200);
  }
  function dispose() {
    gone = true;
    studying = false;
    for (const x of timers) clearTimeout(x);
    clearTimeout(nudgeT);
    hud.querySelector(".hud-wallet").hidden = false;
    if (box === self) box = null;
  }
  lock(true);
  paintBar(eggShare(game));
  const self = {
    update, nudge, dispose,
    /** It has hatched, but isn't seen to yet: the scene still draws the egg. */
    holding: () => !gone && ready < 3 && everHatched(game) && !(ready === 2 && calm()),
    active: () => !gone,
    shown: () => egg.isConnected && egg.getClientRects().length > 0,
  };
  box = self;
  return self;
}

// It hatched while the cards (or another page) were in front: said once, so nobody misses it. (The Games screen shows it.)
onGame((result) => {
  if (result.stage !== "hatchling" || !feature("first_egg") || !marked() || studying) return;
  if (box && box.shown() && !busyScreen()) return;
  const here = /^#?\/?$/.test(location.hash);
  toast(t("Your egg is ready to hatch. See it in Games."), here ? {} : { action: { label: t("Show me"), run: () => { location.hash = "#/"; } } });
});
