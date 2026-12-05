import{esc as b,h as g,state as f,saveSettings as y,toast as S}from"../app.js";import{LANGUAGES as v,isLanguage as _,langAttrs as A}from"../languages.js";import{PROVIDERS as E}from"../definer.js";import{COMMON_WORDS as I,addCommonWords as L,commonWords as G}from"../commonwords.js";import{SPEAK_QUESTION as C,UI_LANGUAGES as h,UI_LANGUAGE_CODES as $,isUiLanguage as m,startTranslating as P,uiLanguage as x}from"../i18n.js";import{languagePicker as q,speakPicker as N}from"./langpicker.js";import{showKeyHelp as O}from"./keyhelp.js";import{openModal as U}from"./modal.js";import{feature as j,prototypeTaps as W}from"../prototype.js";export function deviceUiLanguage(o=typeof navigator>"u"?[]:navigator.languages||[navigator.language]){for(const e of o||[]){let s=String(e||"").toLowerCase().split(/[-_]/)[0];if(s==="fil"&&(s="tl"),m(s))return s}return"en"}function T(o){W(o,e=>{S(e),setTimeout(()=>location.reload(),1500)})}export async function chooseUiLanguage(o){const e=f.status.settings,s=m(e.ui_language)?e.ui_language:"en",r={ui_language:o};(!e.definer_language||e.definer_language===h[s].name)&&(r.definer_language=h[o].name);try{await y(r)}catch(n){throw S(n.message||"Couldn't change the language.",{error:!0}),n}x()!==o&&(x()==="en"?await P(o):location.reload())}export const needsOnboarding=o=>!o.onboarded||!_(o.study_language);let k=null;export function runOnboarding(){return k||=H().finally(()=>{k=null}),k}function B(o,e){const s=()=>f.status.settings;let r=m(s().ui_language)?s().ui_language:"",n=!1;function c(){o.body.innerHTML="",o.body.scrollTop=0,o.setTitle("Which language are you learning?");const d=g(`<div class="stack">
      <label class="ob-applang"><span>App language</span>
        <select>${$.map(i=>`<option value="${i}" lang="${i}"${i===(r||"en")?" selected":""}>${b(h[i].native)}</option>`).join("")}</select></label>
      <div id="ob-lang"></div>
      <p class="small muted">By continuing, you agree to Tamkeen's <a href="https://christiangilkey.github.io/tamkeen/terms.html" target="_blank" rel="noopener">Terms of Service</a> and <a href="https://christiangilkey.github.io/tamkeen/privacy.html" target="_blank" rel="noopener">Privacy Policy</a>.</p>
    </div>`);d.querySelector("select").onchange=async i=>{r=i.target.value;try{await chooseUiLanguage(r)}catch{return}c()},d.querySelector("#ob-lang").append(q("",async i=>{if(!n){n=!0;try{await y({study_language:i,onboarded:!0})}catch{n=!1;return}o.close(),window.dispatchEvent(new CustomEvent("tamkeen:onboarded",{detail:{lang:i,level:""}})),e({lang:i,level:""})}},{speaks:r||"en"})),o.body.append(d)}c(),T(o.el.querySelector("h2")),r||(r=deviceUiLanguage(),chooseUiLanguage(r).then(c,()=>{}))}function H(){return new Promise(o=>{const e=U({canClose:!1});if(j("quick_start")){B(e,o);return}e.el.querySelector(".modal-box").classList.add("ob-box");const s=()=>f.status.settings;let r=m(s().ui_language)?s().ui_language:"",n=_(s().study_language)&&s().study_language!==r?s().study_language:"",c=s().study_level||"",d=r?1:0;const i=()=>`<div class="ob-steps" aria-label="Step ${d+1} of 4">${[0,1,2,3].map(t=>`<i class="${t===d?"on":t<d?"done":""}"></i>`).join("")}</div>`,u=t=>{d=t,w()};function w(){if(e.body.innerHTML="",e.body.scrollTop=0,d===0){e.setTitle("");const t=g(`<div class="stack">
          <div class="ob-speak">${$.map(a=>`<p lang="${a}" dir="${h[a].dir}">${b(C[a])}</p>`).join("")}</div>
          <div id="ob-speak"></div>
          <div class="row ob-nav">${i()}<span class="spacer"></span>
            <button type="button" class="primary big" id="ob-next" ${r?"":"disabled"}><span class="ob-word">Next →</span><span class="ob-word ob-word-other" aria-hidden="true">Got it</span></button></div>
        </div>`);t.querySelector("#ob-speak").append(N(r,async a=>{r=a,n===a&&(n=""),t.querySelector("#ob-next").disabled=!1,await chooseUiLanguage(a)})),t.querySelector("#ob-next").onclick=()=>u(1),T(t.querySelector(".ob-speak")),e.body.append(t)}else if(d===1){e.setTitle("Which language are you learning?");const t=g(`<div class="stack">
          <div id="ob-lang"></div>
          <p class="small muted">This sets what the app listens for, how words are explained, and which way the text runs.
            You can change it later in Settings.</p>
          <p class="small muted">By continuing, you agree to Tamkeen's <a href="https://christiangilkey.github.io/tamkeen/terms.html" target="_blank" rel="noopener">Terms of Service</a> and <a href="https://christiangilkey.github.io/tamkeen/privacy.html" target="_blank" rel="noopener">Privacy Policy</a>.</p>
          <div class="row ob-nav">${i()}<span class="spacer"></span>
            <button type="button" class="ghost" id="ob-back">← Back</button>
            <button type="button" class="primary big" id="ob-next" ${n?"":"disabled"}><span class="ob-word">Next →</span><span class="ob-word ob-word-other" aria-hidden="true">Got it</span></button></div>
        </div>`);t.querySelector("#ob-lang").append(q(n,async a=>{n=a,t.querySelector("#ob-next").disabled=!1,await y({study_language:a})},{speaks:r})),t.querySelector("#ob-back").onclick=()=>u(0),t.querySelector("#ob-next").onclick=()=>u(2),e.body.append(t)}else if(d===2){const t=v[n].name;e.setTitle(`Have you already started learning ${t}?`);const a=g(`<div class="stack">
          <div class="ob-choices" role="radiogroup">
            <button type="button" class="ob-choice" role="radio" data-level="beginner" aria-checked="${c==="beginner"}">
              <strong>I'm a complete beginner</strong>
              <span class="small">Every word is new to me.</span></button>
            <button type="button" class="ob-choice" role="radio" data-level="started" aria-checked="${c==="started"}">
              <strong>I've already started</strong>
              <span class="small">Count the ${I} most common ${b(t)} words as words I already know,
                so the app doesn't treat them as new.</span>
              <span class="ob-sample ar" ${A(n)}></span></button>
          </div>
          <div class="row ob-nav">${i()}<span class="spacer"></span>
            <button type="button" class="ghost" id="ob-back">← Back</button>
            <button type="button" class="primary big" id="ob-next" ${c?"":"disabled"}><span class="ob-word">Next →</span><span class="ob-word ob-word-other" aria-hidden="true">Got it</span></button></div>
        </div>`);G(n).then(l=>{const p=v[n].unspaced?"、":v[n].dir==="rtl"?"، ":", ";l.length&&(a.querySelector(".ob-sample").textContent=`${l.slice(0,8).join(p)}…`)});for(const l of a.querySelectorAll(".ob-choice"))l.onclick=()=>{c=l.dataset.level;for(const p of a.querySelectorAll(".ob-choice"))p.setAttribute("aria-checked",String(p===l));a.querySelector("#ob-next").disabled=!1};a.querySelector("#ob-back").onclick=()=>u(1),a.querySelector("#ob-next").onclick=()=>u(3),e.body.append(a)}else{e.setTitle("Tap any word to see what it means");const t=Object.values(E).map(l=>l.short),a=g(`<div class="stack">
          <p>That works straight away: a free built-in dictionary shows the word's usual meanings.</p>
          <p>For more, add an <strong>AI key</strong>. Then Tamkeen also tells you what the word means <em>in that sentence</em>,
            with its grammar and idioms. An API key is a kind of password from an AI provider's website
            (${b(t.slice(0,-1).join(", "))} or ${b(t[t.length-1])}). You pay the provider directly, a fraction of a cent
            a word, and <strong>Gemini has a free allowance</strong>.</p>
          <p class="ob-where">Add a key now or later in <strong>Settings → Word definitions (AI)</strong>.</p>
          <p class="ob-helprow"><button type="button" id="ob-help">How do I get a key?</button></p>
          <div class="row ob-nav">${i()}<span class="spacer"></span>
            <button type="button" class="ghost" id="ob-back">← Back</button>
            <button type="button" class="primary big" id="ob-done"><span class="ob-word">Got it</span><span class="ob-word ob-word-other" aria-hidden="true">Next →</span></button></div>
        </div>`);a.querySelector("#ob-back").onclick=()=>u(2),a.querySelector("#ob-help").onclick=()=>{const l=s().definer_provider;O(s()[`llm_key_${l}`]?l:"gemini")},a.querySelector("#ob-done").onclick=async l=>{l.target.disabled=!0;try{c==="started"&&await L(n),await y({onboarded:!0,study_level:c})}catch{l.target.disabled=!1;return}e.close(),window.dispatchEvent(new CustomEvent("tamkeen:onboarded",{detail:{lang:n,level:c}})),o({lang:n,level:c})},e.body.append(a)}}w()})}
//# sourceMappingURL=onboarding.js.map
