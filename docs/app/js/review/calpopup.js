import{h as s,toast as c}from"../app.js";import{openModal as u}from"../components/modal.js";import{icon as m}from"../icons.js";import{clockText as p,defaultTime as b}from"./eventtime.js";import{remembered as y,rememberTime as f,sendReviewEvent as h}from"./sendtask.js";export function openCalendarPopup(d){const o=y(),t=u({title:"Add to Google Calendar"});t.el.classList.add("cal-back");const e=s(`<div class="cal-body">
    <label class="cal-label" for="cal-time">${m("calendar",18)} Today at</label>
    <input id="cal-time" class="cal-time" type="time" step="300" required>
    <div class="cal-length"></div>
    <p class="cal-note" hidden></p>
    <div class="confirm-buttons"><button type="button" class="ghost">Cancel</button>
      <button type="button" class="primary cal-add">Add to Google Calendar</button></div>
  </div>`),r=e.querySelector(".cal-time"),a=e.querySelector(".cal-note"),l=e.querySelector(".cal-add");return r.value=b(new Date,o.time),e.querySelector(".cal-length").textContent=`about ${d.minutes} min`,o.sent===d.due&&o.sentAt&&(a.textContent=`Already in your calendar today at ${p(o.sentAt)}. Adding it again moves it.`,a.hidden=!1),e.querySelector(".ghost").onclick=()=>t.close(),l.onclick=async()=>{const i=r.value;if(!/^\d{2}:\d{2}$/.test(i)){r.focus();return}f(i),l.disabled=!0;try{const n=await h(d,i);n&&n.needs_permission?(a.textContent="Allow Tamkeen to use Google Calendar in the browser window that opened, then press Add again.",a.hidden=!1):t.close()}catch(n){c(n.message||"Couldn't add the review to Google Calendar.",{error:!0})}finally{l.disabled=!1}},t.body.append(e),l.focus({preventScroll:!0}),t}
//# sourceMappingURL=calpopup.js.map
