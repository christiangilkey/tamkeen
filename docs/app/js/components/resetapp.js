import{h as a}from"../app.js";import{openModal as i}from"./modal.js";export function resetSection(s,e){s.append(a(`<div class="stack">
    <h2>Reset Tamkeen</h2>
    <div class="small muted">Start again as if Tamkeen were new: you're signed out and see the first screens again.
      Nothing is deleted. Your library, words and settings come back when you sign in.</div>
    <div><button type="button" class="danger-solid reset-app">Reset Tamkeen</button></div>
  </div>`)),s.querySelector(".reset-app").onclick=()=>r(e)}function r(s){const e=i({title:"Reset Tamkeen?"});e.body.append(a(`<div class="stack reset-ask">
    <p>Tamkeen will start again as on first use:</p>
    <ul>
      <li>signed out of Google, your Friends account, and Instagram and YouTube in the app's browser</li>
      <li>your AI and transcription keys removed from this device</li>
      <li>the welcome screens and language questions shown again</li>
    </ul>
    <p><strong>Nothing is deleted.</strong> Your podcasts, videos, words, reviews and settings are set aside
      and come back as soon as you sign in to Google, or when you finish the first screens.</p>
    <div class="small muted error-line" hidden></div>
    <div class="row reset-buttons">
      <button type="button" class="cancel">Cancel</button>
      <button type="button" class="danger-solid go">Reset Tamkeen</button>
    </div>
  </div>`));const t=e.body.querySelector(".go"),n=e.body.querySelector(".error-line");e.body.querySelector(".cancel").onclick=()=>e.close(),t.onclick=async()=>{t.disabled=!0,t.textContent="Resetting…",n.hidden=!0;try{try{await(await import("../social.js")).disconnect()}catch{}await s(),location.hash="#/welcome",location.reload()}catch(o){n.textContent=o.message||"Tamkeen couldn't be reset. Nothing was changed.",n.hidden=!1,t.disabled=!1,t.textContent="Reset Tamkeen"}}}
//# sourceMappingURL=resetapp.js.map
