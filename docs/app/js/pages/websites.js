import{api as E,esc as u,h as M,on as D,openBrowser as v,toast as c}from"../app.js";import{newsFor as _}from"../browser-home.js";import{shortAddress as z,typedSite as g}from"../browser-sites.js";import{openModal as B}from"../components/modal.js";import{icon as w}from"../icons.js";import{langInfo as H,studyLanguage as Y}from"../languages.js";import{importUrl as j}from"../pageimport.js";import{importVideo as K,videoId as V}from"../youtube.js";import{pageGuide as W}from"../components/tour.js";const G=a=>{try{return new URL(a).hostname.replace(/^www\./,"")}catch{return""}},J=a=>`https://www.google.com/s2/favicons?sz=64&domain=${encodeURIComponent(G(a))}`,S=a=>a.title||G(a.url);export function render(a){return renderSites(a)}export async function renderSites(a,{web:d=null}={}){const $=Y(),q=H($).name||"",x=_($),N=d?d.notes||[]:["Open a site, find an article, then press the <strong>round teal button</strong> at the bottom right to read it with every word clickable."];a.innerHTML=`<div class="page sites-page">
    <div class="disc-head">
      <a class="btn ghost" href="#/library?show=pages" title="Back to the library">←</a>
      <div class="meta"><h1>Read the web in ${u(q)}</h1>
        ${N.map(e=>`<div class="small muted">${e}</div>`).join("")}</div>
    </div>
    <form class="card sites-import">
      <input type="text" inputmode="url" placeholder="Paste a website address" aria-label="Website address" autocomplete="off" required>
      <button class="primary" type="submit">Import</button>
    </form>
    <form class="sites-search" role="search">
      <input type="search" placeholder="Search Google" aria-label="Search Google" dir="auto" autocomplete="off" required>
      <button type="submit">${w("search",18)} Search</button>
    </form>
    <section class="sites-sec">
      <div class="sites-sec-head"><h2>Your saved sites</h2>
        <button type="button" class="sites-add">${w("plus",18)} Add a site</button></div>
      <div class="sites-grid sites-saved"></div>
      <p class="small muted sites-empty" hidden>Nothing saved yet. Add any page you like, to open it in one tap.</p>
    </section>
    ${x.length?`<section class="sites-sec">
      <div class="sites-sec-head"><h2>News in ${u(q)}</h2></div>
      <div class="sites-grid sites-news"></div>
    </section>`:""}
  </div>`;const n=a.querySelector(".sites-page");W("sites",n,[{target:".sites-import",title:"Paste an address",text:"Paste the address of any page to read it here, with every word tappable."},{target:".sites-search",title:"Search the web",text:"Search Google, then open a result to read it in Tamkeen."},{target:".sites-add",title:"Save a site",text:"Keep a site you read often, to open it in one tap."},{target:".sites-news",title:"News",text:"News sites in the language you're learning."}]);const h=n.querySelector(".sites-import"),f=h.querySelector("input");let m=[];function C(e,{saved:t=!1,note:s="",easy:o=!1}={}){const r=S(e),i=M(`<div class="site-tile${t?" saved":""}">
      <a href="${u(e.url)}" ${d?'target="_blank" rel="noopener noreferrer"':'rel="noreferrer"'}>
        <span class="site-ico">${u([...r][0]||"")}</span>
        <span class="site-txt"><strong class="site-name"><bdi dir="auto">${u(r)}</bdi></strong>
          <span class="site-note">${o?'<span class="site-easy">Easier</span> ':""}<span${t?' dir="ltr" translate="no"':""}>${u(s)}</span></span></span>
      </a>
      ${t?`<button type="button" class="ghost icon site-rm" title="Take this site off your saved sites"
        aria-label="Take ${u(r)} off your saved sites">${w("close",16)}</button>`:""}
    </div>`);i.dataset.url=e.url;const l=document.createElement("img");return l.alt="",l.loading="lazy",l.referrerPolicy="no-referrer",l.onload=()=>l.classList.add("on"),l.onerror=()=>l.remove(),l.src=J(e.url),i.querySelector(".site-ico").append(l),i}function k(){n.isConnected&&(n.querySelector(".sites-saved").replaceChildren(...m.map(e=>C(e,{saved:!0,note:z(e.url)}))),n.querySelector(".sites-empty").hidden=m.length>0)}async function L(){try{m=(await E("/browser/sites")).sites||[]}catch(e){console.warn("Couldn't read the saved sites",e)}k()}async function y(e,t){m=(await E("/browser/sites",{method:"POST",body:{url:e.url,title:e.title||"",on:t}})).sites||[],k()}const T=n.querySelector(".sites-news");T&&T.append(...x.map(e=>C({url:e.url,title:e.name},{note:e.note.replace(/^Easier:?\s*/,""),easy:e.easy}))),n.addEventListener("click",e=>{const t=e.target.closest(".site-rm");if(t){e.preventDefault(),O(t.closest(".site-tile").dataset.url);return}const s=e.target.closest(".site-tile a");!s||d||(e.preventDefault(),v(s.closest(".site-tile").dataset.url).catch(o=>c(o.message||"Couldn't open the browser.",{error:!0})))});async function O(e){const t=m.find(s=>s.url===e);if(t)try{await y(t,!1),c(`Took “${S(t)}” off your saved sites.`,{action:{label:"Undo",run:()=>y(t,!0).catch(s=>c(s.message,{error:!0}))}})}catch(s){c(s.message||"Couldn't change your saved sites.",{error:!0})}}n.querySelector(".sites-add").onclick=()=>P(g(f.value)?f.value.trim():"");function P(e){const t=B({title:"Add a site"});t.el.querySelector(".modal-box").classList.add("sites-add-box"),t.body.innerHTML=`<form class="sites-add-form">
        <label><span>Address</span>
          <input type="text" inputmode="url" class="sa-url" placeholder="example.com/news" autocomplete="off" required></label>
        <label><span>Name (optional)</span>
          <input type="text" class="sa-name" autocomplete="off" dir="auto" maxlength="120"></label>
        <p class="small sites-add-error" role="alert" hidden></p>
        <div class="confirm-buttons"><button type="button" data-close>Cancel</button><button type="submit" class="primary">Add</button></div>
      </form>`;const s=t.body.querySelector("form"),o=s.querySelector(".sa-url"),r=s.querySelector(".sa-name"),i=s.querySelector(".sites-add-error");o.value=e,(e?r:o).focus(),o.oninput=()=>{i.hidden=!0},s.onsubmit=async l=>{l.preventDefault();const b=g(o.value,r.value);if(!b){i.textContent="That isn't a web address. Type one like example.com/news",i.hidden=!1,o.focus();return}const A=s.querySelector("button[type=submit]");A.disabled=!0;try{await y(b,!0),t.close(),c(`Added “${S(b)}” to your saved sites.`)}catch(F){i.textContent=F.message||"Couldn't change your saved sites.",i.hidden=!1}finally{A.disabled=!1}}}h.onsubmit=async e=>{e.preventDefault();const t=f.value.trim(),s=h.querySelector("button[type=submit]");s.disabled=!0,s.textContent="Importing…";try{if(V(t)){const r=await K(t);c(`Added “${r.title}” with ${r.auto?"YouTube's automatic captions":"its captions"}.`),location.hash=`#/episode/${r.id}`;return}const o=await j(t);c(`Imported “${o.title}”.`),location.hash=`#/episode/${o.id}`}catch(o){if(o.quiet)return;const r=d?null:g(t);c(o.message||"Couldn't import that page.",{error:!0,...r?{action:{label:"Open",run:()=>v(r.url).catch(i=>c(i.message,{error:!0}))},timeout:9e3}:{}})}finally{s.disabled=!1,s.textContent="Import"}};const I=n.querySelector(".sites-search");I.onsubmit=e=>{e.preventDefault();const t=I.querySelector("input").value.trim();if(!t)return;const s=`https://www.google.com/search?q=${encodeURIComponent(t)}`;d?window.open(s,"_blank","noopener"):v(s).catch(o=>c(o.message||"Couldn't open the browser.",{error:!0}))},d&&d.after&&d.after(n,f);const p=()=>{n.isConnected&&!document.hidden&&L()},U=D("browser_sites",p),R=D("sync",p);return window.addEventListener("focus",p),document.addEventListener("visibilitychange",p),await L(),()=>{U(),R(),window.removeEventListener("focus",p),document.removeEventListener("visibilitychange",p)}}
//# sourceMappingURL=websites.js.map
