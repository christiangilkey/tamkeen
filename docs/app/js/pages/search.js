import{api as y,esc as r,h as p}from"../app.js";import{formatTime as v}from"../wordlookup.js";import{detectLanguage as $,langAttrs as b,langInfo as m,studyLanguage as f}from"../languages.js";import{pageGuide as q}from"../components/tour.js";function S(t,u){let e="",i=0;for(const[o,n]of u)e+=r(t.slice(i,o))+`<mark>${r(t.slice(o,n))}</mark>`,i=n;return e+r(t.slice(i))}export async function render(t,{query:u}){const e=u.get("q")||"",i=document.querySelector("#global-search input");i&&(i.value=e),t.append(p(`<div class="page search-page">
    <h1>Search</h1>
    <form class="search-form row" id="search-form" role="search">
      <input type="search" name="q" placeholder="Search all transcripts… ${r(m(f()).search)}" aria-label="Search all transcripts"
        autocomplete="off" dir="auto">
      <button type="submit" class="primary">Search</button>
    </form>
    <p class="muted small">${r(m(f()).searchNote||"Matches ignore capital letters.")} Transcripts are always shown exactly as transcribed.</p>
    <div id="results" class="results"></div>
  </div>`));const o=t.querySelector("#results");q("search",t.querySelector(".search-page"),[{target:"#search-form",title:"Search everything",text:"Find a word or phrase in every transcript, page and book you have. Tap a result to hear or read it there."}]);const n=t.querySelector("#search-form");if(n.q.value=e,n.onsubmit=a=>{a.preventDefault();const s=n.q.value.trim();s&&s!==e&&(location.hash=`#/search?q=${encodeURIComponent(s)}`)},!e){n.q.focus(),o.append(p(`<div class="empty">Search every transcript, video and web page you've added.</div>`));return}const c=await y(`/search?q=${encodeURIComponent(e)}`);if(!c.results.length){o.append(p(`<div class="empty">No matches for “${r(e)}”.</div>`));return}o.append(p(`<p class="muted">${c.total} match${c.total===1?"":"es"}${c.total>c.results.length?` (showing ${c.results.length})`:""}</p>`));const d=new Map;for(const a of c.results)d.has(a.episode_id)||d.set(a.episode_id,[]),d.get(a.episode_id).push(a);for(const[a,s]of d){const h=p(`<div class="ep-group card">
      <div style="margin-bottom:6px"><strong dir="auto">${r(s[0].episode_title)}</strong>
      <span class="small muted"> · ${r(s[0].feed_title)}</span></div></div>`),g=s[0].feed_title==="My webpages";for(const l of s)h.append(p(`<a class="hit" href="#/episode/${a}?t=${l.start}">
        <span class="t">${g?"🌐":v(l.start)}</span>
        <span class="ar" ${b($(l.text))}>${S(l.text,l.spans)}</span></a>`));o.append(h)}}
//# sourceMappingURL=search.js.map
