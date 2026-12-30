// What a move card says before it is pressed (prototype card_marks; the owner, 2026-12-29: "There's also no indication on
// the cards if they're out of range ... How do I tell if pressing a card will indicate or bring up a review card versus
// just giving the attack?"). A first working sketch for the owner's pick.
//
//   too far        the card goes dark and stands lower, with "Too far" on its picture; with no foe about, no card says it
//   asks a card    a small papyrus card under its seal, always there; x4 when it asks four. A free attack has none
//   worn down      every attack's card turns gold and wears the mark: the next one is the finishing move
//   until then     the same small card on the foe's health bar, where it is worn down
//
// The rules are the battle's own (advcombat.js costOf; livebattle.js cardMode): this only shows them.

import { h } from "../app.js";
import { t } from "../i18n.js";
import { findArt } from "./findpics.js";
import { cardsFor, darkOf, linesOf } from "./cardrules.js";

const STYLE = `
/* (the pixel font's B reads as a G on a card, "Gody Slam": our own, on the names of moves only; tools/fonts/build-pixel-two.mjs) */
@font-face { font-family: "Tamkeen Pixel B"; src: url("fonts/TamkeenPixelB-700.woff") format("woff"); font-weight: 400 700; font-display: swap; unicode-range: U+0042; }
.live-wrap.cm-on.cm-on.cm-on.cm-on :is(.lh-card strong:not(.slim), .pc-band) { font-family: "Tamkeen Pixel B", var(--fun-font); }
.cm-ask { position: absolute; z-index: 3; left: calc(-1 * var(--art)); top: calc(13 * var(--art)); display: flex; align-items: center; height: calc(11 * var(--art)); pointer-events: none; }
.cm-ask i { flex: none; width: calc(8 * var(--art)); height: calc(11 * var(--art)); background: var(--cm-card) 0 0 / 100% 100%; image-rendering: pixelated; }
.cm-ask b { padding-inline: 3px 4px; background: #2e222f; color: #fbff86; font: 700 14px/22px var(--fun-font); }
.cm-ask:not(.many) b { display: none; }
.cm-far { position: absolute; z-index: 4; left: 0; width: 100%; top: calc(11 * var(--art)); display: none; flex-direction: column; align-items: center; gap: 4px; color: #fff; font: 700 14px/1 var(--fun-font); text-align: center; pointer-events: none; }
.cm-far i { width: calc(30 * var(--art)); height: calc(8 * var(--art)); background: var(--cm-far) 0 0 / 100% 100% no-repeat; image-rendering: pixelated; }
/* (in the middle of what is seen of the card: up to the next one, which lies over its right side; right to left too) */
.cards-hand .lb-move:dir(ltr):has(~ .lb-move:not(.empty)) .cm-far, .cards-hand .lb-move:not(.empty) ~ .lb-move:dir(rtl) .cm-far { width: min(100%, calc(var(--st-fan, 100%) - var(--art))); }
.cards-hand .cm-toofar .lh-card { translate: 0 calc(5 * var(--art)); }
/* (the card's own drawings in the palette's dark colours, no see-through layer over them: darken) */
.cards-hand .lb-move.cm-toofar:not(.resting) .lh-card.lh-card { background-image: var(--cm-face, var(--lh-face)); }
.cards-hand .cm-toofar:not(.resting) .lh-pic { background-image: var(--cm-pic, var(--lh-pic)); } .cards-hand .cm-toofar:not(.resting) .lh-seal { background-image: var(--cm-seal, var(--lh-seal)); }
.cards-hand.cm-on .lb-move.cm-toofar.cm-toofar:not(.resting) .lh-card :is(strong, .lb-cd, .lh-rest) { color: #c7dcd0; }
.cards-hand .cm-ask.held { display: none; } .cards-hand .cm-held .cm-ask.held { display: flex; }
.cards-hand .cm-toofar .cm-far { display: flex; }
.cards-hand .cm-toofar .cm-ask { display: none; }
.cards-hand .resting :is(.cm-ask, .cm-far) { display: none; }
/* pressed too far away: it shakes its head, its words light up for a moment, and it stays ready */
.cards-hand .cm-toofar.nope .lh-card { animation: cm-no .36s steps(1); }
.cards-hand .cm-toofar.nope .cm-far { animation: cm-lit .7s steps(1); }
@keyframes cm-no { 0%, 40%, 80% { translate: calc(-3 * var(--art)) calc(5 * var(--art)); } 20%, 60% { translate: calc(3 * var(--art)) calc(5 * var(--art)); } }
@keyframes cm-lit { 0% { color: #f9c22b; } }
@media (prefers-reduced-motion: reduce) { .cards-hand .cm-toofar.nope .lh-card { animation: none; } }
.cards-hand .cm-finish .lh-card { translate: 0 calc(-3 * var(--art)); box-shadow: 0 0 0 var(--art) #2e222f, 0 0 0 calc(2 * var(--art)) #f9c22b, 0 0 0 calc(3 * var(--art)) #2e222f; }
.cards-hand .cm-finish .lb-cd.lb-cd { color: var(--papyrus-ink); font-family: var(--fun-font); font-size: 14px !important; }
/* (its strength stays ink: the card itself says it) */
.cards-hand.cm-on .lb-move.far:not(.cm-toofar) .lb-cd.lb-cd { color: var(--papyrus-ink); }
.cm-bar { position: absolute; z-index: 2; inset: 0; pointer-events: none; }
.cm-bar u { position: absolute; top: calc(50% - 5.5 * var(--art)); width: calc(8 * var(--art)); height: calc(11 * var(--art)); margin-inline-start: calc(-4 * var(--art)); background: var(--cm-card) 0 0 / 100% 100%; image-rendering: pixelated; }
.cm-blows { position: absolute; z-index: 2; inset-inline-start: 0; top: calc(100% + 2 * var(--art)); display: flex; gap: calc(2 * var(--art)); pointer-events: none; }
.cm-blows b { width: calc(5 * var(--art)); height: calc(5 * var(--art)); box-sizing: border-box; background: #45293f; border: var(--art) solid #7f708a; } .cm-blows b.on { background: #f9c22b; border-color: #fbff86; }
.cm-bar u.past { background-image: var(--cm-used); }
.live-wrap.stone.stone.stone[data-boss="yes"].cm-on .lb-card.foe .hud-bar::after { display: none; }
`;

const shades = new Map(); // (picture -> its dark one, made once)
function shade(css) {
  const m = /url\(["']?(.*?)["']?\)/.exec(css || "");
  if (!m) return Promise.resolve("");
  if (!shades.has(m[1])) {
    shades.set(m[1], new Promise((ok) => {
      const i = new Image();
      i.onload = () => {
        const c = Object.assign(document.createElement("canvas"), { width: i.naturalWidth, height: i.naturalHeight }), g = c.getContext("2d"), seen = new Map();
        g.drawImage(i, 0, 0);
        const d = g.getImageData(0, 0, c.width, c.height), p = d.data;
        for (let k = 0; k < p.length; k += 4) if (p[k + 3]) { const q = (p[k] << 16) | (p[k + 1] << 8) | p[k + 2]; if (!seen.has(q)) seen.set(q, darkOf([p[k], p[k + 1], p[k + 2]])); [p[k], p[k + 1], p[k + 2]] = seen.get(q); }
        g.putImageData(d, 0, 0);
        ok(`url("${c.toDataURL()}")`);
      };
      i.onerror = () => ok("");
      i.src = m[1];
    }));
  }
  return shades.get(m[1]);
}
/** The card's dark pictures, for when it is too far. False while the card has no pictures of its own yet (they still load): asked again. */
function darken(card) {
  const s = getComputedStyle(card);
  let all = true;
  for (const k of ["face", "pic", "seal"]) {
    const from = s.getPropertyValue(`--lh-${k}`);
    if (!/url\(/.test(from)) { if (k !== "seal") all = false; continue; }
    if (card.dataset[`cm${k}`] === from.slice(-60)) continue;
    card.dataset[`cm${k}`] = from.slice(-60);
    shade(from).then((u) => { if (u) card.style.setProperty(`--cm-${k}`, u); });
  }
  return all;
}
/** Once on this device, in a fight's first quiet seconds: what the small card means. */
let told = false;
export function sayOnce(el, v, own) {
  if (told || !own || !el.stSay) return;
  told = true;
  try { if (localStorage.getItem("tamkeenCardMarks")) return; localStorage.setItem("tamkeenCardMarks", "1"); } catch { return; }
  const free = !!v.adv && "finish" in v.adv;
  el.stSay(!free ? t("The small card on a move: using it asks a flashcard.") : v.adv.chosen ? t("A small card on a move means it asks a flashcard. Holding an attack asks one too.") : t("A small card on a move means it asks a flashcard. The others are free."), 6500);
}

/** For the battle's screen `el` (.live-wrap). paint(moves, v, facts): `moves` as livebattle-ui.js keeps them. */
export function cardMarks(el) {
  if (!document.getElementById("cm-style")) document.head.append(Object.assign(document.createElement("style"), { id: "cm-style", textContent: STYLE }));
  el.classList.add("cm-on");
  el.style.setProperty("--cm-card", `url("${findArt("card_mark")}")`);
  el.style.setProperty("--cm-used", `url("${findArt("card_mark_used")}")`);
  el.style.setProperty("--cm-far", `url("${findArt("too_far")}")`);
  let bars = "", blows = "", none = false;
  return {
    /** No foe is about: no card warns, and none is held back. */
    nobody: () => none,
    /** An attack is being held down that asks a card once it is full (Adventure): its card wears the mark meanwhile. */
    held: (btn, on) => btn.classList.toggle("cm-held", on),
    paint(moves, v, { own, nobody }) {
      none = nobody;
      const fin = v.adv && v.adv.finish ? v.adv.finish : null, free = !!v.adv && "finish" in v.adv;
      for (const m of moves) {
        const s = m.id && v.moves.find((x) => x.id === m.id), card = m.btn.querySelector(".lh-card");
        if (!s || !card) continue;
        const n = cardsFor(s, { fin, own, free }), far = s.ready && s.inRange === false && !nobody, quiet = nobody && s.inRange === false, key = `${n}|${far}|${quiet}|${!!s.finish}`;
        if (m.marked === key && card.querySelector(".cm-far")) { if (far && m.pale) m.pale = !darken(card); continue; }
        m.marked = key;
        card.querySelector(".cm-ask")?.remove();
        { const a = h(`<span class="cm-ask${n > 1 ? " many" : ""}${n ? "" : " held"}"><i></i><b translate="no"></b></span>`); a.lastChild.textContent = n > 1 ? `×${n}` : ""; card.append(a); }
        if (!card.querySelector(".cm-far")) { const f = h(`<span class="cm-far"><i></i><span></span></span>`); f.lastChild.textContent = t("Too far"); card.append(f); }
        m.btn.classList.toggle("cm-toofar", far);
        if (far) m.pale = !darken(card); // (a card far from the first moment was marked before its pictures had come: its words went pale on a bright card)
        m.btn.classList.toggle("cm-finish", !!s.finish);
        m.btn.setAttribute("aria-description", [far ? t("Too far") : "", n ? (n > 1 ? t("Asks {0} flashcards", n) : t("Asks a flashcard")) : ""].filter(Boolean).join(". "));
      }
      // (a worn-down guardian's or mini boss's finishing blows, those struck filled; each is a press of its own)
      const hits = v.adv && v.adv.blows, many = hits && hits.need > 1 ? `${hits.foe}|${hits.got}|${hits.need}` : "";
      if (many !== blows) {
        blows = many;
        const at = el.querySelector(".lb-card.foe .hud-bar");
        at.querySelector(".cm-blows")?.remove();
        if (many) {
          const row = h(`<span class="cm-blows" role="img"></span>`);
          row.setAttribute("aria-label", t("{0} of {1}", hits.got, hits.need));
          for (let i = 0; i < hits.need; i++) row.append(h(`<b${i < hits.got ? ` class="on"` : ""}></b>`));
          at.style.overflow = "visible";
          at.append(row);
        }
      }
      const foe = v.adv && v.adv.foes.find((f) => f.id === v.adv.engaged), hp = foe ? foe.hp / Math.max(1, foe.max) : 0, at = free ? linesOf(foe) : [];
      const key = at.map((k) => `${k}${hp < k - 0.001 ? "x" : ""}`).join();
      if (key === bars) return;
      bars = key;
      const bar = el.querySelector(".lb-card.foe .hud-bar");
      bar.querySelector(".cm-bar")?.remove();
      if (!at.length) return;
      const row = h(`<span class="cm-bar"></span>`);
      for (const k of at) { const i = h(`<u></u>`); i.style.insetInlineStart = `${k * 100}%`; if (hp < k - 0.001) i.className = "past"; row.append(i); }
      bar.style.overflow = "visible";
      bar.append(row);
    },
  };
}
