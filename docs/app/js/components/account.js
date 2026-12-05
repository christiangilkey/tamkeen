import{esc as y,h as l,state as f,toast as u}from"../app.js";import*as r from"../social.js";import{onlineStatus as h,youngNote as g}from"../agegate.js";import{confirmBox as v}from"./settingsui.js";import{blockedSection as b,deleteAccountBox as w}from"./safetyui.js";export function accountSection(){const d=l(`<section class="card stack" id="social" data-find="friends">
    <h2>Friends &amp; sharing</h2>
    <p class="set-hint">Optional. Add friends by username, share words and folders, keep folders in sync with friends,
      and play live vocab quizzes together.</p>
    <div id="social-panel"><p class="small muted">Checking…</p></div>
    <details class="set-info"><summary>What is stored online?</summary>This uses the same Google account as Drive sync.
      Your username, friend list and anything you share are stored on the app's online service (Supabase);
      everything else stays in your own Google Drive.</details>
  </section>`),e=d.querySelector("#social-panel");async function c(){let a=null;try{a=await r.myProfile()}catch(t){e.innerHTML="";const n=l('<p class="small" style="color:var(--danger)"></p>');n.textContent=t.message;const o=l('<button type="button">Try again</button>');o.onclick=c,e.append(n,o);return}if(!a){if(await h()==="young"){e.innerHTML='<p class="small muted"></p>',e.firstChild.textContent=g((f.status&&f.status.settings||{}).online_from);return}e.innerHTML=`<div class="row"><button type="button" class="primary" id="acc-connect">Connect with Google</button>
        <span class="small muted">You'll pick a username next.</span></div>`,e.querySelector("#acc-connect").onclick=async t=>{t.target.disabled=!0,t.target.textContent="Connecting…";try{await r.connect(),u("Connected. Now choose a username.")}catch(n){n.age||u(n.message,{error:!0})}c()};return}e.innerHTML=`
      <div class="set-state"><span class="pill done">Connected</span> <strong>${y(a.email)}</strong>
        <span class="spacer"></span><button type="button" class="ghost danger" id="acc-disconnect">Disconnect</button></div>
      <form class="row" id="acc-form">
        <label for="acc-username">Username</label>
        <input id="acc-username" autocomplete="off" spellcheck="false" maxlength="20" style="width:200px"
          placeholder="e.g. layla_learns">
        <button type="submit" class="primary" id="acc-save">${a.username?"Change":"Save"}</button>
        <span class="small" id="acc-hint"></span>
      </form>
      <p class="small muted">Friends find you by this name. ${y(r.USERNAME_HELP)} You can change it any time;
        your friends and shares stay connected.</p>`,e.append(b());const m=l(`<div class="delete-account-row">
      <button type="button" class="ghost danger" id="acc-delete">Delete my online account</button>
      <p class="small muted">Deletes your username, photo, friends, messages and everything else stored online. Nothing on
        your devices or in your Google Drive is touched.</p></div>`);m.querySelector("#acc-delete").onclick=()=>w(()=>c()),e.append(m);const i=e.querySelector("#acc-username"),s=e.querySelector("#acc-hint");i.value=a.username||"",a.username||i.focus();let p;i.oninput=()=>{clearTimeout(p);const t=i.value.trim();if(s.textContent="",s.style.color="",!t||t===a.username)return;const n=r.checkUsername(t);if(n){s.textContent=n,s.style.color="var(--danger)";return}p=setTimeout(async()=>{try{const o=await r.usernameFree(t);if(i.value.trim()!==t)return;s.textContent=o?"✓ Available":"Taken",s.style.color=o?"var(--teal)":"var(--danger)"}catch{}},350)},e.querySelector("#acc-form").onsubmit=async t=>{t.preventDefault();const n=i.value.trim();if(n!==a.username)try{await r.setUsername(n),u(`Your username is now ${n}.`),c()}catch(o){s.textContent=o.message,s.style.color="var(--danger)"}},e.querySelector("#acc-disconnect").onclick=async()=>{await v("Disconnect from friends & sharing?","This device stops using Friends. Your username and friends are kept online.",{ok:"Disconnect",danger:!0})&&(await r.disconnect(),c())}}return c(),d}
//# sourceMappingURL=account.js.map
