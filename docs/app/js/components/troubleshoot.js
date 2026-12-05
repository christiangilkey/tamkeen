import{esc as l,h as b,state as m}from"../app.js";import{PROVIDERS as d}from"../definer.js";import{STT_PROVIDERS as g}from"../stt.js";import{STATUS_PAGES as f,kindOf as h,troubleshooting as y}from"../trouble.js";import{openModal as k}from"./modal.js";const $=/\b(sk-[\w-]{6,}|gsk_\w{6,}|xai-[\w-]{6,}|AIza[\w-]{10,})/g,S=t=>String(t||"").replace($,"…");function v(t,o){const s=o==="stt"?g:d;if(t&&t.provider&&s[t.provider])return t.provider;const e=String(t&&t.message||t||"");for(const[u,i]of Object.entries(s))if(e.startsWith(i.label))return u;const a=m.status&&m.status.settings||{},n=o==="stt"?a.stt_provider:a.definer_provider;return s[n]?n:Object.keys(s)[0]}export function showTroubleshoot(t,{service:o="ai"}={}){const s=v(t,o),e=(o==="stt"?g:d)[s],a=h(typeof t=="string"?{message:t}:t)||"other",n=y(a,{stt:o==="stt"}),u=S(typeof t=="string"?t:t&&t.message),i=k({title:"Troubleshoot"}),c=r=>`<li><strong>${l(r.title)}</strong><span>${l(r.fix)}</span></li>`;i.body.append(b(`<div class="trouble stack">
    <p class="trouble-what"><strong>${l(n.heading)}</strong></p>
    ${u?'<p class="small muted trouble-said"></p>':""}
    <h3 class="trouble-h">Most likely</h3>
    <ol class="trouble-list">${n.likely.map(c).join("")}</ol>
    ${n.other.length?`<details class="trouble-more"><summary>Other common causes</summary>
      <ul class="trouble-list">${n.other.map(c).join("")}</ul></details>`:""}
    <div class="row trouble-links">
      <a class="btn key-get" href="${l(e.keyUrl)}" target="_blank" rel="noopener">${l(e.short)} key page ↗</a>
      ${f[s]?`<a class="btn" href="${l(f[s])}" target="_blank" rel="noopener">${l(e.short)} status page ↗</a>`:""}
    </div>
  </div>`));const p=i.body.querySelector(".trouble-said");return p&&(p.textContent=u),i}export function troubleshootButton(t,{service:o="ai"}={}){if(!h(typeof t=="string"?{message:t}:t))return null;const s=b('<button type="button" class="trouble-btn">Troubleshoot</button>');return s.onclick=e=>{e.stopPropagation(),showTroubleshoot(t,{service:o})},s}
//# sourceMappingURL=troubleshoot.js.map
