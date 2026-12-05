import{api as f,esc as v,h as l}from"../app.js";import{langAttrs as b,langInfo as k,studyLanguage as y}from"../languages.js";import{continueInto as w}from"../components/continuecard.js";import{habitat as S}from"../game/habitat.js";import{gameOn as n}from"../components/gameswitch.js";import{feature as a}from"../prototype.js";import{creatorBar as q}from"../components/creatorbar.js";import{icon as m}from"../icons.js";import{firstVisitTour as $}from"../components/tour.js";import{firstLines as _}from"../components/firstlines.js";import{fireHtml as x,setFire as P}from"../review/fire.js";function H(){const t=new Date().getHours(),[s,d,i]=k(y()).greet;return t<5?[i,"Good evening"]:t<12?[s,"Good morning"]:t<18?[d,"Good afternoon"]:[i,"Good evening"]}async function L(){try{return Number((await f("/episodes?limit=1")).total)===0}catch{return!1}}export async function render(t){const[s,d]=H(),i=!a("games_content");t.append(l(`<div class="home">
    <div id="home-creator" class="home-creator" hidden></div>
    <section class="hero">
      <div class="hero-top">
        ${i?`<div><div class="hero-ar ar" ${b(y())}>${v(s)}</div><div class="hero-en">${d}</div></div>`:"<div></div>"}
        <div class="hero-streak" id="hero-streak" role="img" hidden><span class="hero-streak-n"></span>${x(0)}</div>
      </div>
      <div class="hero-main" id="main"><div class="hero-loading">…</div></div>
    </section>
    <div class="home-more" id="more"></div>
    <div id="home-oldgame" class="home-oldgame" hidden></div>
    <div id="habitat"></div>
    <div id="home-tavern" class="home-tavern" hidden></div>
    <div id="home-raid" class="home-raid" hidden></div>
  </div>`)),a("creator_bar")&&q(t.querySelector("#home-creator"));const u=()=>{const e=t.querySelector(".hero"),r=t.querySelector("#hero-streak"),o=t.querySelector(".hero-main");e&&r&&o&&(e.hidden=!i&&r.hidden&&o.hidden)};a("class_tab")&&import("../dliclass.js").then(({noticeInvites:e})=>e()).catch(()=>{}),a("owner_gifts")&&import("../giftsync.js").then(({collectGifts:e})=>e()).catch(()=>{}),import("../review/flame.js").then(({myStreak:e})=>e()).then(({result:e})=>{const r=t.querySelector("#hero-streak");if(!r||!e)return;const o=e.days||0;r.querySelector(".hero-streak-n").textContent=String(o),r.classList.toggle("cold",o===0),P(r.querySelector(".streak-fire"),o,{still:e.today==="open"});const p=o===1?"Daily streak: 1 day":`Daily streak: ${o} days`;r.title=`${p}. Each day you meet your flashcard goal, new words and reviews, adds a day.${e.today==="open"?" Today's cards are still to do.":""}`,r.setAttribute("aria-label",p),r.hidden=a("one_streak")&&n(),u()}).catch(()=>{}),n()&&t.querySelector("#habitat").append(S().el),n()&&a("old_games")&&import("../game/oldgames-ui.js").then(e=>e.homeHint(t.querySelector("#home-oldgame"))).catch(()=>{}),n()&&import("../game/friends-game.js").then(e=>e.homeRaids(t.querySelector("#home-raid"))).catch(()=>{}),n()&&a("guild_tavern")&&import("../game/tavern.js").then(e=>e.tavernBlock(t.querySelector("#home-tavern"))).catch(()=>{});const c=t.querySelector("#main"),h=t.querySelector("#more");c.innerHTML="";const g=a("library_home");!g&&await w(c,h,3)||(g||await L()?(t.querySelector(".hero-main").hidden=!0,u(),h.remove()):(c.append(l(`<div class="caught-up">
      <div class="caught-up-mark">✓</div>
      <div class="caught-up-title">You're all caught up</div>
      <div class="caught-up-sub">Nothing left unfinished. Pick something new whenever you like.</div>
    </div>`)),h.append(l(`<div class="home-choices">
      <a class="choice" href="#/library"><span class="choice-ico">${m("library",20)}</span><span><strong>Open your library</strong>
        <span class="small muted">Podcasts, videos and web pages</span></span></a>
      <a class="choice" href="#/vocab"><span class="choice-ico">${m("vocab",20)}</span><span><strong>Look over your vocab</strong>
        <span class="small muted">The words you've saved</span></span></a>
      <a class="choice" href="#/friends"><span class="choice-ico">${m("friends",20)}</span><span><strong>See what friends are studying</strong>
        <span class="small muted">Messages and shared words</span></span></a>
    </div>`)))),a("first_lines")&&_(),$("home",t.querySelector(".home"),[{target:".lang-switch",anywhere:!0,title:"The language you're learning",text:"Switch to another language you're learning, or add one. Each keeps its own library, words and reviews."},{target:".continue-btn",title:"Carry on",text:"Picks up your latest episode, video or page where you stopped."},{target:".habitat-scene",title:"Your creature",text:a("one_streak")?"It grows with the XP you earn while studying.":"It grows with the XP you earn while studying, and the ring round it fills toward today's goal."},{target:".hud-actions",title:"Play",text:"Battle and challenge friends, raise creatures, and spend what you earn in the shop and garden. A red dot means something is waiting."},{target:".top-search",anywhere:!0,title:"Search",text:"Find a word in everything you've read or listened to."}])}
//# sourceMappingURL=home.js.map
