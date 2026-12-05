import{h as l,saveSettings as n}from"../app.js";import{taskTarget as o}from"../review/sendtask.js";export function taskTargetCard(s){const t=o(),e=a=>t===a?"checked":"";s.append(l(`<div class="stack">
    <h2>Today's review as a to-do</h2>
    <div class="small muted">The Review tab's button sends the rest of today's review, with the time it should take, to:</div>
    <label class="check"><input type="radio" name="task-target" value="calendar" ${e("calendar")}>
      <span>Google Calendar <span class="small muted">(at a time you pick, for the estimated length)</span></span></label>
    <label class="check"><input type="radio" name="task-target" value="google" ${e("google")}>
      <span>Google Tasks <span class="small muted">(on today's list, no time)</span></span></label>
    <label class="check"><input type="radio" name="task-target" value="onyx" ${e("onyx")}>
      <span>Onyx <span class="small muted">(as an unscheduled task in Onyx)</span></span></label>
    <div class="small muted">Google asks you to allow Calendar or Tasks the first time you use it.</div>
  </div>`));for(const a of s.querySelectorAll("input[name=task-target]"))a.onchange=()=>n({review_task_target:a.value})}
//# sourceMappingURL=tasktarget.js.map
