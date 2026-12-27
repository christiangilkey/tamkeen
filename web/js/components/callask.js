// "Type your own", at the top of "You could say" on a voice call's screen (prototype "call_ask"; the owner, 2026-12-26: "a
// section to where you could type your own to help you learn to say things that you don't already know"). The learner
// types what they want to say, in their own language or as far as they get in the one they are learning, and sees how it
// is said. It is one small request like the suggestions', on the same key. Nothing typed goes into the call or its script.
// It is a translation, never a suggestion: what was typed stands over the answer, and when there is none the line says why.

import { h } from "../app.js";
import { TYPED_MAX, checkTyped, cleanSay, sayPrompt } from "../callscript.js";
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
    <div class="vc-ask-row"><input type="text" class="cp-own vc-ask-in" autocomplete="off" enterkeyhint="go" placeholder="Type what you want to say" aria-label="Type what you want to say, to see how to say it">
      <button type="submit" class="vc-ask-go">Show me</button></div>
    <p class="vc-ask-note" role="status" hidden></p><ul class="cp-items vc-asked" hidden></ul></form>`);
  const [input, go, note, list] = [".vc-ask-in", ".vc-ask-go", ".vc-ask-note", ".vc-asked"].map((s) => el.querySelector(s));
  let run = 0, busy = false;
  const say = (text, bad = false) => { note.textContent = text; note.hidden = !text; note.classList.toggle("bad", bad); };
  /** Why there is nothing to show, in a line. */
  const reason = (why) => {
    switch (why) {
      case "long": return t("That's too long. Keep it under {0} letters.", TYPED_MAX);
      case "symbols": return t("Type it in words.");
      case "unclear": return t("It isn't clear what that means. Try saying it another way.");
      case "declined": case "blocked": return t("Message refused. Try saying it another way."); // (one line whoever refused it, the AI or Google's filter: the owner, 2026-12-27)
      default: return t("Tamkeen couldn't work that out. Try saying it another way.");
    }
  };
  const wait = (yes) => { busy = yes; go.setAttribute("aria-disabled", String(yes)); };
  input.oninput = () => { if (input.value) input.dir = "auto"; else input.removeAttribute("dir"); if (!busy) say(""); };

  async function submit() {
    if (busy) return;
    const before = input.value;
    const { text: typed, why: wrong } = checkTyped(before);
    if (wrong) { if (wrong === "empty") say(""); else say(reason(wrong), true); input.focus(); return; }
    const mine = ++run;
    wait(true);
    say(t("One moment…"));
    const slow = setTimeout(() => { if (mine === run) say(t("Still working on it…")); }, SLOW_MS);
    let got = null, why = "";
    try {
      const talk = about();
      const answer = cleanSay(await inTime(Promise.resolve().then(() => ask(sayPrompt({ ...talk, typed }))), LATE_MS), { lang: talk.lang, typed });
      if (answer.idea) got = answer.idea; else why = reason(answer.why);
    } catch (e) { why = e && e.blocked ? reason("blocked") : trouble(e); }
    clearTimeout(slow);
    if (mine !== run) return; // (the call ended, or a new one began)
    wait(false);
    say(why, true);
    if (!got) return; // (what was typed stays, to try again)
    if (input.value === before) { input.value = ""; input.removeAttribute("dir"); }
    const phrase = (li) => li.querySelector(".lvh-say").textContent;
    for (const li of [...list.children]) if (phrase(li) === got.text) li.remove(); // (asked again: back on top, not twice)
    const li = row(got);
    const over = h(`<p class="vc-ask-typed"><span>You typed:</span> <bdi></bdi></p>`);
    over.querySelector("bdi").textContent = typed;
    li.querySelector(".lvh-say").before(over);
    list.prepend(li);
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
