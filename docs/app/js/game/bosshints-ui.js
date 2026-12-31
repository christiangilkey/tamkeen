// The boss hints on the screen (prototype boss_hints; when and what: bosshints.js; in the world: bosshints-draw.js).
// adventure-ui.js makes one for each area's run and calls it at its own moments; the lines go where every line goes
// (its `speak`), so on the stone screen they stand under the picture and cover nothing.
//
//   runHints(a, opts)     {hear, view, bind, lost, pause}, or null where the boss has no hints or plays another fight
//   hintPage(body, game)  the Item book's part: each boss met, and what has been found out
import { biels } from "./advcrewways.js";
import { h } from "../app.js";
import { t, uiLanguage } from "../i18n.js";
import { studyLanguage } from "../languages.js";
import { HINTS, KEYS, LEVELS, SLABS, clueSpot, hintFlag, hintLevel, newHints, setHintLevel, textOf } from "./bosshints.js";
import { wetAt } from "./advboss-tide.js";
import { worldWord } from "./advworldwords.js";
import { flagsOf, setFlag } from "./advlore.js";
import { foeMove } from "./advfoes.js";
import { showsFor } from "./bossshows.js";
import { bossMove } from "./raid.js";

const STYLE = `
.bh-box { display: grid; gap: var(--s-8); margin-block: var(--s-12); }
.bh-text { font-size: var(--fs-16); line-height: var(--lh-text); margin: 0; min-height: 1em; }
.bh-levels { display: flex; flex-wrap: wrap; align-items: center; justify-content: center; gap: var(--s-8); font-size: var(--fs-14); }
.bh-levels button { min-height: 44px; }
.bh-levels button { color: var(--ink-2); }
.bh-levels button[aria-pressed="true"] { color: var(--ink); box-shadow: inset 0 -2px 0 var(--teal) !important; }
.bh-boss { padding-block: var(--s-8); }
.bh-boss b { font-family: var(--fun-font); font-size: var(--fs-16); }
.bh-boss p { margin: var(--s-4) 0 0; font-size: var(--fs-14); line-height: var(--lh-text); }
.bh-boss .bh-none { color: var(--ink-2); }
`;
function addStyle() { if (document.getElementById("bh-style")) return; const s = document.createElement("style"); s.id = "bh-style"; s.textContent = STYLE; document.head.append(s); }

/** Shall `boss` show its trick as the fight begins? Till this player has found it out. */
export function wantsShowing(boss, game) { const has = flagsOf(game); return showsFor(true, has.has(hintFlag(boss, "found")) || has.has(`guardian-${boss}`), hintLevel()); }
/** `game`: the save's own getter; `save()`. `boss`: this area's (its id, advlore.js GUARDIAN_IDS). One set of hints for it, and
 * one for the mini boss there is one of; whichever is awake is the one that speaks. */
export function runHints(a, { boss, game, save, from = null }) {
  const H = (a.bossIdeas || (a.bossesNew && boss === "stone_witness")) && HINTS[boss] ? HINTS[boss] : null; // (the old fights have no trick to tell of)
  const small = (a.foes.find((f) => HINTS[f.kind] && HINTS[f.kind].mini) || {}).kind;
  if (!H && !small) return null;
  let speak = () => {};
  const tr = (text, name) => (name ? t(text, t(name)) : t(text));
  const make = (id) => newHints(a, id, { level: hintLevel(), has: (key) => flagsOf(game()).has(hintFlag(id, key)), keep: (key) => { if (setFlag(game(), hintFlag(id, key))) save(); },
    beaten: flagsOf(game()).has(`guardian-${id}`) || (id === "word_collector" && flagsOf(game()).has("collector-1")), say: (text) => speak(text, 4600), tr });
  const core = H && make(boss), mini = small ? make(small) : null, both = [mini, core].filter(Boolean);
  const now = () => both.find((c) => c.on) || core;
  let clue = null, read = false, looked = false;
  /** What the worn picture says, and its one word in the language being learned. */
  const clueText = () => { const w = worldWord(H.word, studyLanguage(), uiLanguage()); return t(H.before) + (w && !w.same ? ` \u2068${w.word}\u2069 = \u2068${w.meaning}\u2069` : ""); };
  function onTheWay() {
    if (!looked) { looked = true; const w = a.things.find((q) => q.kind === "waystone"), m = from || a.inst.mine[a.inst.me]; const at = w && m && core.level !== "off" ? clueSpot(a, w, m, boss === "tide_leviathan" ? (x, y) => wetAt(a, {}, x, y) : undefined, SLABS[boss].slice(1)) : null; clue = at && { ...at, boss }; }
    const m = a.inst.mine[a.inst.me];
    if (!clue || read || !m || m.fainted || Math.hypot(m.x - clue.x, m.y - clue.y) > 50 || !core.calm() || (mini && mini.on)) return;
    read = true; core.before(); speak(clueText(), 5200);
  }
  /** A Muffle met on the way has heard something of the boss (when: bosshints.js `rumour`). */
  function whisper(events) { if (!(mini && mini.on) && core.rumour(events)) speak(t("The Muffle whispers: \"{0}\"", t(H.rumour)), 5200); }
  return {
    core, mini,
    bind(fn) { speak = fn; },
    hear(events) { for (const c of both) c.hear(events); if (core && a.phase === "explore" && !(a.place && a.place.state !== "way")) { onTheWay(); whisper(events); } for (const c of both) c.tick(); },
    view(v) {
      const w = both.map((c) => c.view());
      v.adv.hint = { see: Math.max(0, ...w.map((q) => q.see)), use: w.flatMap((q) => q.use), point: (w.find((q) => q.point) || {}).point || null, again: !!(w.find((q) => q.point) || {}).again, clue: clue && (!a.place || a.place.state === "way" || a.place.state === "armed") ? clue : null };
      biels(a, v.adv.hint);
      for (const q of w) { const f = q.open != null && v.adv.foes.find((o) => o.id === q.open); if (f) f.open = true; }
    },
    /** For the end card: what beat you, and what to try. */
    lost() { const c = now(), l = c && c.lost(); if (!l) return ""; const mv = l.move && (foeMove(l.move) || bossMove(l.move)); return (mv && mv.name ? `${t("What hurt most: {0}.", t(mv.name))} ` : "") + l.text; },
    /** The same for the pause page (pausepage.js): ask for a hint, whether there is one more, and how many come by themselves. */
    forPause: () => { const c = now(); return { can: () => !!c && !c.plainest, ask: () => c && c.ask(), levels: LEVELS, level: both[0].level, set(id) { for (const q of both) q.level = id; setHintLevel(id); } }; },
    /** The pause box's part: Hint (each press a plainer one), and how many hints come by themselves. */
    pause(body) {
      const c = now(); addStyle();
      const box = h(`<div class="bh-box"><p class="bh-text" dir="auto" aria-live="polite" hidden></p><button type="button" class="ghost st-more bh-ask"></button><div class="bh-levels" role="group"><span></span></div></div>`);
      const p = box.querySelector(".bh-text"), ask = box.querySelector(".bh-ask"), row = box.querySelector(".bh-levels");
      ask.textContent = t("Hint"); ask.hidden = !c;
      ask.onclick = () => { const s = c.ask(); if (!s) return; p.textContent = s; p.hidden = false; ask.textContent = t("A plainer hint"); if (c.plainest) ask.hidden = true; };
      row.firstElementChild.textContent = t("Hints in fights:"); row.setAttribute("aria-label", t("Hints in fights:"));
      const names = { all: t("All"), fewer: t("Fewer"), off: t("Off") }, level = both[0].level;
      for (const id of LEVELS) {
        const b = h(`<button type="button" class="ghost"></button>`); b.textContent = names[id]; b.setAttribute("aria-pressed", String(level === id));
        b.onclick = () => { for (const q of both) q.level = id; setHintLevel(id); for (const q of row.querySelectorAll("button")) q.setAttribute("aria-pressed", String(q === b)); };
        row.append(b);
      }
      const buttons = body.querySelector(".confirm-buttons");
      if (buttons) buttons.before(box); else body.append(box);
    },
  };
}

/** Each boss met: its name and the lines heard or found out about it, in the order they are told; the rest a "?". */
export function hintPage(body, game) {
  addStyle();
  const has = flagsOf(game), ids = Object.keys(HINTS), known = (b) => KEYS.filter((k) => textOf(b, k) && k !== "lost" && has.has(hintFlag(b, k)));
  const head = h(`<div class="ab-tierhead"><span dir="auto"></span><small dir="auto"></small></div>`);
  head.querySelector("span").textContent = t("Guardians");
  head.querySelector("small").textContent = t("{0} of {1}", ids.filter((b) => has.has(hintFlag(b, "found"))).length, ids.length);
  body.append(head);
  for (const b of ids) {
    const got = known(b), met = got.length > 0 || has.has(`guardian-${b}`) || has.has(`met-${b}`), el = h(`<div class="bh-boss"><b dir="auto"></b></div>`);
    el.querySelector("b").textContent = met ? t(HINTS[b].name) : "?";
    const lines = got.includes("found") ? ["found", ...got.filter((k) => k !== "found")] : got;
    for (const k of lines) { const p = h(`<p dir="auto"></p>`); p.textContent = t(textOf(b, k)); el.append(p); }
    if (!got.includes("found")) { const p = h(`<p class="bh-none" dir="auto"></p>`); p.textContent = met ? t("Its weak point: not found out yet.") : t("Not found yet"); el.append(p); }
    body.append(el);
  }
}
