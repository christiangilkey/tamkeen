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
import { costWords, setsOff } from "./cardwords.js";
import { COATS } from "./advcombo.js";
import { chargeBorder, jogAt, lookOf } from "./cardstrong.js";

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
.cards-hand .cm-toofar:not(.cm-nofoe) .cm-far { display: flex; }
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
/* (prototype card_words) the strip along the foot of the picture: what a press asks, in words */
.cw-cost { position: absolute; z-index: 3; left: calc(4 * var(--art)); right: calc(6 * var(--art)); bottom: calc(37 * var(--art)); display: grid; box-sizing: border-box; min-height: calc(9 * var(--art)); padding: 1px var(--art); background: #2e222f; color: #c7dcd0; font: 700 var(--fs-12)/16px var(--fun-font); font-variant-ligatures: none; text-align: center; pointer-events: none; }
.cw-cost > b { grid-area: 1 / 1; align-self: center; font-weight: 700; white-space: nowrap; }
.cw-cost > b + b { visibility: hidden; }
.cw-cost.asks, .cm-held .cw-cost { background: #e4d2aa; color: #2e222f; }
.cm-held .cw-cost > b:not(:only-child) { visibility: hidden; } .cm-held .cw-cost > b + b:not(:only-child) { visibility: visible; }
.cw-cost.cw-cost.fin { background: #f9c22b; color: #2e222f; } .cw-cost.fin > b { white-space: pre; line-height: 14px; }
.cards-hand .cm-toofar .cw-cost.cw-cost { background: #2e222f; color: #c7dcd0; }
.cards-hand .resting .cw-cost { display: none; }
.cards-hand.cw-on .cm-far { top: calc(8 * var(--art)); }
/* (in the middle of what is seen of the card, as "Too far" is) */
.cards-hand .lb-move:dir(ltr):has(~ .lb-move:not(.empty)) .cw-cost, .cards-hand .lb-move:not(.empty) ~ .lb-move:dir(rtl) .cw-cost { right: calc(53 * var(--art) - var(--st-fan, 100px)); }
/* held down for the strong one: the same light round it as its flashcard will wear */
.cw-charge { position: absolute; z-index: 1; pointer-events: none; image-rendering: pixelated; clip-path: inset(calc((1 - var(--hold, 0)) * 100%) 0 0 0); }
.cw-magic.cards-hand .lb-move.holding .lh-card { translate: calc(var(--cw-jog, 0) * var(--art)) 0; transition-property: transform; }
/* full: bright at once, one short pulse, and it goes */
.cw-magic.cards-hand .lb-move.cw-snap .lh-card { box-shadow: 0 0 0 var(--art) #ffffff, 0 0 0 calc(3 * var(--art)) var(--cw-lit, #ffffff); filter: brightness(1.25); animation: cw-snap .12s steps(3) both; }
@keyframes cw-snap { 0% { scale: 1; } 50% { scale: 1.08; } 100% { scale: 1; } }
@media (prefers-reduced-motion: reduce) { .cw-magic.cards-hand .lb-move .lh-card { translate: none; animation: none; } }
/* (a lifted card lies over what is on the vine) */
.live-wrap.cw-on.stone.stone.stone.stone:has(.lb-move:is(.holding, .full)) > :is(.adv-act, .st-say) { z-index: 0; }
/* on the stone between the picture and the card: Cancel, and for a strong attack Skip flashcard (adventure-ui.js, battlecard.js) */
.live-wrap.stone.stone.stone.stone > :is(.card-cancel, .adv-leave):is(button, button:hover:not(:disabled)) { position: absolute; z-index: 8; left: calc(var(--dock-x) + 2 * var(--st)); right: auto; top: calc(var(--dock-y) - var(--st)); width: calc(36 * var(--st)); max-width: none; height: calc(13 * var(--st)); min-height: 0; padding: 0 2px; font-family: var(--fun-font); font-variant-ligatures: none; line-height: 1; white-space: nowrap; }
.live-wrap.stone.stone.stone.stone > .adv-leave:is(button, button:hover:not(:disabled)) { left: calc(var(--dock-x) + 41 * var(--st)); width: calc(47 * var(--st)); padding: 3px 2px 0; display: grid; align-content: center; justify-items: center; gap: 0; } /* (two lines in the button's face, as much over as under them) */
.live-wrap.stone.stone.stone.stone > .card-cancel:is(button, button:hover:not(:disabled)):dir(rtl) { left: calc(var(--dock-x) + var(--dock-w) - 38 * var(--st)); }
.live-wrap.stone.stone.stone.stone > .adv-leave:is(button, button:hover:not(:disabled)):dir(rtl) { left: calc(var(--dock-x) + var(--dock-w) - 88 * var(--st)); }
.live-wrap.stone.stone.stone.stone > :is(.card-cancel, .adv-leave)[hidden] { display: none; }
.live-wrap > .adv-leave small { font-size: 0.8em; line-height: 1; font-weight: 400; color: #c7dcd0; }
.live-wrap > :is(.card-cancel, .adv-leave)::after { content: ""; position: absolute; inset: -8px 0; }
.live-wrap[data-row] .rv-top > .rv-progress, .live-wrap[data-row="two"] .rv-top > :is(.rv-clock, .rv-left, .rv-newwords) { opacity: 0; pointer-events: none; }
.rp-dock.papyrus .pc-strong { position: absolute; z-index: 0; left: 50%; transform: translateX(-50%); pointer-events: none; image-rendering: pixelated; }
/* what lies on the foe can be set off with this one: a quiet edge in its colour */
.cards-hand .cw-chain:not(.resting, .cm-toofar, .cm-finish) .lh-card { box-shadow: 0 0 0 var(--art) var(--cw-coat); }
.cm-bar { position: absolute; z-index: 2; inset: 0; pointer-events: none; }
.cm-bar u { position: absolute; top: calc(50% - 5.5 * var(--art)); width: calc(8 * var(--art)); height: calc(11 * var(--art)); margin-inline-start: calc(-4 * var(--art)); background: var(--cm-card) 0 0 / 100% 100%; image-rendering: pixelated; }
.cm-blows { position: absolute; z-index: 2; inset-inline-start: 0; top: calc(100% + 2 * var(--art)); display: flex; gap: calc(2 * var(--art)); pointer-events: none; }
.cm-blows b { width: calc(5 * var(--art)); height: calc(5 * var(--art)); box-sizing: border-box; background: #45293f; border: var(--art) solid #7f708a; } .cm-blows b.on { background: #f9c22b; border-color: #fbff86; }
.cm-bar u.past { background-image: var(--cm-used); }
.cm-bar u.shut { filter: brightness(1.35) drop-shadow(0 0 calc(2 * var(--art)) #f9c22b); animation: cm-shut 0.6s steps(2, jump-none) infinite alternate; } /* (only the boss's trick gets it past this mark) */
@keyframes cm-shut { from { scale: 1; } to { scale: 1.5; } }
@media (prefers-reduced-motion: reduce) { .cm-bar u.shut { animation: none; scale: 1.35; } }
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

/** The strip on a card: what a press asks (`n`, -1: nothing is said), and in its place while it is held down, a flashcard. */
function strip(card, n, finish, held) {
  card.querySelector(".cw-cost")?.remove();
  if (n < 0) return;
  const c = h(`<span class="cw-cost${n ? " asks" : ""}${finish ? " fin" : ""}"><b dir="auto"></b></span>`), says = c.firstChild;
  says.textContent = finish ? `${t("Finish:")}\n${costWords(n)}` : costWords(n);
  if (held && !finish) { const b = h(`<b dir="auto"></b>`); b.textContent = costWords(1); c.append(b); }
  card.append(c);
}
/** Its words whole: smaller, then in the narrower letters. */
function fitStrip(c) {
  if (!c.clientWidth) return false;
  const over = () => [...c.children].some((b) => b.scrollWidth > c.clientWidth - 2);
  for (const [face, size] of [["", ""], ["", "11px"], ["", "10px"], ["var(--ui-font)", "12px"], ["var(--ui-font)", "11px"], ["var(--ui-font)", "10px"], ["var(--ui-font)", "9px"]]) { c.style.fontFamily = face; c.style.fontSize = size; if (!over()) break; }
  return true;
}

/** For the battle's screen `el` (.live-wrap). paint(moves, v, facts): `moves` as livebattle-ui.js keeps them. */
export function cardMarks(el, { words = false, magic = false } = {}) {
  if (!document.getElementById("cm-style")) document.head.append(Object.assign(document.createElement("style"), { id: "cm-style", textContent: STYLE }));
  el.classList.add("cm-on");
  if (words) el.classList.add("cw-on");
  if (magic) el.classList.add("cw-magic");
  el.style.setProperty("--cm-card", `url("${findArt("card_mark")}")`);
  el.style.setProperty("--cm-used", `url("${findArt("card_mark_used")}")`);
  el.style.setProperty("--cm-far", `url("${findArt("too_far")}")`);
  let bars = "", blows = "", none = false, limbsWere = -1, letters = 0; // (`letters`: the pixel letters have come: a strip measured before that is measured again)
  if (words && document.fonts) for (const n of [1, 2]) (n === 1 ? document.fonts.ready : document.fonts.load("700 12px 'Pixelify Sans'")).then(() => { letters++; }, () => {});
  let charge = null; // (the card held down now: {btn, stop, calm})
  const uncharge = () => { if (charge) { charge.stop(); charge.btn.style.removeProperty("--cw-jog"); charge.btn.classList.remove("cw-snap"); charge = null; } };
  return {
    /** (card_magic) The card held down for a strong attack: `k` 0..1 of the hold, 1 for its last bright moment; null, let go. */
    charging(btn, k, element, calm) {
      if (!magic) return;
      if (k === null) { uncharge(); return; }
      if (!charge || charge.btn !== btn) { uncharge(); const card = btn.querySelector(".lh-card"); if (!card) return; charge = { btn, stop: chargeBorder(card, element || "plain", { calm }) }; }
      btn.style.setProperty("--cw-jog", String(calm || k >= 1 ? 0 : jogAt(k, performance.now())));
      btn.classList.toggle("cw-snap", k >= 1);
    },
    /** No foe is about: no card warns, and none is held back. */
    nobody: () => none,
    /** An attack is being held down that asks a card once it is full (Adventure): its card wears the mark meanwhile. */
    held: (btn, on) => btn.classList.toggle("cm-held", on),
    paint(moves, v, { own, nobody }) {
      none = nobody;
      const fin = v.adv && v.adv.finish ? v.adv.finish : null, free = !!v.adv && "finish" in v.adv;
      const foeNow = words && v.adv ? v.adv.foes.find((f) => f.id === v.adv.engaged && !f.leaving) : null;
      for (const m of moves) {
        const s = m.id && v.moves.find((x) => x.id === m.id), card = m.btn.querySelector(".lh-card");
        if (!s || !card) continue;
        if (magic) {
          const coat = foeNow && foeNow.coat && !fin && s.kind === "attack" && setsOff(foeNow.coat, m.element) ? foeNow.coat : "";
          if (m.lit !== m.element) { m.lit = m.element; const L = lookOf(m.element || "plain").c; m.btn.style.setProperty("--cw-dim", L[2]); m.btn.style.setProperty("--cw-lit", L[4]); }
          if (m.chain !== coat) { m.chain = coat; m.btn.classList.toggle("cw-chain", !!coat); m.btn.style.setProperty("--cw-coat", coat ? COATS[coat].hi : ""); }
        }
        if (words && m.fitted !== letters && !m.btn.classList.contains("resting")) { const c = card.querySelector(".cw-cost"); if (c && fitStrip(c)) m.fitted = letters; }
        const n = cardsFor(s, { fin, own, free }), unmet = !!v.adv && v.adv.engaged == null && s.ready && s.kind === "attack", far = unmet || (s.ready && s.inRange === false && !nobody), quiet = nobody && s.inRange === false, key = `${n}|${unmet}|${far}|${quiet}|${!!s.finish}`;
        if (m.marked === key && card.querySelector(".cm-far")) { if (far && m.pale) m.pale = !darken(card); continue; }
        m.marked = key;
        card.querySelector(".cm-ask")?.remove();
        { const a = h(`<span class="cm-ask${n > 1 ? " many" : ""}${n ? "" : " held"}"><i></i><b translate="no"></b></span>`); a.lastChild.textContent = n > 1 ? `×${n}` : ""; card.append(a); }
        m.fitted = -1;
        if (words) strip(card, own ? n : -1, !!(s.finish && fin), free && s.kind === "attack" && !!v.adv.chosen);
        if (!card.querySelector(".cm-far")) { const f = h(`<span class="cm-far"><i></i><span></span></span>`); f.lastChild.textContent = t("Too far"); card.append(f); }
        m.btn.classList.toggle("cm-toofar", far); m.btn.classList.toggle("cm-nofoe", unmet); // (nobody to aim at: as dark as one too far, and it says why only when pressed)
        if (far) m.pale = !darken(card); // (a card far from the first moment was marked before its pictures had come: its words went pale on a bright card)
        m.btn.classList.toggle("cm-finish", !!s.finish);
        m.btn.setAttribute("aria-description", [unmet ? t("No foe in sight") : far ? t("Too far") : "", n ? (n > 1 ? t("Asks {0} flashcards", n) : t("Asks a flashcard")) : ""].filter(Boolean).join(". "));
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
      // (El Testigo: a square for each limb, gold once it is stone; while finishing blows are counted, those are there)
      const stone = !many && v.adv && v.adv.foes.find((f) => f.boss && f.show && f.show.rig === "witness" && !f.leaving && f.show.pose !== "statue"), limbs = stone ? stone.show.still.length : -1;
      if (limbs !== limbsWere) {
        limbsWere = limbs;
        const at = el.querySelector(".lb-card.foe .hud-bar");
        at.querySelector(".cm-limbs")?.remove();
        if (limbs >= 0) {
          const row = h(`<span class="cm-blows cm-limbs" role="img">${[0, 1, 2, 3].map((i) => `<b${i < limbs ? ` class="on"` : ""}></b>`).join("")}</span>`);
          row.setAttribute("aria-label", t("Limbs turned to stone: {0} of {1}", limbs, 4));
          at.style.overflow = "visible";
          at.append(row);
        }
      }
      const foe = v.adv && v.adv.foes.find((f) => f.id === v.adv.engaged), hp = foe ? foe.hp / Math.max(1, foe.max) : 0, at = free ? linesOf(foe) : [];
      const shut = !!(foe && foe.fin && foe.fin.shut), key = at.map((k) => `${k}${hp < k - 0.001 ? "x" : ""}`).join() + (shut ? "!" : ""), next = shut ? Math.max(...at.filter((k) => hp >= k - 0.001)) : -1; // (`shut`: only its trick gets it past this mark, advtrick.js)
      if (key === bars) return;
      bars = key;
      const bar = el.querySelector(".lb-card.foe .hud-bar");
      bar.querySelector(".cm-bar")?.remove();
      if (!at.length) return;
      const row = h(`<span class="cm-bar"></span>`);
      for (const k of at) { const i = h(`<u></u>`); i.style.insetInlineStart = `${k * 100}%`; if (hp < k - 0.001) i.className = "past"; else if (k === next) i.className = "shut"; row.append(i); }
      bar.style.overflow = "visible";
      bar.append(row);
    },
  };
}
