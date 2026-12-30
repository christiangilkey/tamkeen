// Leaving an Adventure run and carrying on later (prototype "adv_resume"): the words and boxes. The X's three choices, the
// question before a new run ends a saved one, and what the Battle screen's "Continue run" says. When a run is saved and
// where: advkeep.js. How an area is written down and put back: advresume.js.

import { h, state as app } from "../app.js";
import { t } from "../i18n.js";
import { readingShareLine } from "../components/readingshare.js";
import { checksPart, pausePageOn } from "./pausepage.js"; // (prototype pause_page)
import { feature } from "../prototype.js";
import { openModal } from "../components/modal.js";
import { GAME_SCREEN, gameBox } from "../gamelook.js";
import { FORMAT } from "./advresume.js";
import * as KEEP from "./advkeep.js";
import { AREAS } from "./advareas.js";
import { FOES, GUARDIANS } from "./advfoes.js";
import { rowOf, rowSaid } from "./bossplaces.js";
import { getGame, saveGame } from "./game.js";
export { after, endHere, forgetHere, runToGoOn, teamLeft } from "./advkeep.js";

let built = ""; // (the phone's and the web app's version: js/version.js, which only their builds have)
export const appVersion = () => String((app && app.status && app.status.version) || built || "");
/** Before an area is put back: this app's version known, so a later app's save is told from a broken one. */
export async function ready() { if (!appVersion()) try { built = (await import("../version.js")).APP_VERSION || ""; } catch { /* (no version: nothing is taken for later) */ } }
export const SAVED_TOAST = "Run saved. Continue it from Battle, under Adventure.";
export const AGAIN_TOAST = "This area couldn't be put back as you left it, so it starts again. You keep everything you own.";
export const BOSS_TOAST = "Back at the boss, with everything you own.";
export const WON_TOAST = "You had beaten the boss here: on to the roads.";
export const ELSEWHERE_TOAST = "This run went on somewhere else. Continue it from Battle, under Adventure.";

/** advkeep.js keeper, for this screen: the player's own game, saved the usual way. */
export const keeper = (o) => KEEP.keeper({ game: getGame, saveGame, version: appVersion, ...o, again: (at) => o.say(t(at === "boss" ? BOSS_TOAST : at === "won" ? WON_TOAST : AGAIN_TOAST)) });

/** What the Battle screen says of a saved run: { area, line, letters, out } (`out`: the seed of the creature that was out). */
export function whereOf(run) {
  const mid = run.mid && Number(run.mid.f) <= FORMAT ? run.mid : null;
  const way = mid && Array.isArray(mid.way) ? mid.way.map((n) => Math.max(0, Math.floor(Number(n) || 0))) : null;
  const fight = mid && mid.fight, at = fight && (fight.mini ? Object.hasOwn(FOES, fight.mini) && FOES[fight.mini].name : Object.hasOwn(GUARDIANS, fight.boss) && GUARDIANS[fight.boss].name), door = mid && rowOf(mid.door) ? rowOf(mid.door).way : null;
  const row = feature("adv_boss_places") ? rowSaid(run.area, { grand: feature("grand_ways"), plain: !!(mid && mid.plain) }) : null; // (no Waystone there: its way in, in its own words)
  const line = run.stage === "doors" ? t("On to the fork")
    : at ? t("At the boss: {0}", t(at))
    : door ? t(door.open)
    : mid && mid.phase === "guardian" ? t("The guardian is up")
    : mid && mid.phase === "cleared" ? t("On to the fork")
    : way ? (row ? t(row.way.line, way[0], way[1]) : t("Waystone {0}/{1}", way[0], way[1]))
    : mid && !mid.way ? t(row ? row.way.find : "Find the Waystone") : t("At its start");
  return { area: t((AREAS[run.area] || AREAS.willow).name), line, letters: run.letters, out: mid && Array.isArray(mid.team) ? mid.team[mid.out] ?? null : null };
}

// ---------- the boxes ----------
/** A plain box with buttons under each other. `buttons`: [{ word, cls, value }]; resolves to the pressed one's value, or
 * `closed` when it is closed (✕, Escape, the phone's back button, a controller's B). The first button has the focus.
 * (Over an area it has the game's look by itself, prototype game_popups; over the Battle sheet gameBox gives it.) */
function choose(title, text, buttons, closed, dress = null, more = null) { // (`more`: something to set, over the buttons)
  return new Promise((resolve) => {
    let answer = closed, plain = () => {};
    const m = openModal({ title, onClose: () => { plain(); resolve(answer); } });
    const p = h(`<p class="muted confirm-text" dir="auto"></p>`);
    p.textContent = text;
    const col = h(`<div class="confirm-buttons adv-choices"></div>`);
    for (const b of buttons) {
      const el = h(`<button type="button"></button>`);
      if (b.cls) el.className = b.cls;
      el.textContent = b.word;
      el.onclick = () => { answer = b.value; m.close(); };
      col.append(el);
    }
    m.body.append(p, ...(more ? [more] : []), col);
    if (!document.querySelector(GAME_SCREEN)) plain = gameBox(m.el);
    if (dress) dress(m.el); // (prototype battle_stone: the battle's own stone)
    col.firstElementChild.focus();
  });
}
/** The X in an area: "save", "end" or "stay". Ending asks once more. `dress(el)`: the battle gives the box its own look. */
export async function leaveBox(dress = null) {
  const go = await choose(t("Leave the run?"), t("It's saved. You can come back and continue any time."), [
    { word: t("Leave and save"), cls: "primary", value: "save" },
    { word: t("Keep playing"), value: "stay" },
    { word: t("End this run"), cls: "ghost", value: "end" },
  ], "stay", dress, dress && pausePageOn() ? checksPart() : readingShareLine());
  if (go !== "end") return go;
  return choose(t("End this run?"), t("It can't be continued after this. The Item book keeps what you found, and the flashcards you answered still count for your words."), [
    { word: t("Keep playing"), cls: "primary", value: "stay" },
    { word: t("End this run"), cls: "danger", value: "end" },
  ], "stay", dress);
}
/** "New run" while one is saved: "go" (carry on the saved one), "new" or null. */
export const newRunBox = () => choose(t("Start a new run?"), t("Your saved run ends."), [
  { word: t("Continue run"), cls: "primary", value: "go" },
  { word: t("New run"), cls: "ghost", value: "new" },
], null);
/** A run saved by a later version of the app than this one, that can't be put back here: true to start its area again. */
export const laterBox = async (format) => (await choose(t("Saved by a newer version"), t("This run was saved by a newer version of Tamkeen. Update the app to continue where you left off."), [
  { word: t("Not now"), cls: "primary", value: false },
  ...(format ? [] : [{ word: t("Start this area again with everything you own"), cls: "ghost", value: true }]),
], false)) === true;
