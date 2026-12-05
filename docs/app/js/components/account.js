import{esc as h,h as u,state as f,toast as d}from"../app.js";import*as c from"../social.js";import{changeBirthDate as g,onlineStatus as v,youngNote as b}from"../agegate.js";import{confirmBox as w}from"./settingsui.js";import{blockedSection as k,deleteAccountBox as C}from"./safetyui.js";export function accountSection(){const l=u(`<section class="card stack" id="social" data-find="friends">
    <h2>Friends &amp; sharing</h2>
    <p class="set-hint">Optional. Add friends by username, share words and folders, keep folders in sync with friends,
      and play live vocab quizzes together.</p>
    <div id="social-panel"><p class="small muted">Checking…</p></div>
    <div class="birth-row">
      <div class="birth-text"><strong>Date of birth</strong>
        <p class="small muted">Used only for Friends, chat and guilds. Tamkeen keeps whether they are open to you, not the date.</p></div>
      <button type="button" id="acc-birth">Change</button>
    </div>
    <details class="set-info"><summary>What is stored online?</summary>This uses the same Google account as Drive sync.
      Your username, friend list and anything you share are stored on the app's online service (Supabase);
      everything else stays in your own Google Drive.</details>
  </section>`),e=l.querySelector("#social-panel");async function o(){let a=null;try{a=await c.myProfile()}catch(t){e.innerHTML="";const n=u('<p class="small" style="color:var(--danger)"></p>');n.textContent=t.message;const r=u('<button type="button">Try again</button>');r.onclick=o,e.append(n,r);return}if(!a){if(await v()==="young"){e.innerHTML='<p class="small muted"></p>',e.firstChild.textContent=b((f.status&&f.status.settings||{}).online_from);return}e.innerHTML=`<div class="row"><button type="button" class="primary" id="acc-connect">Connect with Google</button>
        <span class="small muted">You'll pick a username next.</span></div>`,e.querySelector("#acc-connect").onclick=async t=>{t.target.disabled=!0,t.target.textContent="Connecting…";try{await c.connect(),d("Connected. Now choose a username.")}catch(n){n.age||d(n.message,{error:!0})}o()};return}e.innerHTML=`
      <div class="set-state"><span class="pill done">Connected</span> <strong>${h(a.email)}</strong>
        <span class="spacer"></span><button type="button" class="ghost danger" id="acc-disconnect">Disconnect</button></div>
      <form class="row" id="acc-form">
        <label for="acc-username">Username</label>
        <input id="acc-username" autocomplete="off" spellcheck="false" maxlength="20" style="width:200px"
          placeholder="e.g. layla_learns">
        <button type="submit" class="primary" id="acc-save">${a.username?"Change":"Save"}</button>
        <span class="small" id="acc-hint"></span>
      </form>
      <p class="small muted">Friends find you by this name. ${h(c.USERNAME_HELP)} You can change it any time;
        your friends and shares stay connected.</p>`,e.append(k());const p=u(`<div class="delete-account-row">
      <button type="button" class="ghost danger" id="acc-delete">Delete my online account</button>
      <p class="small muted">Deletes your username, photo, friends, messages and everything else stored online. Nothing on
        your devices or in your Google Drive is touched.</p></div>`);p.querySelector("#acc-delete").onclick=()=>C(()=>o()),e.append(p);const i=e.querySelector("#acc-username"),s=e.querySelector("#acc-hint");i.value=a.username||"",a.username||i.focus();let y;i.oninput=()=>{clearTimeout(y);const t=i.value.trim();if(s.textContent="",s.style.color="",!t||t===a.username)return;const n=c.checkUsername(t);if(n){s.textContent=n,s.style.color="var(--danger)";return}y=setTimeout(async()=>{try{const r=await c.usernameFree(t);if(i.value.trim()!==t)return;s.textContent=r?"✓ Available":"Taken",s.style.color=r?"var(--teal)":"var(--danger)"}catch{}},350)},e.querySelector("#acc-form").onsubmit=async t=>{t.preventDefault();const n=i.value.trim();if(n!==a.username)try{await c.setUsername(n),d(`Your username is now ${n}.`),o()}catch(r){s.textContent=r.message,s.style.color="var(--danger)"}},e.querySelector("#acc-disconnect").onclick=async()=>{await w("Disconnect from friends & sharing?","This device stops using Friends. Your username and friends are kept online.",{ok:"Disconnect",danger:!0})&&(await c.disconnect(),o())}}l.querySelector("#acc-birth").onclick=()=>g();const m=()=>{if(!l.isConnected){window.removeEventListener("tamkeen:online-age",m);return}o()};return window.addEventListener("tamkeen:online-age",m),o(),l}
//# sourceMappingURL=account.js.map
