// A ring rolling at you says when to jump (Chris, 2026-12-29: the Kui's wave "is like impossible to dodge"): as it comes
// near, Jump swells and lights up with two quick notes, and the first ring of a fight says so once (advring.js, "ring-near").
import { t } from "../i18n.js";
import { sfx } from "./game.js";
import { RING, timesOf } from "./advring.js";

const CSS = `.adv-jump.now, .adv-jump.now:hover:not(:disabled) { background: #fbff86; color: #2e222f; box-shadow: 0 0 0 3px #2e222f, 0 0 0 6px #fbff86; animation: adv-jump-now .28s steps(3) 2 alternate; }
@keyframes adv-jump-now { to { transform: scale(1.08); } }
@media (prefers-reduced-motion: reduce) { .adv-jump.now { animation: none; } }`;

/** `button` Jump; `speak(text, ms)` the battle's calm line. Returns { near(event), stop() }. */
export function ringCue({ button, speak }) {
  if (!document.getElementById("ring-cue-css")) document.head.append(Object.assign(document.createElement("style"), { id: "ring-cue-css", textContent: CSS }));
  const told = new Set();
  let timer = 0;
  return {
    near(e) {
      button.classList.remove("now"); void button.offsetWidth; button.classList.add("now");
      clearTimeout(timer); timer = setTimeout(() => button.classList.remove("now"), (timesOf(e).near + timesOf(e).late) * 1000);
      sfx("jumpnow");
      if (e.wave && !told.has(e.foe)) { told.add(e.foe); speak(t("Jump over the ring!"), RING.say); }
    },
    stop() { clearTimeout(timer); button.classList.remove("now"); },
  };
}
