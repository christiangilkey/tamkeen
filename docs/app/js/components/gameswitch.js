// The "Game features" switch in Settings (desktop and phone). Off: no creature on Home, no XP or
// rewards, no chimes, no game badges next to friends' names. Goals and progress bars stay. The
// creature and its progress are kept, so switching back on carries on where it was.

import { h, saveSettings, state } from "../app.js";
import { feature } from "../prototype.js";
import { CHOICES, chosenSetting, lightingLevel, setLightingLevel } from "../game/lighting.js";
import { decorationsOn, setDecorations, themeDue } from "../game/theme.js";
import { t } from "../i18n.js";

/** Whether the game is on (the setting `game_enabled`; on unless switched off). */
export function gameOn() {
  const s = state.status && state.status.settings;
  return !(s && s.game_enabled === false);
}

/** Whether the game's sound effects play (the setting `game_sound`; on unless switched off). */
export function soundOn() {
  const s = state.status && state.status.settings;
  return !(s && s.game_sound === false);
}

/** Fill `box` (a Settings card) with the switches: the game, and its sound effects (game/game.js sfx,
 * the review cards' chimes in pages/review.js), which only matter while the game is on. */
export function gameSwitch(box) {
  box.append(h(`<div class="stack">
    <h2>Game features</h2>
    <label class="check"><input type="checkbox" class="game-on" ${gameOn() ? "checked" : ""}>
      <span>The creature, XP and rewards, and the chimes when you study</span></label>
    <div class="small muted">Off: studying works the same, without any of the game. Your goals and progress bars stay,
      and so does your creature, for if you switch it back on.</div>
    <div class="stack" data-find="sound">
      <label class="check"><input type="checkbox" class="game-sound" ${soundOn() ? "checked" : ""}>
        <span>Sound effects</span></label>
      <div class="small muted">The chimes and jingles for answers, rewards and battles. Off: everything works the same, silently.</div>
    </div>
  </div>`));
  // Lost progress (a garden reset, gym leaders unbeaten again, before the sync combined copies): bring back an
  // older copy from Google Drive (game/oldgames-ui.js; a prototype until the owner releases it).
  if (feature("old_games")) {
    const older = h(`<div class="stack">
      <div><button type="button" class="og-open">Find an older game</button></div>
      <div class="small muted">Garden or champions gone? Google Drive keeps older copies of your game for about 30 days: bring one back without losing anything you've earned since.</div>
    </div>`);
    older.querySelector(".og-open").onclick = () => import("../game/oldgames-ui.js").then((m) => m.openOldGames());
    box.firstElementChild.append(older);
  }
  // The ranked champion in the championship hall (game/champion-ui.js; a prototype until the owner releases it): whether
  // the hall may show my team if I'm the best ranked player (the setting `ranked_show_team`, on unless switched off).
  if (feature("ranked_champion")) {
    const s = state.status && state.status.settings;
    const champ = h(`<div class="stack">
      <label class="check"><input type="checkbox" class="rk-show-team" ${s && s.ranked_show_team === false ? "" : "checked"}>
        <span>Show my team if I'm the ranked champion</span></label>
      <div class="small muted">The best ranked player stands in the championship hall for everyone to see: their username, rating and the team they battle with. Off: only your username and rating.</div>
    </div>`);
    champ.querySelector(".rk-show-team").onchange = (e) => {
      saveSettings({ ranked_show_team: e.target.checked });
      import("../game/champion-ui.js").then((m) => m.sendShowTeam(e.target.checked)).catch(() => {});
    };
    box.firstElementChild.append(champ);
  }
  // The lighting over the game's outdoor scenes (game/lighting.js; a prototype until the owner releases it): this
  // device's level. Kept on the device, not the account: it is about how fast this device is.
  if (feature("hd_lighting")) {
    // (Auto: the game picks the level and steps it down and back up by itself; Full, Simple or Off picked by hand is never
    // changed by the game: lighting.js. On Auto the line under it says which level it is using now.)
    const now = chosenSetting(), names = { auto: "Auto", full: "Full", simple: "Simple", off: "Off" };
    const usingLine = () => t("Auto is using {0} on this device now.", t(names[lightingLevel()]));
    const light = h(`<div class="stack" data-find="lighting">
      <div><b>Lighting effects</b></div>
      <div class="set-seg" role="radiogroup" aria-label="Lighting effects">${CHOICES.map((v) => `
        <label><input type="radio" name="hd-lighting" value="${v}" ${now === v ? "checked" : ""}><span>${names[v]}</span></label>`).join("")}
      </div>
      <div class="small muted">Sunlight, shadows and glowing lamps over the game's scenes. Auto picks the level for this device: lower if the game can't keep up, higher again when it can. A level you pick yourself stays as it is.</div>
      <div class="small muted hd-lighting-auto" ${now === "auto" ? "" : "hidden"}></div>
    </div>`);
    light.querySelectorAll("input[name=hd-lighting]").forEach((r) => (r.onchange = () => {
      setLightingLevel(r.value);
      light.querySelector(".hd-lighting-auto").hidden = r.value !== "auto";
      light.querySelector(".hd-lighting-auto").textContent = usingLine();
    }));
    light.querySelector(".hd-lighting-auto").textContent = usingLine();
    box.firstElementChild.append(light);
  }
  // The time of year's theme (game/theme.js; a prototype until the owner releases it): snow, the tree, the hats. Shown
  // while there is one; kept on this device.
  if (themeDue()) {
    const winter = h(`<div class="stack" data-find="winterdecor">
      <label class="check"><input type="checkbox" class="winter-decor" ${decorationsOn() ? "checked" : ""}>
        <span>Winter decorations</span></label>
      <div class="small muted">Snow and Christmas things for the season. Off: everything looks as it does the rest of the year.</div>
    </div>`);
    winter.querySelector(".winter-decor").onchange = (e) => setDecorations(e.target.checked);
    box.firstElementChild.append(winter);
  }
  const sound = box.querySelector(".game-sound");
  sound.disabled = !gameOn();
  box.querySelector(".game-on").onchange = (e) => { sound.disabled = !e.target.checked; saveSettings({ game_enabled: e.target.checked }); };
  sound.onchange = (e) => saveSettings({ game_sound: e.target.checked });
}
