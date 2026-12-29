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
import { cardsFor, darkOf, linesOf } from "./cardrules.js";

const C = { o: "#2e222f", p: "#d4ac6a", l: "#fdcbb0", s: "#ab947a", r: "#9e4539" };
const CARD = ["ooooooooo", "ollllllpo", "olppppppo", "olprrrppo", "olpppppso", "olprrpppo", "olpppppso", "olppppsso", "opppsssso", "ooooooooo"];
const FAR = ["ooo......ooo", "owo..o...owo", "owo.oyo..owo", "owooyyoooowo", "owoyyyyyyowo", "owooyyoooowo", "owo.oyo..owo", "owo..o...owo", "ooo......ooo"];
const urls = new Map();
function pic(rows, c) {
  if (!urls.has(rows)) {
    const e = Object.assign(document.createElement("canvas"), { width: rows[0].length, height: rows.length }), g = e.getContext("2d");
    rows.forEach((r, y) => [...r].forEach((q, x) => { if (c[q]) { g.fillStyle = c[q]; g.fillRect(x, y, 1, 1); } }));
    urls.set(rows, `url("${e.toDataURL()}")`);
  }
  return urls.get(rows);
}
const STYLE = `
.cm-ask { position: absolute; z-index: 3; left: calc(-1 * var(--art)); top: calc(13 * var(--art)); display: flex; align-items: center; height: calc(10 * var(--art)); pointer-events: none; }
.cm-ask i { flex: none; width: calc(9 * var(--art)); height: calc(10 * var(--art)); background: var(--cm-card) 0 0 / 100% 100%; image-rendering: pixelated; }
.cm-ask b { padding-inline: 3px 4px; background: #2e222f; color: #fbff86; font: 700 14px/20px var(--fun-font); }
.cm-ask:not(.many) b { display: none; }
.cm-far { position: absolute; z-index: 4; left: calc(3 * var(--art)); right: calc(3 * var(--art)); top: calc(13 * var(--art)); display: none; flex-direction: column; align-items: center; gap: 4px; color: #fff; font: 700 14px/1 var(--fun-font); text-align: center; pointer-events: none; }
.cm-far i { width: calc(12 * var(--art)); height: calc(9 * var(--art)); background: var(--cm-far) 0 0 / 100% 100%; image-rendering: pixelated; }
.cards-hand .cm-toofar .lh-card { translate: 0 calc(5 * var(--art)); }
/* (the card's own drawings in the palette's dark colours, no see-through layer over them: darken) */
.cards-hand .lb-move.cm-toofar:not(.resting) .lh-card.lh-card { background-image: var(--cm-face, var(--lh-face)); }
.cards-hand .cm-toofar:not(.resting) .lh-pic { background-image: var(--cm-pic, var(--lh-pic)); } .cards-hand .cm-toofar:not(.resting) .lh-seal { background-image: var(--cm-seal, var(--lh-seal)); }
.cards-hand.cm-on .lb-move.cm-toofar.cm-toofar:not(.resting) .lh-card :is(strong, .lb-cd, .lh-rest) { color: #c7dcd0; }
.cards-hand .cm-ask.held { display: none; } .cards-hand .cm-held .cm-ask.held { display: flex; }
.cards-hand .cm-toofar .cm-far { display: flex; }
.cards-hand .cm-toofar .cm-ask { display: none; }
.cards-hand .resting :is(.cm-ask, .cm-far) { display: none; }
.cards-hand .cm-finish .lh-card { translate: 0 calc(-3 * var(--art)); box-shadow: 0 0 0 var(--art) #2e222f, 0 0 0 calc(2 * var(--art)) #f9c22b, 0 0 0 calc(3 * var(--art)) #2e222f; }
.cards-hand .cm-finish .lb-cd.lb-cd { color: var(--papyrus-ink); font-family: var(--fun-font); font-size: 14px !important; }
/* (its strength stays ink: the card itself says it) */
.cards-hand.cm-on .lb-move.far:not(.cm-toofar) .lb-cd.lb-cd { color: var(--papyrus-ink); }
.cm-bar { position: absolute; z-index: 2; inset: 0; pointer-events: none; }
.cm-bar u { position: absolute; top: calc(50% - 5 * var(--art)); width: calc(9 * var(--art)); height: calc(10 * var(--art)); margin-inline-start: calc(-4.5 * var(--art)); background: var(--cm-card) 0 0 / 100% 100%; image-rendering: pixelated; }
.cm-bar u.past { opacity: .35; }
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
function darken(card) {
  const s = getComputedStyle(card);
  for (const k of ["face", "pic", "seal"]) {
    const from = s.getPropertyValue(`--lh-${k}`);
    if (card.dataset[`cm${k}`] === from.slice(-60)) continue;
    card.dataset[`cm${k}`] = from.slice(-60);
    shade(from).then((u) => { if (u) card.style.setProperty(`--cm-${k}`, u); });
  }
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
  el.style.setProperty("--cm-card", pic(CARD, C));
  el.style.setProperty("--cm-far", pic(FAR, { o: "#2e222f", w: "#ffffff", y: "#f9c22b" }));
  let bars = "", none = false;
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
        if (m.marked === key && card.querySelector(".cm-far")) continue;
        m.marked = key;
        card.querySelector(".cm-ask")?.remove();
        { const a = h(`<span class="cm-ask${n > 1 ? " many" : ""}${n ? "" : " held"}"><i></i><b translate="no"></b></span>`); a.lastChild.textContent = n > 1 ? `×${n}` : ""; card.append(a); }
        if (!card.querySelector(".cm-far")) { const f = h(`<span class="cm-far"><i></i><span></span></span>`); f.lastChild.textContent = t("Too far"); card.append(f); }
        m.btn.classList.toggle("cm-toofar", far);
        if (far) darken(card);
        m.btn.classList.toggle("cm-finish", !!s.finish);
        m.btn.setAttribute("aria-description", [far ? t("Too far") : "", n ? (n > 1 ? t("Asks {0} flashcards", n) : t("Asks a flashcard")) : ""].filter(Boolean).join(". "));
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
