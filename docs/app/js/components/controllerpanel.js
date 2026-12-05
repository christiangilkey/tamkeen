import{esc as L,h as A,toast as q}from"../app.js";import{t as u}from"../i18n.js";import{ACTIONS as D,AREAS as v,KIND_NAMES as z,actionFor as J,actionOf as I,assign as H,fullMap as O,inputName as Q,resetAction as V,resetArea as R}from"../padmap.js";import{captureInput as Y,cancelCapture as $,connectedPads as U,controllerSetting as h,legendOn as W,onPadInput as Z,onPads as ee,padStyle as T,reloadControllerSetting as te,saveControllerSetting as ne,setLegendOn as ae}from"../gamepad.js";import{controllerDiagram as se}from"./paddiagram.js";export function controllerSummary(){const r=U();return r.length?{text:u("{0} connected",j(r[0].kind))}:{text:"No controller connected"}}const j=r=>r==="generic"?"Controller":`${z[r]} controller`;function oe(){const r=new URLSearchParams(location.hash.split("?")[1]||"").get("show")||"",w=v.find(y=>`pad${y.id}`===r);if(w)return w.id;let s="";try{s=localStorage.getItem("padArea")||""}catch{}return v.some(y=>y.id===s)?s:v[0].id}export function controllerSection(r){const w=typeof navigator<"u"&&typeof navigator.getGamepads=="function";r.append(A(`<div class="stack">
    <section class="card set-card" data-find="padconnect">
      <h2>Controllers</h2>
      <div class="pad-list"></div>
      <p class="pad-last small muted" hidden></p>
      <details class="set-more pad-how" data-find="padhow"><summary><span>How to connect a controller</span></summary>
        <div class="set-more-body stack">
          <ol class="pad-steps">
            <li>Plug the controller in with a USB cable, or pair it over Bluetooth in your device's own settings (on Windows: Settings → Bluetooth & devices; on Android: Settings → Connected devices; on a Mac: System Settings → Bluetooth).</li>
            <li>With Tamkeen open, press any button on the controller. Tamkeen only sees a controller after one of its buttons has been pressed.</li>
            <li>Use it anywhere in the app. The D-pad moves a highlight, A presses, B goes back; each screen's own buttons are below.</li>
          </ol>
          <p class="set-hint">Xbox, PlayStation and Nintendo Switch Pro controllers work, and most others. Buttons are named the way they are printed on the controller connected.</p>
        </div>
      </details>
      <label class="check" data-find="padlegend"><input type="checkbox" class="pad-legend-on">
        <span>Show what the buttons do at the bottom of the screen, while the controller is in use</span></label>
    </section>
    <section class="card set-card pad-area" data-find="padvideo padreview padgeneral padscreens">
      <h2>Buttons</h2>
      <label class="pad-pick"><span>Screen</span> <select class="pad-screen"></select></label>
      <p class="set-hint pad-about"></p>
      <div class="pad-dia-slot"></div>
      <div class="pad-rows"></div>
      <div class="pad-shared" hidden><h3 class="pad-shared-h">The same on every screen</h3><div class="pad-shared-rows"></div>
        <p class="set-hint">Change these under “Everywhere”.</p></div>
      <div class="row pad-foot"><button type="button" class="ghost pad-reset-area">Reset these to the defaults</button>
        <button type="button" class="ghost pad-reset-all">Reset every screen</button></div>
    </section>
  </div>`));const s=e=>r.querySelector(e),y=s(".pad-area"),k=s(".pad-screen"),S=se();s(".pad-dia-slot").replaceWith(S.el);let a=oe(),c=null;for(const e of v){const t=document.createElement("option");t.value=e.id,t.textContent=e.title,k.append(t)}k.value=a,k.onchange=()=>{c&&$(),a=k.value;try{localStorage.setItem("padArea",a)}catch{}f()};const C=s(".pad-legend-on");C.checked=W(),C.onchange=()=>ae(C.checked);const B=()=>{C.checked=W()};window.addEventListener("padlegend",B);let E="";const x=()=>{const e=s(".pad-list"),t=o=>{o!==E&&(E=o,e.innerHTML=o)};if(!w){t(`<p class="set-hint">This browser can't read game controllers.</p>`);return}const n=U();if(!n.length){t('<p class="pad-none">No controller connected. Connect one, then press any of its buttons.</p>');return}t(n.map(o=>`<div class="pad-item"><span class="pad-dot" aria-hidden="true"></span>
      <div><div class="pad-kind">${L(j(o.kind))}</div><div class="small muted" translate="no">${L(o.id)}</div>
      ${o.standard?"":'<div class="small muted">Its buttons have no standard layout here, so they are numbered.</div>'}</div></div>`).join(""))},K=e=>T().kind!=="generic"&&T().standard&&/^b(\d|1[01]|16)$/.test(e),P=e=>{const{kind:t,standard:n}=T();return Q(e,t,n)},N=(e,t)=>{e.textContent=t?P(t):u("Not set"),t&&K(t)?e.setAttribute("translate","no"):e.removeAttribute("translate")},f=()=>{const e=O(h()),t=v.find(l=>l.id===a)||v[0];s(".pad-about").textContent=t.about,S.draw(e,a);const n=s(".pad-rows");n.innerHTML="";for(const l of D[a]){const p=e[a][l.id],b=p!==l.def,i=A(`<div class="pad-row">
        <span class="pad-act">${L(l.label)}</span>
        <button type="button" class="pad-key${p?"":" unset"}" data-area="${a}" data-action="${l.id}" title="Press, then press a button on the controller"></button>
        <button type="button" class="ghost icon pad-clear" title="No button for this" aria-label="Clear" ${p?"":"disabled"}>✕</button>
        <button type="button" class="ghost icon pad-default" title="Back to the default button" aria-label="Default" ${b?"":"disabled"}>↺</button>
      </div>`),g=i.querySelector(".pad-key");N(g,p),g.onclick=()=>F(a,l.id,g),i.querySelector(".pad-clear").onclick=()=>m(H(h(),a,l.id,"")),i.querySelector(".pad-default").onclick=()=>m(V(h(),a,l.id)),n.append(i)}const o=s(".pad-shared"),d=s(".pad-shared-rows");if(d.innerHTML="",a!=="general"){const l=new Set(Object.values(e[a]).filter(Boolean)),p=a==="typing"?["up","down","left","right"]:null;for(const b of D.general){const i=e.general[b.id];if(!i||l.has(i)||p&&!p.includes(b.id))continue;const g=A(`<div class="pad-row pad-row-shared"><span class="pad-act">${L(b.label)}</span><span class="pad-key pad-key-shared"></span></div>`);N(g.querySelector(".pad-key"),i),d.append(g)}}o.hidden=!d.children.length};async function m({setting:e,took:t},n="",o=""){try{await ne(e)}catch(d){q(d&&d.message?d.message:String(d),{error:!0})}if(t&&n){const d=I(n,t);q(u("{0} no longer does “{1}”.",P(o),d?u(d.label):t))}f()}async function F(e,t,n){if(c){const d=c.button===n;if($(),d)return}c={area:e,action:t,button:n},n.classList.add("waiting"),n.textContent=u("Press a button…");const o=await Y();if(!(!c||c.button!==n)){if(c=null,n.classList.remove("waiting"),!o){f();return}await m(H(h(),e,t,o),e,o)}}s(".pad-reset-area").onclick=()=>m({setting:R(h(),a),took:null}),s(".pad-reset-all").onclick=()=>m({setting:R(h(),""),took:null});const M=e=>{c&&e.key==="Escape"&&(e.preventDefault(),e.stopPropagation(),$())};document.addEventListener("keydown",M,!0);const G=ee(()=>{x(),c||f()}),X=Z(e=>{S.flash(e);const t=s(".pad-last");t.hidden=!1;const n=J(O(h()),a,e);t.textContent=u("Last button pressed: {0}",P(e)),n&&I(a,n)&&(t.title=u(I(a,n).label))});x(),f(),te().then(()=>{!c&&r.isConnected&&f()});const _=setInterval(x,2e3);return[()=>{clearInterval(_),G(),X(),$(),S.destroy(),document.removeEventListener("keydown",M,!0),window.removeEventListener("padlegend",B)}]}
//# sourceMappingURL=controllerpanel.js.map
