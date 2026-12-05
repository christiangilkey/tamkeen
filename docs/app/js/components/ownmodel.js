import{icon as d}from"../icons.js";import{languageModelInfo as u}from"../stt.js";const a=o=>String(o??"").replace(/[&<>"']/g,e=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"})[e]),$=o=>`${o.toFixed(1)}%`;export function ownModelPanel(o,{phone:e=!1,ready:n=!1,blockedText:i=""}={}){const s=u(o);if(!s)return"";const p=Math.ceil(Math.max(...s.tests.flatMap(t=>[t.own,t.cloud]))/5)*5,l=(t,r,m)=>`
    <div class="stt-bar-row">
      <span class="stt-bar-name">${a(t)}</span>
      <span class="stt-bar-area"><i class="stt-bar ${m}" style="--w:${(r/p).toFixed(3)}" aria-hidden="true"></i><span class="stt-bar-val">${$(r)}</span></span>
    </div>`,c=s.cloud?e?s.phone:n?s.ready:s.desktop:i;return`
    <div class="stt-own" data-find="ownmodel" data-model="${a(s.model)}">
      <div class="stt-own-head">
        <span class="stt-own-ico">${d("audio",22)}</span>
        <h3>${a(s.headline)}</h3>
        <p>${a(s.about)}</p>
      </div>
      <div class="stt-chart">
        <p class="stt-chart-title">Characters wrong, lower is better</p>
        ${s.tests.map(t=>`<div class="stt-bars">
          <p class="stt-bars-label">${a(t.label)}</p>
          ${l(s.ownName,t.own,"own")}
          ${l("Whisper large-v3 (Groq's model)",t.cloud,"cloud")}
        </div>`).join("")}
      </div>
      ${Object.values(s.notes).map(t=>`<p class="stt-own-note">${a(t)}</p>`).join("")}
      ${s.unmeasured?`<p class="stt-own-note">${a(s.unmeasured)}</p>`:""}
      ${c?`<p class="stt-own-do" role="note">${d(s.cloud?n&&!e?"check":"import":"computer",18)}<span>${a(c)}</span></p>`:""}
      <details class="set-info"><summary>How this was measured</summary><p>${a(s.how)}</p></details>
    </div>`}
//# sourceMappingURL=ownmodel.js.map
