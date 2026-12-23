// The free pick (prototype "move_meet"; rules in movemeet.js): after a first win against a champion, a sheet with
// the attacks that move, each one playing on the player's own creature (movepreview.js), one to choose and keep.
// One main thing on the sheet: tap an attack, then the one button takes it. Names and words come from data.js.
import { h } from "../app.js";
import { openModal } from "../components/modal.js";
import { t } from "../i18n.js";
import { feature } from "../prototype.js";
import { moveById } from "./data.js";
import { fighters, wildTeam } from "./battle.js";
import { LEADERS, leaderTeam } from "./gyms.js";
import { teamOf } from "./battlescreen.js";
import { calm } from "./daylight-ui.js";
import { rng } from "./genome.js";
import { giftChoices, giftOwed, takeGift } from "./movemeet.js";
import { moveFacts } from "./movepick.js";
import { playPreview } from "./movepreview.js";

const opts = () => ({ fresh: feature("battle_moves_new") });
const V2 = () => feature("battle_moves_v2");

/** Whether the free pick is waiting for this player (and the prototype is on). */
export const giftWaiting = (game) => feature("move_meet") && giftOwed(game, opts());

/** The creature to practise on: the first champion's own first one, whom the player has just beaten. */
const practiceGenome = () => leaderTeam(LEADERS[0])[0];
/** Seconds between one preview's start and the next one's, so they take turns to move. */
const TURN_S = 0.9;

/** The fighters a preview needs: the player's first creature (as it is: its colours, what it wears), and the practice one. */
export function previewFighters(game) {
  const team = teamOf(game).map((i) => game.roster[i]).filter(Boolean);
  const mine = fighters(team.length ? game : null, [team[0] || { ...wildTeam(rng(977), 1)[0], growth: 0.9 }])[0];
  return { mine, target: fighters(null, [practiceGenome()])[0] };
}

/** An attack's numbers in a line, as the shop gives them: "Power 68 · Wait 4 s" (the picture says what it does). */
const numbers = (id) => { const f = moveFacts(moveById(id)); return `${t(f.effect.label)} ${f.effect.value} · ${t("Wait")} ${t("{0} s", String(f.wait))}`; };

/**
 * Open the sheet. `save()` keeps the game once the pick is made; `done(id)` runs after it. Returns the modal, or null
 * when no pick is waiting.
 */
export function openMoveGift(game, { save = () => {}, done = () => {} } = {}) {
  if (!giftWaiting(game)) return null;
  const ids = giftChoices(game, opts());
  const m = openModal({ title: t("Pick a free attack"), cls: "mg-back" });
  const lead = h(`<p class="mg-lead muted"></p>`);
  lead.textContent = t("For your first win against a champion");
  const list = h(`<div class="mg-list" role="radiogroup"></div>`);
  const take = h(`<button type="button" class="primary gs-wide mg-take" disabled></button>`);
  take.textContent = t("Tap an attack to choose it");
  const { mine, target } = previewFighters(game);
  let chosen = null;
  const plays = [];
  for (const id of ids) {
    const move = moveById(id);
    const row = h(`<button type="button" class="mg-choice" role="radio" aria-checked="false"><canvas class="mg-play" aria-hidden="true"></canvas>
      <b class="mg-name"></b><span class="mg-what" translate="no"></span></button>`);
    row.dataset.move = id;
    row.querySelector(".mg-name").textContent = t(move.name);
    row.querySelector(".mg-what").textContent = numbers(id);
    row.onclick = () => {
      chosen = id;
      for (const r of list.children) { const on = r === row; r.classList.toggle("on", on); r.setAttribute("aria-checked", on ? "true" : "false"); }
      take.disabled = false;
      take.textContent = t("Take {0}", t(move.name));
    };
    list.append(row);
    plays.push(playPreview(row.querySelector("canvas"), mine, target, id, { v2: V2(), looks: feature("battle_motion"), calm, delay: (plays.length % 3) * TURN_S }));
  }
  take.onclick = () => {
    if (!chosen || !takeGift(game, chosen, opts())) return;
    save();
    for (const p of plays) p.stop();
    m.close();
    done(chosen);
  };
  m.body.append(lead, list);
  const foot = h(`<div class="mg-foot"></div>`); // (under the list, always in sight, however many there are to choose from)
  foot.append(take);
  m.el.querySelector(".modal-box").append(foot);
  return m;
}

/** The row that opens the sheet, for a page to show while the pick is waiting (once made, a line saying so takes its place). */
export function giftRow(game, { save = () => {}, done = () => {} } = {}) {
  if (!giftWaiting(game)) return null;
  const row = h(`<button type="button" class="gs-wide mg-row"><b></b><span class="muted"></span></button>`);
  row.querySelector("b").textContent = t("A free attack is waiting");
  row.querySelector("span").textContent = t("For your first win against a champion");
  row.onclick = () => openMoveGift(game, { save, done: (id) => {
    const got = h(`<p class="gs-state mg-got"><span></span></p>`); // (said where the row was: a toast would sit under the game's sheet)
    got.querySelector("span").textContent = t("{0} is yours. Any of your creatures can use it.", t(moveById(id).name));
    row.replaceWith(got);
    done(id);
  } });
  return row;
}
