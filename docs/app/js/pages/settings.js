import{taskTargetCard as G}from"../components/tasktarget.js";import{api as g,checkForUpdate as P,esc as d,h as c,on as D,toast as f,saveSettings as m}from"../app.js";import{icon as $}from"../icons.js";import{aiSetup as M}from"../components/aisetup.js";import{freeHelpersCard as R}from"../components/freehelpers.js";import{dliCard as N,dliSummary as q}from"../components/dlicard.js";import{teachCard as U}from"../components/dliteach.js";import{adminCard as z}from"../dliwords.js";import{sttSetup as V}from"../components/sttsetup.js";import{voiceSetup as W,voiceSummary as j}from"../components/voicesetup.js";import{pictureSettings as F}from"../components/picturesettings.js";import{waitingForComputer as H}from"../cardvoice.js";import{cardLanguage as Y}from"../voiceplay.js";import{STT_EVENT as x,testKey as B,usageToday as _}from"../transcribe-service.js";import{STT_PROVIDERS as Z,sttConfig as K}from"../stt.js";import{PROVIDERS as v,definerModeOf as X}from"../definer.js";import{commonWordsButton as J}from"../commonwords.js";import{accountSection as Q}from"../components/account.js";import{ankiSyncPanel as ee}from"../components/ankisync.js";import{gameOn as te,gameSwitch as ae}from"../components/gameswitch.js";import{prototypeTaps as ne}from"../prototype.js";import{resetSection as ie}from"../components/resetapp.js";import{licensesFold as oe}from"../components/licenses.js";import{contactCard as se}from"../components/contact.js";import{parkAll as re}from"../reset.js";import{speakPicker as ce}from"../components/langpicker.js";import{learningList as de,learningSettings as le,learningSummary as pe}from"../components/langswitch.js";import{chooseUiLanguage as ue}from"../components/onboarding.js";import{UI_LANGUAGES as he,isUiLanguage as y}from"../i18n.js";import{dictionariesRow as me}from"../lexicon/seen.js";import{vowelsRow as ge}from"../vowels.js";import{readingsRow as fe}from"../lexicon/readings.js";import{langAttrs as A,langInfo as w,studyLanguage as k}from"../languages.js";import{pageSize as T,pageSizeLabel as E,PAGE_SIZE_MAX as ve,PAGE_SIZE_MIN as ye}from"../textsize.js";import{TARGET_NAMES as we,taskTarget as ke}from"../review/sendtask.js";import{transport as be}from"../define-service.js";import{signIn as Se,signOut as $e}from"../drive.js";import{isIOS as p,isNative as xe,isWeb as s}from"../native.js";import{settings as u}from"../store.js";import{syncNow as C,syncState as I}from"../sync.js";import{resetTours as _e}from"../components/tour.js";import{controllerSection as Ae,controllerSummary as Te}from"../components/controllerpanel.js";import{SECTIONS as Ee,confirmBox as Ce,findsFor as Ie,moreOptions as Le,revealFind as Oe,sectionOfFind as Ge,sectionPage as Pe,settingsHome as De}from"../components/settingsui.js";const h=!p&&!s,L=!p&&typeof navigator<"u"&&typeof navigator.vibrate=="function"&&(!s||typeof matchMedia=="function"&&matchMedia("(pointer: coarse)").matches),Me={system:"System",light:"Light",dark:"Dark"},b={system:"System theme",light:"Light theme",dark:"Dark theme"},O={apps:s?"Google Calendar, Google Tasks and Onyx.":h?"AnkiDroid, Google Calendar, Google Tasks and Onyx.":"Google Calendar, Google Tasks and Onyx.",data:s?"Starting again, the privacy policy and licenses.":"Updates, starting again, the privacy policy and licenses."};function Re(a){if(!a)return"never";const e=Math.round(Date.now()/1e3-a);return e<60?"just now":e<3600?`${Math.round(e/60)} min ago`:new Date(a*1e3).toLocaleString()}export async function render(a,{query:e}={}){const i=e&&e.get("show")||"",t=e&&e.get("s")||Ge(i);if(!Ee.some(r=>r.id===t)||t==="getapp"&&!s){Ne(a);return}const{body:n}=Pe(a,t,{about:O[t]}),o=await qe[t](n)||[];return Oe(a,i),()=>o.forEach(r=>r())}function Ne(a){const e=u,i=y(e.ui_language)?e.ui_language:"en";De(a,{abouts:O,finds:Ie({phone:!0,android:h,ios:p,web:s,vibrates:L},k()),hide:s?[]:["getapp"],summaries:{languages:()=>[{text:pe(de(e))},{text:`App in ${he[i].native}`}],dli:()=>q(e),words:()=>{const t=X(e);if(t==="dictionary")return{text:"No AI: built-in dictionary"};const n=v[e.definer_provider]?e.definer_provider:"claude";return t==="dictionary_first"?{text:e[`llm_key_${n}`]?`Dictionary first, then ${v[n].short}`:"Built-in dictionary (no AI key yet)"}:e[`llm_key_${n}`]?{text:`AI explanations with ${v[n].short}`}:{text:"Needs an API key",warn:!0}},listening:()=>{const t=K(e);return t.on?{text:`${Z[t.provider].label} writes the transcripts`}:t.mode==="cloud"?{text:"Cloud transcription needs a key",warn:!0}:{text:"Your computer writes the transcripts"}},voices:async()=>j(e,{waiting:H(await g("/vocab"),Y,e).count}),controller:()=>Te(),look:()=>[{text:s?b.dark:b[e.theme]||b.system},{text:te()?"Game features on":"Game features off"}],account:()=>e.signed_in?I.state==="error"?{text:"Last sync failed",warn:!0}:{text:e.google_email?`Google Drive: ${e.google_email}`:"Google Drive: connected"}:{text:"Google Drive: not connected"},apps:async()=>{const t=[{text:`Review to-do: ${we[ke()]}`}],n=h?await g("/anki/sync/status").catch(()=>null):null;return n&&n.enabled&&t.unshift({text:"AnkiDroid sync on"}),t},data:async()=>{if(s)return null;const{APP_VERSION:t}=await import("../version.js");return{text:`Version ${t}`}}}})}const qe={getapp:Ke,languages:Ve,dli:ze,words:We,listening:je,voices:Fe,look:He,controller:Ae,account:Ye,apps:Be,data:Xe,contact:Ue};async function Ue(a){const{APP_VERSION:e}=await import("../version.js");a.append(se({version:e,device:p?"iPhone":s?"the web app":"Android"}))}function ze(a){return[N(a),U(a),z(a)]}function Ve(a){const e=u,i=k();a.append(c(`<div>
    <section class="card set-card" data-find="speak">
      <h2>Language I speak</h2>
      <p class="set-hint">The app's buttons and messages are shown in this language, and words are explained in it.</p>
      <div id="ui-lang"></div>
    </section>
    <section class="card set-card" data-find="learn">
      <h2>Languages I'm learning</h2>
      <p class="set-hint">Tick each language you're learning: the switch at the top of the screen lists them, here and on your other devices.
        The one you're studying now is used for web pages you import here, for word explanations and for anything transcribed from this phone.</p>
      <div id="study-lang"></div>
      ${Le('<div id="basics" data-find="basics"></div>')}
    </section>
    <section class="card set-card" id="reading-card" data-find="reading">
      <h2>Reading help</h2>
      <p class="set-hint">${d(`Extras for reading ${w(i).name}.`)}</p>
      <div id="reading"></div>
    </section>
  </div>`));const t=l=>a.querySelector(l);t("#ui-lang").append(ce(y(e.ui_language)?e.ui_language:"en",async l=>{try{await ue(l)}finally{window.dispatchEvent(new HashChangeEvent("hashchange"))}})),t("#study-lang").append(le({speaks:y(e.ui_language)?e.ui_language:"en"})),t("#basics").append(J(i));const n=[me(i),ge(i),fe(i)];t("#reading").append(...n);const o=()=>{t("#reading-card").hidden=n.every(l=>l.hidden)};o();const r=new MutationObserver(o);return n.forEach(l=>r.observe(l,{attributes:!0,attributeFilter:["hidden"]})),[()=>r.disconnect()]}function We(a){return a.append(c('<section class="card" id="definer"></section>')),[M(a.querySelector("#definer"),{transport:be}),R(a)]}function je(a){return a.append(c('<section class="card" id="stt"></section>')),[V(a.querySelector("#stt"),{test:B,usage:()=>_(),onUsage:e=>{const i=()=>e(_());return window.addEventListener(x,i),()=>window.removeEventListener(x,i)}})]}function Fe(a){return a.append(c('<section class="card" id="voices"></section>')),[F(a),W(a.querySelector("#voices"),{words:()=>g("/vocab")})]}function He(a){const e=u,i=k();a.append(c(`<div>
    ${s?"":`<section class="card set-card" data-find="theme">
      <h2>Theme</h2>
      <div class="set-seg" role="radiogroup" aria-label="Theme">${Object.entries(Me).map(([n,o])=>`
        <label><input type="radio" name="theme" value="${n}" ${(e.theme||"system")===n?"checked":""}><span>${o}</span></label>`).join("")}
      </div>
    </section>`}
    <section class="card set-card" data-find="textsize">
      <h2>Text size</h2>
      <p class="set-hint">For the language you're learning. The example shows how big it will be.</p>
      <div class="set-slider"><label for="font">Podcasts &amp; videos</label>
        <input type="range" id="font" min="16" max="56" value="${e.font_size}"><output id="font-val">${e.font_size}px</output></div>
      <div class="set-sample ar" ${A(i)} style="font-size:var(--ar-size);line-height:2">${d(w(i).sample)}</div>
      <div class="set-slider"><label for="page-font">Pages &amp; books</label>
        <input type="range" id="page-font" min="${ye}" max="${ve}" value="${T(e.page_font_size)}"><output id="page-font-val">${E(e.page_font_size)}</output></div>
      <div class="set-sample ar reader-sample" ${A(i)}>${d(w(i).pageSample)}</div>
    </section>
    ${L?`<section class="card set-card" data-find="haptics">
      <h2>Vibration</h2>
      <label class="check"><input type="checkbox" id="haptics" ${e.haptics!==!1?"checked":""}>
        <span>Vibrate lightly when I tap a word or save one</span></label>
    </section>`:""}
    <section class="card" id="game-switch" data-find="game"></section>
    <section class="card set-card" data-find="guides">
      <h2>Page guides</h2>
      <p class="set-hint">The first time you open Games, Content, Vocab and Friends, a short guide shows what each button does. The ? at the top of any screen shows its guide whenever you like.</p>
      <div class="row"><button type="button" id="guides-again">Show the guides again</button><span class="small muted" id="guides-done"></span></div>
    </section>
  </div>`));const t=n=>a.querySelector(n);return t("#guides-again").onclick=()=>{_e(),t("#guides-done").textContent="They'll show the next time you open each page."},t("#haptics")&&(t("#haptics").onchange=n=>m({haptics:n.target.checked})),a.querySelectorAll("input[name=theme]").forEach(n=>n.onchange=()=>m({theme:n.value})),t("#font").oninput=n=>{t("#font-val").textContent=`${n.target.value}px`,m({font_size:Number(n.target.value)})},t("#page-font").oninput=n=>{const o=T(n.target.value);t("#page-font-val").textContent=E(o),m({page_font_size:o})},ae(t("#game-switch")),[]}function Ye(a){a.append(c(`<section class="card set-card stack" data-find="drive">
    <h2>Google account</h2>
    <p class="set-hint">Your podcasts, transcripts and vocab are shared with your computer through a private app folder
      in your own Google Drive.</p>
    <div id="account"></div>
    <details class="set-info"><summary>Who transcribes what I add here?</summary>Unless a cloud provider is chosen in
      Listening &amp; transcripts, transcription happens on your computer: tap "Transcribe" here and it will do it on its next sync.</details>
  </section>`)),a.append(Q());const e=a.querySelector("#account");function i(t=I){if(!u.signed_in){e.innerHTML=`<div class="set-state"><span class="pill">Not signed in</span>
        <button type="button" class="primary" id="login">Sign in with Google</button></div>
        ${xe||s?"":'<p class="small muted">Sign-in works in the installed app.</p>'}`,e.querySelector("#login").onclick=async o=>{o.target.disabled=!0;try{const r=await Se();f(`Signed in as ${r}`),i(),C()}catch(r){f(r.message,{error:!0}),o.target.disabled=!1}};return}const n=t.state==="syncing";e.innerHTML=`<div class="set-state"><span class="pill done">Signed in</span> <strong>${d(u.google_email)}</strong></div>
      <div class="small ${t.state==="error"?"":"muted"}" style="margin-top:8px;${t.state==="error"?"color:var(--danger)":""}">
        ${t.state==="error"?`Sync failed: ${d(t.error)}`:n?"Syncing…":`Last synced ${Re(t.last_sync)}`}</div>
      <div class="set-actions"><button type="button" id="sync-now" ${n?"disabled":""}>Sync now</button>
        <button type="button" class="ghost danger" id="logout">Sign out</button></div>`,e.querySelector("#sync-now").onclick=()=>C(),e.querySelector("#logout").onclick=async()=>{await Ce("Sign out of Google?","Your library stays on this phone; it just stops syncing.",{ok:"Sign out",danger:!0})&&(await $e(),i())}}return i(),[D("sync",i)]}function Be(a){return a.append(c(`<div>
    ${h?`<section class="card set-card stack" data-find="anki">
      <h2>AnkiDroid (optional)</h2>
      <div id="anki-sync" class="stack"></div>
    </section>`:""}
    <section class="card" id="task-target" data-find="tasks"></section>
  </div>`)),G(a.querySelector("#task-target")),h?[ee(a.querySelector("#anki-sync"))]:[]}const S="https://github.com/christiangilkey/tamkeen/releases",Ze=[{name:"Windows",file:"Windows-Setup.exe",how:"Run the installer."},{name:"Mac",file:"macOS-AppleSilicon.dmg",how:"For Macs with Apple chips (M1 and later)."},{name:"Linux",file:"Linux-x86_64.AppImage",how:"Make the file runnable, then open it."},{name:"Android",phone:!0,file:"Android.apk",how:"Open the file on your phone and allow the install."},{name:"iPhone",phone:!0,file:"iPhone.ipa",how:"Open the file with AltStore (Tamkeen isn't in the App Store)."}];async function Ke(a){const{APP_VERSION:e}=await import("../version.js"),i=/^\d+\.\d+\.\d+$/.test(e),t=n=>i?`${S}/download/v${e}/Tamkeen-${e}-${n.file}`:`${S}/latest`;a.append(c(`<div>
    <section class="card set-card stack" data-find="getapp">
      <h2>Get the app</h2>
      <p class="set-hint">The web app works like the app, with a few things that need Tamkeen on your phone or computer.
        Sign in to Google Drive in both and your library follows you.</p>
      <h3 class="getapp-h">What you get with the app</h3>
      <ul class="getapp-gains">
        <li>Reels from your Instagram saves and collections, and reels with a song from Instagram's music library</li>
        <li>YouTube videos that YouTube blocks for the web app (it often does for music)</li>
        <li>A built-in web browser: import any web page, and find the moment a word is said in a video</li>
        <li>Two-way Anki sync: the Anki add-on on a computer, AnkiDroid on Android</li>
        <li>On a computer: transcripts written for free with no key, Arabic vowel marks, voices that work offline, and backups of your whole library</li>
        <li>A light theme</li>
      </ul>
      <nav class="set-list" aria-label="Downloads">${Ze.map(n=>`
        <a class="set-row" href="${d(t(n))}" target="_blank" rel="noopener">
          <span class="set-ico">${$(n.phone?"link":"computer",22)}</span>
          <span class="set-text"><span class="set-name">${d(n.name)}</span><span class="set-sum">${d(n.how)}</span></span>
          <span class="set-chev">${$("chevron",18)}</span></a>`).join("")}</nav>
      <div><a class="btn" href="${S}/latest" target="_blank" rel="noopener">All downloads</a></div>
    </section>
  </div>`))}function Xe(a){a.append(c(`<div>
    <section class="card set-card stack" data-find="updates" ${s?"hidden":""}>
      <h2>Updates</h2>
      <div class="row"><span id="app-version"></span><span class="spacer"></span>
        <button type="button" id="check-updates">Check for updates</button></div>
      <div class="small muted" id="update-result"></div>
    </section>
    <section class="card set-card stack" data-find="whatis">
      <h2>What is Tamkeen</h2>
      <span class="small muted">A guide to the app, what makes it different, and the research behind it (in English).</span>
      <div class="row">
        <button type="button" data-whatis="howto">How to use Tamkeen</button>
        <button type="button" data-whatis="special">What makes Tamkeen special</button>
        <button type="button" data-whatis="studies">Supporting studies</button></div>
    </section>
    <section class="card set-card stack" data-find="changelog">
      <h2>Changelog</h2>
      <div class="row"><span class="small muted">What changed in every version (in English).</span><span class="spacer"></span>
        <button type="button" id="open-changelog">Open</button></div>
    </section>
    <section class="card" id="reset-app" data-find="reset"></section>
    <section class="card set-card stack" data-find="about privacy">
      <h2>About Tamkeen</h2>
      <p class="set-hint">Tamkeen ${s?"on the web":p?"for iPhone":"for Android"} ·
        <a href="https://christiangilkey.github.io/tamkeen/privacy.html" target="_blank" rel="noopener">Privacy policy</a> ·
        <a href="https://christiangilkey.github.io/tamkeen/terms.html" target="_blank" rel="noopener">Terms of service</a> ·
        <a href="https://christiangilkey.github.io/tamkeen/cookies.html" target="_blank" rel="noopener">Cookie notice</a> ·
        <a href="https://github.com/christiangilkey/tamkeen" target="_blank" rel="noopener">Source code</a></p>
    </section>
  </div>`));const e=t=>a.querySelector(t),i=async(t,n)=>{const o=await fetch(t);if(!o.ok)throw new Error(String(o.status));return n==="json"?o.json():o.text()};a.querySelector('[data-find~="about"]').append(oe({list:()=>i("licenses/index.json","json"),text:t=>i(`licenses/${encodeURIComponent(t)}`,"text")})),ie(e("#reset-app"),re),import("../version.js").then(({APP_VERSION:t})=>{e("#app-version").textContent=`Version ${t}`}).catch(()=>{}),ne(s?a.querySelector('[data-find~="about"] h2'):e("#app-version"),f),e("#open-changelog").onclick=()=>import("../components/changelog.js").then(t=>t.openChangelog());for(const t of document.querySelectorAll("[data-whatis]"))t.onclick=()=>import("../components/whatis.js").then(n=>n.openWhatIs(t.dataset.whatis));return e("#check-updates").onclick=async()=>{const t=e("#update-result"),n=e("#check-updates");n.disabled=!0,t.textContent="Checking…";const o=await P({manual:!0});n.disabled=!1,t.textContent=o.error?o.error:o.available?`Version ${o.latest} is available: tap Update now in the box that just opened.`:`You're up to date (${o.current}).`},[]}
//# sourceMappingURL=settings.js.map
