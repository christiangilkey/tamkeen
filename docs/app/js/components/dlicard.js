import{h as q,saveSettings as w,state as L,toast as b}from"../app.js";import{t as a}from"../i18n.js";import{icon as $}from"../icons.js";import{studyLanguage as I}from"../languages.js";import{DLI_LANGUAGES as T,checkPassword as U,contentKey as j,dliLanguageName as v,dliState as m}from"../dli.js";import{runDli as D}from"../dlicontent.js";import{SHARE_EVENT as C,dliOpen as A,register as N,shareInfo as P}from"../dliclass.js";import{sharePart as Y}from"./dlishare.js";import{learningList as S,setLearning as E,switchTo as z}from"./langswitch.js";import{confirmBox as _}from"./modal.js";export const DLI_PLACE="#/library?show=dli";const r=()=>L.status&&L.status.settings||{};async function B(l){const i=a(v(l));return await _(a("Add {0} to the languages you're learning?",i),a("Your DLI material shows in Content → DLI while you study {0}. You switch languages at the top of the screen.",i),{ok:a("Add {0}",i)})?(await E(l,!0),!0):!1}export function dliSummary(l){const i=m(l);return i.student?i.language?[{text:a("DLI {0}",a(v(i.language)))},i.unlocked?{text:"Unlocked"}:{text:"Needs the DLI password",warn:!0}]:{text:"Choose your DLI language",warn:!0}:null}export function dliCard(l){const i=q(`<section class="card set-card stack dli-card" data-find="dli">
    <label class="check dli-student"><input type="checkbox">
      <span><span class="dli-student-title">I'm a DLI student</span><span class="small muted dli-sub">Defense Language Institute</span></span></label>
    <div class="dli-more stack" hidden>
      <div class="dli-part">
        <h3 id="dli-lang-q">Which language are you studying at DLI?</h3>
        <p class="set-hint">Changing it swaps which DLI content you see. Anything already added to your library, such as a podcast, stays.</p>
        <div class="dli-chips" role="radiogroup" aria-labelledby="dli-lang-q">${T.map(([n,e])=>`<button type="button" class="dli-chip" role="radio" aria-checked="false" data-v="${n}">${e}</button>`).join("")}</div>
        <p class="small dli-notlearning" hidden><span></span> <button type="button" class="link dli-addlang"></button></p>
      </div>
      <form class="dli-part dli-pass" hidden>
        <h3><label for="dli-pw">Password</label></h3>
        <p class="set-hint">Enter the DLI password to unlock the content for your language.</p>
        <p class="small dli-arabic" hidden>For DLI Arabic students: podcasts are added to Content with every episode already transcribed.</p>
        <div class="dli-pw-row"><input type="password" id="dli-pw" autocomplete="off" autocapitalize="characters" spellcheck="false">
          <button type="submit" class="primary dli-unlock">Unlock</button></div>
        <p class="small dli-wrong" role="alert" hidden>That password isn't right.</p>
      </form>
      <div class="dli-part dli-open" hidden>
        <div class="set-state"><span class="dli-lock">${$("lock",18)}</span><strong>Unlocked.</strong><span class="dli-where"></span></div>
        <p class="small dli-arabic" hidden>For DLI Arabic students: podcasts are added to Content with every episode already transcribed.</p>
        <div class="set-actions"><a class="btn primary dli-go" href="${DLI_PLACE}">Open DLI content</a></div>
      </div>
      <div class="dli-part dli-sharing" hidden></div>
    </div>
  </section>`);l.append(i);const t=n=>i.querySelector(n),p=t(".dli-student input"),h=t("#dli-pw");let o=!1,g=null;function s(){const n=r(),e=m(n),d=S(n);p.checked=e.student,t(".dli-more").hidden=!e.student;for(const u of i.querySelectorAll(".dli-chip")){const x=u.dataset.v===e.language;u.classList.toggle("on",x),u.setAttribute("aria-checked",String(x))}const c=e.language?a(v(e.language)):"",f=!!e.language&&!d.includes(e.language);t(".dli-notlearning").hidden=!f,f&&(t(".dli-notlearning span").textContent=a("{0} isn't one of the languages you're learning yet.",c),t(".dli-addlang").textContent=a("Add {0}",c)),t(".dli-pass").hidden=e.unlocked,t(".dli-open").hidden=!e.unlocked;for(const u of i.querySelectorAll(".dli-arabic"))u.hidden=e.language!=="ar";e.unlocked&&(t(".dli-where").textContent=e.language?I()===e.language?a("Your DLI material is in Content → DLI."):a("Your DLI material is in Content → DLI, while you're studying {0}.",c):a("Choose your DLI language above to see its content."),t(".dli-go").hidden=!e.language||f);const y=t(".dli-sharing");if(e.ready&&!g){y.hidden=!1;const u=/[?&]join=1\b/.test(location.hash);g=Y(y,{open:u,onChange:()=>s()}),u&&setTimeout(()=>y.scrollIntoView({block:"start",behavior:"smooth"}),300)}else!e.ready&&g&&(g(),g=null,y.innerHTML="",y.hidden=!0)}p.onchange=async()=>{if(o)return;const n=m(r());if(!p.checked&&n.unlocked){if(p.checked=!0,!await _(a("Lock the DLI content?"),a("It is hidden again on all your devices until the password is entered. Anything already added to your library, such as a podcast, stays."),{ok:a("Lock"),danger:!0}))return;p.checked=!1}o=!0;try{await w(p.checked?{dli_student:"on"}:{dli_student:"",dli_key:""})}catch(e){b(e.message,{error:!0})}finally{o=!1}s(),p.checked&&(m(r()).language?h:i.querySelector(".dli-chip")).focus()};for(const n of i.querySelectorAll(".dli-chip"))n.onclick=async()=>{const e=n.dataset.v;if(o||m(r()).language===e)return;o=!0;try{await w({dli_language:e})}catch(c){b(c.message,{error:!0}),o=!1;return}o=!1,s(),S(r()).includes(e)||(await B(e),s());const d=P();d&&d.language!==e&&N(e).catch(()=>{}),A(r())&&D().then(s)};t(".dli-addlang").onclick=async()=>{const n=m(r()).language;n&&(await E(n,!0),s())},t(".dli-go").onclick=async n=>{const e=m(r()).language;!e||I()===e||(n.preventDefault(),await z(e),location.hash=DLI_PLACE)},t(".dli-pass").onsubmit=async n=>{if(n.preventDefault(),o)return;const e=h.value,d=t(".dli-unlock"),c=t(".dli-wrong");if(c.hidden=!0,!e.trim()){h.focus();return}o=!0,d.disabled=!0,d.textContent=a("Checking…");try{if(!await U(e)){c.hidden=!1,h.focus(),h.select();return}const f=await j(e);h.value="",await w({dli_student:"on",dli_key:f}),s(),A(r())&&D().then(s)}catch(f){b(f.message,{error:!0})}finally{o=!1,d.disabled=!1,d.textContent=a("Unlock")}},h.oninput=()=>{t(".dli-wrong").hidden=!0};const k=()=>s();return window.addEventListener(C,k),s(),()=>{window.removeEventListener(C,k),g&&g()}}if(typeof document<"u"&&!document.getElementById("dli-css")){const l=document.createElement("style");l.id="dli-css",l.textContent=`
    .dli-sub { display: block; margin-top: var(--s-4); }
    .dli-student-title { font-weight: 600; }
    .dli-student input { accent-color: var(--teal); width: 18px; height: 18px; flex: none; }
    .dli-more[hidden], .dli-part[hidden], .dli-card [hidden] { display: none; }
    .dli-part { border-top: 1px solid var(--line); padding-top: var(--s-16); display: flex; flex-direction: column; gap: var(--s-8); }
    .dli-part h3, .dli-part .set-hint { margin: 0; }
    .dli-chips { display: grid; grid-template-columns: repeat(auto-fill, minmax(96px, 1fr)); gap: var(--s-8); }
    .dli-chip { min-height: 44px; border-radius: var(--r-s); font-weight: 600; }
    .dli-chip.on, .dli-chip.on:hover:not(:disabled) { background: var(--teal); color: var(--teal-ink); border-color: var(--teal); }
    .dli-card button.link { display: inline; min-height: 0; padding: 0; border: 0; background: none; color: var(--teal); font: inherit; font-weight: 600; white-space: normal; }
    .dli-card button.link:hover:not(:disabled) { background: none; text-decoration: underline; }
    .dli-pw-row { display: flex; gap: var(--s-8); }
    .dli-pw-row input { flex: 1; min-width: 0; min-height: 44px; font-size: var(--fs-16); }
    .dli-pw-row button { min-height: 44px; flex: none; }
    .dli-wrong { color: var(--danger); margin: 0; }
    .dli-lock { display: inline-flex; color: var(--teal); }
    .dli-where { flex: 1 1 100%; color: var(--ink-2); font-size: var(--fs-14); }
    .dli-open .set-actions { margin-top: var(--s-4); justify-content: center; }
    .dli-open .dli-go { min-width: 220px; justify-content: center; }
  `,document.head.append(l)}
//# sourceMappingURL=dlicard.js.map
