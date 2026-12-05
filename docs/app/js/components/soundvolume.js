import{h as m}from"../app.js";import{appVolumePercent as r,mediaVolumePercent as v,setAppVolume as c,setMediaVolume as h,testChime as f}from"../appvolume.js";import{t as n}from"../i18n.js";export function soundVolume(o,{short:a=!1}={}){o.append(m(`<div class="stack">
    <h2>Sound volume</h2>
    <div class="set-slider"><label for="media-volume">Podcasts, videos &amp; lessons</label>
      <input type="range" id="media-volume" min="0" max="100" step="5" value="${v()}"><output id="media-volume-val"></output></div>
    ${a?"":`<p class="set-hint">Podcasts, audiobooks, your own audio and video files, recordings and the audio of lessons. YouTube,
      Netflix and reels have their own volume in their players.</p>`}
    <div class="set-slider"><label for="app-volume">App sounds</label>
      <input type="range" id="app-volume" min="0" max="100" step="5" value="${r()}"><output id="app-volume-val"></output></div>
    ${a?"":`<p class="set-hint">Card voices, word and sentence audio, the conversation partner, chimes and every other sound
      Tamkeen makes.</p>`}
  </div>`));const t=(s,d,i)=>{const e=o.querySelector(`#${s}`),p=o.querySelector(`#${s}-val`),l=()=>{const u=Number(e.value);p.textContent=u>0?n("{0}%",u):n("Off")};l(),e.oninput=()=>{d(e.value),l()},i&&(e.onchange=i)};t("media-volume",h),t("app-volume",c,()=>f())}
//# sourceMappingURL=soundvolume.js.map
