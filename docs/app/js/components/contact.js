import{h as r,toast as c}from"../app.js";import{t as s}from"../i18n.js";export const CONTACT_EMAIL="christiangilkey@gmail.com",CONTACT_NAME="SGT Gilkey, MLI UAD";export function mailto(o,e){return`mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent(o)}&body=${encodeURIComponent(e)}`}export function mailBody(o,{version:e="",device:n=""}={}){const t=`Tamkeen ${e||"(version unknown)"} on ${n||"(device unknown)"}`;return o==="problem"?`${t}

What happened:


What I did just before:

`:`${t}

`}export function contactCard({version:o="",device:e="",outside:n=!1}={}){const t=r(`<section class="card set-card stack" data-find="contact">
    <h2>Contact</h2>
    <p class="set-hint">Found a problem, or have a question or an idea? Write to SGT Gilkey, MLI UAD, who makes Tamkeen.</p>
    <div class="row">
      <a class="btn primary contact-problem">Report a problem</a>
      <a class="btn contact-question">Ask a question</a>
    </div>
    <div class="row contact-address"><span class="contact-mail" translate="no"></span><span class="spacer"></span>
      <button type="button" class="ghost contact-copy">Copy</button></div>
    <p class="small muted">Your message goes from your own email. For a problem, say what you did just before it happened: it helps to find it.</p>
  </section>`);if(t.querySelector(".contact-mail").textContent=CONTACT_EMAIL,t.querySelector(".contact-problem").href=mailto("Tamkeen: a problem",mailBody("problem",{version:o,device:e})),t.querySelector(".contact-question").href=mailto("Tamkeen: a question",mailBody("question",{version:o,device:e})),n)for(const a of t.querySelectorAll("a.btn"))a.target="_blank",a.rel="noopener";return t.querySelector(".contact-copy").onclick=async()=>{try{await navigator.clipboard.writeText(CONTACT_EMAIL),c(s("Email address copied"))}catch{c(CONTACT_EMAIL)}},t}
//# sourceMappingURL=contact.js.map
