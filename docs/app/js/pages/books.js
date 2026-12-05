import{api as k,esc as m,h as i,toast as u}from"../app.js";import{icon as f}from"../icons.js";import{langInfo as v,studyLanguage as y}from"../languages.js";import{BOOK_DROP as $,BOOK_FILES as w,addFromFile as x,addFromShelf as M,shelfFor as S,shelfGuid as A}from"../books.js";import{pageGuide as B}from"../components/tour.js";import{dropZone as F}from"../filedrop.js";const C=e=>e<0?`${-e} BC`:e<1e3?`${e} AD`:String(e);export function uploadBook(e=y()){return new Promise(t=>{const s=Object.assign(document.createElement("input"),{type:"file",accept:w});s.onchange=async()=>{const a=s.files&&s.files[0];t(a?await addBook(a,e):null)},s.click()})}export async function addBook(e,t=y()){const s=i(`<div class="toast"><span>Adding “${m(e.name)}”…</span></div>`);document.getElementById("toasts").append(s);try{const a=await x(e,t,d=>{s.firstChild.textContent=d});return u(`Added “${a.title}” to My books.`),location.hash=`#/episode/${a.id}`,a}catch(a){return u(a.message||"Couldn't read that file.",{error:!0}),null}finally{s.remove()}}export async function render(e){const t=y(),s=v(t).name||t;e.append(i(`
    <div class="page books-page">
      <div class="disc-head">
        <a class="btn ghost" href="#/library?show=books" title="Back to the library">←</a>
        <div class="meta"><h1>${f("book",26)} Books in ${m(s)}</h1></div>
      </div>
      <div class="books-own">
        <button type="button" class="aw-wide" id="upload">${f("plus",18)} Add a book of your own</button>
        <p class="small muted aw-note">EPUB, PDF, TXT, Kindle AZW3 or Word, without DRM.</p>
      </div>
      <p class="small muted books-about">Famous books in the language you're learning, free because they are in the public domain.</p>
      <div class="books-grid" id="shelf"><p class="muted">Loading the shelf…</p></div>
    </div>`)),e.querySelector("#upload").onclick=()=>uploadBook(t),F(e.querySelector(".books-page"),{...$,say:u,onFiles:([o])=>addBook(o,t)}),B("books",e.querySelector(".books-page"),[{target:"#upload",title:"Your own book",text:"Add a book file of your own: EPUB, PDF, TXT, Kindle AZW3 or Word, without DRM."},{target:"#shelf",title:"Free books",text:"Famous books in the language you're learning, free to read. Add one and read it a page at a time, tapping any word."}]);const a=e.querySelector("#shelf");let d,g=new Map;try{const l=(await k("/feeds")).find(n=>n.url==="local:books"),[c,p]=await Promise.all([S(t),l?k(`/episodes?${new URLSearchParams({feed_id:l.id,limit:500})}`):Promise.resolve({episodes:[]})]);d=c,g=new Map((p.episodes||p.items||[]).map(n=>[n.guid,n]))}catch(o){a.innerHTML='<p class="muted"></p>',a.querySelector("p").textContent=o.message;return}if(!d.length){a.innerHTML=`<p class="muted">No free books for ${m(s)} yet.</p>`;return}a.innerHTML="";for(const o of d){const l=g.get(A(t,o)),c=Math.max(1,Math.round(o.chars/(t==="ja"||t==="zh"?250:600))),p=o.bytes>=1e6?`${(o.bytes/1e6).toFixed(1)} MB`:`${Math.max(1,Math.round(o.bytes/1e3))} KB`,n=i(`<div class="book-card">
      <div class="book-cover" aria-hidden="true">${f("book",28)}</div>
      <div class="book-info">
        <div class="book-title" ${v(t).dir==="rtl"?'dir="rtl"':'dir="auto"'}></div>
        <div class="small" dir="auto"></div>
        <div class="small muted book-blurb"></div>
        <div class="small muted">${m(C(o.year))} · about ${c<60?`${c} min`:`${Math.round(c/60)} h`} of reading · ${p}</div>
      </div>
      <div class="book-act"></div>
    </div>`);n.querySelector(".book-title").textContent=o.title,n.querySelectorAll(".small")[0].textContent=o.author,n.querySelector(".book-blurb").textContent=o.blurb;const b=n.querySelector(".book-act");if(l)b.append(i(`<a class="btn primary" href="#/episode/${l.id}">Read</a>`));else{const r=i(`<button type="button">${f("plus",16)} Add</button>`);r.onclick=async()=>{r.disabled=!0,r.textContent="Adding…";try{const h=await M(t,o);b.innerHTML="",b.append(i(`<a class="btn primary" href="#/episode/${h.id}">Read</a>`)),u(`Added “${o.title}” to My books.`)}catch(h){r.disabled=!1,r.textContent="Try again",u(h.message,{error:!0})}},b.append(r)}a.append(n)}}
//# sourceMappingURL=books.js.map
