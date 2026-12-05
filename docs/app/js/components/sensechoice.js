import{esc as c,h as $}from"../app.js";import{icon as h}from"../icons.js";import{t as o}from"../i18n.js";import{langAttrs as k}from"../languages.js";import{openModal as A}from"./modal.js";import{glossFor as S,meaningFor as m,showPos as q}from"../senses.js";const x=a=>({noun:o("Noun"),verb:o("Verb"),adj:o("Adjective"),adv:o("Adverb"),pron:o("Pronoun"),det:o("Determiner"),prep:o("Preposition"),conj:o("Conjunction"),intj:o("Exclamation"),particle:o("Particle"),phrase:o("Phrase"),num:o("Number")})[a]||a;export function chooseSenses(a,{lang:w=""}={}){return new Promise(v=>{let f=!1;const b=e=>{f||(f=!0,v(e))},l=a.length===1,i=A({title:l?o("Which meaning?"):o("Which meanings?"),onClose:()=>b(null)});i.el.querySelector(".modal-box").classList.add("sc-box");const t=a.map(()=>"0"),d=a.map(()=>""),y=k(w),p=$(`<div class="sc">
      <p class="sc-lead muted">${c(l?o("This word has more than one meaning. Which one is the card for?"):o("These words have more than one meaning. Which one is each card for?"))}</p>
      ${a.map((e,n)=>{const s=q(e.senses);return`<section class="sc-word" data-i="${n}">
          <div class="sc-head" ${y}>${c(e.word)}</div>
          <div class="sc-opts" role="radiogroup" aria-label="${c(o("Meaning of {0}",e.word))}">
            ${e.senses.map((r,g)=>`<button type="button" class="sc-opt" role="radio" data-v="${g}">
              <span class="sc-tick" aria-hidden="true">${h("check",18)}</span>
              <span class="sc-text">${c(r.text)}${s&&r.pos?` <span class="sc-pos muted">${c(x(r.pos))}</span>`:""}</span>
            </button>`).join("")}
            <button type="button" class="sc-opt" role="radio" data-v="all">
              <span class="sc-tick" aria-hidden="true">${h("check",18)}</span><span class="sc-text">${c(o("All of these"))}</span>
            </button>
            <label class="sc-opt sc-opt-own" data-v="own">
              <span class="sc-tick" aria-hidden="true">${h("check",18)}</span>
              <input type="text" class="sc-own" autocomplete="off" placeholder="${c(o("My own meaning"))}" aria-label="${c(o("Your own meaning for {0}",e.word))}">
            </label>
          </div>
        </section>`}).join("")}
      <div class="sc-foot"><button type="button" class="primary sc-ok">${c(l?o("Add the card"):o("Add the cards"))}</button></div>
    </div>`);i.body.append(p);const u=e=>{const n=Number(e.dataset.i);for(const s of e.querySelectorAll(".sc-opt")){const r=s.dataset.v===t[n];s.classList.toggle("on",r),s.hasAttribute("role")&&s.setAttribute("aria-checked",r?"true":"false")}e.querySelector(".sc-own").placeholder=t[n]==="own"?o("Type the meaning"):o("My own meaning")};for(const e of p.querySelectorAll(".sc-word")){const n=Number(e.dataset.i);for(const s of e.querySelectorAll(".sc-opt"))s.onclick=()=>{t[n]=s.dataset.v,u(e),t[n]==="own"&&e.querySelector(".sc-own").focus()};e.querySelector(".sc-own").oninput=s=>{d[n]=s.target.value},e.querySelector(".sc-own").onfocus=()=>{t[n]!=="own"&&(t[n]="own",u(e))},u(e)}p.querySelector(".sc-ok").onclick=()=>{const e=a.map((n,s)=>m(n.senses,t[s],d[s])||m(n.senses,"0"));e.glosses=a.map((n,s)=>t[s]==="own"||t[s]==="all"?"":S(n.senses,m(n.senses,t[s],d[s])?t[s]:"0")),b(e),i.close()}})}
//# sourceMappingURL=sensechoice.js.map
