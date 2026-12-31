// Adventure mode on the screen (prototype "adventure"; game/ADVENTURE-PLAN.md). The run (phase 2): an area, its
// Waystone and guardian, then "Change words" and the doors to the next area, three areas and the Archive; the run
// saved at every Waystone (game save `advRun`, adventure.js cleanRun), so it carries on later on any device.
//
// The run plays on the battle screen (livebattle-ui.js runLiveBattle), handed a `net` as a practice raid is
// (raidlive.js practiceNet): the battle comes from advbattle.js, the screen draws it, and its Adventure parts come from
// here and adventure-draw.js. On top of the arena this adds a thin line (the fog's name, the loose letters, the items)
// and one button when the creature stands at a satchel or the Waystone. Pressing it docks the real flashcard reviewer
// (reviewplay.js dockReview, as the pond and the farm do), with the energy shield up until the cards close.

import { h, toast } from "../app.js";
import { t, uiLanguage } from "../i18n.js";
import { studyLanguage } from "../languages.js";
import { feature } from "../prototype.js";
import { shownFile } from "./artgate.js";
import { askLess } from "./askless.js";
import { KEYS } from "./advminiboss.js";
import { zoneFiles } from "./zonethings.js";
import * as AB from "./advbattle.js";
import * as A from "./adventure.js";
import * as FLOORS from "./advfloors.js";
import { ART } from "./render.js";
import { pads } from "./pads.js";
import { advDrawer } from "./adventure-draw.js";
import { runHints, wantsShowing } from "./bosshints-ui.js"; // (prototype boss_hints)
import { hintLights } from "./bosshints-draw.js";
import * as AR from "./advareas.js";
import { recordRun as bookRun, recordChains, cleanBook } from "./advbook.js";
import { CHAINS } from "./advcombo.js";
import { attacksOf } from "./advmoveup.js";
import { sheet } from "./info.js";
import * as ST from "./advstarts.js";
import * as RU from "./advresume-ui.js";
import * as LT from "./advlight.js";
import { lightFloors } from "./advfloorlight.js";
import * as PUI from "./bossplace-ui.js";
import { furnish } from "./advending-room.js";
import { endingKeys } from "./advending-ui.js"; // (prototype last_ending)
import * as HM from "./advending-home.js";
import * as LAND from "./advending-land.js";
import * as battlemap from "./battlemap.js";
import { rng } from "./genome.js";
import { pondOpen } from "./fishing.js";
import * as L from "./advlore.js";
import { relicById, iconOf } from "./advitems.js";
import { itemCard, itemPic } from "./advbook-ui.js";
import { SECRET_LINES } from "./advsecrets.js";
import * as SBUI from "./advsecretbtn-ui.js"; // (prototype secret_buttons)
import { calm as lessMotion } from "./daylight-ui.js";
import { shrinkLine } from "./gamemenus.js";
import { SECRET2_LINES } from "./advsecrets2.js";
import { LOCK_LINES } from "./advlocks.js";
import { said } from "./waywords.js"; // (prototype adv_boss_places: no Waystone named where there is none)
import * as WUI from "./advworld-ui.js";
const LINES = { ...SECRET_LINES, ...SECRET2_LINES, ...LOCK_LINES };
import * as CHUI from "./advchests-ui.js";
import * as CWUI from "./advcrew-ui.js";
import { crewLines, crewShow } from "./advcrewshow-ui.js";
import { nightLight } from "./advcrewways.js";
import { asksWords, findHead, findWords } from "./cardwords.js";
import { wayWords } from "./advsigns.js";
import * as WA from "./wayarrow.js";
import { ringCue } from "./ringcue.js";
import * as P from "./advprogress.js";
import { progressPop } from "./advprogress-ui.js";
import { railTask } from "./railtask.js";
import { openBag, openBagPage } from "./advbag-ui.js";
import { FOES, GUARDIANS } from "./advfoes.js";
import { whoHurt, worstOf } from "./whohurt.js";
import { fighters, wildTeam } from "./battle.js";
import { getGame, saveGame, sfx } from "./game.js";
import { topBox } from "../gamepad.js";
import { SAME_CARD, cardsInFights, openFightCard } from "./battlecard.js";
import { cardsBusy } from "./papyruscard.js";
import { dressCard } from "./cardpaper.js";
import { backsOn, newBack } from "./cardbacks.js";
import { winHalo } from "./halo.js";
import { clearScreen } from "./clearscreen.js";
import { VARIANTS, TYPES, MOVE_STYLES, moveById } from "./data.js";
import { giveSkins, skinsHeld, skinsOwed } from "./rules.js";
import { teamOf } from "./battlescreen.js";
import { CHAPTERS, keptChapters } from "./glyph.js";
import { loreCover, lorePicture } from "./loreload.js";
import { seeingOf } from "./advsight.js";
import { jumpKeys } from "./jumpkey.js";

const STYLE = `
.lb-arena.adv-on { position: relative; }
.adv-place { display: grid; gap: var(--s-8); }
.adv-place-b { min-height: 56px; display: flex; align-items: center; justify-content: space-between; gap: var(--s-8); padding: var(--s-8) var(--s-16); font-size: var(--fs-16); }
.adv-place-b small { color: inherit; opacity: .8; font-size: var(--fs-14); }
.lb-ups { position: absolute; inset-inline-end: var(--s-12); top: var(--s-8); display: flex; gap: var(--s-4); }
.lb-ups img { width: 16px; height: 16px; image-rendering: pixelated; }
.adv-hud, .adv-act, .adv-say { line-height: 1.35; } /* (the arena box has none, for its picture) */
.adv-hud { position: absolute; left: 6px; top: 0; max-width: calc(100% - 12px); padding: 2px 8px; border-radius: 10px; background: rgba(46, 34, 47, .8);
  pointer-events: none; font-size: var(--fs-12, 12px); color: #c7dcd0; z-index: 2; }
/* (it breaks only between its parts, onto a second line, so a long language keeps the letters' count; place() lifts the
   buttons over it) */
.adv-hud > span { white-space: nowrap; }
/* (prototype adv_bag: a tap on the line opens what the run carries, advbag-ui.js; a thin gold rim says it can be tapped) */
.adv-hud.tappable { pointer-events: auto; cursor: pointer; border: 1px solid rgba(241, 207, 123, .55); }
.adv-hud.tappable:focus-visible { outline: 2px solid #f1cf7b; outline-offset: 1px; }
.adv-hud .adv-letters { display: inline-block; color: #eaaded; font-variant-numeric: tabular-nums; } /* (the symbol and a number, no words: the owner, 2026-12-28) */
.adv-hud .adv-letters.up { animation: adv-letters-up .24s ease-out; }
@keyframes adv-letters-up { 45% { transform: scale(1.4); } }
@media (prefers-reduced-motion: reduce) { .adv-hud .adv-letters.up { animation: none; } }
@media (hover: hover) { .adv-hud .adv-lettersp { pointer-events: auto; } } /* (its words come up under a mouse) */
/* (the hint cards found this battle, livebattle-ui.js .lb-hints: carried at the line's start, so the line never covers
   them at any width or in any language; the owner, 2026-12-12) */
.adv-hud .lb-hints { position: static; display: inline-flex; vertical-align: -3px; margin-inline-end: 6px; padding: 0; background: none; font-size: inherit; }
.adv-hud .lb-hints[hidden] { display: none; }
.adv-hud .lb-hints svg { width: 14px; height: 14px; }
:is(.adv-hud, .adv-act, .adv-say) .adv-i { display: inline-block; flex: none; width: 12px; height: 12px; margin-inline-end: 4px; vertical-align: -2px; background-repeat: no-repeat; image-rendering: pixelated; }
.adv-hud .adv-fogi { background-image: url("${ART}adventure/ui/fog_clock.png"); } /* (7 frames of 12 px, one per fog step: --k) */
.adv-lettersi { background-image: url("${ART}adventure/ui/letter.png"); }
.adv-act { position: absolute; left: 50%; top: 0; transform: translateX(-50%); z-index: 3; max-width: calc(100% - 24px);
  padding: 8px 16px; border-radius: 14px; border: 0; background: #0eaf9b; color: #2e222f; font-weight: 700; font-size: var(--fs-14, 14px); }
.adv-act:hover:not(:disabled) { background: #0eaf9b; } /* (the app's dark hover face must not come under its dark words) */
.adv-act.cant, .adv-act.cant:hover:not(:disabled) { background: #625565; color: #c7dcd0; }
/* (prototype adv_jump) with the jump button up, the use button ends before it: centred in the room to its left (8 px
   from the edge, 8 px from the jump button), on one line, its words made smaller until they fit, never cut off; on
   two lines only when even small words don't fit */
.adv-act.by-jump { left: calc(50% - 27px); max-width: calc(100% - 70px); white-space: nowrap; }
.adv-act.by-jump.two { white-space: normal; }
.adv-relic { position: absolute; right: 6px; top: 0; z-index: 3; display: flex; align-items: center; gap: 6px; padding: 6px 12px 6px 8px; border-radius: 14px;
  border: 0; background: #f9c22b; color: #2e222f; font-weight: 700; font-size: var(--fs-14, 14px); }
.adv-relic.wait { background: #625565; color: #c7dcd0; }
/* (prototype adv_jump) the jump button: by the right thumb, over the relic's; 48 px square, a plain solid face */
.adv-jump { position: absolute; right: 6px; top: 0; z-index: 3; width: 48px; height: 48px; display: grid; place-items: center; padding: 0; border-radius: 16px;
  border: 0; background: var(--teal); color: var(--teal-ink); font-weight: 700; font-size: var(--fs-12, 12px); touch-action: manipulation; } /* (the menus' teal: the owner, 2026-12-25) */
.adv-jump:hover:not(:disabled) { background: var(--teal); } /* (a touch leaves the button "hovered": the app's grey hover face must not stay on it) */
.adv-jump.wait, .adv-jump.wait:hover:not(:disabled) { background: #625565; color: #c7dcd0; }
.adv-jump:active { transform: translateY(2px); }
/* (prototype slim_moves) the jump as one bar over the four moves, as wide as they are, in place of the corner's button */
.adv-jump.bar { position: static; flex: none; width: 100%; max-width: 640px; display: flex; align-items: center; justify-content: center; gap: var(--s-8);
  border-radius: var(--r-s); font-size: var(--fs-16); }
.adv-jump.bar .adv-jump-n { position: static; }
.adv-jump.bar .adv-jump-n:empty { display: none; }
.adv-jump.bar .adv-jump-n:not(:empty)::before { content: "×"; }
/* (prototype adv_progress) "Step away", while a thing's cards are up: beside the progress pop-up, never on it; a quiet solid face, 44 px to the thumb */
.adv-away { position: absolute; left: 6px; top: 0; z-index: 3; min-height: 44px; padding: 0 16px; border-radius: 14px; border: 0;
  background: #625565; color: #f4f0e8; font-weight: 700; font-size: var(--fs-14, 14px); touch-action: manipulation; }
.adv-away:hover:not(:disabled) { background: #625565; }
.adv-away:active { transform: translateY(2px); }
.adv-away[hidden] { display: none; }
/* (prototype cancel_card) beside Cancel, at the other end and in the colour of the things you do: the attack still goes off */
.adv-leave.still, .adv-leave.still:hover:not(:disabled) { left: auto; right: 6px; max-width: calc(100% - 120px); background: #0eaf9b; color: #2e222f; }
.adv-jump-n { position: absolute; right: 5px; bottom: 3px; line-height: 1; }
.adv-say { position: absolute; left: 50%; top: 44px; transform: translateX(-50%); z-index: 3; padding: 4px 12px; border-radius: 12px;
  background: rgba(46, 34, 47, .88); color: #fff; font-size: var(--fs-14, 14px); pointer-events: none;
  width: max-content; max-width: calc(100% - 24px); text-align: center; } /* (a long line wraps inside the arena, never off its sides) */
/* a chest the player can't afford yet: the line sits just above the button (place()), where the thumb is, and the
   button gives a small shake (only a fade with reduce motion) */
@keyframes adv-short { 0%, 100% { transform: translateX(-50%); } 20%, 60% { transform: translateX(calc(-50% - 5px)); } 40%, 80% { transform: translateX(calc(-50% + 5px)); } }
@keyframes adv-short-slot { 20%, 60% { transform: translateX(-5px); } 40%, 80% { transform: translateX(5px); } }
@keyframes adv-short-fade { 50% { opacity: .5; } }
.adv-act.short { animation: adv-short .36s ease-in-out; }
@media (prefers-reduced-motion: reduce) { .adv-act.short { animation: adv-short-fade .6s ease-in-out; } }
/* the cards open (a satchel, the Waystone): the arena keeps its half with the shield in view; the moves step aside, as
   nothing fights while the shield is up */
/* (one column: the strip, the arena, the cards' line. Not the wide screen's grid, whose side column stayed 28% wide with
   the moves gone; and the arena's last size never holds it open, or the cards got what was left: a 283 px strip of a
   1900 px screen, the word a few letters a line, owner 2026-12-18) */
.live-wrap.rp-on > .lb { position: relative; flex: 1 1 0; min-width: 0; min-height: 0; height: auto; width: 100%; display: flex; flex-direction: column; }
.live-wrap.rp-on > .lb > .lb-stage { flex: 1 1 0; min-width: 0; min-height: 0; overflow: hidden; }
.live-wrap.rp-on > .lb > :not(.lb-top):not(.lb-stage):not(.adv-foot) { display: none; }
.adv-foot { width: 100%; }
.adv-foot:empty { display: none; }
@media (min-width: 900px) { .live-wrap.rp-on > .lb { height: 100%; } }
/* prototype adv_cards: a move opens one of the player's own cards (the owner, 2026-12-18). The game is always the
   split view: on a phone the arena a little smaller over big move buttons, the card taking the buttons' place (1A); on
   a computer the game on the left half, the moves and the cards on the right (2A). The run's line sits under the arena,
   not over it; the streak and the spot checks' luck aren't part of a fight. */
.live-wrap.adv-cards .lb-combo, .live-wrap.adv-cards .rp-calls, .live-wrap.adv-fight .rp-bar,
.live-wrap.adv-cards .rv-docked .rv-streak, .live-wrap.adv-cards .rv-docked .rv-boost, .live-wrap.adv-cards .rv-docked .rv-speedline { display: none !important; } /* (no streaks in card fights: the owner, 2026-12-18) */
.live-wrap.adv-cards .adv-foot { display: flex; flex-direction: column; align-items: center; gap: 4px; }
.live-wrap.adv-cards .adv-hud { position: static; max-width: 100%; padding: 0 4px; background: none; border-radius: 0;
  display: flex; flex-wrap: wrap; justify-content: center; align-items: center; column-gap: 12px; row-gap: 0; }
.live-wrap.adv-cards .adv-hud .adv-way { color: #f1cf7b; white-space: nowrap; }
.live-wrap.adv-cards:not(.rp-on) > .lb > .lb-side { flex: 1 1 0; min-height: 0; justify-content: center; }
.live-wrap.adv-cards:not(.rp-on) > .lb > .lb-stage { flex: 1 1 0; min-height: 0; }
.live-wrap.adv-cards .lb-moves { flex: 1 1 auto; max-height: 340px; grid-template-columns: repeat(2, minmax(0, 1fr)); grid-auto-rows: minmax(60px, 1fr); }
.live-wrap.adv-cards .lb-move { min-height: 0; height: 100%; }
/* prototype adv_finishers: the foe aimed at is worn down, so every attack button is the finishing move and says its cards */
.live-wrap.adv-cards .lb-move.finish::before { filter: brightness(1.2) saturate(1.15); }
.live-wrap.adv-cards .lb-move.finish .lb-pill { background: var(--gold); color: var(--gold-ink); text-shadow: none; }
@media (min-width: 900px) {
  .live-wrap.adv-cards:not(.rp-on) > .lb { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); grid-template-rows: auto minmax(0, 1fr) auto;
    align-items: stretch; column-gap: var(--s-16); row-gap: var(--s-8); width: 100%; max-width: none; }
  .live-wrap.adv-cards:not(.rp-on) > .lb > .lb-top { grid-column: 1; grid-row: 1; justify-self: center; max-width: 760px; }
  .live-wrap.adv-cards:not(.rp-on) > .lb > .lb-stage { grid-column: 1; grid-row: 2; }
  .live-wrap.adv-cards:not(.rp-on) > .lb > .adv-foot { grid-column: 1; grid-row: 3; }
  .live-wrap.adv-cards:not(.rp-on) > .lb > .lb-side { grid-column: 2; grid-row: 1 / -1; align-self: center; height: min(100%, 520px); }
  .live-wrap.adv-cards .lb-moves { max-height: none; }
  .live-wrap.adv-cards.rp-on > .lb { order: 1; }
  .live-wrap.adv-cards.rp-on > .rp-dock { order: 2; }
}
.adv-end-list { display: flex; flex-wrap: wrap; gap: 4px 8px; justify-content: center; }
.adv-end-list span { padding: 2px 8px; border-radius: 10px; background: rgba(199, 220, 208, .12); }
.adv-ico { width: 16px; height: 16px; image-rendering: pixelated; vertical-align: -3px; }
.adv-end-list .adv-ico { margin-right: 4px; }
.adv-ico.big { width: 32px; height: 32px; flex: none; }
.adv-say.has-card { white-space: normal; width: min(320px, calc(100% - 24px)); padding: 10px 14px; border-radius: 16px; background: #2e222f; text-align: start; }
.adv-say.has-card .adv-card { border: 0; margin: 0; padding: 0; background: none; }
.adv-say.has-card .ab-lore, .adv-say.has-card .ab-price { display: none; } /* (the arena's look: what it is and does; its story waits in the Item book) */
.adv-say.has-ico:not([hidden]) { display: flex; align-items: center; gap: 8px; text-align: start; }
.adv-relic-s { display: none; }
.adv-sack { position: relative; flex: none; width: 48px; height: 44px; padding: 0; border: 0; background: none; display: grid; place-items: center; cursor: pointer; }
.adv-sack img { image-rendering: pixelated; grid-area: 1 / 1; pointer-events: none; }
.adv-sack .adv-sack-open, .adv-sack.new .adv-sack-shut { visibility: hidden; }
.adv-sack.new .adv-sack-open { visibility: visible; }
.adv-sack.new img { animation: adv-sack-hop .36s ease-out; }
@keyframes adv-sack-hop { 40% { transform: translateY(-6px); } 75% { transform: translateY(1px); } }
@media (prefers-reduced-motion: reduce) { .adv-sack.new img { animation: none; } }
.adv-sack small { position: absolute; inset-inline-end: 2px; bottom: 1px; min-width: 14px; padding: 0 2px; background: #2e222f; color: #fff; font: 700 12px/14px var(--ui-font); text-align: center; }
.adv-sack small[hidden] { display: none; }
.adv-bag { display: inline-flex; flex-wrap: wrap; align-items: center; gap: 1px 3px; vertical-align: -3px; }
.adv-bag small { font-size: .75em; margin-left: -1px; }
`;
function addStyle() {
  if (document.getElementById("adv-style")) return;
  const s = document.createElement("style");
  s.id = "adv-style";
  s.textContent = STYLE;
  document.head.append(s);
}

/** An item's 16 x 16 icon (game-art/adventure/items/<id>.png; `big`: its 32 x 32 card icon, <id>_big.png); if it has
 * none yet, its name in place of it (the big one: nothing, as the name is said beside it). */
function itemIcon(id, big = false) {
  const it = A.itemById(id);
  const name = it ? t(it.name) : id;
  const px = big ? 32 : 16;
  const img = h(`<img class="adv-ico${big ? " big" : ""}" alt="" width="${px}" height="${px}">`);
  if (!big) { img.alt = name; img.title = name; } // (the big one sits beside its name: no second reading)
  img.addEventListener("error", () => (big ? img.remove() : img.replaceWith(document.createTextNode(name))), { once: true });
  img.src = `game-art/${shownFile(`adventure/items/${iconOf(id)}${big ? "_big" : ""}.png`)}`; // (its own picture, or the one standing in until it is drawn)
  return img;
}

/** The key's own picture beside its line, where there is one (prototype zone_things: the double key). */
function keyIcon(id) {
  const file = `adventure/things/zone/${id}.png`;
  if (!zoneFiles().includes(file)) return null;
  const img = h(`<img class="adv-ico big" alt="" width="32" height="32">`);
  img.addEventListener("error", () => img.remove(), { once: true });
  img.src = `game-art/${file}`;
  return img;
}

/** Which areas can be played on this device (advareas.js areaOpen): the prototype rows, and the ponds open in fishing. */
function openOpts(game) {
  // (`known`: the words of the last glyph chapter kept in the save, which never goes back down: the Lost Steps' door
  // waits for 1,000 of them, advareas.js AREAS.steps.words)
  const known = () => { const k = keptChapters(game); return k ? CHAPTERS[k - 1].at : 0; };
  return { feature, known, pondOpen: (id) => { try { return pondOpen(game, id); } catch { return true; } } };
}
/** The saved run, if there is one to carry on (stopped at a Waystone; prototype adv_resume: or anywhere in an area). */
export const savedRun = (game = getGame()) => (!feature("adventure") ? null : feature("adv_resume") ? RU.runToGoOn(game) : A.cleanRun(game && game.advRun));

/** Start a run (from the Battle screen's Adventure block), or carry on the saved one (`resume`). `close` closes the
 * sheet first. */
export async function startAdventure(vocab, { close = () => {}, resume = false } = {}) {
  if (!feature("adventure")) return;
  const game = getGame();
  if (!teamOf(game).length) { toast(t("Hatch a creature first: it walks the run.")); return; }
  close();
  let run = resume ? savedRun(game) : null;
  if (!run) {
    // (prototype adv_starts: one of several first areas, never the last run's, a brand-new player's on the friendliest;
    // the start rides on the run's own mark in the save: advstarts.js)
    const starts = feature("adv_starts");
    const first = starts ? ST.pickStart(Math.random, ST.startsOpen(openOpts(game)), { last: ST.lastStart(game.advRun), fresh: !(cleanBook(game.adventure).runs > 0) })
      : AR.firstArea(Math.random, openOpts(game));
    run = A.newRun({ first, level: 1 });
    const at = feature("adv_resume") ? RU.after(game) : 0;
    game.advRun = starts ? A.endedRun(Date.now(), first) : A.endedRun(); // (a new run: the old one is over, on every device)
    if (at) game.advRun.at = at; // (prototype adv_resume: later than the run it ends, whatever the clocks say)
  }
  if (run.stage === "doors") { chooseDoor(vocab, run); return; }
  playArea(vocab, run);
}
/** The sealed door left over from the area just played, when no reachable ground had room for it there: the door
 * screen shows it instead (advbattle.js sealedDoor). */
let sealedLeft = null;
/** The roads on that rose where the guardian fell and were left standing (no room for them all, or the player left
 * before picking): the door screen shows the same ones (advbattle.js roadsRise). And how the last area was left. */
let doorsLeft = null, wentBy = null;

/** One area of the run on the battle screen. */
async function playArea(vocab, run) {
  loreCover(); // (dark at once while the area is made, a line from the story if it takes a while; the battle screen takes it over: prototype lore_loading)
  const game = getGame();
  const left = feature("adv_resume") && run.mid ? RU.teamLeft(game, run.mid) : null; // (prototype adv_resume: an area left in the middle goes on with the team that was in it)
  const order = left || teamOf(game);
  const team = fighters(game, order.map((i) => game.roster[i]), { wild: true, fed: new Date(), vsGame: true });
  // the roads on stand in the world where this area's guardian falls (the owner's decision 15 B, 2026-12-12;
  // advsealed.js), each with its label: the run's sealed door (once a run, rolled now) and the doors the Waystone
  // would show after this area, asked when the guardian falls (a fog portal may have woken by then)
  const D = await import("./advdoors-ui.js");
  if (feature("adv_resume")) await RU.ready();
  const lab = { lang: studyLanguage(), appLang: uiLanguage() };
  let sealed = run.sealedShown ? null : AR.doorsFor({ ...run, tier: A.runTier(run) }, Math.random, openOpts(game)).sealed;
  if (sealed) sealed = { ...sealed, label: D.doorLabels({ doors: [], sealed }, () => null, lab)[0] };
  const roads = ({ portal = null } = {}) => {
    const next = { ...JSON.parse(JSON.stringify(run)), portal };
    next.cleared = (next.cleared || 0) + 1; // (as A.areaDone leaves it)
    if (next.area === "archive" || (AR.AREAS[next.area] || {}).tier === 5) return []; // (the run's last area)
    const { doors } = AR.doorsFor({ ...next, tier: A.runTier(next) }, Math.random, openOpts(game));
    const labels = D.doorLabels({ doors, sealed: null }, () => null, lab);
    return doors.map((d, i) => ({ ...d, label: labels[i] }));
  };
  await AB.warmArea({ area: run.area, seed: A.areaSeed(run), big: feature("adv_big_areas"), floors: feature("adv_floors"), tideWalk: run.mid && Array.isArray(run.mid.how) ? run.mid.how.includes("tideWalk") : feature("tide_walk") }); // (a saved area keeps the shore it was made with; its maps, each in a turn of its own)
  const net = adventureNet({ team, cards: vocab.length, v2: feature("battle_moves_v2"), level: run.level, area: run.area, seed: A.areaSeed(run), run, sealed, roads, seeds: order.map((i) => game.roster[i].seed) });
  saveGame();
  const { runLiveBattle } = await import("./livebattle-ui.js");
  const name = (AR.AREAS[run.area] || AR.AREAS.willow).name;
  runLiveBattle({ mode: "adventure", rival: { id: null, name: t(name) }, net,
    again: () => (homeReady && homeReady.go ? playHome(vocab, run) : run.stage === "doors" ? chooseDoor(vocab, run) : run.stage === "area" ? (wentBy ? wordsNext(vocab, run) : playArea(vocab, run)) : startAdventure(vocab)) }, vocab); // ("area": through a door in the world)
}

// ---------- the way home (prototype last_ending) ----------
/** What of it is ready: {net: the hall's, zones, pieces, go: the hall has ended, told(lines): its end card's lines, pay: what it paid}. */
let homeReady = null;
/** Does the way home follow this area? */
const goesHome = (a) => !!(homeReady && homeReady.net && homeReady.net.battle === a && a.won);
/** As the last boss falls: the pieces of the areas walked are cut, one a turn, while the hall's own part of the ending plays. */
function homeSoon(run, words, net) {
  const zones = HM.zonesOf({ ...run, words: words || run.words || [] }), ready = (homeReady = { net, zones, pieces: [], go: false });
  const cut = (z) => { const map = AB.newArea({ area: z.area, team: fighters(null, wildTeam(rng(6), 3)), cards: 1, seed: z.seed, level: run.level, run: { ...A.newRun({ first: z.area }), loop: run.loop || 0 }, routesLater: true,
    jump: feature("adv_jump"), high: feature("adv_high_ground"), floors: feature("adv_floors"), hillStairs: feature("hill_stairs"), tideWalk: feature("tide_walk"), big: feature("adv_big_areas"), looks: feature("adv_looks"), levelArt: feature("adv_level_art") }).map; return { map, at: LAND.bestPiece(map, battlemap) }; };
  ready.job = (async () => { for (const z of [...zones]) { await new Promise((r) => setTimeout(r, 60)); if (homeReady !== ready) return; try { ready.pieces.push(cut(z)); } catch (e) { console.error("Adventure: an area couldn't be shown again:", e); zones.splice(zones.indexOf(z), 1); } } })();
}
/** The way home on the battle screen, as the fork in the road plays; then the run's end card. */
export async function playHome(vocab, run, mine = null) { // (exported for the phone checks; `mine`: their creatures, for a player who has none)
  if (!homeReady) homeSoon(run, null, null); // (put back in the middle of it: cut now)
  const ready = homeReady; loreCover();
  try {
    await ready.job; homeReady = null;
    const village = battlemap.generateMap((run.seed || 1) >>> 0, { theme: "village" }), map = LAND.laySheet([...ready.pieces, { map: village, at: LAND.bestPiece(village, battlemap) }], village, battlemap);
    const game = getGame(), team = mine || fighters(game, teamOf(game).map((i) => game.roster[i]), { wild: true, fed: new Date(), vsGame: true });
    const net = adventureNet({ team, cards: vocab.length, v2: feature("battle_moves_v2"), level: run.level, seed: 5, fork: { make: (o) => AB.newArea({ area: "willow", ...o, run: A.newRun({ first: "willow" }), map, cardMode: feature("adv_cards"), home: { zones: ready.zones, still: lessMotion() } }) } });
    net.paid = ready.pay || { xp: 0, coins: 0, badges: [], tags: [] }; // (paid in the hall)
    net.quiet = true; net.sky = () => ({ hour: HM.hourAt(net.battle && net.battle.home), rain: false, indoor: false }); net.through = () => false; net.leaving = null;
    net.finish = async (won, lines) => { if (lines && ready.told) ready.told(lines); }; net.againLabel = () => t("New run");
    const { runLiveBattle } = await import("./livebattle-ui.js");
    runLiveBattle({ mode: "adventure", rival: { id: null, name: t("The road") }, net, again: () => startAdventure(vocab) }, vocab);
  } catch (e) { console.error("Adventure: the way home couldn't be shown:", e); loreCover().done(); toast(t("The run is won: the fog lifts here.")); startAdventure(vocab); }
}

/** Stepped through a door in the world: the next area begins at once, with the words the games ask now (Chris, 2026-12-30;
 * until then a screen of its own asked which). Other words: "Change words" on the pause page. */
export async function wordsNext(vocab, run) { // (exported for the phone checks)
  wentBy = null;
  const { loadWords } = await import("./battle-ui.js");
  playArea(await loadWords(getGame()).catch(() => vocab), run); // (words added on the way are there, the ones due marked)
}

/** The run's end: the Item book keeps what was found (advbook.js), and the saved run goes. */
function endRun(run) {
  const game = getGame();
  const final = run.won && run.area === "archive";
  const at = feature("adv_resume") ? RU.after(game) : 0;
  if (at) RU.endHere(run, game);
  if (final) backWon("word_collector", true);
  bookRun(game, { items: run.items, relics: run.relic ? [run.relic] : [], won: run.won, final, areas: run.cleared });
  // (the Collector beaten: his skins, prototype adv_collector_skins; the first is chosen in the colourings list)
  skinNews = final && feature("adv_collector_skins") ? { given: giveSkins(game), choose: !skinsHeld(game).length && skinsOwed(game) > 0 } : null;
  game.advRun = feature("adv_starts") ? A.endedRun(Date.now(), run.seen[0]) : A.endedRun(); // (ended: kept as a mark, so an older copy's save of this run can't bring it back, merge.js)
  if (at) game.advRun.at = at;
  saveGame();
}

/** After a Waystone: the doors (advdoors-ui.js, the areas team's screen), with "Change words" and a way to stop
 * there. No door left: the run is won. */
export async function chooseDoor(vocab, run) { // (exported for the phone checks)
  const game = getGame();
  const opts = openOpts(game);
  const fork = feature("road_fork"), kept = fork ? A.cleanChoice(run.choice) : null; // (prototype road_fork: come back to a fork, it has the same roads)
  const left = doorsLeft || (kept && { doors: kept.doors.map((d) => AR.doorOf(d, run.loop || 0)), sealed: kept.sealed && { ...kept.sealed, word: null } }); // (the roads that stood in the world and were not taken: the same ones here)
  doorsLeft = null;
  const { doors } = left || AR.doorsFor({ ...run, tier: A.runTier(run) }, Math.random, opts);
  const sealed = left ? left.sealed : sealedLeft; // (the sealed door stands in the world now; here only when it found no room there)
  sealedLeft = null;
  wentBy = null;
  if (fork) run.choice = A.cleanChoice({ doors, sealed });
  if (sealed || fork) { if (sealed) run.sealedShown = true; game.advRun = A.cleanRun(run); saveGame(); } // (the sealed door: once a run, taken or not)
  if (!doors.length && !sealed) { // (no road on: the Archive is behind us, or every road on is still locked by its fishing spot)
    run.stage = "over"; run.won = true; endRun(run);
    toast(run.area === "archive" ? t("The run is won: the fog lifts here.") : t("The roads on are still deep in fog: open more fishing spots to walk them."));
    const news = skinLine(); // (no end card here: the skins' news as a second toast)
    if (news) setTimeout(() => toast(news), 2500);
    return;
  }
  const go = async (door) => {
    if (!door) return;
    A.enterArea(run, door.area, { sealed: !!door.sealed, fogged: !!door.fogged && feature("road_fork") });
    game.advRun = A.cleanRun(run);
    saveGame();
    playArea(vocab, run);
  };
  const words = async () => {
    const { openWordChoice } = await import("./battle-ui.js");
    openWordChoice({ changed: async () => { const m = await import("./battle-ui.js"); if (m.loadWords) vocab = await m.loadWords(getGame()); } });
  };
  const rest = () => { game.advRun = A.cleanRun(run); saveGame(); toast(t(said(L.SAVED_LINE))); }; // (stop here: carry on later)
  if (feature("road_fork") && (doors.length + (sealed ? 1 : 0)) <= 4) { // (Chris, 2026-12-29: on the wagon to a fork in the road, in the game's own window; no page)
    const [D, { forkArea, forkPanel }] = await Promise.all([import("./advdoors-ui.js"), import("./roadfork-ui.js")]), team = fighters(game, teamOf(game).map((i) => game.roster[i]), { wild: true, fed: new Date(), vsGame: true });
    const lab = { lang: studyLanguage(), appLang: uiLanguage() }, plain = doors.filter((d) => !d.portal), mid = [...doors.filter((d) => d.portal), ...(sealed ? [{ ...sealed, sealed: true }] : [])], list = plain.length > 1 ? [plain[0], ...mid, ...plain.slice(1)] : [...plain, ...mid];
    const parts = list.map((d) => (d.sealed ? { doors: [], sealed } : { doors: [d], sealed: null })), cards = parts.map((p) => D.doorCards(p, () => null, lab)[0]), labels = parts.map((p) => D.doorLabels(p, () => null, lab)[0]);
    let taken = null; const net = adventureNet({ team, cards: vocab.length, v2: feature("battle_moves_v2"), level: run.level, seed: A.areaSeed(run), fork: { make: (o) => forkArea({ ...o, run, labels, roads: list.map((d) => ({ area: d.area, fogged: !!d.fogged, portal: !!d.portal, sealed: !!d.sealed, cards: d.cards })) }) } });
    net.quiet = true; net.sky = () => ({ hour: 17.2, rain: false, indoor: false }); // (the choice has its own weather, one for each road)
    net.leaving = { ask: RU.leaveBox, save: rest, end: () => { run.stage = "over"; run.won = false; endRun(run); } }; // (the X here: leave and save, keep playing, or end the run)
    const [{ runLiveBattle }] = await Promise.all([import("./livebattle-ui.js"), RU.ready ? RU.ready() : null]);
    runLiveBattle({ mode: "adventure", rival: { id: null, name: t("The road") }, net, again: () => { taken = net.battle.forkTaken; go(taken ? list[net.battle.fork.pick] : null); } }, vocab);
    forkPanel(net, { cards, words });
    return;
  }
  const { showDoors } = await import("./advdoors-ui.js");
  showDoors(document.body, { doors, sealed }, { lookup: () => null, lang: studyLanguage(), appLang: uiLanguage(), onPick: go, words, rest });
}

/**
 * The run, shaped as the battle screen's `net` (as raidlive.js practiceNet): one device, no network.
 * `adventure: true` tells the screen to draw Adventure's parts with `drawer`; `raid: true` keeps the raids' way of
 * answering while walking on, and their danger zones.
 */
export function adventureNet({ team, cards = 0, v2 = false, level = 1, area = "willow", seed = (Math.random() * 2 ** 32) >>> 0, run = null, sealed = null, roads = null, seeds = [], fork = null }) {
  let a = null;
  let hud = null, recorded = !!fork; // (prototype road_fork: `fork`, the choice of the next road alone: {make}; nothing of it is an area to write down)
  // (prototype adv_resume: the area is saved as it is played, and put back as it was left; advresume-ui.js)
  let shut = () => {};
  const keep = feature("adv_resume") && run ? RU.keeper({ run, team: seeds, say: toast, gone: () => { toast(t(RU.ELSEWHERE_TOAST)); setTimeout(() => shut(), 0); } }) : null; // (not in the middle of a frame)
  const newArea = (o) => (keep ? keep.make(o) : AB.newArea(o));
  const kept = (events) => { if (keep) { if (a.over) record(); else keep.tick(); } return events; }; // (a run lost is written down at once, not with the end card: closing the app then can't bring it back)
  // (the first area of a player's first run is always by day)
  const look = feature("adv_light") ? LT.lookOf(area, seed, (run && run.loop) || 0, { first: !(cleanBook(getGame().adventure).runs > 0) && !((run && run.cleared) > 0), mixed: feature("adv_looks") }) : null;
  let pictures = null; // (the arena's Adventure drawer once the screen has made it: the progress pop-up asks it where the creature is, prototype adv_progress)
  // what the run did, for the village's Muffles to talk about (advlore.js flags, game save `advFlags`)
  const flag = (event, id) => { const fl = L.flagsFor(event, id); if (!fl.length) return; const game = getGame(); for (const f of fl) L.setFlag(game, f); saveGame(); };
  let hints = null; // (prototype boss_hints: bosshints-ui.js)
  const hurtBy = new Map(); // (who took how much health in this area: a run that ends says it, whohurt.js)
  const onEvents = (events) => {
    whoHurt(hurtBy, events, a && a.foes);
    for (const e of events || []) {
      if (e.kind === "waystone") flag("waystone", area);
      if (e.kind === "say" && e.taught) flag("met", e.taught); // (prototype adv_boss_ideas: this guardian's hint has been said; next time it is shorter)
      if (e.kind === "foe-down" && e.guardian && run && (GUARDIANS[e.what] || {}).boss === "word_collector") { winHalo(teamHere(seeds)); saveGame(); } // (at his last blow, before anything else plays: closing the app loses nothing; halo.js)
      if (e.kind === "foe-down" && e.guardian) backWon((GUARDIANS[e.what] || {}).boss); // (before the win is written down)
      if (e.kind === "foe-down" && e.guardian) flag("guardian", (GUARDIANS[e.what] || {}).boss);
      if (e.kind === "place-fight") flag("place", e.boss); // (prototype adv_boss_places: his entrance has been seen)
      if (e.kind === "ending" && e.part === "falls") { keepWin(); if (run) homeSoon(run, a.run.words, net); } // (prototype last_ending: closing the app during it loses nothing)
      if (e.kind === "place-won" || e.kind === "place-road") keepWin();
    }
    if (hud) hud.events(events);
    if (hints) hints.hear(events); // (prototype boss_hints: after the lines of the run itself)
    return events;
  };
  const net = {
    raid: true, adventure: true, practice: true, guest: false,
    connect: async () => ({ players: [] }),
    get battle() { return a; },
    start({ ask = null } = {}) {
      if (fork) a = fork.make({ team, cards, v2, ask, seed, level });
      else a = newArea({ area, team, cards, v2, ask, seed, level, run: run ? JSON.parse(JSON.stringify(run)) : null, sealed, roads, // (a copy: the saved run changes only at a Waystone)
        breakProps: feature("breakable_props"), target: feature("adventure_target"), finds: feature("adv_finds"), focus: feature("pve_focus"), cardMode: feature("adv_cards"),
        jump: feature("adv_jump"), roles: feature("adv_foe_roles"), high: feature("adv_high_ground"), floors: feature("adv_floors"), walkStairs: feature("walk_stairs"), hillStairs: feature("hill_stairs"), iceStairs: feature("ice_stairs"), lavaStairs: feature("lava_stairs"), geodeHall: feature("geode_hall"), lampHall: feature("lamp_hall"), testigoHall: feature("testigo_hall"), staticHall: feature("static_hall"), mumblerHall: feature("mumbler_hall"), nasnasHall: feature("nasnas_hall"), silatHall: feature("silat_hall"), wagon: feature("road_fork"), tideWalk: feature("tide_walk"), walkIn: feature("walk_in_ways"), sign: feature("way_arrow"), grand: feature("grand_ways"), lost: feature("hidden_foes"), isle: feature("adv_leviathan_island"),
        moments: feature("adv_starts"), // (a first area's moment or two: advmoments.js)
        big: feature("adv_big_areas"), secrets2: feature("adv_secrets_new"), secretButtons: feature("secret_buttons"), shops: feature("adv_shops"),
        finish: feature("adv_finishers"), combos: feature("adv_combos"), moveUps: feature("adv_move_ups"), cardMoments: feature("adv_card_moments"),
        foesNew: feature("adv_foes_new"), bossesNew: feature("adv_bosses_new"), minibosses: feature("adv_minibosses"), keys: feature("adv_minibosses"), crew: feature("adv_crew"), looks: feature("adv_looks"), levelArt: feature("adv_level_art"), bossIdeas: feature("adv_boss_ideas"), showings: feature("boss_hints") && wantsShowing((GUARDIANS[AB.guardianKey(area, feature("adv_bosses_new"))] || {}).boss, getGame()), fairWarn: feature("adv_fair_warnings"), echoes: feature("adv_echo_bat"), places: feature("adv_boss_places"), drawn: feature("adv_boss_art"), met: L.GUARDIAN_IDS.filter((g) => L.flagsOf(getGame()).has(`met-${g}`)),
        routesLater: true, keep: feature("adv_progress") }); setTimeout(() => AB.readyRoutes(a, (f) => setTimeout(f, 12)), 60); // (a chest left early keeps its answered cards for this visit: the owner, 2026-12-23)
      a.forms = feature("collector_forms"); // (the Word Collector's body changes with every act: advboss-collector.js)
      a.ends = feature("last_ending"); if (a.ends && area === "archive") furnish(a); // (the run's words are kept, and its last boss's fall is an ending: advending.js)
      a.roomArt = feature("adv_collector_room"); // (the ink counts where its drawn pools are: collectorart.js)
      a.miniArt = feature("adv_mini_art"); // (the Alicanto stands beside its gold to eat, its beak on it: advminiboss.js)
      a.stillPicture = lessMotion(); // (prototype ice_stairs: with less movement they are simply there)
      if (a.place) a.place.seen = L.flagsOf(getGame()).has(`place-${a.place.boss}`), a.place.art = feature("adv_boss_art"), a.place.grabs = a.place.art && a.place.row.enter === "lamp" && !lessMotion(); // (prototype adv_boss_places: seen before, his entrance can be skipped)
      flag("enter", area);
      if (keep) a.heard = keep.heard;
      const inst = a.inst;
      if (feature("boss_hints")) hints = runHints(a, { boss: (GUARDIANS[AB.guardianKey(area, a.bossesNew)] || {}).boss, game: getGame, save: saveGame }); // (a.bossIdeas: the same boss, fought with its one idea)
      setTimeout(() => { hud = makeHud(a, () => pictures, () => (net.window ? net.window() : null)); if (hints && hud) hints.bind(hud.speak); }, 0); // (once the screen is in the page)
      return {
        raid: true, adventure: true, mode: "adventure", get hints() { return inst.hints; }, get aiming() { return inst.aiming; }, get quiz() { return inst.quiz; },
        get over() { return a.over; }, get won() { return a.won; }, get mine() { return inst.mine; }, get theirs() { return inst.theirs; },
        get sight() { return inst.sight; }, get quizS() { return inst.quizS; }, get width() { return a.width; }, get height() { return a.height; },
        get map() { return a.map; }, get v2() { return inst.v2; }, get answers() { return inst.answers; }, get focus() { return inst.focus; },
      };
    },
    engine: {
      step: (bb, dt) => kept(onEvents(AB.step(a, dt))),
      answer: (bb, choice) => onEvents(AB.answer(a, choice)),
      input: (bb, cmd) => { if (a.quietUntil && cmd && cmd.attack) AB.endQuiet(a); AB.input(a, cmd); },
      fire: () => { AB.input(a, { fire: true }); return []; },
    },
    watch: (secs, held) => { if (a) WA.watch(a, secs, held); }, // (prototype way_arrow: its clock is a real one)
    view: () => { const v = AB.view(a); if (a.quietUntil - a.inst.time > AB.POP_S && a.popUntil === a.quietUntil) v.adv.shield = true; if (hints) hints.view(v); if (hud) hud.paint(v); return v; },
    // (prototype adv_light: the look this area wears decides its light and weather, advlight.js; off, the screen's own rule)
    look: () => look,
    sky: () => (look && a ? LT.lookSky(a.map, look, { inside: !!(a.map.canyon && a.floors && a.floors.at > 0) }) : null),
    // (in the dark: a soft light on every foe near the creature but the one the screen lights already, and a small
    // violet one on loose letters, so neither is lost at night or in a cave; `share`: how dark it is, 0..1)
    lights: (v, share) => {
      const adv = v && v.adv, me = v && v.me, out = [];
      if (!adv || !me) return out;
      if (a.ways) out.push(...nightLight(a, share)); // (prototype muffle_ways: Siraj's lantern)
      const close = (p) => Math.abs(p.x - me.x) < 440 && Math.abs(p.y - me.y) < 440;
      // (a dark guardian on dark ground, the Nasnas's halves and the Marid: a pale light on its body too, not only at its feet)
      for (const f of adv.foes || []) if (!f.hidden && !f.leaving && close(f) && f.show && (f.show.halves || f.show.storm)) out.push([Math.round(f.x), Math.round(f.y) - 46, 50, 0.6 * share, undefined, [225, 232, 255]]);
      // (the Marid's rods, prototype adv_boss_ideas: their sparks light the dark round them, so they shine at night and still stand behind whoever is in front)
      for (const f of adv.foes || []) if (!f.leaving && f.show && f.show.storm) for (const r of f.show.rods || []) if (r.state === "up" && close(r)) out.push(r.called ? [r.x, r.y - 56, 62, 0.5 + 0.25 * share, undefined, [255, 246, 214]] : [r.x, r.y - 36, 40, 0.35 + 0.3 * share, undefined, [255, 252, 224]]);
      out.push(...hintLights(adv.hint, performance.now(), share)); // (prototype boss_hints: the light on the thing to use)
      if (!look) return out;
      for (const f of adv.foes || []) if (!f.hidden && !f.leaving && f.id !== adv.engaged && close(f)) out.push([Math.round(f.x), Math.round(f.y) - 10, 28, 0.42 * share, undefined, [255, 240, 220]]);
      for (const d of adv.drops || []) if (!d.gone && close(d)) out.push([Math.round(d.x), Math.round(d.y) - 4, 16, 0.38 * share, undefined, [226, 200, 255]]);
      return out;
    },
    result: () => AB.result(a),
    players: () => [],
    attach: ({ shut: go = () => {} } = {}) => {
      shut = go;
      if (!keep || !keep.asking) return;
      const wrap = document.querySelector(".live-wrap"), hold = wrap && wrap.lbHold ? wrap.lbHold() : null; // (saved by a later app, and not to be put back here: the player says what then)
      RU.laterBox(keep.asking.format).then((again) => { if (hold) hold(); keep.settle(again); if (!again) shut(); });
    },
    /** (prototype adv_resume) What the X and the pause box offer here, or null: today's "Leave the battle". */
    leaving: keep ? {
      ask: RU.leaveBox,
      save: () => { if (!a.over && keep.stop()) toast(t(RU.SAVED_TOAST)); },
      end: () => {
        AB.quit(a);
        record();
        doorsLeft = null; sealedLeft = null; wentBy = null;
        if (run.stage !== "over") { run.stage = "over"; run.won = false; endRun(run); } // (its guardian was down, the doors not yet taken: ended all the same)
      },
    } : null,
    /** A chest's, the Waystone's or a door's cards are open, or its three to choose from: they have a shield of their own (safewindow.js). */
    sealed: () => !!(a && (a.seal || a.picking)),
    /** (prototype adv_resume) An area put back stands still until its picture is in: its quiet seconds are for looking round. */
    waits: () => !!(keep && keep.back),
    /** (prototype adv_resume) The words made well known in this area so far: their XP comes at its end, whoever left between. */
    wellKnown: (n) => { if (!keep || !a) return 0; if (n) a.wellKnown = n; return a.wellKnown || 0; },
    quit: async () => { AB.quit(a); record(); if (hud) hud.stop(); },
    /** The end card: the run's summary under the battle's own lines, and the Item book kept. */
    finish: async (won, lines) => {
      record();
      if (hud) hud.stop();
      if (lines && won && run && run.won && run.area === "archive" && feature("run_end")) cleared(a, lines, run, seeds);
      else if (lines) summary(a, lines, won ? "" : (hints && hints.lost()) || worstSaid(hurtBy));
    },
    /** (prototype boss_hints) What the pause box says more here. */
    pauseMore: (body) => { if (hints) hints.pause(body); },
    crewHere: () => crewLines(a.crew), // (prototype pause_page: a line for each Muffle with you)
    hintsHere: () => (hints ? hints.forPause() : null), // (prototype pause_page)
    stop: () => { if (keep) keep.stop(); if (hud) hud.stop(); }, // (saved before the cards close with the screen)
    /** Walked through a door in the world (or the sealed door, its cards answered): no end card, on to the words for
     * the next area at once (the owner's correction to decision 18). The area is recorded here. */
    through: (pay) => { record(); if (homeReady && homeReady.net === net && a && a.endingSeen && run && run.stage === "over" && run.won) { homeReady.go = true; homeReady.pay = pay; homeReady.told = (lines) => (feature("run_end") ? cleared(a, lines, run, seeds) : summary(a, lines, "")); return true; } return fork ? !!a.forkTaken : !!(run && (run.stage === "area" ? wentBy : run.stage === "doors" && wentBy === "wagon")); },
    /** The end card's first button: on to the doors while the run goes on, else a new run. */
    againLabel: () => (run && run.stage === "doors" ? t("On to the fork") : run && run.stage === "area" ? (wentBy === "road" ? t("Through the door") : t("Through the sealed door")) : t("New run")),
    drawer: (opts) => (pictures = advDrawer({ ...opts, foes: a ? AB.foeKinds(a) : null, spot: feature("adv_progress") })),
  };
  /** (prototype adv_boss_places) The boss is beaten and the road out still to walk: the run is saved as won from here, a copy
   * at its doors, so closing the app on the road loses nothing. What `record` saves at the area's end takes its place. */
  function keepWin() {
    if (!run || recorded || !a || a.over) return;
    if (keep) { keep.save(); return; } // (prototype adv_resume saves the road itself; a second save beside it would look like the run going on elsewhere, and close the screen)
    const copy = JSON.parse(JSON.stringify(run));
    A.areaDone(copy, { ...AB.result(a), won: true, areas: 1 });
    if (A.runOver(copy)) return;
    const game = getGame();
    game.advRun = A.cleanRun(copy);
    saveGame();
  }
  function record() {
    if (recorded || !a) return;
    recorded = true;
    if (keep && keep.stale()) { keep.leaveIt(); return; } // (it went on, or ended, on another device: that one counts)
    if (keep) { keep.drop(); RU.forgetHere(); }
    const game = getGame();
    const r = AB.result(a);
    if (!run) { bookRun(game, { items: r.items, relics: r.relic ? [r.relic] : [], won: r.won, areas: r.areas }); saveGame(); return; }
    A.areaDone(run, r);
    if (r.sealedShown) run.sealedShown = true; // (the sealed door stood here: once a run, taken or not)
    wentBy = null;
    if (r.wagon && run.stage === "doors") wentBy = "wagon"; // (prototype road_fork: on the wagon; the road is chosen next)
    if (r.road && run.stage === "doors") { A.enterArea(run, r.road.area); wentBy = "road"; } // (walked into a road on: that area is next)
    if (r.sealed && run.stage === "doors") { A.enterArea(run, r.sealed, { sealed: true }); wentBy = "sealed"; } // (through it: that place is next)
    sealedLeft = r.sealedLeft && run.stage === "doors" ? { area: r.sealedLeft.area, cards: r.sealedLeft.cards, word: null } : null;
    doorsLeft = r.roadsLeft && run.stage === "doors" ? r.roadsLeft : null;
    if (keep) run.at = RU.after(game); // (later than its own saves in the area, whatever the clocks say)
    if (A.runOver(run)) endRun(run);
    else { game.advRun = A.cleanRun(run); saveGame(); } // (saved at the Waystone)
  }
  if (feature("adv_floors") && FLOORS.FLOOR_AREAS[area]) lightFloors(net, { area, sky: LT.lookSky, look: look || LT.lookOf(area, seed, (run && run.loop) || 0, { mixed: feature("adv_looks") }) }); // (the levels with a second floor have a light of their own)
  if (feature("adv_boss_places")) PUI.lightPlace(net, { area, sky: LT.lookSky, look: look || LT.lookOf(area, seed, (run && run.loop) || 0, { mixed: feature("adv_looks") }) });
  return net;
}

/** What the end card says of the Collector's skins after he is beaten (endRun), once. */
let skinNews = null;
/** (prototype cards_backs) The card back a boss just gave, said with the skins. The Word Collector's counts at the run's end
 * (`final`), as his wins do. */
let backNews = null;
function backWon(boss, final = false) {
  if (!backsOn() || !boss || (boss === "word_collector") !== final) return;
  backNews = newBack(getGame(), boss) || backNews;
}
/** The line about the skins just won, or "" (and it is said only once). */
function skinLine() {
  const n = skinNews, back = backNews ? t("A new back for your battle cards: {0}. Put it on in Dress up.", t(backNews.name)) : "";
  skinNews = backNews = null;
  if (!n) return back;
  if (back) return [skinsLine(n), back].filter(Boolean).join(" ");
  return skinsLine(n);
}
function skinsLine(n) {
  return n.choose ? t("You beat the Word Collector: choose a skin for your creatures in their colourings.")
    : n.given.length ? t("A new skin for your creatures: {0}. Put it on in their colourings.", n.given.map((id) => t(VARIANTS[id].name)).join(", ")) : "";
}

/** The end card's three facts, each for one or for more: [real cards answered, foes beaten, loose letters left]. */
export function endFacts(cards, foes, letters) {
  const n = [cards, foes, letters], many = t("{0} flashcards answered · {1} foes beaten · {2} loose letters left", ...n).split("·").map((x) => x.trim());
  const one = [t("1 flashcard answered"), t("1 foe beaten"), t("1 loose letter left")];
  return many.length === 3 ? many.map((x, i) => (n[i] === 1 ? one[i] : x)) : many;
}

/** After a defeat away from the bosses: what took the most health, by name. */
function worstSaid(by) {
  const k = worstOf(by);
  return !k ? "" : k === "ground" ? t("Lava, traps and other dangers of the area hurt you most.") : (FOES[k] || GUARDIANS[k] || {}).name ? t("What hurt most: {0}.", t((FOES[k] || GUARDIANS[k]).name)) : "";
}
/** The creatures of a team by their seeds, in its order. */
const teamHere = (seeds) => (seeds || []).map((s) => getGame().roster.find((c) => c.seed === s)).filter(Boolean);
/** The Word Collector beaten: the clear screen in place of the end card's lines (clearscreen.js). The one that was out at the end stands
 * in the middle. The pay is filled in by the battle's screen (livebattle-ui.js), which knows it. */
function cleared(a, lines, run, seeds) {
  const r = AB.result(a), team = teamHere(seeds), me = a.inst.me || 0, card = lines.closest(".lb-end-card");
  if (!card || !team.length) return summary(a, lines);
  winHalo(team);
  const finds = Object.entries(r.items).map(([id, n]) => { const it = A.itemById(id), s = h(`<span role="img"></span>`); s.append(itemIcon(id, true)); s.title = t(it.name); s.setAttribute("aria-label", `${t(it.name)}${n > 1 ? ` ×${n}` : ""}`); if (n > 1) { const b = document.createElement("b"); b.textContent = n; s.append(b); } return s; });
  clearScreen(card, { game: getGame(), team: [team[me], ...team.filter((_, i) => i !== me)].filter(Boolean), finds, news: [skinLine()], pay: card.pay || {}, changed: saveGame,
    facts: { stages: A.RUN_STAGES, minutes: r.minutes, foes: Object.values(r.beaten).reduce((s, n) => s + n, 0), cards: r.cards + (run.fights || 0) } });
}

/** The end card's Adventure lines: letters, items found, foes met, real cards answered. */
function summary(a, lines, lost = "") { // (`lost`, prototype boss_hints: what beat you, and what to try)
  const r = AB.result(a);
  const p = document.createElement("div");
  p.textContent = r.won ? t("{0} is clear.", t(a.name)) : t("The run ends here.");
  p.className = "st-over";
  lines.prepend(p);
  if (lost) { const q = document.createElement("div"); q.className = "bh-lost"; q.dir = "auto"; q.textContent = lost; p.after(q); }
  const news = skinLine();
  if (news) {
    const s = document.createElement("div");
    s.className = "adv-end-skin";
    s.textContent = news;
    p.after(s);
  }
  const facts = document.createElement("div");
  const beaten = Object.values(r.beaten).reduce((s, n) => s + n, 0), told = endFacts(r.cards, beaten, r.letters);
  facts.textContent = told.join(" · ");
  lines.append(facts);
  // (prototype battle_stone, the owner: the loose letters as their sign and a number, as in the line under the fight)
  if (lines.closest(".stone")) {
    const words = r.letters === 1 ? t("1 loose letter") : t("{0} loose letters", r.letters), pair = h(`<span class="adv-pair adv-lettersp" role="img"><span class="adv-i adv-lettersi" aria-hidden="true"></span><b class="adv-letters"></b></span>`);
    pair.lastChild.textContent = String(r.letters);
    pair.title = words;
    pair.setAttribute("aria-label", words);
    facts.className = "st-facts";
    facts.replaceChildren(...told.slice(0, -1).map((x) => Object.assign(document.createElement("span"), { textContent: x })), pair);
  }
  if (a.cardMode) { // (prototype adv_cards)
    const f = document.createElement("div");
    f.textContent = cardsInFights(r.fightCards || 0);
    lines.append(f);
  }
  const ids = Object.keys(r.items);
  if (ids.length) {
    const list = h(`<div class="adv-end-list"></div>`);
    const slots = !!lines.closest(".stone"); // (prototype battle_stone: each in its own small case, its name under a mouse and for a screen reader)
    for (const id of ids) {
      const s = document.createElement("span"), it = A.itemById(id), n = r.items[id];
      if (slots) { s.append(itemIcon(id, true)); s.title = t(it.name); s.setAttribute("role", "img"); s.setAttribute("aria-label", `${t(it.name)}${n > 1 ? ` ×${n}` : ""}`); s.classList.toggle("rare", ["legendary", "guardian", "echo"].includes(it.tier)); if (n > 1) { const b = document.createElement("b"); b.textContent = n; s.append(b); } }
      else s.append(itemIcon(id), `${t(it.name)}${n > 1 ? ` ×${n}` : ""}`);
      list.append(s);
    }
    const head = document.createElement("div");
    head.className = "st-found";
    head.textContent = slots ? t("Found") : t("Items this run (they stay in the run; the Item book remembers them):");
    lines.append(head, list);
  }
}

/** The line over the arena and the use button; the cards docked when it's pressed. */
/** `fn` runs as a finger or the mouse presses `el` (pointerdown), and that press goes no further (never to the arena
 *  under it, which would walk the creature); a click with no press before it (Enter, Space, a screen reader) still runs it. */
export function pressNow(el, fn) {
  let pressedAt = -1e9;
  el.addEventListener("pointerdown", (e) => {
    if (e.button > 0 || el.hidden || el.disabled) return;
    e.preventDefault(); // (no focus ring jump, no text picked)
    e.stopPropagation();
    pressedAt = performance.now();
    fn();
  });
  el.addEventListener("click", () => { if (performance.now() - pressedAt > 700) fn(); });
}

function makeHud(a, pictures = () => null, windowNow = () => null) { // (`windowNow`: what the window shows now, in the arena's px)
  let hearing = null, saidLater = null; // (the event a line belongs to; a line held back while a boss's entrance plays: PUI.hush)
  const wrap = document.querySelector(".live-wrap");
  const arena = wrap && wrap.querySelector(".lb-arena");
  if (!arena) return null;
  addStyle();
  arena.classList.add("adv-on");
  const CARDS = !!a.cardMode; // (prototype adv_cards: a move opens a card; the split view; the line under the arena)
  wrap.classList.toggle("adv-cards", CARDS);
  // While a fight's card is open the battle's own keys (window) don't hear the keyboard: the card's keys and typing
  // reach the card first, then stop here (the hint key would look for a question that isn't there; WASD would be eaten).
  const keepKeys = (e) => {
    if (!wrap.classList.contains("adv-fight")) return;
    if (e.key === "Escape" && !e.defaultPrevented && !cancel.hidden) { if (!e.repeat && !boxOver && !document.querySelector(".modal-back, .game-sheet-wrap, .tour")) cancel.click(); } // (a box over the card has its own Escape; and one press, held down or not, closes one thing)
    else if (e.key === "Escape" && !e.defaultPrevented && !leave.hidden) leave.click();
    e.stopPropagation();
  };
  if (CARDS) document.addEventListener("keydown", keepKeys);
  // (a menu is gone again before keepKeys and awayKey hear the key that closed it: seen here, before anything acts on it)
  let boxOver = false;
  const seeBox = (e) => { boxOver = e.key === "Escape" && !!topBox(); };
  if (feature("cancel_card")) window.addEventListener("keydown", seeBox, true);
  const line = h(`<div class="adv-hud" dir="auto" aria-live="polite"><span class="adv-pair"><span class="adv-i adv-fogi" aria-hidden="true"></span><span class="adv-fog"></span></span> · <span class="adv-pair adv-lettersp" role="img"><span class="adv-i adv-lettersi" aria-hidden="true"></span><span class="adv-letters" aria-hidden="true"></span></span><span class="adv-way" hidden></span><span class="adv-items"></span></div>`);
  const btn = h(`<button type="button" class="adv-act" hidden></button>`);
  const say = h(`<div class="adv-say" dir="auto" hidden></div>`);
  const SLOT = CARDS && wrap.classList.contains("stone"); // (the window is the game's: the use button lies on the stone under Jump, the relic is a small square; the owner, 2026-12-29: "it just looks super busy")
  const relic = h(`<button type="button" class="adv-relic" hidden><span class="adv-relic-ico"></span><span class="adv-relic-txt"></span><small class="adv-relic-s" aria-hidden="true"></small></button>`); // (the run's relic: use it, then it waits)
  // (both act as the finger touches them, not as it lifts: in a busy fight a button can move or blink between the two,
  // and the tap was lost or walked the creature off, the owner, v0.94.0; a key or a click without a touch still works)
  pressNow(relic, () => { if (!a.over && !dock && !relic.classList.contains("wait")) events(AB.useRelic(a)); });
  if (SLOT) { // (held: its name and what it does)
    let held = 0;
    const off = () => clearTimeout(held);
    relic.addEventListener("pointerdown", () => { off(); held = setTimeout(() => { if (!stopped && relic.title) speak(relic.title, 3000); }, 450); }, true);
    for (const ev of ["pointerup", "pointercancel", "pointerleave"]) relic.addEventListener(ev, off);
  }
  // (prototype adv_jump: the jump. Its button acts as the finger touches it, as the others; Space on a keyboard; the
  // right trigger on a controller, read as the picture is painted. The engine says when a jump may begin.)
  const JUMPS = !!a.jumpOn;
  let fitKey = ""; // (the use button's words and the room it had when they were last fitted beside the jump button)
  const jumpBtn = h(`<button type="button" class="adv-jump" hidden><svg data-ic="jump" viewBox="0 0 24 24" width="26" height="26" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 19C5.5 9 9 5.5 12 5.5S18.5 9 20 19"/><path d="M15.8 15.6 20 19l1.6-5"/></svg><span class="adv-jump-n"></span></button>`);
  jumpBtn.setAttribute("aria-label", t("Jump"));
  // (prototype slim_moves: one bar over the four moves instead, with its word; the same button, so the same jump. The moves
  // and the bar step aside together while cards are up, so the bar itself never hides)
  const BAR = JUMPS && (feature("slim_moves") || feature("battle_same"));
  if (BAR) {
    const word = document.createElement("span");
    word.textContent = t("Jump");
    jumpBtn.querySelector("svg").after(word);
    if (wrap.classList.contains("stone")) { const key = h(`<span class="st-key" aria-hidden="true"><b class="pl-key"></b></span>`); key.firstChild.textContent = t("Space"); jumpBtn.append(key); } // (on a keyboard only: css/stone.css)
    jumpBtn.classList.add("bar");
    jumpBtn.hidden = false;
    wrap.querySelector(".lb-moves").before(jumpBtn);
  }
  const doJump = (bySpace = false) => {
    if (!JUMPS || stopped || dock || a.over) return;
    if (wrap.lbJumped && !jumpBtn.classList.contains("wait")) wrap.lbJumped(bySpace); // (the key hint has said it: walkhint.js)
    AB.input(a, { jump: true, jumpHold: true });
  };
  // (kept down, it drifts with the Thistledown cloak: the engine is told when the finger, the key or the trigger lets go)
  const letGo = () => { if (JUMPS && !stopped) AB.input(a, { jumpHold: false }); };
  pressNow(jumpBtn, doJump);
  for (const ev of ["pointerup", "pointercancel", "pointerleave"]) jumpBtn.addEventListener(ev, letGo);
  const jumpKeyUp = (e) => { if (e.code === "Space") letGo(); };
  if (JUMPS) { window.addEventListener("keyup", jumpKeyUp); window.addEventListener("blur", letGo); }
  const dialogUp = () => !!document.querySelector(".modal-back, .game-sheet-wrap, .tour");
  const offSpace = JUMPS ? jumpKeys({ win: window, wrap, jump: () => doJump(true), active: () => document.activeElement, // (Space: jumpkey.js)
    off: () => !!(stopped || dock || opening || a.over || dialogUp()), busy: () => !!a.inst.aiming }) : () => {};
  let padDown = false;
  const padJump = () => {
    let down = false;
    try { for (const p of pads()) if (p && p.buttons[7] && p.buttons[7].pressed) down = true; } catch { /* no controllers here */ }
    if (down && !padDown) doJump();
    if (!down && padDown) letGo();
    padDown = down;
  };
  arena.append(...(CARDS ? [] : [line]), ...(SLOT ? [] : [btn]), say, relic, ...(JUMPS && !BAR ? [jumpBtn] : []));
  // (prototype adv_progress; the owner, 2026-12-23: "Step away") while a chest's cards, the Waystone's or a sealed
  // door's are up and not all answered: the cards close, the ones answered are kept as that prototype keeps them, the
  // shield is down at once and the foes act again (advbattle.js stepAway). Not in a fight's card. Escape on a keyboard,
  // the B button on a controller.
  // (prototype adv_card_moments) under a held attack's card: the way out of it, always there; the attack still goes off (advcardmoments.js).
  // (prototype cancel_card: with Cancel beside it, it says what the difference is: this one still attacks)
  const CANCEL = feature("cancel_card");
  const leave = h(`<button type="button" class="adv-away adv-leave" hidden></button>`);
  // (prototype card_magic: both lie on the stone, in the row between the picture and the card: the window is the game's)
  const ROW = SLOT && feature("card_words") && feature("card_magic");
  leave.textContent = CANCEL ? t("Attack anyway") : t("Skip the card");
  if (ROW) { leave.replaceChildren(h(`<span></span>`), h(`<small></small>`)); leave.firstChild.textContent = t("Skip flashcard"); leave.lastChild.textContent = t("normal hit"); }
  if (CANCEL) leave.classList.add("still");
  leave.onclick = () => { if (cardsBusy()) return; const d = dock; leave.hidden = true; a.cancelCards = false; if (d) d.close(); a.cancelCards = CANCEL; };
  if (a.chosen) (ROW ? wrap : arena).append(leave);
  // (prototype cancel_card; the owner, 2026-12-25: "leave the card viewer and go back to moving around") while an attack's
  // card is up and not marked: the card closes, the attack doesn't go off and isn't used up, and the fight goes on from
  // where it stood. The dock closing is what cancels (its `ended`, fightCard), so B on a controller does the same.
  const cancel = h(`<button type="button" class="adv-away card-cancel" hidden></button>`);
  cancel.textContent = t("Cancel");
  a.cancelCards = CANCEL;
  const canCancel = () => !!(CANCEL && dock && !sealDock && a.inst.quiz && a.inst.quiz.card && !a.over && !stopped && !cardsBusy());
  pressNow(cancel, () => { if (!canCancel()) return; cancel.hidden = true; sfx("tick"); dock.cancel(); });
  if (CANCEL) (ROW ? wrap : arena).append(cancel);
  const away = h(`<button type="button" class="adv-away" hidden></button>`);
  away.textContent = t("Step away");
  let sealDock = false, padAwayDown = false;
  const canAway = () => !!(feature("adv_progress") && dock && sealDock && a.seal && a.seal.need > (CANCEL ? 0 : 1) && a.seal.got < a.seal.need && !a.over && !stopped); // (cancel_card: a thing of one card can be left too)
  const doAway = () => {
    if (!canAway()) return;
    const d = dock;
    events(AB.stepAway(a)); // (first: the cards' own ending then finds nothing left to close)
    if (d && dock === d) d.close();
    away.hidden = true;
  };
  pressNow(away, doAway);
  const awayKey = (e) => { // (on the document, added as the cards come up: after the cards' own keys, which take Escape while their settings or a typing box are open)
    if (e.key !== "Escape" || e.defaultPrevented || e.repeat || !canAway() || boxOver || document.querySelector(".modal-back, .game-sheet-wrap, .tour")) return;
    if (e.target && e.target.closest && e.target.closest("input, textarea, select, [contenteditable]")) return;
    e.preventDefault(); e.stopPropagation(); // (not the battle's own Escape as well, which pauses)
    doAway();
  };
  const padAway = () => {
    let down = false;
    try { for (const p of pads()) if (p && p.buttons[1] && p.buttons[1].pressed) down = true; } catch { /* no controllers here */ }
    if (down && !padAwayDown) doAway();
    padAwayDown = down;
  };
  if (feature("adv_progress")) arena.append(away);
  const hints = arena.querySelector(".lb-hints"); // (the hint cards' chip rides in the line, at its start: see STYLE)
  if (hints) line.prepend(hints);
  // (prototype adv_bag: a tap on the line, not on the hint chip, opens every item carried; the battle holds still)
  let bag = null, carried = { items: {}, relic: null };
  // (and a satchel at the bar's start, a button to see; the owner, 2026-12-29: "It's not clear that you can click the bottom bar
  // to see your items". Open since the last find until the bag has been looked at.)
  const sack = h(`<button type="button" class="adv-sack"><img class="adv-sack-shut" alt="" src="${ART}adventure/ui/satchel.png"><img class="adv-sack-open" alt="" src="${ART}adventure/ui/satchel_open.png"><small hidden></small></button>`);
  sack.setAttribute("aria-label", t("Your items"));
  const found = () => { sack.classList.remove("new"); void sack.offsetWidth; sack.classList.add("new"); };
  if (feature("adv_bag")) {
    line.classList.add("tappable");
    line.setAttribute("role", "button");
    line.tabIndex = 0;
    line.setAttribute("aria-expanded", "false");
    line.setAttribute("aria-label", t("Show your items"));
    const groundWords = () => { const g = wrap.querySelector(".lb-ground"); return g && !g.classList.contains("none") ? g.dataset.full || "" : ""; };
    const openIt = () => {
      if (stopped || dock || a.over) return;
      if (bag) { bag.close(); return; }
      line.setAttribute("aria-expanded", "true");
      sack.classList.remove("new");
      const inFrame = feature("run_pages") && wrap.classList.contains("st-in"); // (Chris, 2026-12-29: "it should stay in our game screen")
      const m = (inFrame ? openBagPage : openBag)({ wrap, items: carried.items, relic: carried.relic, ground: groundWords(), hold: wrap.lbHold,
        onClose: () => { bag = null; line.setAttribute("aria-expanded", "false"); } });
      bag = m;
    };
    sack.addEventListener("click", openIt);
    line.addEventListener("click", (e) => { if (!e.target.closest(".lb-hints")) openIt(); });
    line.addEventListener("keydown", (e) => { if ((e.key === "Enter" || e.key === " ") && !e.target.closest(".lb-hints")) { e.preventDefault(); openIt(); } });
  }
  const foot = h(`<div class="adv-foot"></div>`); // (the cards' line, under the arena while they're open)
  arena.closest(".lb").append(foot);
  if (CARDS) { // (under the arena, so nothing covers the fight; the line's gaps stand between its parts, not dots)
    for (const n of [...line.childNodes]) if (n.nodeType === 3) n.remove();
    foot.append(line);
    if (feature("adv_bag")) { foot.classList.add("with-sack"); foot.prepend(sack); }
    if (SLOT) wrap.append(btn);
  }
  const canvas = arena.querySelector("canvas");
  // What the player can see, in the arena's own px, for a boss that must be found out by looking (prototype
  // adv_boss_ideas, advsight.js): the window, less what lies over it: two lines of the message box, the map in the
  // corner, the buttons at the foot. Asked for only at that moment.
  a.seeing = () => seeingOf(windowNow(), canvas, [...(SLOT ? [] : [btn]), relic, jumpBtn, arena.querySelector(".lb-mini")]);
  // Prototype adv_progress (the owner, 2026-12-23): while real cards are open for a thing, a pop-up over the arena says
  // what they are going to and how many more it takes, a pip filling with each answer (advprogress.js, advprogress-ui.js).
  // (prototype calm_finds: on the rail under the picture instead, over nothing: railtask.js)
  const RAIL = feature("calm_finds") && wrap.classList.contains("stone");
  const prog = !feature("adv_progress") ? null : RAIL ? railTask({ wrap }) : progressPop({ arena, canvas, wrap });
  // A new boss's lines never lie over the map in the corner (prototypes adv_bosses_new, adv_boss_ideas, adv_minibosses): on
  // a screen too narrow for both, they stand beside it, at the top.
  const NEW_BOSSES = !!(a.bossesNew || a.bossIdeas || a.minibosses);
  /** A drawn boss's head (prototype adv_boss_art) is never under a line of words: where one would cover it, the line goes to
   * the picture's foot, over the buttons, and stays there till it is gone. */
  const PAPYRUS = feature("papyrus_cards");
  const BOSS_ART_ON = feature("adv_boss_art");
  function sayOffHead() {
    const w = !say.hidden && canvas && windowNow(), b = w && [...a.foes, ...a.things].find((o) => !o.hidden && (!o.leave || o.show) && (o.kind === "sleeping_boss" || (o.show && (o.show.rig === "witness" || o.show.storm || o.show.hears || (BOSS_ART_ON && (o.show.halves || o.show.junk || (o.show.page && o.show.page !== "lies")))))));
    if (!b || dock || say.classList.contains("near") || say.classList.contains("low") || say.classList.contains("has-card")) return; // (with cards up the foot is Cancel's)
    const k = canvas.offsetWidth / w.w, x = canvas.offsetLeft + (b.x + (b.show && b.show.storm ? (b.face > 0 ? -30 : 30) : 0) - w.x) * k, y = canvas.offsetTop + (b.y - w.y) * k, mid = say.offsetLeft; // (its left is its middle: it is moved back by half)
    if (y - 126 * k < say.offsetTop + say.offsetHeight + 4 && y - 40 * k > say.offsetTop && Math.abs(x - mid) < say.offsetWidth / 2 + 44 * k) say.classList.add("low");
  }
  function sayBesideMap() {
    const map = arena.querySelector(".lb-mini:not([hidden])"), st = say.style;
    st.left = st.maxWidth = "";
    if (!map || say.hidden || say.classList.contains("near") || say.classList.contains("low") || say.classList.contains("has-card") || Math.abs(map.offsetLeft + map.offsetWidth / 2 - arena.clientWidth / 2) > (map.offsetWidth + say.offsetWidth) / 2 + 8) return;
    const right = map.offsetLeft > arena.clientWidth / 2, x0 = right ? 8 : map.offsetLeft + map.offsetWidth + 8, x1 = right ? map.offsetLeft - 8 : arena.clientWidth - 8; // (the map is on the left in a language written from the right)
    st.left = `${Math.round((x0 + x1) / 2)}px`; st.maxWidth = `${x1 - x0}px`;
    if (!st.top) st.top = `${map.offsetTop}px`;
  }
  /** The pop-up follows the task (advprogress.js taskOf) and keeps clear of the creature, the thing and the foe fought. */
  function progress(v) {
    if (!prog) return;
    const task = P.taskOf(a);
    prog.show(task && task.need === 1 && !task.group && feature("card_words") ? null : task); // (one flashcard: its head line says what it is for, and there is nothing to count)
    if (RAIL) { // ("Step away" at the picture's foot, where Cancel stands under a fight's card)
      show(away, canAway());
      if (!away.hidden) { away.style.top = `${canvas.offsetTop + canvas.offsetHeight - away.offsetHeight - 6}px`; padAway(); }
      return;
    }
    if (!prog.side()) return; // (nothing open)
    const draw = pictures();
    const adv = v.adv, foe = adv.engaged != null ? (adv.foes || []).find((f) => f.id === adv.engaged) : null;
    const spot = (p, soft = false) => { const s = p && draw && canvas ? draw.at(p.x, p.y) : null; return s ? { y: s.y * canvas.offsetHeight, soft, k: s.k } : null; };
    const spots = [spot(v.me && !v.me.fainted ? v.me : null), spot(adv.seal), spot(foe, true)].filter(Boolean); // (the foe only decides when the other two leave both sides free)
    // (the run's own buttons lie at the picture's foot while no cards are docked: the use button, the relic's, the
    // jump's (prototype adv_jump). In the moment before the cards come up and the moment after they close, it lies
    // over them all, never on them; `hold`: that first moment doesn't choose its side, the picture with the cards up does.)
    const bottom = canvas ? canvas.offsetTop + canvas.offsetHeight : arena.clientHeight;
    const tops = dock ? [] : [...(SLOT ? [] : [btn]), relic, ...(BAR ? [] : [jumpBtn])].filter((b) => !b.hidden && b.offsetHeight > 0).map((b) => b.offsetTop); // (with the cards up, this very paint hides them)
    const foot = Math.max(CARDS ? 0 : line.offsetHeight + 6, tops.length ? bottom - Math.min(...tops) + 2 : 0);
    prog.place(spots, { foot, scale: spots.length ? spots[0].k * canvas.offsetWidth : 1, hold: tops.length > 0 && !!a.seal });
    // "Step away": beside the pop-up, on its far side from the picture's edge (under it along the top, over it along the foot)
    show(away, canAway());
    const box = away.hidden ? null : prog.box();
    if (box) away.style.top = `${Math.max(0, prog.side() === "top" ? box.bottom + 6 : box.top - away.offsetHeight - 6)}px`;
    if (!away.hidden) padAway();
  }
  /** (on the stone) What it does over what it asks, always whole: in narrower letters, then in smaller ones. */
  function fitSlot() {
    const key = btn.hidden ? "" : `${btn.textContent}|${wrap.clientWidth}`;
    if (key === fitKey) return;
    fitKey = key;
    btn.classList.remove("slim", "wrap");
    btn.style.fontSize = "";
    if (!key) return;
    const over = () => btn.scrollWidth > btn.clientWidth + 1 || [...btn.children].some((s) => s.scrollWidth > s.clientWidth + 1);
    if (over()) btn.classList.add("slim");
    for (let size = 14; over() && size > 10;) btn.style.fontSize = `${size -= 1}px`;
    if (over()) btn.classList.add("wrap");
  }
  /** (prototype adv_jump) The use button never runs under the jump button: it ends before it, and its words shrink
   * to fit, never cut off. Fitted again only when the words or the room change. */
  function fitUse() {
    const by = !jumpBtn.hidden && !BAR; // (the bar isn't in the arena: the use button has its whole width again)
    btn.classList.toggle("by-jump", by);
    const key = by && !btn.hidden ? `${btn.textContent}|${arena.clientWidth}` : "";
    if (key === fitKey) return;
    fitKey = key;
    btn.classList.remove("two");
    btn.style.fontSize = "";
    if (!key) return;
    shrinkLine(btn, 10);
    if (btn.scrollWidth > btn.clientWidth + 1) { btn.classList.add("two"); btn.style.fontSize = "11px"; } // (the longest languages: whole, on two lines)
  }
  /** Its words whole in the row. */
  const fitRow = (x) => { for (const [face, size] of [["", ""], ["", "13px"], ["", "12px"], ["var(--ui-font)", "13px"], ["var(--ui-font)", "12px"], ["var(--ui-font)", "11px"], ["var(--ui-font)", "10px"]]) { x.style.fontFamily = face; x.style.fontSize = size; if (x.scrollWidth <= x.clientWidth) return; } };
  /** (prototype adv_card_moments) The way out of a card the player chose, at the picture's foot. */
  function placeLeave() {
    const qz = a.chosen && dock ? a.inst.quiz : null; // (prototype adv_card_moments)
    show(leave, qz && qz.version && qz.finish == null);
    const ask = leaveAgain(`${leave.hidden}|${cancel.hidden}|${cancel.textContent}|${progSide()}|${canvas ? canvas.style.height + canvas.style.width : ""}|${!!dock}`) || (cancel.hidden && canCancel());
    if (ROW) {
      show(cancel, canCancel());
      const row = cancel.hidden ? "" : leave.hidden ? "one" : "two";
      if ((wrap.dataset.row || "") === row) return;
      if (row) wrap.dataset.row = row; else delete wrap.dataset.row;
      for (const x of [cancel, leave]) if (!x.hidden) fitRow(x);
      return;
    }
    if (!leave.hidden && ask) {
      leave.style.top = `${Math.max(0, (canvas ? canvas.offsetTop + canvas.offsetHeight : arena.clientHeight) - leave.offsetHeight - 6)}px`;
    }
    show(cancel, canCancel());
    if (!cancel.hidden && ask) { // (where "Step away" stands for a chest: at the picture's foot, or over the progress pop-up when that lies there)
      const box = prog && prog.side() && prog.side() !== "top" ? prog.box() : null;
      const foot = box ? box.top : canvas ? canvas.offsetTop + canvas.offsetHeight : arena.clientHeight;
      cancel.style.top = `${Math.max(0, foot - cancel.offsetHeight - 6)}px`;
    }
  }
  /** Shown or not, set only when it changes: set again every frame, even to the same, the page works out its styles anew each time. */
  const show = (e, on) => { if (e.hidden === !!on) e.hidden = !on; };
  /** The line and the button sit at the foot of the arena's picture (the arena box can be taller than the picture). */
  function place() {
    if (SLOT) fitSlot(); else if (JUMPS) fitUse(); // (before the buttons are placed: two lines make the use button taller)
    const bottom = canvas ? canvas.offsetTop + canvas.offsetHeight : arena.clientHeight;
    const top = Math.max(0, bottom - (CARDS ? 0 : line.offsetHeight) - 6);
    if (!CARDS) line.style.top = `${top}px`;
    if (!SLOT) relic.style.top = `${Math.max(0, top - relic.offsetHeight - 8)}px`;
    const over = relic.hidden ? top : top - relic.offsetHeight - 8; // (with the relic up, the button goes over it: neither covers the other)
    if (JUMPS && !BAR) jumpBtn.style.top = `${Math.max(0, over - jumpBtn.offsetHeight - 8)}px`; // (the jump: in the right corner, over the relic's)
    if (!SLOT) btn.style.top = `${Math.max(0, over - btn.offsetHeight - 8)}px`;
    say.style.top = say.classList.contains("near") && !say.hidden && !btn.hidden ? `${Math.max(0, btn.offsetTop - say.offsetHeight - 8)}px` : ""; // (a "more letters" line: just above the button)
    if (say.classList.contains("low") && !say.hidden) say.style.top = say.classList.contains("foot") && dock ? "" : `${Math.max(0, over - (say.classList.contains("foot") && btn.hidden && (!JUMPS || BAR) ? 0 : 56) - say.offsetHeight - 8)}px`; // (prototype adv_floors: just arrived near a floor's top edge, the creature stands where the line would be: it goes low, over the buttons)
    if (prog && prog.side() === "top" && !say.style.top) say.style.top = `${prog.box().bottom + 4}px`; // (the progress pop-up along the top: lines come under it)
    if (NEW_BOSSES) sayBesideMap();
    if (PAPYRUS) sayUnderCard();
  }
  /** What place() goes by, told without asking the page for a size. */
  const progSide = () => { if (prog) return prog.side(); return ""; };
  const placeFacts = () => [btn, say, relic, JUMPS ? jumpBtn : null, line].map((e) => (e ? `${e.hidden}${e.className}${e.textContent}` : "")).join("|") + `|${!!dock}|${progSide()}|${canvas ? canvas.style.height + canvas.style.width : ""}`; // (not innerWidth: that too lays the page out)
  const placeAgain = askLess(), leaveAgain = askLess();
  /** (prototype papyrus_cards) While an attack's card is open its small one stands over the creature's head: a line leaves it that
   *  place and stands at the picture's foot, beside Cancel. */
  function sayUnderCard() {
    const st = say.style, wrap = !say.hidden && !say.classList.contains("near") && arena.closest(".live-wrap");
    if (!wrap || !wrap.querySelector(":scope > .rp-dock.papyrus")) return;
    const off = arena.querySelector(".card-cancel"), used = off && off.offsetHeight ? off : null, left = used && used.offsetLeft < arena.clientWidth / 2, x0 = used && left ? used.offsetLeft + used.offsetWidth + 8 : 8, x1 = used && !left ? used.offsetLeft - 8 : arena.clientWidth - 8;
    st.left = `${Math.round((x0 + x1) / 2)}px`; st.maxWidth = `${x1 - x0}px`;
    st.top = `${Math.max(0, arena.clientHeight - say.offsetHeight - 8)}px`;
  }
  let secretUp = { key: null, at: 0, said: 0 }; // (the secret's button: since when it is up, and till when its line is read)
  let shown = "", near = null, dock = null, sayTimer = 0, stopped = false, opening = false;
  /** (prototype adv_move_ups) An upgrade found: which attack does it go on? The battle holds still. Closed without a
   * pick, it stays on the attack used last. Two found at once are asked one after the other. */
  const toPlace = [];
  let placing = false;
  function placeSheet(id) {
    toPlace.push(id);
    if (!placing) nextPlace();
  }
  function nextPlace() {
    const id = toPlace.shift(), who = id && !a.over && !stopped ? a.inst.mine[a.inst.me] : null;
    placing = !!who;
    if (!who) return;
    const go = wrap.lbHold ? wrap.lbHold() : null;
    const { body, close } = sheet(t("Which attack does it go on?"), "gift", { over: true });
    body.append(itemCard(id));
    const list = h(`<div class="adv-place"></div>`);
    for (const mid of attacksOf(who)) {
      const mv = moveById(mid), el = mv.element && TYPES[mv.element] ? mv.element : null;
      const b = h(`<button type="button" class="adv-place-b"><strong dir="auto"></strong> <small dir="auto"></small></button>`);
      b.querySelector("strong").textContent = mv.name;
      b.querySelector("small").textContent = el ? TYPES[el].name : MOVE_STYLES[mv.style].name;
      b.onclick = () => { AB.putUp(a, id, mid); sfx("lucky"); close(); };
      list.append(b);
    }
    const tip = h(`<p class="muted" dir="auto"></p>`);
    tip.textContent = t("It keeps this place when you swap creatures.");
    body.append(list, tip);
    const sheetEl = body.closest(".game-sheet-wrap");
    const seen = new MutationObserver(() => { if (sheetEl.isConnected) return; seen.disconnect(); if (go) go(); nextPlace(); });
    seen.observe(sheetEl.parentNode, { childList: true });
  }

  let blowEnds = 0; // (prototype adv_finishers: what a finished foe drops shows its card once the blow has been seen, not over it)
  /** A found item's card for a moment (advbook-ui.js: its name, tier, what it does, its lore line). */
  const showCard = (id) => {
    if (SLOT && wrap.stSay) { const c = relicById(id) || A.itemById(id); if (c) { wrap.stSay(`${t(c.name)}: ${t(c.text)}`, 3200, itemIcon(id), t(c.name)); return; } } // (a line on the stone; the whole card is in the satchel)
    const c = itemCard(id, { fresh: true });
    c.classList.add("adv-card");
    say.replaceChildren(c); say.classList.remove("near"); say.classList.add("has-card"); say.hidden = false;
    clearTimeout(sayTimer); sayTimer = setTimeout(() => { say.hidden = true; say.classList.remove("has-card"); }, 3200);
  };
  const speak = (text, ms = 1800, icon = null) => { if (hearing && PUI.hush(a, hearing)) { saidLater = [text, ms, icon]; return; } if (wrap.stSay) { wrap.stSay(text, ms, icon); return; } say.classList.remove("has-card", "near", "low", "foot"); say.replaceChildren(...(icon ? [icon] : []), text); say.classList.toggle("has-ico", !!icon); say.hidden = false; if (NEW_BOSSES) place(); if (BOSS_ART_ON) { sayOffHead(); place(); } clearTimeout(sayTimer); sayTimer = setTimeout(() => { say.hidden = true; }, ms); };

  const CREW = a.crewOn ? crewShow({ wrap, say: (s, ms) => speak(s, ms), hold: () => (wrap.lbHold ? wrap.lbHold() : null) }) : null; // (what the Muffles do, made plain)
  const endKeys = endingKeys({ wrap, scene: () => (a.over ? null : a.ending || a.home), next: () => AB.endingOn(a), skip: () => AB.endingOn(a, true), leaves: (canvas) => { if (canvas && a.endingSeen && goesHome(a)) lorePicture(canvas); }, stays: () => !!a.home }); // (prototype last_ending)
  const skips = PUI.skipper(a), tell2 = (list) => a.fired.push(...list); // (prototype adv_boss_places; `tell2`: said at the next step, with the run's own events, so that they are saved too)
  pressNow(btn, () => use());
  if (a.world) WUI.wayTap(line.querySelector(".adv-way"), pressNow, () => { if (!stopped && !dock && !a.over && AB.callLight(a)) speak(t("A small light comes. Follow it."), 2400); }); // (prototype adv_big_areas)
  async function use(ware = null) {
    if (!near || dock || opening || a.over) return;
    if (near.kind === "pick") { const id = near.thing; AB.holdOffer(a, id); CHUI.offerSheet(near.chest, near.choices, (it) => events(AB.pickOffer(a, id, it)), () => events(AB.closeOffer(a))); return; } // (advchests-ui.js; the shield is up while it's open)
    if (near.kind === "use") { events(AB.usePlace(a, near.thing)); return; } // (a brazier, a Fog altar: the engine's effects)
    if (near.kind === "trick") { AB.useTrick(a); return; } // (advtrickuse.js: no flashcard, nothing to wait for)
    if (near.kind === "secret") { if (performance.now() - secretUp.at >= SBUI.GRACE_MS) tell2(AB.pressSecret(a, near.key)); return; } // (prototype secret_buttons)
    if (near.kind === "walkon") { events(AB.walkOn(a)); return; } // (past the sealed door, on to the doors)
    if (near.kind === "climb" || near.kind === "rest" || near.kind === "enter") { tell2(AB.usePlaceThing(a, near.thing)); return; } // (prototype adv_boss_places)
    if (near.kind === "road") { events(AB.takeRoad(a, near.thing)); return; } // (into a road on, standing in the world)
    const shake = () => { btn.classList.remove("short"); void btn.offsetWidth; btn.classList.add("short"); sfx("surprise"); };
    if (near.kind === "guarded" || (SLOT && !near.can)) { shake(); return; } // (the button itself says what is missing)
    if (!near.can) { // (short of letters: how many more, beside the button and the thumb, and the button shakes; it read as "nothing happens" at the arena's top for 1.8 s, owner 2026-12-12)
      speak(t("{0} more loose letters needed: beat foes to find more.", Math.max(1, near.letters - a.run.letters)), 3000, lettersIcon());
      say.classList.add("near"); place();
      shake(); return;
    }
    if (near.kind === "stall" && !ware) { WUI.shopSheet(near, a.run.letters, (id) => use(id)); return; } // (prototype adv_shops: what is on the counter)
    const opened = ware ? AB.openWare(a, near.thing, ware) : AB.openSeal(a, near.thing);
    if (!opened.ok) { if (opened.why === "away") speak(t("Not yet: give it a moment."), 1200); return; }
    if (opened.cards) near = { ...near, cards: opened.cards }; // (the stall: the ware's own cards)
    const kind = near.kind;
    speak(kind === "waystone" ? (near.cards === 1 ? t("The shield is up: answer a flashcard to wake the Waystone.") : t("The shield is up: answer {0} flashcards to wake the Waystone.", near.cards)) : CHUI.shieldLine(near), 2600);
    if (a.place && kind === "waystone") speak(PUI.word(a, "shield", near.cards), 2600); // (prototype adv_boss_places: his own way in, in its own words)
    opening = true; // (no attack's card beside it while these load: the second one took the first one's place)
    const { dockReview } = await import("./reviewplay.js");
    const tell = (ans) => {
      const ev = AB.sealAnswer(a, ans);
      events(ev);
      const s = a.seal;
      if (!s) return { text: "" };
      const text = s.got >= s.need ? "" : kind === "waystone" ? PUI.word(a, "count", s.got, s.need) || t("Waystone: {0} of {1} flashcards", s.got, s.need) : CHUI.progress(kind, s.got, s.need);
      if (s.got >= s.need) setTimeout(() => { // (done: the cards close)
        const d = dock;
        if (d) d.close();
      }, 320); // (as soon as the last card has left the table: at 700 ms the boss opener showed a sixth one for a moment)
      return { text: text && a.place && kind === "waystone" ? PUI.word(a, "count", s.got, s.need) : text };
    };
    dock = await dockReview({
      wrap, foot, kind: "adventure", look: feature("papyrus_cards") ? "papyrus" : "", evenLuck: CARDS, // (prototype adv_cards: in Adventure both answers roll the same)
      count: () => (a.seal && a.seal.need > 1 ? { got: a.seal.got, need: a.seal.need } : null),
      hold: true, // (no spot checks: a find is one flashcard, reviewplay.js)
      say: (text) => speak(text, 2600),
      turn: () => "",
      act: async (ans) => tell(ans),
      again: async (ans) => tell({ ...ans, again: true }),
      practiceAct: async () => tell({ practice: true }),
      ended: () => { dock = null; sealDock = false; away.hidden = true; document.removeEventListener("keydown", awayKey); events(AB.closeSeal(a)); },
    });
    opening = false;
    if (stopped) { if (dock) dock.close(); return; }
    if (!dock) { events(AB.closeSeal(a)); toast(t("Your words couldn't be loaded. Try again in a moment.")); return; }
    sealDock = true;
    if (feature("papyrus_cards")) dressCard(wrap.querySelector(".rp-dock"), feature("card_words") ? { name: () => { const s = a.seal, need = s ? s.need : 1, n = s ? Math.min(need, s.got + 1) : 1; return { text: kind === "waystone" && s ? `${P.titleOf(P.taskOf(a))} · ${t("{0} of {1}", n, need)}` : (need === 1 && findHead(kind, near && near.who ? CWUI.nameOf(near.who) : "")) || CHUI.progress(kind, need > 1 ? n : null, need) }; } } : {});
    if (feature("adv_progress")) document.addEventListener("keydown", awayKey);
    const calls = wrap.querySelector(".rp-calls");
    if (calls) calls.hidden = true; // (the spot checks' luck is the pond's and the farm's: nothing in a run)
    const doing = wrap.querySelector(".rp-doing");
    if (doing) doing.textContent = kind === "waystone" ? PUI.word(a, "count", a.seal ? a.seal.got : 0, a.seal ? a.seal.need : A.WAYSTONE_CARDS) || t("Waystone: {0} of {1} flashcards", a.seal ? a.seal.got : 0, a.seal ? a.seal.need : A.WAYSTONE_CARDS) : CHUI.progress(kind, null, a.seal ? a.seal.need : 1);
  }

  /** Prototype adv_cards: a move was pressed and the world stands still (advbattle.js cardAnswer): one of the player's
   *  own cards, due ones first, practice when none are; any answer fires the move the same, and the card closes. */
  async function fightCard() {
    if (dock || opening || stopped || a.over) { if (!a.over && !stopped && a.inst.quiz && a.inst.quiz.card && !wrap.classList.contains("adv-fight")) events(AB.cardCancel(a, { drop: true })); return; } // (a chest's cards were up first: this one isn't asked, and the world goes on)
    opening = true;
    wrap.classList.add("adv-fight");
    // (done as soon as no card of the fight waits any more, whatever became of it: the owner, 2026-12-29, was left with cards
    // that sent nothing off and didn't go away, the fight going on behind them)
    const answer = (ans) => {
      try { events(AB.cardAnswer(a, ans)); } catch (err) { console.error("Adventure: a card's attack went wrong:", err); }
      return !(a.inst.quiz && a.inst.quiz.card);
    };
    const q = a.inst.quiz; // (prototype adv_card_moments: what this card is worth, said over the arena as it opens)
    if (a.chosen && q && q.version && q.finish == null && !(feature("card_words") && feature("papyrus_cards"))) speak(t("Twice as strong, however you answer."), 2200);
    let d = null;
    try {
      d = await openFightCard({
        wrap, foot,
        same: CANCEL ? SAME_CARD : null,
        answer,
        say: (text) => speak(text, 2600),
        ended: () => { dock = null; wrap.classList.remove("adv-fight"); if (a.inst.quiz && a.inst.quiz.card) events(AB.cardCancel(a)); },
      });
    } catch { d = null; }
    opening = false;
    if (stopped) { if (d) d.close(); return; }
    dock = d;
    if (!dock) { wrap.classList.remove("adv-fight"); events(AB.cardCancel(a, { drop: false })); toast(t("Your words couldn't be loaded. Try again in a moment.")); }
  }

  const cue = JUMPS ? ringCue({ button: jumpBtn, speak }) : null;
  let backAt = a.quietUntil ? a.inst.time : null; // (prototype adv_resume: put back where it was left; "Ready?" once the picture is in and time moves on)
  function events(list) {
    if (a.heard) a.heard(list); // (prototype adv_resume: what is worth saving at once)
    for (const e of list || []) {
      hearing = e.kind;
      switch (e.kind) {
        case "card-open": fightCard(); break;
        case "way-seen": case "way-help": case "way-road": case "way-hum": case "wayfarer": case "secret-sign": case "rock-hoard": case "rock-writing": case "shop-open": case "shop-shut": case "shop-sold": { // (advworld-ui.js)
          const w = WUI.lineOf(e, !!a.place);
          if (w) speak(w.text, w.ms);
          if (e.kind !== "way-hum") sfx(e.kind === "shop-sold" ? "lucky" : e.kind === "way-seen" || e.kind === "shop-open" ? "surprise" : "tick");
          break;
        }
        case "way-press": setTimeout(() => { if (!stopped && near && near.kind === "waystone") use(); }, 60); break; // (a tap on the way in itself: as its button)
        case "way-arrow": speak(PUI.word(a, "find") || t("Find the Waystone"), 3200); sfx("surprise"); break; // (prototype way_arrow)
        case "letters": sfx("tick"); break;
        case "jump-back": speak(t("Too far to jump."), 1400); break; // (prototype adv_jump: no footing there, it turns back)
        case "ring-near": if (cue) cue.near(e); break; // (a rolling ring is nearly there)
        case "jump-dodge": speak(t("Jumped over it!"), 900); break; // (a low attack passed under it)
        case "dazzle-miss": speak(t("Dazzled: it missed!"), 900); break; // (the Lamplighter's wick: the foe stood in a light)
        case "floor": speak((e.say ? t(e.say) : e.floor > 0 ? t("Down to the floor below.") : t("Back up.")) + (e.way ? ` ${PUI.word(a, "away") || t(FLOORS.WAY_LINE[e.way])}` : ""), e.way ? 3000 : 1400); if (FLOORS.nearTop(a.map, e.floor, e.y)) { say.classList.add("low"); place(); } break; // (prototype adv_floors: by the stairs, or down a drop; `way`: which floor the sleeping Waystone is on)
        case "way-out": speak(t("Way out"), 1800); break; // (the light at the foot of a cave or a temple)
        case "floor-shut": speak(t("The fog holds the way shut."), 1600); break; // (the guardian is up)
        case "foe-down": if (BOSS_ART_ON && e.guardian && a.foes.some((f) => f.id === e.foe && f.show && (f.show.storm || f.show.hears || f.show.halves || f.show.junk || f.show.page || f.show.rig === "witness"))) blowEnds = Math.max(blowEnds, performance.now() + 1500); break; // (a drawn boss's going is seen first, then the card)
        case "finish": blowEnds = performance.now() + (e.guardian ? 1100 : 500); break;
        case "item": { found(); const it = A.itemById(e.item); if (it && !e.place) setTimeout(() => { if (!stopped) showCard(e.item); }, Math.max(0, blowEnds - performance.now())); sfx("lucky"); if (e.place) placeSheet(e.item); break; } // (an upgrade: its card is in the box that asks for its place)
        case "relic": found(); showCard(e.item); sfx("lucky"); break; // (a relic taken: its card, as an item's)
        case "satchel": sfx("surprise"); break;
        case "quiet-place": speak(t("A quiet place. Nobody attacks you here."), 3000); break; // (prototype hidden_foes)
        case "place-quiet": speak(t("The Lost Steps are quiet again."), 2600); sfx("lucky"); break;
        case "chest-found": speak(CHUI.eventLine(e), 2200); sfx("surprise"); break;
        case "lit": { const l = CHUI.eventLine(e); if (l) speak(l, 2200); sfx("surprise"); break; } // (a puzzle's stone or lantern, advsecrets.js)
        case "sealed-door": speak(CHUI.eventLine(e), 3200); sfx("surprise"); break; // (advsealed.js)
        case "sealed-open": speak(CHUI.eventLine(e), 2000); sfx("lucky"); break;
        case "roads": speak(CHUI.eventLine(e), 2400); sfx("surprise"); break; // (every road on stands in the world; short, so it doesn't sit over their labels)
        case "road-taken": sfx("lucky"); break;
        case "fork-asks": sfx("tick"); break;
        case "place-tell": case "place-open": case "place-breach": case "place-cracks": case "place-ready": case "place-murmur": case "place-brought": case "place-sea": case "place-rub": case "place-enter": case "place-land": case "place-won": case "place-road": case "place-rest": case "place-cool": case "place-roof": case "place-thud": case "place-glint": case "place-stairs": case "place-left": { const l = PUI.lineOf(a, e); if (l && l.text) { speak(l.text, l.ms); if (l.low) { say.classList.add("low"); place(); } if (l.foot && !dock) { say.classList.add("low", "foot"); place(); } } if (l && l.sound) sfx(l.sound); break; } // (prototype adv_boss_places)
        case "offer": speak(CHUI.eventLine(e), 2600); sfx("surprise"); setTimeout(() => { if (!a.over) CHUI.offerSheet(e.chest, e.choices, (it) => events(AB.pickOffer(a, e.thing, it)), () => events(AB.closeOffer(a))); }, 900); break; // (the shield stays up from the cards to the pick) // (after the cards close)
        case "waystone": speak(PUI.word(a, "open") || t(L.wayLine(a.run.cleared)) || t("The Waystone is awake."), 2200); sfx("surprise"); break;
        case "nest-near": speak(t("A paper nest! Stand still under it to shake it down."), 2600); break;
        case "nest": sfx("surprise"); break;
        case "secret-near": if (LINES[e.what]) { speak(t(LINES[e.what].near), 2600); break; } speak(e.what === "tunnel" ? t("Thornhogs guard these brambles. Beat them to clear the way.") : e.what === "falls" ? t("The water sounds hollow behind the falls.") : t("A Puffcap keeps this fairy ring. Beat it and the ring is yours."), 2600); break;
        case "secret": if (LINES[e.what]) { speak(t(said(LINES[e.what].open)), 2600); sfx("surprise"); break; } speak(e.what === "tunnel" ? t("The brambles wither: a satchel was hidden inside!") : e.what === "falls" ? t("A cave behind the falls! A satchel waits at its mouth.") : t("The fairy ring glows: stand in it to heal."), 2600); sfx("surprise"); break;
        case "guardian": { const g = GUARDIANS[AB.guardianKey(a.area, a.bossesNew)]; speak(g && g.means ? t("{0}, “{1}”, has come!", g.name, t(g.means)) : g ? t("{0} has come!", t(g.name)) : t("The guardian has come!"), 2200); if (PUI.sayLow(a, e)) { say.classList.add("low"); place(); } break; } // (`means`: a name that stays as it is, with its meaning)
        case "key": if (KEYS[e.key]) speak(t(KEYS[e.key].got), 3400, keyIcon(e.key)); sfx("lucky"); break; // (prototype adv_minibosses: a mini boss's key item)
        case "dizzy": speak(t("It hit a tree: dizzy!"), 1200); break;
        case "secret-look": { const l = SBUI.lookText(e, LINES); if (l) { secretUp.said = performance.now() + SBUI.LOOK_MS; speak(l, SBUI.LOOK_MS); } sfx("tick"); break; } // (prototype secret_buttons)
        case "secret-step": if (LINES[e.what] && LINES[e.what].step) speak(t(LINES[e.what].step), 1600); sfx("tick"); break;
        case "secret-wrong": if (LINES[e.what] && LINES[e.what].wrong) speak(t(LINES[e.what].wrong), 1600); sfx("surprise"); break;
        case "limb": sfx("break_stone"); break; // (El Testigo: a limb of its turns to stone; the line comes with it)
        case "boss-form": sfx("roar"); setTimeout(() => { if (!stopped) sfx("break_crystal"); }, 700); break; // (prototype collector_forms)
        case "ending": if (e.part === "falls") sfx("roar"); break;
        case "ending-lands": sfx("break_stone"); break;
        case "ending-apart": sfx("cove_wave"); break;
        case "ending-light": sfx("cove_bell"); break;
        case "home-word": sfx("lucky"); break;
        case "home-near": L.setFlag(getGame(), "ending-seen"); saveGame(); break; // (seen to its last picture: from now on it has a Skip button from the start)
        case "home-glad": sfx("jackpot"); break; // (prototype last_ending)
        case "ending-jar": sfx("break_crystal"); break;
        case "say": if (e.text && a.ending) { endKeys.line(t(e.text)); break; } if (e.text) speak(t(e.text), e.flee ? 3200 : 2400); break; // (a guardian's line: a new phase, the Collector fleeing)
        case "chain": if (e.first) { // (prototype adv_combos: found for the first time ever: what it is, once; the Item book keeps it)
          const game = getGame(), has = cleanBook(game.adventure).chains;
          if (!(has && has[e.chain])) speak(t("New chain effect: {0}", t(CHAINS[e.chain].name)) + " · " + t(CHAINS[e.chain].line), 4200);
          recordChains(game, { [e.chain]: 1 });
          saveGame();
        } break;
        case "crew-near": case "crew-ready": case "crew-joined": case "crew-home": if (e.kind === "crew-joined" && CREW && wrap.lbHold) CREW.joined(e.who); else speak(...CWUI.eventLine(e)); sfx(e.kind === "crew-joined" ? "lucky" : "surprise"); break; // (prototype adv_crew)
        case "dodged": speak(t("Dodged!"), 800); break;
        case "shrugged": speak(t("Shrugged off!"), 800); break;
        case "relic-used": { const rl = relicById(e.item); if (rl) speak(t(rl.text), 1600, itemIcon(rl.id)); sfx("lucky"); break; }
        case "item-proc": { // (an item worked: a word for the big ones, a tick for the rest)
          const say2 = { revive: t("Back on its feet!"), slow_time: t("Time slows…"), unseen: t("Unseen!"), reveal: t("The fog clears: the map shows."), flee: t("They scatter!") }[e.do];
          if (say2) speak(say2, 1400);
          sfx(say2 ? "lucky" : "tick");
          break;
        }
        default: break;
      }
    }
    hearing = null;
  }

  const lettersIcon = () => h(`<span class="adv-i adv-lettersi" aria-hidden="true"></span>`);
  let lettersHad = null;
  /** The loose letters in the line: their symbol and how many; the words for a screen reader and under a mouse. A small bump as one is picked up. */
  function countLetters(n) {
    const num = line.querySelector(".adv-letters"), pair = num.parentElement, words = t("{0} loose letters", n);
    num.textContent = String(n);
    pair.title = words;
    pair.setAttribute("aria-label", words);
    if (lettersHad !== null && n > lettersHad) { num.classList.remove("up"); void num.offsetWidth; num.classList.add("up"); }
    lettersHad = n;
  }
  function paint(v) {
    if (stopped || !v.adv) return;
    progress(v);
    if (placeAgain(placeFacts())) place(); // (its sizes laid the page out anew every frame: askless.js)
    if (a.place) skips.tick(); // (prototype adv_boss_places)
    if (a.ends || a.home) endKeys.tick(); // (prototype last_ending)
    placeLeave();
    if (saidLater && !PUI.hush(a, "")) { const l = saidLater; saidLater = null; speak(...l); } // (the last one held, once it is quiet)
    if (backAt !== null && a.inst.time > backAt) { backAt = null; speak(t("Ready?"), 2400); }
    const adv = v.adv;
    if (CREW && a.crewOn) CREW.tick(adv.crew && adv.crew.list, !!(dock || a.seal || a.over || a.ending));
    if (JUMPS && adv.jump) { // (prototype adv_jump: shown while nothing covers the arena; grey while no jump can begin; the jumps left, with a Skipping stone)
      padJump();
      if (!BAR) show(jumpBtn, !dock);
      jumpBtn.classList.toggle("wait", !adv.jump.can);
      const left = adv.jump.of > 1 ? String(Math.max(0, adv.jump.of - adv.jump.n)) : "";
      const n = jumpBtn.querySelector(".adv-jump-n");
      if (n.textContent !== left) n.textContent = left;
    }
    carried = { items: adv.items, relic: adv.relic || null }; // (what the bag shows when the line is tapped)
    const items = Object.values(adv.items).reduce((s, n) => s + n, 0);
    const wait = Math.ceil(adv.relicWait || 0);
    const held = items + (adv.relic ? 1 : 0), num = sack.querySelector("small");
    if (num.textContent !== String(held)) { num.textContent = String(held); num.hidden = !held; }
    const way = CARDS ? (adv.things || []).find((x) => x.kind === "waystone") : null;
    const hunt = !!(adv.world && !adv.world.shown);
    const by = adv.near || (adv.guarded ? { thing: adv.guarded.thing, kind: "guarded", letters: 0, cards: 0, can: false } : null); // (a cage still watched says so where its button will be)
    const lost = adv.lost && !adv.lost.quiet && adv.lost.left ? adv.lost.left : 0; // (prototype hidden_foes: how many still wait here)
    const key = `${lost}|${hunt}|${way ? way.got + "/" + way.need + (way.awake ? "!" : "") : ""}|${adv.label}|${adv.level}|${adv.letters}|${JSON.stringify(adv.items)}|${by ? by.kind + by.thing + ":" + by.can + ":" + by.cards + ":" + by.letters + ":" + (by.key || "") + (by.info && performance.now() < secretUp.said ? "?" : "") : ""}|${!!dock}|${adv.relic}|${wait}`;
    if (key === shown) return;
    shown = key;
    const fogEl = line.querySelector(".adv-fog"), how = t("{0} · foe level {1}", t(adv.label), adv.level);
    fogEl.textContent = a.run && a.run.seen ? t("Stage {0} of {1}", A.stageOf(a.run), A.RUN_STAGES) : how; // (Chris, 2026-12-30: how far the run is; the fog and the foes' level in its tooltip)
    fogEl.title = how;
    line.querySelector(".adv-fogi").style.backgroundPosition = `${-12 * Math.max(0, A.FOG_LABELS.indexOf(adv.label))}px 0`; // (the fog clock's face for this step)
    countLetters(adv.letters);
    const wayEl = line.querySelector(".adv-way");
    show(wayEl, way);
    if (a.world) wayEl.classList.toggle("find", hunt);
    if (way) wayEl.textContent = hunt ? PUI.word(a, "find") || t("Find the Waystone") : way.awake ? PUI.word(a, "open") || t("The Waystone is awake.") : PUI.word(a, "line", way.got, way.need) || t("Waystone {0}/{1}", way.got, way.need);
    if (way && adv.lost) { if (lost) wayEl.textContent = t("{0} left", lost); else if (way.awake) wayEl.textContent = t("Way on is open"); }
    const bagEl = line.querySelector(".adv-items"); // the run's items as their icons (a count by each one held twice or more)
    bagEl.replaceChildren();
    if (items) {
      const bag = h(`<span class="adv-bag"></span>`);
      bag.setAttribute("aria-label", items === 1 ? t("1 item") : t("{0} items", items));
      for (const [id, n] of Object.entries(adv.items)) { bag.append(itemIcon(id)); if (n > 1) { const c = document.createElement("small"); c.textContent = `×${n}`; bag.append(c); } }
      bagEl.append(...(CARDS ? [] : [" · "]), bag);
    }
    if (line.closest(".stone") && way) { // (too long for the bar: the short words, before any smaller ones)
      line.style.fontSize = "";
      if (!lost && !(adv.lost && way.awake) && line.scrollWidth > line.clientWidth + 1) wayEl.textContent = hunt ? t("Find it") : way.awake ? t("It's open") : `${way.got}/${way.need}`;
      if (line.scrollWidth > line.clientWidth + 1) line.querySelector(".adv-fog").textContent = `${t(adv.label)} · ${adv.level}`;
    }
    if (line.closest(".stone")) shrinkLine(line, 8); // (the longest languages on the narrowest phones: whole, never cut at the frame)
    const rl = adv.relic ? relicById(adv.relic) : null;
    show(relic, rl && !dock);
    if (rl) {
      relic.classList.toggle("wait", wait > 0);
      if (SLOT) { relic.setAttribute("aria-disabled", String(wait > 0)); relic.title = `${t(rl.name)}: ${t(rl.text)}`; relic.querySelector(".adv-relic-s").textContent = wait > 0 ? String(wait) : ""; } else relic.disabled = wait > 0;
      const ico = relic.querySelector(".adv-relic-ico");
      if (ico.dataset.id !== rl.id) { // (its icon, or nothing until it is drawn: the name is beside it)
        ico.dataset.id = rl.id;
        ico.replaceChildren(itemPic(rl.id, false));
      }
      relic.querySelector(".adv-relic-txt").textContent = wait > 0 ? t("{0} s", wait) : t(rl.name);
      relic.setAttribute("aria-label", wait > 0 ? t("{0}: ready in {1} s", t(rl.name), wait) : t("Use {0}: {1}", t(rl.name), t(rl.text)));
    }
    near = by;
    const at = near && near.kind === "secret" ? near.key : null; if (secretUp.key !== at) secretUp = { key: at, at: performance.now(), said: secretUp.said };
    const aside = !!at && !!near.info && performance.now() < secretUp.said; // ("Look closer" was pressed: its line has the button's place while it is read)
    show(btn, near && !dock && !aside);
    if (SLOT) { const on = near && !dock && !aside ? "use" : ""; if ((wrap.dataset.slot || "") !== on) { if (on) wrap.dataset.slot = on; else delete wrap.dataset.slot; } }
    if (near) {
      btn.classList.toggle("cant", !near.can);
      btn.textContent = near.kind === "trick" ? t(near.act) : (at && SBUI.actText(near)) || (feature("card_words") && findWords(near, near.who ? CWUI.nameOf(near.who) : "")) || (near.kind === "guarded" ? CWUI.guardedText() : near.kind === "waystone" ? PUI.word(a, "wake", near.cards) || (near.cards === 1 ? t("Wake the Waystone · 1 card") : t("Wake the Waystone · {0} cards", near.cards)) : PUI.buttonText(a, near) || CHUI.buttonText(near, adv.letters));
      if (feature("card_words") && near.kind !== "trick") btn.textContent = asksWords(btn.textContent, near);
      const said = btn.textContent, cut = said.indexOf(" · ");
      if (SLOT) {
        const what = document.createElement("span"), price = document.createElement("span");
        what.className = "adv-what"; price.className = "adv-price";
        const long = CHUI.isChestLike(near) ? CHUI.buttonText(near, adv.letters).split(" · ")[0] : ""; // (there is room to say what it opens)
        what.textContent = long || (cut > 0 ? said.slice(0, cut) : said);
        price.textContent = !near.can && near.why === "letters" ? t("{0} more letters needed: beat foes to find more", Math.max(1, near.letters - a.run.letters)) : cut > 0 ? said.slice(cut + 3) : "";
        const way = near.label && wayWords(near.label); // (a way out: its word and meaning, then the place and its chests; no box over the picture)
        if (way) {
          const word = Object.assign(document.createElement("bdi"), { textContent: way.word, className: near.label.ar ? "adv-word ar" : "adv-word" });
          what.replaceChildren(...(way.word ? [word, way.first ? ` · ${way.first}` : ""] : [way.first])); price.textContent = way.second;
        }
        btn.replaceChildren(what, ...(price.textContent ? [price] : []));
        if (near.letters && price.textContent) price.prepend(lettersIcon());
      } else if (near.letters) btn.prepend(lettersIcon()); // (the same symbol as in the line: what the number there is for)
    }
    place(); // (again, with the line's new words and the buttons shown or hidden)
  }

  if (!a.quietUntil && L.areaLine(a.area)) speak(t(L.areaLine(a.area)), 3200); // (the area's first line, as the run comes in)
  return {
    paint, events, speak,
    stop() { stopped = true; if (CREW) CREW.stop(); skips.off(); endKeys.off(); clearTimeout(sayTimer); document.removeEventListener("keydown", keepKeys); window.removeEventListener("keydown", seeBox, true); document.removeEventListener("keydown", awayKey); away.remove(); delete wrap.dataset.row; delete wrap.dataset.slot; leave.remove(); cancel.remove(); window.removeEventListener("keyup", jumpKeyUp); window.removeEventListener("blur", letGo); offSpace(); jumpBtn.remove(); if (dock) dock.close(); if (bag) bag.close(); if (prog) prog.stop(); if (hints) arena.append(hints); line.remove(); btn.remove(); say.remove(); relic.remove(); foot.remove(); },
  };
}
