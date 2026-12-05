import{esc as t,h as g}from"../app.js";import{icon as y}from"../icons.js";import{t as o}from"../i18n.js";import{langAttrs as $}from"../languages.js";import{openModal as v}from"./modal.js";export function chooseWords(i,{lang:p=""}={}){return new Promise(f=>{let u=!1;const r=e=>{u||(u=!0,f(e))},l=i.length===1,a=v({title:o("Which word?"),onClose:()=>r(null)});a.el.querySelector(".modal-box").classList.add("sc-box","wc-box");const n=i.map(()=>0),c=$(p),m=g(`<div class="sc">
      <p class="sc-lead muted">${t(l?o("More than one word fits this meaning. Which one is the card for?"):o("More than one word fits these meanings. Which one is each card for?"))}</p>
      ${i.map((e,d)=>`<section class="sc-word" data-i="${d}">
          <div class="sc-head" dir="auto">${t(e.meaning)}</div>
          <div class="sc-opts" role="radiogroup" aria-label="${t(o("Words for {0}",e.meaning))}">
            ${e.words.map((s,h)=>`<button type="button" class="sc-opt" role="radio" data-v="${h}">
              <span class="sc-tick" aria-hidden="true">${y("check",18)}</span>
              <span class="sc-text"><span class="wc-word ar" ${c} style="font-size: var(--fs-20);font-weight: 600">${t(s.word)}</span>${s.reading&&s.reading!==s.word?` <span class="sc-pos muted" translate="no">${t(s.reading)}</span>`:""}${s.meaning?`<span class="wc-gloss muted" dir="auto" translate="no" style="display:block;font-size: var(--fs-14)">${t(s.meaning)}</span>`:""}</span>
            </button>`).join("")}
          </div>
        </section>`).join("")}
      <div class="sc-foot"><button type="button" class="primary sc-ok">${t(l?o("Use this word"):o("Use these words"))}</button></div>
    </div>`);a.body.append(m);const b=e=>{const d=Number(e.dataset.i);for(const s of e.querySelectorAll(".sc-opt")){const h=Number(s.dataset.v)===n[d];s.classList.toggle("on",h),s.setAttribute("aria-checked",h?"true":"false")}};for(const e of m.querySelectorAll(".sc-word")){const d=Number(e.dataset.i);for(const s of e.querySelectorAll(".sc-opt"))s.onclick=()=>{n[d]=Number(s.dataset.v),b(e)};b(e)}m.querySelector(".sc-ok").onclick=()=>{r([...n]),a.close()}})}export function askListLanguage({own:i="English",study:p="",count:f=0}={}){return new Promise(u=>{let r=!1;const l=c=>{r||(r=!0,u(c))},a=v({title:o("Which language are these words in?"),onClose:()=>l(null)});a.el.querySelector(".modal-box").classList.add("sc-box","wc-box");const n=g(`<div class="sc">
      <p class="sc-lead muted">${t(f===1?o("Tamkeen can't tell which language one line of the list is in."):o("Tamkeen can't tell which language {0} lines of the list are in.",f))}</p>
      <div class="sc-word"><div class="sc-head">${t(o("These are words in:"))}</div>
        <div class="sc-opts">
          <button type="button" class="sc-opt" data-v="native"><span class="sc-text"><span style="font-size: var(--fs-20);font-weight: 600">${t(i)}</span>
            <span class="muted" style="display:block;font-size: var(--fs-14)">${t(o("Their {0} words are found for you",p))}</span></span></button>
          <button type="button" class="sc-opt" data-v="foreign"><span class="sc-text"><span style="font-size: var(--fs-20);font-weight: 600">${t(p)}</span>
            <span class="muted" style="display:block;font-size: var(--fs-14)">${t(o("Their meanings are filled in for you"))}</span></span></button>
        </div>
      </div>
    </div>`);a.body.append(n);for(const c of n.querySelectorAll(".sc-opt"))c.onclick=()=>{l(c.dataset.v),a.close()}})}
//# sourceMappingURL=wordchoice.js.map
