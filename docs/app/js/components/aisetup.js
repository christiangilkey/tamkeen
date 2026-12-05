import{esc as d,platform as oe,state as ae,saveSettings as f}from"../app.js";import{LOOKUPS_PER_MILLION as se,PROVIDERS as m,SAME_MODEL as J,THINKING as ie,askMnemonicJson as de,centsPerMillion as le,cleanKey as D,define as re,definerModeOf as ce,keyProvider as me,mnemonicCents as pe,mnemonicConfig as q,modelFor as fe,thinkingFor as ue}from"../definer.js";import{langInfo as O,studyLanguage as g}from"../languages.js";import{downloadMeanings as ye,meaningsStatus as V,removeMeanings as he}from"../meanings.js";import{UI_LANGUAGES as Y,t as z,uiLanguage as ve}from"../i18n.js";import{makeMnemonics as ge,syllableLine as we}from"../review/mnemonic.js";import{readPrefs as ke}from"../review/freemnemonic.js";import{TOKENS_EVENT as Q,describeUsage as be,tokensToday as $e}from"../tokenuse.js";import{icon as xe}from"../icons.js";import"./settingsui.js";import{showKeyHelp as _e}from"./keyhelp.js";import{troubleshootButton as X}from"./troubleshoot.js";const h="__other__",Z=p=>`${le(p).toLocaleString()}¢ per million tokens`;export function aiSetup(p,{transport:H}){const r=()=>ae.status.settings,w=oe==="desktop"?"this computer":window.TAMKEEN_WEB===!0?"this browser":"this phone";p.classList.add("ai-card"),p.innerHTML=`
    <div class="ai-head"><h2>How words are explained</h2><span id="def-tag"></span></div>
    <div class="small muted ai-about">Tap a word to see what it means <em>in that sentence</em>. An AI provider writes the
      explanation, using your own key; you pay them directly, a fraction of a cent a word.
      <details><summary>What is sent, and where is my key kept?</summary>The word, its sentence and the sentences either
        side go to the provider you choose, and nowhere else. Your key is kept on ${w} and, if you use Google Drive sync, in the app's private folder in your own Google Drive, so your other devices have it too. It is never part of a data export.</details></div>
    <div class="def-modes" role="radiogroup" aria-label="How words are explained" data-find="mode">
      <label class="def-mode def-mode-ai">
        <span class="def-mode-row"><input type="radio" name="def-mode" value="ai">
          <span><strong>AI explanations</strong>
          <span class="small muted">The meaning in <em>this</em> sentence, its grammar and a translation. Needs an API key:
            a fraction of a cent a word (Gemini has a free allowance).</span></span></span>
      </label>
      <label class="def-mode def-mode-first">
        <span class="def-mode-row"><input type="radio" name="def-mode" value="dictionary_first">
          <span><strong>Dictionary first, AI when it has nothing <span class="badge">Recommended</span></strong>
          <span class="small muted">The built-in dictionary explains the words it has, free; your AI key is used only for the rest.</span></span></span>
      </label>
      <label class="def-mode def-mode-dict">
        <span class="def-mode-row"><input type="radio" name="def-mode" value="dictionary">
          <span><strong>No AI: built-in dictionary</strong>
          <span class="small muted">Free, and works offline. A word's usual meanings, but not which one fits the sentence.</span></span></span>
      </label>
    </div>
    <div class="def-dict" hidden>
      <div class="def-warn"><strong>AI explanations are strongly recommended.</strong> Real speech is full of words whose meaning
        depends on the sentence, slang and dialect a dictionary doesn't have, and transcription mistakes. With No AI you see
        a list of possible meanings and have to guess which one is meant.
        <button type="button" class="primary" id="def-to-ai">Use AI explanations</button></div>
      <div class="def-dict-row small" id="def-dict-row"></div>
    </div>
    <div class="ai-setup">
      <div class="ai-field ai-wide" data-find="key"><label for="def-provider">Provider</label>
        <select id="def-provider">${Object.entries(m).map(([e,t])=>`<option value="${e}">${d(t.label)}</option>`).join("")}</select></div>
      <div class="ai-field ai-wide"><label for="def-key">API key</label>
        <div class="ai-key" id="def-keyrow">
          <input type="password" id="def-key" autocomplete="off" spellcheck="false" placeholder="Paste your API key here">
          <button type="button" class="ghost" id="def-show">Show</button>
          <a class="btn key-get" id="def-get" target="_blank" rel="noopener"></a>
          <button type="button" id="def-stuck">I'm stuck</button>
        </div>
        <span class="small" id="def-key-note" role="status"></span></div>
      <div class="ai-field ai-test ai-wide"><button type="button" id="def-test">Test with an example</button></div>
      <div class="ai-wide small" id="def-test-result" role="status"></div>
      <details class="set-more ai-wide"><summary>${xe("chevron",16)}<span>More options</span></summary>
      <div class="set-more-body ai-more">
      <div class="ai-more-row">
        <div class="ai-field" data-find="aimodel"><span class="ai-label" id="def-model-label">Model</span>
          <div class="model-pick">
            <button type="button" class="model-btn" id="def-model" aria-haspopup="listbox" aria-expanded="false"></button>
            <div class="model-menu" id="def-model-menu" hidden>
              <div class="model-banner">1 million tokens ≈ ${se} definitions</div>
              <div role="listbox" aria-labelledby="def-model-label" id="def-model-list"></div>
              <div class="model-foot small muted">Tokens are the word-pieces an AI reads and writes. Prices are estimates
                for the mix a definition uses, from each provider's price list.</div>
            </div>
          </div>
          <input type="text" id="def-model-other" spellcheck="false" autocomplete="off" placeholder="Model name, exactly as the provider writes it" hidden></div>
        <div class="ai-field" data-find="explain"><label for="def-lang">Explain in</label>
          <input type="text" id="def-lang"></div>
      </div>
      <div class="ai-use small muted" data-find="usage">Tokens used today on ${w}: <strong id="def-use">0</strong>
        <span id="def-use-detail"></span></div>
      <div class="ai-mnemo" data-find="mnemonic">
        <div class="ai-mnemo-head"><strong>Mnemonic maker</strong>
          <span class="small muted">The sound-alike words on the back of a review card, each with a picture for the meaning. It uses the same key; less thinking answers sooner.</span></div>
        <div class="ai-mnemo-row">
          <div class="ai-field"><label for="mn-model">Model</label><select id="mn-model"></select></div>
          <div class="ai-field" id="mn-think-field"><label for="mn-think">Thinking</label>
            <select id="mn-think">${ie.map(e=>`<option value="${e.id}">${d(e.name)}${e.note?` (${d(e.note)})`:""}</option>`).join("")}</select></div>
          <div class="ai-field ai-test"><button type="button" id="mn-test">Try it</button></div>
        </div>
        <div class="small muted" id="mn-note"></div>
        <div class="small muted" id="mn-cost"></div>
        <div class="small" id="mn-test-result" role="status"></div>
        <div class="small muted" id="mn-taste" hidden><span></span> <button type="button" class="link" id="mn-taste-reset">Forget it</button></div>
      </div>
      </div></details>
    </div>`;const n=e=>p.querySelector(e),s=()=>n("#def-provider").value;n("#def-provider").value=m[r().definer_provider]?r().definer_provider:"claude",n("#def-lang").value=r().definer_language||"English";let c="";const u=()=>ce(r());function A(){const e=u()==="dictionary",t=u()==="dictionary_first";for(const o of p.querySelectorAll("input[name=def-mode]"))o.checked=o.value===u();p.querySelector(".def-mode-ai").classList.toggle("on",u()==="ai"),p.querySelector(".def-mode-first").classList.toggle("on",t),p.querySelector(".def-mode-dict").classList.toggle("on",e),n(".def-dict").hidden=!e&&!t,n(".def-warn").hidden=t,n(".ai-setup").hidden=e,e?E():L()}async function E(){u()==="dictionary"&&(n("#def-tag").className="pill",n("#def-tag").textContent="No AI");const e=g(),t=O(e).name||e,o=n("#def-dict-row");let a;try{a=await V(e)}catch(l){o.textContent=l.message;return}const i=Math.max(1,Math.round((a.bytes||0)/1e6));o.innerHTML=a.installed?`<span>✓ The ${d(t)} dictionary is on ${w} (${i} MB).</span> <button type="button" class="ghost" data-act="remove">Remove</button>`:u()==="dictionary_first"&&r()[`llm_key_${s()}`]?`<span>The ${d(t)} dictionary isn't on ${w} yet, so every word goes to the AI.</span>
         <button type="button" class="primary" data-act="get">Download (about ${i} MB)</button>`:`<span>The ${d(t)} dictionary isn't on ${w} yet, so tapped words can't be explained.</span>
         <button type="button" class="primary" data-act="get">Download (about ${i} MB)</button>`}n("#def-dict-row").addEventListener("click",async e=>{const t=e.target.closest("button[data-act]");if(!t)return;t.disabled=!0;const o=g();try{t.dataset.act==="get"?(t.textContent="Downloading…",await ye(o)):await he(o)}catch(a){n("#def-dict-row").append(Object.assign(document.createElement("div"),{className:"wb-error",textContent:a.message})),t.disabled=!1;return}E()});for(const e of p.querySelectorAll("input[name=def-mode]"))e.onchange=async()=>{if(await f({definer_mode:e.value}),A(),e.value!=="ai"){const t=await V(g()).catch(()=>null);t&&!t.installed&&n("#def-dict-row button[data-act=get]")?.click()}};n("#def-to-ai").onclick=async()=>{await f({definer_mode:"ai"}),A()};function L(){if(u()==="dictionary")return;const e=m[s()],t=!!r()[`llm_key_${s()}`],o=u()==="dictionary_first";o&&E(),n("#def-tag").className=t?"pill done":o?"pill":"req-tag",n("#def-tag").textContent=t?"✓ Set up":o?"Dictionary only":"Required",n("#def-keyrow").classList.toggle("need",!t),n("#def-get").textContent=t?"Get a new key ↗":`Get your ${e.short} API key ↗`,n("#def-get").href=e.keyUrl}const y=n("#def-model-menu"),k=n("#def-model");function R(){const e=m[s()],t=e.models.find(o=>o.id===c);k.innerHTML=t?`<span class="model-name">${d(t.name)}${t.id===e.defaultModel?' <span class="badge">Recommended</span>':""}</span>
         <span class="model-price">${d(Z(t))}</span><span class="model-caret" aria-hidden="true">▾</span>`:'<span class="model-name">Another model</span><span class="model-caret" aria-hidden="true">▾</span>',n("#def-model-list").innerHTML=e.models.map(o=>`
      <button type="button" role="option" class="model-opt" data-id="${d(o.id)}" aria-selected="${o.id===c}">
        <span class="model-name">${d(o.name)}${o.id===e.defaultModel?' <span class="badge">Recommended</span>':""}
          <span class="small muted">${d(o.note)}</span></span>
        <span class="model-price">${d(Z(o))}</span></button>`).join("")+`<button type="button" role="option" class="model-opt" data-id="${h}" aria-selected="${c===h}">
           <span class="model-name">Another model… <span class="small muted">type its name</span></span></button>`,n("#def-model-other").hidden=c!==h}function _(e){y.hidden=!e,k.setAttribute("aria-expanded",String(e)),e&&(y.querySelector("[aria-selected=true]")||y.querySelector(".model-opt")).focus()}k.onclick=()=>_(y.hidden);const U=e=>f({[`definer_model_${s()}`]:e===m[s()].defaultModel?"":e});y.addEventListener("click",async e=>{const t=e.target.closest(".model-opt");t&&(c=t.dataset.id,R(),_(!1),c===h?n("#def-model-other").focus():(k.focus(),await U(c)),I())}),y.addEventListener("keydown",e=>{const t=[...y.querySelectorAll(".model-opt")],o=t.indexOf(document.activeElement);e.key==="Escape"?(e.stopPropagation(),_(!1),k.focus()):(e.key==="ArrowDown"||e.key==="ArrowUp")&&(e.preventDefault(),t[(o+(e.key==="ArrowDown"?1:t.length-1))%t.length].focus())});const K=e=>{!y.hidden&&!e.target.closest(".model-pick")&&_(!1)};document.addEventListener("pointerdown",K,!0);function S(){const e=s(),t=fe(e,r());c=m[e].models.some(o=>o.id===t)?t:h,n("#def-model-other").value=c===h?t:"",n("#def-key").value=r()[`llm_key_${e}`]||"",n("#def-test-result").textContent="",n("#def-key-note").textContent="",R(),L()}S(),A();const b=n("#mn-model"),T=n("#mn-think"),j=()=>(c===h?n("#def-model-other").value.trim():c)||m[s()].defaultModel,F=()=>({provider:s(),key:D(n("#def-key").value),model:j()}),G=()=>({...r(),[`mnemonic_model_${s()}`]:b.value,mnemonic_effort:T.value}),ee=()=>q(F(),G()),B=(e,t)=>(m[e].models.find(o=>o.id===t)||{name:t}).name;function C(){const e=s(),t=m[e],o=r()[`mnemonic_model_${e}`]||"",a=q({provider:e,model:j()},{}).model,i=[`<option value="">${d(B(e,a))} (recommended)</option>`,`<option value="${J}">Same as word definitions</option>`,...t.models.filter(l=>l.id!==a).map(l=>`<option value="${d(l.id)}">${d(l.name)} (${d(l.note)})</option>`)];o&&o!==J&&!t.models.some(l=>l.id===o)&&i.push(`<option value="${d(o)}">${d(o)}</option>`),b.innerHTML=i.join(""),b.value=o,T.value=q({provider:e,model:""},r()).effort,I(),n("#mn-test-result").textContent=""}function I(){const e=ee(),t=ue(s(),e.model);n("#mn-think-field").hidden=!t.ok,n("#mn-note").textContent=t.ok?t.note:"This model doesn't take a thinking setting.";const o=m[s()].models.find(i=>i.id===e.model),a=o?pe(o):0;n("#mn-cost").textContent=o?a<.5?"Each press costs well under one US cent.":a<1.5?"Each press costs about one US cent.":`Each press costs about ${Math.round(a)} US cents.`:""}b.onchange=async()=>{await f({[`mnemonic_model_${s()}`]:b.value}),I()},T.onchange=()=>f({mnemonic_effort:T.value}),C();function W(){const e=ke(r().mnemonic_prefs),t=e.n;n("#mn-taste").hidden=!t&&!e.o.length&&!e.x.length,n("#mn-taste span").textContent=t===1?z("Without AI, the Mnemonic maker has learned from 1 of your choices."):z("Without AI, the Mnemonic maker has learned from {0} of your choices.",t)}W(),n("#mn-taste-reset").onclick=async()=>{await f({mnemonic_prefs:""}),W()},n("#mn-test").onclick=async e=>{const t=n("#mn-test-result");e.target.disabled=!0,await $(),t.textContent="Thinking…",t.style.color="";const o=O(g()),a=(Y[ve()]||Y.en).name,i=performance.now();let l="";try{const v=await ge({text:o.test.word},{ask:N=>de(F(),G(),N,H,ne=>{l=ne}),study:o.name,speaks:a}),x=we(v.pron),te=[...v.items,...v.parts].map(N=>N.keyword);t.textContent=`✓ ${((performance.now()-i)/1e3).toFixed(1)} s, ${B(s(),l)}: ${o.test.word}${x?` (${x})`:""} → ${te.join(" · ")||"–"}`,t.style.color="var(--teal)"}catch(v){t.textContent=v.message==="NO_KEY"?"Add your API key above first.":v.message,t.style.color="var(--danger)";const x=X(v);x&&t.append(" ",x)}finally{e.target.disabled=!1}},n("#def-provider").onchange=async()=>{await f({definer_provider:s()}),S(),C()};let M=0;async function $(){clearTimeout(M);const e=n("#def-key"),t=D(e.value);t!==e.value&&(e.value=t);const o=n("#def-key-note"),a=t.length>=20?me(t):"";if(!(t===(r()[`llm_key_${a||s()}`]||"")&&(!a||a===s())))try{a&&a!==s()?(n("#def-provider").value=a,await f({definer_provider:a,[`llm_key_${a}`]:t}),S(),C(),o.textContent=`That is a ${m[a].short} key, so the provider is now ${m[a].label}. Saved: press “Test with an example” to check it.`):(await f({[`llm_key_${s()}`]:t}),L(),o.textContent=t?"Saved. Press “Test with an example” to check it.":"Key removed."),o.style.color="var(--teal)"}catch(i){o.textContent=`The key couldn't be saved: ${i.message}`,o.style.color="var(--danger)"}}n("#def-key").addEventListener("input",e=>{clearTimeout(M),e.inputType==="insertFromPaste"||e.inputType==="insertFromDrop"?$():M=setTimeout($,600)}),n("#def-key").addEventListener("change",$),n("#def-model-other").onchange=e=>U(e.target.value.trim()),n("#def-lang").onchange=e=>f({definer_language:e.target.value.trim()||"English"}),n("#def-stuck").onclick=()=>_e(s()),n("#def-show").onclick=e=>{const t=n("#def-key");t.type=t.type==="password"?"text":"password",e.target.textContent=t.type==="password"?"Show":"Hide"},n("#def-test").onclick=async e=>{const t=n("#def-test-result");e.target.disabled=!0,await $(),n("#def-key-note").textContent="",t.textContent="Asking…",t.style.color="";const o=O(g()).test,a=performance.now();try{const i=await re({provider:s(),key:D(n("#def-key").value),model:c===h?n("#def-model-other").value.trim():c,language:n("#def-lang").value.trim()||"English"},{...o,lang:g()},H);t.textContent=`✓ Works (${((performance.now()-a)/1e3).toFixed(1)} s): ${o.word} = “${i.meaning}”`,t.style.color="var(--teal)"}catch(i){t.textContent=i.message,t.style.color="var(--danger)";const l=X(i);l&&t.append(" ",l),i.keyRejected&&(n("#def-keyrow").classList.add("need"),n("#def-tag").className="req-tag",n("#def-tag").textContent="Key not working")}finally{e.target.disabled=!1}};const P=()=>{const e=be($e());n("#def-use").textContent=e.tokens.toLocaleString(),n("#def-use-detail").textContent=`(${e.detail})`};return P(),window.addEventListener(Q,P),()=>{clearTimeout(M),document.removeEventListener("pointerdown",K,!0),window.removeEventListener(Q,P)}}
//# sourceMappingURL=aisetup.js.map
