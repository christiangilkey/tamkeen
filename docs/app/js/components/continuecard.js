import{api as u,esc as a,h as o}from"../app.js";import{continueItems as l,forgetProgress as d,fraction as i,leftLabel as c}from"../progress.js";import{episodeLanguage as f,studyLanguage as g}from"../languages.js";import{icon as r}from"../icons.js";const h={audio:"podcast",video:"video",page:"page"},y={audio:"Continue listening",video:"Continue watching",page:"Continue reading"};export async function inProgress(n=3){const t=[];for(const s of l()){if(t.length>=n)break;try{const e=await u(`/episodes/${s.id}`);f(e)===g()&&t.push({...s,cover:s.image||e.image||e.feed_image||""})}catch{d(s.id)}}return t}export function continueButton(n){const t=o(`<a class="continue-btn" href="#/episode/${n.id}">
    <span class="continue-play" aria-hidden="true">${r("play",24)}</span>
    <span class="continue-text">
      <span class="continue-verb">${y[n.kind]||"Continue"}</span>
      <span class="continue-title" dir="auto"></span>
      <span class="continue-sub"><span dir="auto" class="continue-from"></span><span>${a(c(n))}</span></span>
    </span>
    <span class="continue-bar"><i style="width:${Math.round(i(n)*100)}%"></i></span>
  </a>`);return t.querySelector(".continue-title").textContent=n.title||"",t.querySelector(".continue-from").textContent=n.sub?`${n.sub} · `:"",t}export function continueRow(n){const t=o(`<a class="continue-row" href="#/episode/${n.id}">
    <span class="continue-ico">${r(h[n.kind]||"video",20)}</span>
    <span class="continue-text"><span class="t" dir="auto"></span>
      <span class="small muted">${a(c(n))}</span></span>
    <span class="continue-bar"><i style="width:${Math.round(i(n)*100)}%"></i></span>
  </a>`);return t.querySelector(".t").textContent=n.title||"",t}export async function continueInto(n,t,s=3){const e=await inProgress(s);if(!e.length)return 0;n.append(continueButton(e[0])),e.length>1&&t.append(o('<h2 class="home-h">Also in progress</h2>'));for(const p of e.slice(1))t.append(continueRow(p));return e.length}
//# sourceMappingURL=continuecard.js.map
