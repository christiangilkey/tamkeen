import{h as m,toast as a,saveSettings as l}from"../app.js";import{signIn as u}from"../drive.js";import{isNative as p,isWeb as c}from"../native.js";import{syncNow as h}from"../sync.js";import{settings as n}from"../store.js";import{needsOnboarding as g,runOnboarding as d}from"../components/onboarding.js";import{LANGUAGES as y,isLanguage as f,setLang as b}from"../languages.js";import{feature as w}from"../prototype.js";export async function render(e){if(w("quick_start")){const o=async()=>{await l({welcome_seen:!0}),location.hash="#/"};g(n)?d().then(o):o();return}e.append(m(`<div class="welcome">
    <div class="hero"><img src="icons/icon-256.png" alt=""><div>
      <h1 style="margin:0">Tamkeen</h1>
      <p class="muted" style="margin:0">Your podcasts, transcripts and vocab, ${c?"in your browser":"on your phone"}.</p></div></div>
    <div class="ar-sample" id="hello"></div>
    <div class="card stack">
      <ol>
        <li><strong>Find something to learn from.</strong> In Content, start with Words and Grammar if you're new to the language, or press <strong>+</strong> for
          YouTube videos, podcasts, web pages and books.</li>
        <li><strong>Tap any word</strong> to hear it and see what it means. Long-press for more options.</li>
        <li><strong>Using Tamkeen on another device too?</strong> Sign in with the same Google account on each: your library,
          words and progress sync through a private folder in your own Google Drive.</li>
      </ol>
      <button type="button" class="primary" id="skip">Start learning</button>
      <button type="button" class="ghost" id="go">Sign in with Google</button>
      ${p||c?"":'<p class="small muted">Preview mode: sign-in works in the installed app.</p>'}
    </div>
  </div>`));const r=e.querySelector("#hello"),s=o=>{const t=f(o);e.querySelector("#go").disabled=e.querySelector("#skip").disabled=!t,r.textContent=t?y[o].hello:"",t&&b(r,o)};s(n.study_language),g(n)&&d().then(({lang:o})=>s(o));const i=async()=>{await l({welcome_seen:!0}),location.hash="#/"};e.querySelector("#go").onclick=async o=>{o.target.disabled=!0;try{const t=await u();a(`Signed in as ${t}. Bringing in your library…`),h(),await i()}catch(t){a(t.message,{error:!0}),o.target.disabled=!1}},e.querySelector("#skip").onclick=i}
//# sourceMappingURL=welcome.js.map
