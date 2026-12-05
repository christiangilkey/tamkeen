import{h as d}from"../app.js";import{t as e}from"../i18n.js";const r="dubTipOff";export function dubTipOff(){try{return localStorage.getItem(r)==="1"}catch{return!1}}export function showDubTip({after:u,language:o,translated:s=!1,onClose:c=()=>{}}){const t=d(`<section class="dub-tip" role="dialog" aria-labelledby="dub-tip-title">
      <div class="dub-tip-head"><h3 id="dub-tip-title"></h3>
        <button type="button" class="ghost icon dub-tip-x" title="Close" aria-label="Close">✕</button></div>
      <p class="dub-tip-text"></p>
      <ol class="dub-steps"><li></li><li></li><li></li></ol>
      <p class="dub-tr" hidden></p>
      <div class="dub-tip-end">
        <label class="dub-off"><input type="checkbox"> <span>Don't show this again</span></label>
        <button type="button" class="primary dub-ok">OK</button>
      </div>
    </section>`);t.querySelector("h3").textContent=e("Hear it in {0}",o),t.querySelector(".dub-tip-text").textContent=e("YouTube plays this video in its original language first. It has {0} sound too, but Tamkeen can't switch to it for you. In the YouTube player:",o);const i=t.querySelectorAll(".dub-steps li");i[0].textContent=e("Tap ⚙ (Settings)."),i[1].textContent=e("Tap Audio track."),i[2].textContent=e("Choose {0}.",o);const l=t.querySelector(".dub-tr");l.hidden=!s,s&&(l.textContent=e("The words under the video are YouTube's translation of the original, so they won't match the {0} sound exactly.",o));const a=t.querySelector("input"),n=()=>{if(t.isConnected){if(a.checked)try{localStorage.setItem(r,"1")}catch{}t.remove(),c()}};return t.querySelector(".dub-ok").onclick=n,t.querySelector(".dub-tip-x").onclick=n,u.after(t),n}
//# sourceMappingURL=dubtip.js.map
