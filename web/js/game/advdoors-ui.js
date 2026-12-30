// Adventure mode's doors (ADVENTURE-PLAN.md 4.1; the areas team's screen): after a Waystone's guardian, the stone
// remembers two of its old roads and two arches of light rise. Each carries the road's name as a word in the language
// you are learning (its meaning under it), the sign of most foes there, its weather, and how many chests the stone
// remembers. Now and then one road is still under fog: where it goes is hidden, but it holds more and its guardian is
// harder. Once a run a third arch stands sealed: a flashcard opens it, onto a hidden place (the Quiet Market or the
// Lost Steps). The cards count right or wrong, and one answered too fast doesn't count (adventure.js newSeal).
//
//   showDoors(container, { doors, sealed }, { lookup, lang, appLang, onPick, words, rest, sealHere })
//     (advareas.js doorsFor gives the doors)
//     lookup(meaning, {hard}) -> a word of the learner's for that meaning, or null
//     lang, appLang           -> without a word of the learner's, the road's old name in the language being learned
//                                (advwords.js doorWord, the lore team's), its meaning in the app's language; without
//                                either, the place's name shows
//     onPick(door)            -> walk through it (a sealed door comes back with `sealed: true`)
//     sealHere                -> true (the default): the sealed door's flashcard is answered on this screen, and
//                                onPick comes once they are done; false: onPick({...sealed, sealed: true}) at once, for
//                                the engine to open the seal itself
//     words()                 -> "Switch your words?"
//     rest()                  -> stop here: the run is saved at the Waystone
// Pictures (game-art/adventure/things/, the art brief game/adventure-areas-art-brief.md; horizontal strips of 48x64):
//   door_arch.png    8 frames: rise 0-2 (played once), idle 3-5 (a loop), enter 6-7
//   door_fog.png     6 frames: fog 0-3 (a loop), enter 4-5
//   door_sealed.png  6 frames: three seals 0, breaking one after the other 1-3, opening 4-5
//   door_plate.png   40x12, the blank plate under each arch
//   portal.png       32x48, 6 frames (a loop): the fog portal's road, after one was found in the area
// Until a picture loads, each arch is drawn as a plain stand-in. Less motion asked for: one still frame each.
import { h, toast } from "../app.js";
import { t } from "../i18n.js";
import * as AR from "./advareas.js";
import * as A from "./adventure.js";
import { doorWord } from "./advwords.js";
import { DOOR_LINES } from "./advlore.js";
import { feature } from "../prototype.js";
import { BIG_AREAS } from "./advworld.js";
import { SEAL_STEP, sealFrame } from "./advsigns.js";
import { openModal } from "../components/modal.js";

const ART = "game-art/adventure/things/";
const W = 48, H = 64, PLATE_H = 12; // one arch frame (the brief), the plate under it
const STEP = 160; // ms a frame
// the light in each arch, by the element of the road (Resurrect 64; pixel art keeps its own palette)
const LIGHT = { tide: "#4d9be6", grove: "#1ebc73", ember: "#fb6b1d", spark: "#f9c22b", stone: "#8fd3ff", dusk: "#a884f3" };
const WEATHER = { rain: "Rain", steam: "Steam", storm: "Storm", drips: "Drips", fog: "Fog", wind: "Wind", dust: "Dust", snow: "Snow" };

/** What the sealed door asks and what is behind it (the owner, 2026-12-29: "sealed door, secret place, 1 flashcard"). */
const sealedSub = (n) => (n === 1 ? t("Secret place · 1 flashcard") : t("Secret place · {0} flashcards", n));
/** The satchels standing in the open in an area: what "4 chests" on a road's sign counts. */
const chestsIn = (area, else_) => (feature("adv_big_areas") && BIG_AREAS[area] ? BIG_AREAS[area].satchels : else_);

/** What each arch shows (pure, for the tests): the doors and the sealed one, in order. */
export function doorCards({ doors = [], sealed = null } = {}, lookup = () => null, { lang = null, appLang = "en" } = {}) {
  const out = doors.map((d) => {
    if (d.portal) return { kind: "portal", door: d, title: t(AR.AREAS[d.area].name), sub: t("Through the fog portal you found. The clock stops there."), chests: null, element: null, weather: null };
    const f = AR.doorFace(d, lookup || (() => null));
    if (!f.fogged && !f.word && lang) { const dw = doorWord(d.area, lang, appLang); if (dw) { f.word = dw.word; f.meaning = dw.meaning; f.known = true; } }
    if (f.fogged) return { kind: "fog", door: d, title: t("Road under fog"), sub: t("You can't see where it leads"), chests: chestsIn(d.area, AR.DOORS.chests), element: null, weather: null };
    const name = t(AR.AREAS[d.area].name);
    return { kind: "arch", door: d, word: f.word, meaning: f.word ? (f.known ? f.meaning : t(f.meaning)) : null, title: f.word || name,
      name, chests: chestsIn(d.area, d.chests), element: f.element, weather: WEATHER[f.weather] ? t(WEATHER[f.weather]) : null };
  });
  if (sealed) out.push({ kind: "sealed", door: { ...sealed, sealed: true }, title: t("Sealed door"), sub: sealedSub(sealed.cards), cards: sealed.cards, chests: null, element: null, weather: null });
  return out;
}

const SCRIPT_AR = /[\u0590-\u08ff\ufb1d-\ufdff\ufe70-\ufeff]/; // (Arabic and Persian script: its own font)
/** Each road's label over its door in the world (the owner's decision 15 B: every road stands where the guardian
 * fell, advsealed.js), in the order of doorCards: the word (else the place's name), a short line under it (the word's
 * meaning, "Fog portal", the sealed door's cards), the road's sign and its chests. Drawn by advsecrets-draw.js. */
export function doorLabels(choice, lookup = () => null, opts = {}) {
  return doorCards(choice, lookup, opts).map((c) => ({
    kind: c.kind, title: c.title, word: !!c.word, ar: !!(c.title && SCRIPT_AR.test(c.title)),
    sub: c.kind === "arch" ? (c.word ? c.meaning : null) : c.kind === "portal" ? t("Fog portal") : c.sub,
    name: c.kind === "arch" && c.word ? c.name : null,
    element: c.element || null, chests: c.chests || null,
  }));
}

const STYLE = `
.advd { position: fixed; inset: 0; z-index: 80; display: flex; flex-direction: column; background: var(--game-night-2); color: var(--game-on); }
.advd-stage { flex: 1 1 auto; min-height: 0; overflow: auto; display: flex; flex-direction: column; align-items: center; gap: var(--s-16); padding: var(--s-24) var(--s-16); box-sizing: border-box; }
.advd.rp-on { flex-direction: column; justify-content: flex-start; }
.advd.rp-on > .advd-stage { flex: 9 1 0; }
@media (min-width: 900px) { .advd.rp-on { flex-direction: row; } .advd.rp-on > .advd-stage { flex: 1 1 0; height: 100%; } }
.advd-title { margin: 0; font-family: var(--fun-font); font-size: var(--fs-26); line-height: var(--lh-head); text-align: center; }
.advd-say { margin: 0; max-width: 34em; font-size: var(--fs-14); line-height: var(--lh-text); text-align: center; opacity: .8; }
.advd-doors { display: flex; flex-wrap: wrap; justify-content: center; align-items: stretch; gap: var(--s-16); width: 100%; }
.advd-door { flex: 0 1 168px; min-width: 140px; display: flex; flex-direction: column; align-items: center; justify-content: flex-start; gap: var(--s-8); white-space: normal; padding: var(--s-12) var(--s-8);
  border: 0; border-radius: var(--r-s); background: var(--game-night); color: inherit; font: inherit; cursor: pointer; text-align: center; }
.advd-door:focus-visible { outline: 2px solid var(--teal); outline-offset: -2px; }
.advd-door canvas, .advd-door img { width: 96px; height: 152px; image-rendering: pixelated; }
.advd-word { max-width: 100%; font-family: var(--fun-font); font-size: var(--fs-34); line-height: var(--lh-head); color: var(--game-on); overflow-wrap: anywhere; }
.advd-word.advd-ar { font-family: var(--ar-font); }
.advd-word.advd-name { font-family: var(--fun-font); font-size: var(--fs-20); }
.advd-mean { max-width: 100%; font-size: var(--fs-14); opacity: .75; overflow-wrap: anywhere; }
.advd-facts { max-width: 100%; overflow-wrap: anywhere; display: flex; flex-wrap: wrap; justify-content: center; align-items: center; gap: var(--s-4) var(--s-8); font-size: var(--fs-12); opacity: .8; }
.advd-facts img { width: 16px; height: 16px; image-rendering: pixelated; }
.advd-row { display: flex; flex-wrap: wrap; justify-content: center; gap: var(--s-12); }
.advd-row button { min-height: 44px; }
.advd-foot { flex: 0 0 auto; }
`;
function addStyle() {
  if (document.getElementById("advd-style")) return;
  const style = document.createElement("style");
  style.id = "advd-style";
  style.textContent = `${STYLE}`;
  document.head.append(style);
}

/** The arch, as a stand-in until door_*.png is drawn: a stone arch with the road's light (or fog, or three seals). */
function standIn(kind, element) {
  const c = document.createElement("canvas");
  c.width = W; c.height = H;
  const g = c.getContext("2d");
  const arch = (x, y, w, hh) => { g.beginPath(); g.moveTo(x, y + hh); g.lineTo(x, y + w / 2); g.arc(x + w / 2, y + w / 2, w / 2, Math.PI, 0); g.lineTo(x + w, y + hh); g.closePath(); };
  g.fillStyle = "#625565"; arch(4, 4, 40, 58); g.fill();
  g.fillStyle = "#2e222f"; arch(10, 10, 28, 52); g.fill();
  if (kind === "arch") {
    g.globalAlpha = 0.85; g.fillStyle = LIGHT[element] || "#c7dcd0"; arch(12, 12, 24, 50); g.fill();
    g.globalAlpha = 0.6; g.fillStyle = "#ffffff"; arch(18, 18, 12, 44); g.fill();
  } else if (kind === "fog" || kind === "portal") {
    for (let k = 0; k < 7; k++) { g.globalAlpha = 0.5; g.fillStyle = k % 2 ? "#a884f3" : "#c7dcd0"; g.beginPath(); g.arc(14 + (k * 7) % 22, 20 + k * 6, 7, 0, Math.PI * 2); g.fill(); }
  } else {
    g.fillStyle = "#694f62"; g.fillRect(12, 26, 24, 36);
    g.globalAlpha = 0.5; g.fillStyle = "#6b3e75"; arch(10, 10, 28, 52); g.fill(); g.globalAlpha = 1;
    for (let k = 0; k < 3; k++) { g.fillStyle = "#ae2334"; g.beginPath(); g.arc(24, 30 + k * 10, 3.5, 0, Math.PI * 2); g.fill(); }
  }
  g.globalAlpha = 1; g.fillStyle = "#9babb2"; g.fillRect(2, 60, 44, 4);
  return c;
}
/** Which frame of door `kind` to show `ms` after it appeared: `seals` broken so far, `openAt` when a sealed one opened. */
export function doorFrame(kind, ms, { seals = 0, openAt = null, still = false } = {}) {
  const k = Math.max(0, Math.floor(ms / STEP));
  if (kind === "fog") return still ? 0 : k % 4;
  if (kind === "portal") return still ? 0 : k % 6;
  if (kind === "sealed") {
    if (openAt !== null) return sealFrame(ms - openAt);
    return Math.min(3, Math.max(0, seals));
  }
  return still ? 3 : k < 3 ? k : 3 + ((k - 3) % 3); // the arch: rises once, then its idle loop
}
/** The arch's picture over its plate: its art, animated while it is on screen, else the stand-in. For the sealed door,
 * `pic.seals` (broken so far) and `pic.open()` move it on. */
function archPicture(kind, element) {
  const pic = document.createElement("canvas");
  pic.width = W; pic.height = H + PLATE_H;
  const g = pic.getContext("2d");
  const stand = standIn(kind, element);
  const img = new Image(), plate = new Image();
  const still = typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;
  const born = performance.now();
  let openAt = null, last = "";
  pic.seals = 0;
  pic.open = () => { if (openAt === null) openAt = performance.now() - born; };
  const paint = () => {
    const ms = performance.now() - born;
    const fi = doorFrame(kind, ms, { seals: pic.seals, openAt, still });
    const art = img.complete && img.naturalWidth, base = plate.complete && plate.naturalWidth;
    const key = `${art ? fi : "stand"}|${base ? 1 : 0}`;
    if (key !== last) {
      last = key;
      g.clearRect(0, 0, pic.width, pic.height);
      if (art) {
        if (kind === "portal") g.drawImage(img, fi * 32, 0, 32, 48, (W - 32) / 2, H - 48, 32, 48); // (its own 32x48 frames)
        else g.drawImage(img, fi * W, 0, W, H, 0, 0, W, H);
        if (kind === "arch" && LIGHT[element]) { // (the road's light, tinted by the next area's element: the arch only)
          g.save(); g.globalCompositeOperation = "source-atop"; g.globalAlpha = 0.25; g.fillStyle = LIGHT[element]; g.fillRect(0, 0, W, H); g.restore();
        }
      } else g.drawImage(stand, 0, 0);
      if (base) g.drawImage(plate, (W - 40) / 2, H, 40, PLATE_H);
    }
    if (pic.isConnected || ms < 2000) requestAnimationFrame(paint); // (stops once the doors are gone)
  };
  img.src = ART + (kind === "fog" ? "door_fog.png" : kind === "sealed" ? "door_sealed.png" : kind === "portal" ? "portal.png" : "door_arch.png");
  plate.src = ART + "door_plate.png";
  paint();
  return pic;
}

/** Show the doors over `container`; returns {close}. */
export function showDoors(container, choice, { lookup = () => null, lang = null, appLang = "en", onPick = () => {}, words = null, rest = null, sealHere = true } = {}) {
  addStyle();
  const cards = doorCards(choice, lookup, { lang, appLang });
  const root = h(`<div class="advd live-wrap" role="dialog" aria-modal="true"></div>`);
  const stage = h(`<div class="advd-stage"></div>`);
  const title = h(`<h2 class="advd-title" dir="auto"></h2>`);
  title.textContent = cards.length >= 4 ? t("Four roads on") : cards.length === 3 ? t("Three roads on") : cards.length === 1 ? t("One road on") : t("Two roads on");
  const say = h(`<p class="advd-say" dir="auto"></p>`);
  const sealedCard = cards.find((c) => c.kind === "sealed");
  // (the sealed door's own line, in cards like its card: DOOR_LINES.sealed said "words")
  say.textContent = sealedCard ? (sealedCard.cards === 1 ? t("A sealed road. 1 flashcard opens it.") : t("A sealed road. {0} flashcards open it.", sealedCard.cards)) : t(cards.some((c) => c.kind === "fog") ? DOOR_LINES.fogged : DOOR_LINES.two);
  const row = h(`<div class="advd-doors"></div>`);
  const foot = h(`<div class="advd-foot"></div>`);
  let dock = null, done = false, sealPic = null;
  const close = () => { if (dock) dock.close(); root.remove(); };
  const pick = (door) => { if (done) return; done = true; close(); onPick(door); };

  for (const c of cards) {
    const b = h(`<button type="button" class="advd-door"></button>`);
    const pic = archPicture(c.kind, c.element);
    if (c.kind === "sealed") sealPic = pic;
    b.append(pic);
    const w = h(`<span class="advd-word" dir="auto"></span>`);
    w.textContent = c.title;
    if (c.kind !== "arch" || !c.word) w.classList.add("advd-name");
    if (c.word) w.setAttribute("translate", "no"); // (a studied word: never run through the interface's translation)
    if (c.word && SCRIPT_AR.test(c.word)) w.classList.add("advd-ar");
    b.append(w);
    if (c.meaning) { const m = h(`<span class="advd-mean" dir="auto"></span>`); m.textContent = c.meaning; b.append(m); }
    if (c.kind === "arch" && c.word) { const n = h(`<span class="advd-mean" dir="auto"></span>`); n.textContent = c.name; b.append(n); }
    const facts = h(`<span class="advd-facts"></span>`);
    if (c.element) { const ico = h(`<img alt="" width="16" height="16">`); ico.src = `game-art/icon/type_${c.element}.png`; ico.addEventListener("error", () => ico.remove(), { once: true }); facts.append(ico); }
    const bits = [c.sub, c.weather, c.chests === 1 ? t("1 chest") : c.chests ? t("{0} chests", c.chests) : null].filter(Boolean);
    if (bits.length) { const tx = h(`<span dir="auto"></span>`); tx.textContent = bits.join(" · "); facts.append(tx); }
    if (facts.childNodes.length) b.append(facts);
    b.onclick = () => (c.kind === "sealed" && sealHere ? openSeal(c) : pick(c.door));
    row.append(b);
  }
  const acts = h(`<div class="advd-row"></div>`);
  if (words) { const sw = h(`<button type="button" dir="auto"></button>`); sw.textContent = t("Switch your words?"); sw.onclick = () => words(); acts.append(sw); }
  if (rest) { const st = h(`<button type="button" class="link" dir="auto"></button>`); st.textContent = t("Stop for now"); st.onclick = () => { close(); rest(); }; acts.append(st); }
  stage.append(title, say, row, acts);
  root.append(stage, foot);
  (container || document.body).append(root);
  const first = row.querySelector("button");
  if (first) first.focus();

  /** The sealed door: its flashcard with the reviewer docked under the doors; full, it opens. */
  async function openSeal(c) {
    if (dock || done) return;
    const seal = A.newSeal(c.cards);
    say.textContent = c.cards === 1 ? t("Answer a flashcard to break the seals.") : t("Answer {0} flashcards to break the seals.", c.cards);
    const { dockReview } = await import("./reviewplay.js");
    const tell = (ans) => {
      const was = seal.fast;
      const full = A.sealAnswer(seal, ans);
      if (sealPic) { if (full) sealPic.open(); else sealPic.seals = Math.floor((seal.got / seal.need) * 3); } // (a seal breaks per card's share)
      const text = full ? "" : seal.fast > was ? t("Too quick to count: take a moment with each card.") : t("Seals: {0} of {1}", seal.got, seal.need);
      if (full) setTimeout(() => pick(c.door), 3 * SEAL_STEP + 500);
      return { text };
    };
    dock = await dockReview({
      wrap: root, foot, kind: "adventure",
      turn: () => "",
      act: async (ans) => tell(ans),
      again: async (ans) => tell({ ...ans, again: true }),
      practiceAct: async () => tell({ practice: true }),
      ended: () => { dock = null; if (!done) say.textContent = t("The seals hold. Pick a road, or try the seals again."); },
    });
    if (!dock) { toast(t("Your words couldn't be loaded. Try again in a moment.")); return; }
    const calls = root.querySelector(".rp-calls");
    if (calls) calls.hidden = true;
    const doing = root.querySelector(".rp-doing");
    if (doing) doing.textContent = t("Seals: {0} of {1}", 0, c.cards);
  }
  return { close };
}

/** As the player steps through a door in the world (or the sealed door, its cards answered), before the next area
 * loads: the game's own word choice for that area (the owner's decision 18, 2026-12-12, and his correction: "the
 * in-game Game words picker … game-coded like our current game screens"). The gold-rimmed game popup in the pixel font
 * (`.gs-game`), titled "Words for <area>": the four sources of Game words as rows, the one in use ticked (battle-ui
 * wordModePicker; a tap picks another, at once), what the pick means (Questions from · Strength · Words due), then
 * "Keep these words", the big button, that starts the area ("Use these words" once another is picked), and a small
 * "Stop for now" (the run is saved at that area already). `go(vocab)` gets the words loaded here, with the ones due
 * marked, so the area asks the pick; `rest()` stops. Returns the popup. */
export function wordsBetween(area, { go = () => {}, rest = () => {} } = {}) {
  let done = false;
  let vocab = null;
  const m = openModal({ title: t("Words for {0}", t((AR.AREAS[area] || AR.AREAS.willow).name)), cls: "gs-game adv-words-back", canClose: false });
  const wait = h(`<p class="gs-state muted" dir="auto"></p>`);
  wait.textContent = t("Loading your words…");
  const start = h(`<button type="button" class="primary gs-wide adv-words-go" dir="auto"></button>`);
  start.textContent = t("Keep these words");
  const stop = h(`<button type="button" class="adv-words-stop" dir="auto"></button>`);
  stop.textContent = t("Stop for now");
  const once = (fn) => () => { if (done) return; done = true; m.close(); fn(); };
  start.onclick = once(() => go(vocab));
  stop.onclick = once(rest);
  m.body.append(wait, start, stop);
  start.focus({ preventScroll: true });
  (async () => {
    const [B, { getGame }, { api }, { sortFolders }] = await Promise.all([import("./battle-ui.js"), import("./game.js"), import("../app.js"), import("../review/vocabedit.js")]);
    const game = getGame();
    const words = await B.loadWords(game);
    let folders = [];
    try { folders = sortFolders(await api("/vocab/folders")); } catch { /* no folders to show */ }
    if (done || !wait.isConnected) return;
    vocab = words;
    const changed = () => { start.textContent = t("Use these words"); };
    // (each row's own Play is left out here: the big button starts the area; picker rows: prototype word_play's look)
    wait.replaceWith(B.wordModePicker(game, changed, { vocab, folders, play: () => {} }));
  })().catch(() => { if (wait.isConnected) wait.textContent = t("Your words couldn't be loaded. Try again."); });
  return m;
}
