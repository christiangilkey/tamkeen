import{h as l,saveSettings as c,state as i}from"../app.js";import{feature as r}from"../prototype.js";import{CHOICES as u,chosenSetting as g,lightingLevel as m,setLightingLevel as p}from"../game/lighting.js";import{t as h}from"../i18n.js";export function gameOn(){const t=i.status&&i.status.settings;return!(t&&t.game_enabled===!1)}export function soundOn(){const t=i.status&&i.status.settings;return!(t&&t.game_sound===!1)}export function gameSwitch(t){if(t.append(l(`<div class="stack">
    <h2>Game features</h2>
    <label class="check"><input type="checkbox" class="game-on" ${gameOn()?"checked":""}>
      <span>The creature, XP and rewards, and the chimes when you study</span></label>
    <div class="small muted">Off: studying works the same, without any of the game. Your goals and progress bars stay,
      and so does your creature, for if you switch it back on.</div>
    <div class="stack" data-find="sound">
      <label class="check"><input type="checkbox" class="game-sound" ${soundOn()?"checked":""}>
        <span>Sound effects</span></label>
      <div class="small muted">The chimes and jingles for answers, rewards and battles. Off: everything works the same, silently.</div>
    </div>
  </div>`)),r("old_games")){const e=l(`<div class="stack">
      <div><button type="button" class="og-open">Find an older game</button></div>
      <div class="small muted">Garden or gym leaders gone? Google Drive keeps older copies of your game for about 30 days: bring one back without losing anything you've earned since.</div>
    </div>`);e.querySelector(".og-open").onclick=()=>import("../game/oldgames-ui.js").then(a=>a.openOldGames()),t.firstElementChild.append(e)}if(r("ranked_champion")){const e=i.status&&i.status.settings,a=l(`<div class="stack">
      <label class="check"><input type="checkbox" class="rk-show-team" ${e&&e.ranked_show_team===!1?"":"checked"}>
        <span>Show my team if I'm the ranked champion</span></label>
      <div class="small muted">The best ranked player stands in the championship hall for everyone to see: their username, rating and the team they battle with. Off: only your username and rating.</div>
    </div>`);a.querySelector(".rk-show-team").onchange=o=>{c({ranked_show_team:o.target.checked}),import("../game/champion-ui.js").then(s=>s.sendShowTeam(o.target.checked)).catch(()=>{})},t.firstElementChild.append(a)}if(r("hd_lighting")){const e=g(),a={auto:"Auto",full:"Full",simple:"Simple",off:"Off"},o=()=>h("Auto is using {0} on this device now.",h(a[m()])),s=l(`<div class="stack" data-find="lighting">
      <div><b>Lighting effects</b></div>
      <div class="set-seg" role="radiogroup" aria-label="Lighting effects">${u.map(n=>`
        <label><input type="radio" name="hd-lighting" value="${n}" ${e===n?"checked":""}><span>${a[n]}</span></label>`).join("")}
      </div>
      <div class="small muted">Sunlight, shadows and glowing lamps over the game's scenes. Auto picks the level for this device: lower if the game can't keep up, higher again when it can. A level you pick yourself stays as it is.</div>
      <div class="small muted hd-lighting-auto" ${e==="auto"?"":"hidden"}></div>
    </div>`);s.querySelectorAll("input[name=hd-lighting]").forEach(n=>n.onchange=()=>{p(n.value),s.querySelector(".hd-lighting-auto").hidden=n.value!=="auto",s.querySelector(".hd-lighting-auto").textContent=o()}),s.querySelector(".hd-lighting-auto").textContent=o(),t.firstElementChild.append(s)}const d=t.querySelector(".game-sound");d.disabled=!gameOn(),t.querySelector(".game-on").onchange=e=>{d.disabled=!e.target.checked,c({game_enabled:e.target.checked})},d.onchange=e=>c({game_sound:e.target.checked})}
//# sourceMappingURL=gameswitch.js.map
