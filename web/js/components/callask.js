// "Type your own", at the top of "You could say" on a voice call's screen (prototype "call_ask"; the owner, 2026-12-26: "a
// section to where you could type your own to help you learn to say things that you don't already know"). The learner
// types what they want to say, in their own language or as far as they get in the one they are learning, and sees how it
// is said. It is one small request like the suggestions', on the same key. Nothing typed goes into the call or its script.

import { h } from "../app.js";
import { cleanSay, sayPrompt } from "../callscript.js";
import { inTime } from "../hearcheck.js";
import { t } from "../i18n.js";

const SLOW_MS = 6000;
const LATE_MS = 25000;
const KEPT = 12; // answers kept during one call

/**
 * `about()`: {lang, variety, level, explain, topic, lines} for the request; `ask(prompt)`: the request; `row(idea)`: one
 * line of the list, as the suggestions have; `trouble(error)`: what to say when it failed.
 */
export function askView({ about, ask, row, trouble, onAnswer = () => {} }) {
  const el = h(`<form class="vc-ask">
    <div class="vc-ask-row"><input type="text" class="cp-own vc-ask-in" maxlength="200" autocomplete="off" enterkeyhint="go" placeholder="Type what you want to say" aria-label="Type what you want to say, to see how to say it">
      <button type="submit" class="vc-ask-go">Show me</button></div>
    <p class="vc-ask-note" role="status" hidden></p><ul class="cp-items vc-asked" hidden></ul></form>`);
  const [input, go, note, list] = [".vc-ask-in", ".vc-ask-go", ".vc-ask-note", ".vc-asked"].map((s) => el.querySelector(s));
  let run = 0, busy = false;
  const say = (text, bad = false) => { note.textContent = text; note.hidden = !text; note.classList.toggle("bad", bad); };
  const wait = (yes) => { busy = yes; go.setAttribute("aria-disabled", String(yes)); };
  input.oninput = () => { if (input.value) input.dir = "auto"; else input.removeAttribute("dir"); if (!busy) say(""); };

  async function submit() {
    const typed = input.value.replace(/\s+/g, " ").trim();
    if (busy) return;
    if (!typed) { input.focus(); return; }
    const mine = ++run;
    wait(true);
    say(t("One moment…"));
    const slow = setTimeout(() => { if (mine === run) say(t("Still working on it…")); }, SLOW_MS);
    let got = null, why = "";
    try {
      got = cleanSay(await inTime(Promise.resolve().then(() => ask(sayPrompt({ ...about(), typed }))), LATE_MS));
      if (!got) why = t("Tamkeen couldn't work that out. Try saying it another way.");
    } catch (e) { why = trouble(e); }
    clearTimeout(slow);
    if (mine !== run) return; // (the call ended, or a new one began)
    wait(false);
    say(why, true);
    if (!got) return; // (what was typed stays, to try again)
    if (input.value.replace(/\s+/g, " ").trim() === typed) { input.value = ""; input.removeAttribute("dir"); }
    const phrase = (li) => li.querySelector(".lvh-say").textContent;
    for (const li of [...list.children]) if (phrase(li) === got.text) li.remove(); // (asked again: back on top, not twice)
    list.prepend(row(got));
    while (list.children.length > KEPT) list.lastChild.remove();
    list.hidden = false;
    onAnswer();
  }
  el.onsubmit = (e) => { e.preventDefault(); submit(); };
  const stop = () => { run++; wait(false); say(""); };
  return {
    el, input,
    /** The call ended: an answer still on its way is dropped. */
    stop,
    /** A new call: nothing of the last one stays. */
    reset() { stop(); input.value = ""; input.removeAttribute("dir"); list.replaceChildren(); list.hidden = true; },
  };
}
