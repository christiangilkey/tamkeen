import{esc as Y,h as d,state as S,toast as y}from"../app.js";import{t as r}from"../i18n.js";import{icon as I}from"../icons.js";import*as v from"../social.js";import{onlineStatus as D,youngNote as W}from"../agegate.js";import{dliLanguageName as N,dliState as E}from"../dli.js";import{joined as C,leaveClass as _,myWeekNow as A,refresh as M,register as $,reportWeeks as z,shareInfo as R,thisWeek as H,unregister as J,useCode as P}from"../dliclass.js";import{confirmBox as q,openModal as B}from"./modal.js";const L=()=>S.status&&S.status.settings||{},U="https://christiangilkey.github.io/tamkeen/privacy.html#dli";export function weekLabel(e){const[l,u,s]=String(e).split("-").map(Number);return new Date(l,(u||1)-1,s||1).toLocaleDateString(void 0,{month:"short",day:"numeric"})}export const dayLabel=e=>e?new Date(e).toLocaleDateString(void 0,{year:"numeric",month:"short",day:"numeric"}):"",NUMBER_HEADS=["Days","Flashcards (min)","Listening (min)","Watching (min)","Reading (min)","Reviews","% remembered","New words","Words known"],percent=e=>e.reviews?`${Math.round(100*e.remembered/e.reviews)}%`:"–";const G=e=>typeof e=="number"?e.toLocaleString():e;export const numberCells=e=>[e.active_days??e.days,e.minutes,e.listening||0,e.watching||0,e.reading||0,e.reviews,percent(e),e.new_words,e.known].map(G);export function weeksTable(e){const l=d(`<div class="dls-scroll"><table class="dls-table"><thead><tr><th>Week of</th>${NUMBER_HEADS.map(s=>`<th>${s}</th>`).join("")}</tr></thead>
    <tbody></tbody></table></div>`),u=l.querySelector("tbody");for(const s of e){const o=d(`<tr><td translate="no"></td>${numberCells(s).map(t=>`<td translate="no">${Y(t)}</td>`).join("")}</tr>`);o.firstChild.textContent=weekLabel(s.week),u.append(o)}return l}export async function signInSpot(e,l){e.innerHTML="";const u=await D();if(u==="young"){const n=d('<p class="small muted"></p>');n.textContent=W(L().online_from),e.append(n);return}const s=window.TAMKEEN_WEB===!0,o=n=>{n.age||y(n.message,{error:!0})};if(s&&u==="ok"){v.connect({host:e}).then(l).catch(o);return}const t=d('<button type="button" class="primary">Sign in with Google</button>');t.onclick=async()=>{t.disabled=!0,t.textContent="Signing in…";try{const n=v.connect(s?{host:e}:{});s&&setTimeout(()=>{t.disabled&&(t.hidden=!0)},600),await n,l()}catch(n){o(n),t.hidden=!1,t.disabled=!1,t.textContent="Sign in with Google"}},e.append(t)}export function codeBox({label:e,button:l,placeholder:u="",go:s}){const o=d(`<form class="dls-code"><input type="text" autocomplete="off" autocapitalize="characters" spellcheck="false" maxlength="40" translate="no">
    <button type="submit" class="primary"></button></form>`),t=o.querySelector("input"),n=o.querySelector("button");return t.setAttribute("aria-label",e),t.placeholder=u,n.textContent=l,o.onsubmit=async m=>{m.preventDefault();const g=t.value.trim();if(!g||n.disabled){t.focus();return}n.disabled=!0;try{await s(g)&&(t.value="")}catch(x){y(x.message,{error:!0})}finally{n.disabled=!1}},o}export function codeProblem(e){return{no:"That code isn't right. Check it and try again.",wait:"Too many wrong codes today. Try again tomorrow.",full:"That class is full.",need_student:"That's a class code. Join your class in Settings → DLI students first, then enter it there.",need_teacher:"That's a code for teachers. Enter your teacher code first."}[e]||""}export function sharePart(e,{onChange:l=()=>{},open:u=!1}={}){e.classList.add("dls");let s=!0,o=u;async function t(){e.innerHTML='<p class="small muted">Checking…</p>';const i=C(),a=await M();if(s&&(C()!==i&&setTimeout(l,0),e.innerHTML="",e.hidden=!!a.notReady,!a.notReady)){if(a.me&&a.me.student&&R()){T(a.me);return}if(!o){n();return}if(!a.signedIn){m();return}if(!a.me){g(a.error);return}x()}}function n(){const i=d(`<div class="dls-step"><h3>Join your class</h3>
      <p class="set-hint">Optional. Your DLI teachers see your weekly study numbers under a username you choose. Your DLI content
        is open either way.</p>
      <div class="set-actions"><button type="button" class="dls-join">Join your class</button></div></div>`);i.querySelector(".dls-join").onclick=()=>{o=!0,t()},e.append(i)}function m(){const i=d(`<div class="dls-step"><h3>Join your class</h3>
      <p class="set-hint">Sign in with your Google account first. Nothing is shared until you agree on the next screen.</p>
      <div class="dls-signin"></div>
      <div class="set-actions"><button type="button" class="link dls-later">Not now</button></div></div>`);i.querySelector(".dls-later").onclick=()=>{o=!1,t()},e.append(i),signInSpot(i.querySelector(".dls-signin"),()=>{s&&t()})}function g(i){const a=d('<div class="dls-step"><p class="set-hint"></p><div class="set-actions"><button type="button">Try again</button></div></div>');a.querySelector("p").textContent=i&&i.message||"Couldn't reach the online service. Check your internet connection.",a.querySelector("button").onclick=()=>t(),e.append(a)}async function x(){const i=E(L()).language;let a=null;try{a=await v.myProfile()}catch{}if(!s)return;const f=!!(a&&a.username),h=d(`<form class="dls-step dls-form">
      <h3>Join your class</h3>
      <div class="dls-uname">
        <p class="dls-uname-q"><label for="dls-uname">Choose a username</label></p>
        <p class="set-hint">Your teachers see you by it. Pick a nickname, not your real name.</p>
        <input type="text" id="dls-uname" maxlength="20" autocomplete="off" autocapitalize="none" spellcheck="false" translate="no" placeholder="e.g. layla_learns">
      </div>
      <p class="set-hint dls-as-will"></p>
      <div class="dls-terms">${SHARE_TEXT}</div>
      <p class="small dls-wrong" role="alert" hidden></p>
      <div class="set-actions"><button type="submit" class="primary">Agree and join</button>
        <button type="button" class="link dls-later">Not now</button></div>
      <p class="small muted dls-policy"><a href="${U}" target="_blank" rel="noopener">Privacy policy</a></p>
    </form>`);h.querySelector(".dls-later").onclick=()=>{o=!1,t()};const p=h.querySelector("#dls-uname"),c=h.querySelector(".dls-wrong"),b=h.querySelector("button[type=submit]");h.querySelector(".dls-uname").hidden=f,h.querySelector(".dls-as-will").hidden=!f,f&&(h.querySelector(".dls-as-will").textContent=r("Your teachers will see you as {0}. You can change your username in Settings → Account & sync.",a.username)),p.oninput=()=>{c.hidden=!0},h.onsubmit=async j=>{j.preventDefault();const k=p.value.trim();if(!f){const w=v.checkUsername(k);if(w){c.textContent=k?w:r("Choose a username first."),c.hidden=!1,p.focus();return}}b.disabled=!0,b.textContent=r("Saving…");try{if(f||await v.setUsername(k),await $(i),!s)return;z({force:!0}),await t(),l()}catch(w){c.textContent=w.message,c.hidden=!1,b.disabled=!1,b.textContent=r("Agree and join")}},e.append(h)}function T(i){const a=d(`<div class="dls-step">
      <div class="set-state"><span class="dls-ico">${I("check",18)}</span><strong class="dls-as"></strong></div>
      <p class="set-hint">Your teachers and Tamkeen's developer see your username and your weekly study numbers. Nothing else.</p>
      <div class="set-actions"><button type="button" class="dls-what">What is shared</button></div>
      <h3>My classes</h3>
      <div class="dls-list"></div>
      <p class="set-hint">Your teacher gives you a class code. In a class, its teachers see your numbers from the week you joined.</p>
    </div>`);a.querySelector(".dls-as").textContent=r("Sharing as {0}",i.student.username||"–"),a.querySelector(".dls-what").onclick=()=>whatIsShared(i,{onChange:()=>{s&&(o=!1,t().then(l))}});const f=a.querySelector(".dls-list"),h=i.classes.filter(p=>p.role==="student");h.length||f.append(d(`<p class="small muted dls-none">You aren't in a class yet.</p>`));for(const p of h){const c=d(`<div class="dls-row"><span class="dls-row-text"><strong translate="no"></strong><span class="small muted"></span></span>
        <button type="button" class="ghost">Leave</button></div>`);c.querySelector("strong").textContent=p.name,c.querySelector(".muted").textContent=p.teachers.length?r("With {0}",p.teachers.join(", ")):"",c.querySelector("button").onclick=async()=>{if(await q(r("Leave the class {0}?",p.name),r("Its teachers stop seeing your numbers. You can join again with the class code."),{ok:r("Leave"),danger:!0})){try{await _(p.id)}catch(b){y(b.message,{error:!0})}s&&t()}},f.append(c)}a.querySelector(".dls-list").after(codeBox({label:r("Class code"),placeholder:r("Class code"),button:r("Join"),go:async p=>{const c=await P(p);return c.status==="joined"?(y(r("You're in {0}.",c.name)),s&&t(),!0):["teacher","owner","coteacher"].includes(c.status)?(y("Code accepted. See “I'm a DLI teacher” below."),l(),!0):(y(codeProblem(c.status),{error:!0}),!1)}})),e.append(a)}return t(),()=>{s=!1}}export const SHARE_TEXT=`<p><strong>What you share by joining</strong></p>
  <ul><li>Your username and your DLI language (never your real name)</li>
    <li>Your weekly study numbers: days studied; minutes on flashcards and minutes listening, watching and reading in your DLI language; reviews, how many you remembered, new words and words known</li></ul>
  <p><strong>Who sees it</strong></p>
  <ul><li>Tamkeen's developer</li><li>The teachers of the classes you join</li></ul>
  <p>Never shared: your words, your library, your recordings or anything else you study.</p>
  <p>You can stop at any time here in Settings. What was shared is then deleted. Your DLI content stays open either way.</p>`;export function whatIsShared(e,{onChange:l=()=>{}}={}){const u=B({title:r("What is shared"),wide:!0,cls:"dlt-back"}),s=d(`<div class="dls dls-what-box">
    <div class="dls-facts">
      <div><span class="small muted">Username</span><strong class="dls-f-name" translate="no"></strong></div>
      <div><span class="small muted">DLI language</span><strong class="dls-f-lang"></strong></div>
      <div><span class="small muted">Sharing since</span><strong class="dls-f-since" translate="no"></strong></div>
    </div>
    <h3>Your weekly numbers</h3>
    <p class="set-hint">Exactly what your teachers and Tamkeen's developer see. A teacher sees them from the week you joined their class. Listening, watching and reading are counted on each of your devices and added up online.</p>
    <div class="dls-weeks"><p class="small muted">Loading…</p></div>
    <h3>Who sees it</h3>
    <ul class="dls-who"><li>Tamkeen's developer</li></ul>
    <p class="small muted">You can change your username in Settings → Account & sync.</p>
    <div class="set-actions"><button type="button" class="ghost danger dls-stop">Stop sharing</button></div>
  </div>`);s.querySelector(".dls-f-name").textContent=e.student.username||"–",s.querySelector(".dls-f-lang").textContent=r(N(e.student.language)),s.querySelector(".dls-f-since").textContent=dayLabel(e.student.agreed_at);const o=s.querySelector(".dls-who");for(const t of e.classes.filter(n=>n.role==="student")){const n=d("<li></li>");n.textContent=t.teachers.length?r("{0}: {1}",t.name,t.teachers.join(", ")):t.name,o.append(n)}return A().catch(()=>null).then(t=>{const n=e.weeks.filter(g=>!t||g.week!==t.week);t&&n.unshift(t);const m=s.querySelector(".dls-weeks");m.innerHTML="",n.length?m.append(weeksTable(n.slice(0,12))):m.append(d('<p class="small muted">Nothing yet. Your first week shows here after you review some flashcards.</p>')),t&&t.week===H()&&m.append(d('<p class="small muted">The top row is this week so far.</p>'))}),s.querySelector(".dls-stop").onclick=async()=>{if(await q(r("Stop sharing?"),r("Your classes and your weekly numbers are deleted online now. Your DLI content stays open, and you can join again at any time."),{ok:r("Stop sharing"),danger:!0}))try{await J(),y("Sharing stopped. What was shared has been deleted."),u.close(),l()}catch(t){y(t.message,{error:!0})}},u.body.append(s),u}if(typeof document<"u"&&!document.getElementById("dls-css")){const e=document.createElement("style");e.id="dls-css",e.textContent=`
    .dls[hidden], .dls [hidden] { display: none; }
    .dls-step { display: flex; flex-direction: column; gap: var(--s-12); }
    .dls-step h3, .dls-step .set-hint, .dls-what-box h3 { margin: 0; }
    .dls-step h3 { margin-top: var(--s-8); }
    .dls-uname { display: flex; flex-direction: column; gap: var(--s-8); }
    .dls-uname-q { margin: 0; font-weight: 600; }
    .dls-form input, .dls-code input { min-height: 44px; font-size: var(--fs-16); min-width: 0; }
    .dls-terms { border: 1px solid var(--line); border-radius: var(--r-s); padding: var(--s-12) var(--s-16); background: var(--surface-2); font-size: var(--fs-14); }
    .dls-terms p { margin: 0 0 var(--s-8); }
    .dls-terms p:last-child { margin-bottom: 0; }
    .dls-terms ul { margin: 0 0 var(--s-12); padding-inline-start: var(--s-24); }
    .dls-wrong { color: var(--danger); margin: 0; }
    .dls-policy { margin: 0; text-align: center; }
    .dls-step .set-actions { justify-content: center; }
    .dls-step .set-actions .primary { min-width: 220px; justify-content: center; min-height: 44px; }
    .dls-ico { display: inline-flex; color: var(--teal); }
    .dls-signin { display: flex; justify-content: center; }
    .dls-signin .primary { min-width: 220px; justify-content: center; min-height: 44px; }
    .dls-list { border-radius: var(--r-s); border: 1px solid var(--line); background: var(--surface); overflow: hidden; }
    .dls-none { margin: 0; padding: var(--s-16); text-align: center; }
    .dls-row { display: flex; align-items: center; gap: var(--s-12); padding: var(--s-12) var(--s-16); min-height: 56px; }
    .dls-row + .dls-row { border-top: 1px solid var(--line); }
    .dls-row-text { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: var(--s-4); }
    .dls-row-text strong { overflow-wrap: anywhere; }
    .dls-code { display: flex; gap: var(--s-8); }
    .dls-code input { flex: 1; text-transform: uppercase; letter-spacing: 0.06em; }
    .dls-code input::placeholder { text-transform: none; letter-spacing: 0; }
    .dls-code button { min-height: 44px; flex: none; }
    .dls-what-box { display: flex; flex-direction: column; gap: var(--s-12); }
    .dls-facts { display: grid; grid-template-columns: repeat(auto-fit, minmax(140px, 1fr)); gap: var(--s-12); }
    .dls-facts > div { border: 1px solid var(--line); border-radius: var(--r-s); padding: var(--s-12) var(--s-12); display: flex; flex-direction: column; gap: var(--s-4);
      background: var(--surface); text-align: center; }
    .dls-facts strong { font-size: var(--fs-20); overflow-wrap: anywhere; }
    .dls-who { margin: 0; padding-inline-start: var(--s-24); }
    .dls-scroll { overflow-x: auto; border: 1px solid var(--line); border-radius: var(--r-s); background: var(--surface); }
    .dls-table { border-collapse: collapse; width: 100%; font-size: var(--fs-14); }
    .dls-table th, .dls-table td { padding: var(--s-8) var(--s-8); text-align: center; white-space: nowrap; }
    .dls-table th { font-weight: 600; color: var(--ink-2); font-size: var(--fs-14); border-bottom: 1px solid var(--line); }
    .dls-table td:first-child, .dls-table th:first-child { text-align: start; }
    .dls-table tbody tr + tr td { border-top: 1px solid var(--line); }
    .dls-what-box .set-actions { justify-content: center; flex-wrap: wrap; }
    .dlt-back .modal-box.wide { width: min(940px, 100%); box-shadow: none; }
  `,document.head.append(e)}
//# sourceMappingURL=dlishare.js.map
