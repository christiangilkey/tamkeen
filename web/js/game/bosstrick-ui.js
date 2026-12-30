// A blow without its trick bounces off a boss (advtrick.js): how that looks and sounds, so that it is never a silent wall.
//   on the way to the mark   its words over it now and then, and a dull knock
//   at the mark              every blow springs back: the hit in the boss's own element, a hard clang, its words
import { t } from "../i18n.js";
import { asksOf } from "./advtrick.js";
import { GUARDIANS } from "./advfoes.js";

const EVERY = [2600, 1100]; // ms between two of its words: on the way, and at the mark
let last = -1e9;
const elementOf = (boss) => (Object.values(GUARDIANS).find((g) => g.boss === boss) || {}).element || "plain";
export function bounce(ev, { x, y, float, play, sfx, shake }) {
  const asks = asksOf(ev.boss), now = performance.now(); if (!asks) return;
  sfx(ev.mark ? "break_stone" : "knock");
  if (ev.mark) { play("impact", elementOf(ev.boss), x, y - 34); play("dust", null, x - 14, y); play("dust", null, x + 14, y); shake(0.1); }
  if (now - last < EVERY[ev.mark ? 1 : 0]) return;
  last = now; float(t(asks.float), x, y - 78, "weak");
}
