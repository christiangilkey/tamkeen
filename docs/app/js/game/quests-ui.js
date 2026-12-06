// The Muffles' quests on screen (prototype "muffle_quests", quests.js has the rules): the quest card, in the order
// card's look (the stepped pixel frame, the pixel font, the Muffle and its bubble), and the list of quests for the
// market's Orders stall. The bubble holds the Muffle's line in the language being learned, under the known-words rule
// (muffles.js readLine: the words you know written out, the rest in the Muffles' forgotten script), with a picture of
// what it asks. Under it: the task in plain words, a pixel bar, what it pays, one button ("Yes, I'll do it", then
// "Collect" once it's done).

import { api, h, toast } from "../app.js";
import { t } from "../i18n.js";
import { feature } from "../prototype.js";
import { studyLanguage } from "../languages.js";
import { states as reviewStates } from "../review/deck.js";
import { seenOf } from "../lexicon/seen.js";
import { SCRIPT } from "./muffle-script.js";
import { glyphsFor, knownKeys, lineWords, readLine } from "./muffles.js";
import { acceptQuest, collectQuest, libraryCount, questsNow } from "./quests.js";
import { GROUPS, GROUP_NAME, wokenKeys } from "./farmuses.js";
import { CROPS, cropById } from "./farm.js";
import { itemById } from "./data.js";
import { icon } from "./render.js";
import { amount, fmt } from "./screenparts.js";
import { fly } from "./fly.js";
import { saveGame, sfx } from "./game.js";

const ART = new URL("../../game-art/", import.meta.url).href;
const MUFFLE = `${ART}muffle/`;

/** Is the feature on? */
export const questsOn = () => feature("muffle_quests");

// ---------- what the quests read: the Library's count (adds) and the words you know (the bubble) ----------
let library; // libraryCount of the Library, once read (undefined until then)
/** Read the Library's lists again (for "add N things" quests). Resolves to the count, or undefined if it failed. */
export function readLibrary() {
  return api("/feeds").then((feeds) => (library = libraryCount(feeds))).catch(() => library);
}
/** What the quests are counted against now: {farm, library}. */
export const questCtx = () => ({ farm: feature("farm"), library });

let words = null; // {vocab, learned} once loaded
function loadWords() {
  if (!words) words = Promise.all([api("/vocab").catch(() => []), api("/reviews").catch(() => ({}))]).then(([vocab, r]) => ({
    vocab: vocab || [],
    learned: new Set([...reviewStates((r && r.reviews) || {})].filter(([, c]) => c && c.known).map(([uid]) => uid)),
  }));
  return words;
}

// ---------- the words of a quest ----------
const KIND_ICON = { listen: "trait_listener", words: "words", cards: "trait_collector", pages: "trait_reader", adds: "trait_curious", goal: "goal", fish: "fishing" };
const wantCrop = (want) => cropById(want) || cropById((GROUPS[want] || [])[0]) || CROPS[0];
/** A quest's picture at `px` (a pixel icon; a crop's for crops). */
async function pic(step, px) {
  if (step.kind === "crops") { const m = await import("./farm-ui.js"); return m.cropIcon(wantCrop(step.want), px); }
  return icon(KIND_ICON[step.kind] || "star", px);
}
/** What a quest asks, in plain words: "Listen for 15 minutes". */
export function taskName(step) {
  const n = step.n;
  if (step.kind === "listen") return t("Listen for {0} minutes", fmt(n));
  if (step.kind === "words") return t("Learn {0} new words", fmt(n));
  if (step.kind === "cards") return t("Review {0} cards", fmt(n));
  if (step.kind === "pages") return t("Read {0} pages", fmt(n));
  if (step.kind === "adds") return n === 1 ? t("Add a new thing to your Library") : t("Add {0} new things to your Library", fmt(n));
  if (step.kind === "goal") return feature("one_streak") ? t("Finish your flashcards on {0} days", fmt(n)) : t("Reach your daily goal on {0} days", fmt(n));
  if (step.kind === "fish") return n === 1 ? t("Catch a fish") : t("Catch {0} fish", fmt(n));
  if (step.kind === "crops") return t("Bring {0} × {1}", fmt(n), t(GROUP_NAME[step.want] || (cropById(step.want) || {}).name || step.want));
  return "";
}
/** What counts toward it (the card's note while you're on it). */
function countsText(kind) {
  return {
    listen: "Listening in your Library counts: podcasts, your own audio and video, reels and audiobooks (not YouTube).",
    words: "Words you answer for the first time in your flashcards count.",
    cards: "Every card you answer in your flashcards counts.",
    pages: "Pages you read in Books and the reader count.",
    adds: "Things you add to your Library yourself count: a podcast, a book, a page, a file of your own.",
    goal: feature("one_streak") ? "Each day you finish your flashcards counts." : "Each day you reach your daily goal counts.",
    fish: "Fish you catch at the pond count.",
    crops: "Grow them on your farm and bring them here.",
  }[kind] || "";
}

/** The Muffle's line for this step, word by word under the known-words rule, as HTML. */
async function bubbleLine(arc, s, game) {
  const lang = studyLanguage();
  const e = SCRIPT.find((x) => x.id === `quest-${arc.id}-${s + 1}`);
  const line = e && typeof e[lang] === "string" && (!e.langs || e.langs.includes(lang)) ? e[lang] : null;
  const glyphs = (w) => `<span class="order-gw">${glyphsFor(w).map((g) => `<i class="mg" style="--g:${g}"></i>`).join("")}</span>`;
  if (!line) return { html: glyphs(`${arc.id}:${s}`), lang };
  let known = new Set();
  let seen = null;
  try {
    const { vocab, learned } = await Promise.race([loadWords(), new Promise((ok) => setTimeout(() => ok({ vocab: [], learned: new Set() }), 2500))]);
    known = knownKeys(vocab, learned, game.review, lang);
    if (feature("farm")) for (const k of wokenKeys(game, lang)) known.add(k);
    seen = await Promise.race([seenOf(lineWords(line, lang), lang), new Promise((ok) => setTimeout(() => ok(null), 2500))]);
  } catch { /* what is known so far */ }
  const read = readLine(line, known, lang, seen);
  const esc = (x) => String(x).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  return { html: read.words.map((w) => (w.known ? `<span class="q-w">${esc(w.text)}</span>` : glyphs(w.text))).join(""), lang, read };
}

/**
 * Open a quest's card. `x`: one of quests.questsNow (its arc, step and state); `changed()`: called after a yes or a
 * collect (to repaint the village or the list). Returns a promise of {close}.
 */
export async function openQuestCard(game, x, { changed = () => {} } = {}) {
  document.querySelector(".order-wrap")?.remove();
  const { arc, s, step } = x;
  const said = await bubbleLine(arc, s, game);
  const big = await pic(step, 40), small = await pic(step, 28);
  const decor = step.decor ? itemById(step.decor) : null;
  const wrap = h(`<div class="game-sheet-wrap over order-wrap"><div class="game-sheet order-sheet quest-sheet" role="dialog">
    <div class="game-sheet-head"><strong class="info-title"><span></span></strong><span class="spacer"></span><span class="q-step"></span>
      <button type="button" class="ghost icon" data-close title="Close">${icon("close")}</button></div>
    <div class="game-sheet-body order-body">
      <div class="order-scene">
        <span class="order-folk" style="background-image:url('${MUFFLE}${encodeURIComponent(arc.folk)}.png')"></span>
        <div class="order-bubble q-bubble"><span class="q-said">${said.html}</span>
          <span class="order-asks"><span class="order-ask">${big}<b>×${fmt(step.n)}</b></span></span></div>
      </div>
      <div class="order-wants"><div class="order-want"><span class="order-pic">${small}</span><span class="order-name"></span>
        <span class="order-bar" role="progressbar" aria-valuemin="0"><i></i></span><b class="order-count"></b></div></div>
      <div class="order-pays"><span class="order-label"></span><span class="order-chip order-coins">${amount("coins", step.coins)}</span></div>
      <p class="order-note"></p>
      <button type="button" class="primary order-give"></button>
    </div></div></div>`);
  const title = t(arc.name);
  wrap.querySelector(".info-title span").textContent = title;
  wrap.querySelector(".order-sheet").setAttribute("aria-label", title);
  wrap.querySelector(".q-step").textContent = arc.steps.length > 1 ? t("Step {0} of {1}", s + 1, arc.steps.length) : "";
  const q = wrap.querySelector(".q-said");
  q.lang = said.lang;
  q.dir = said.lang === "ar" || said.lang === "fa" ? "rtl" : "ltr";
  q.classList.toggle("unspaced", ["ja", "zh", "th"].includes(said.lang));
  wrap.querySelector(".order-name").textContent = taskName(step);
  wrap.querySelector(".order-label").textContent = t("Pays");
  if (decor) {
    const chip = h(`<span class="order-chip order-gift">${icon(decor.id, 24)}<span></span></span>`);
    chip.querySelector("span").textContent = t(decor.name);
    wrap.querySelector(".order-pays").append(chip);
  }
  const row = wrap.querySelector(".order-want"), bar = wrap.querySelector(".order-bar");
  const note = wrap.querySelector(".order-note"), btn = wrap.querySelector(".order-give");
  const paint = (cur) => {
    const got = cur.state === "offered" ? 0 : Math.min(cur.n, cur.have);
    bar.setAttribute("aria-valuemax", String(cur.n));
    bar.setAttribute("aria-valuenow", String(got));
    bar.querySelector("i").style.width = `${Math.round((100 * got) / cur.n)}%`;
    wrap.querySelector(".order-count").textContent = `${fmt(got)} / ${fmt(cur.n)}`;
    row.classList.toggle("full", cur.state === "ready");
    note.textContent = cur.state === "offered" ? `${t(countsText(step.kind))} ${step.kind === "crops" ? "" : t("From when you say yes.")}`.trim()
      : cur.state === "on" ? `${t("{0} more to go.", fmt(cur.n - got))} ${t(countsText(step.kind))}`
      : step.decor ? t("Done! Collect your coins and your keepsake.") : t("Done! Collect your coins.");
    btn.textContent = cur.state === "offered" ? t("Yes, I'll do it") : t("Collect");
    btn.disabled = cur.state === "on";
  };
  paint(x);
  const close = () => { wrap.remove(); document.removeEventListener("keydown", onKey, true); };
  const onKey = (e) => { if (e.key === "Escape") { e.stopPropagation(); close(); } };
  document.addEventListener("keydown", onKey, true);
  wrap.addEventListener("click", (e) => { if (e.target === wrap || e.target.closest("[data-close]")) close(); });
  btn.onclick = async () => {
    const now = questsNow(game, questCtx()).find((o) => o.arc.id === arc.id);
    if (!now) { close(); return; }
    if (now.state === "offered") {
      if (step.kind === "adds") await readLibrary();
      const r = acceptQuest(game, arc.id, questCtx());
      if (typeof r === "string") { toast(t(r), { error: true }); return; }
      saveGame();
      sfx("tick");
      toast(t("Quest started: {0}", taskName(step)));
      paint(questsNow(game, questCtx()).find((o) => o.arc.id === arc.id) || now);
      changed();
      return;
    }
    const r = collectQuest(game, arc.id, questCtx());
    if (typeof r === "string") { toast(t(r), { error: true }); return; }
    saveGame();
    sfx("lucky");
    fly("coin", btn, document.getElementById("g-coins"), { count: 3 });
    if (r.decor) toast(t("{0} is in your home now.", t((itemById(r.decor) || {}).name || "")));
    else toast(r.last ? t("Thank you! The story is told.") : t("Thank you! Come back tomorrow for more of the story."));
    close();
    changed();
  };
  document.body.append(wrap);
  return { close };
}

/** The quests for the market's Orders stall: those on the go first (their bars), then what the Muffles offer. `at`:
 * the stall's body; `keeper(job, px)`: a Muffle's portrait; `row`, `block`: screenparts'. */
export async function questList(at, game, { keeper, row, block, repaint }) {
  await readLibrary();
  const list = questsNow(game, questCtx());
  const b = block(t("Quests"));
  const order = { ready: 0, on: 1, offered: 2 };
  for (const x of [...list].sort((p, q) => order[p.state] - order[q.state])) {
    const sub = x.state === "offered" ? t("New quest") : x.state === "ready" ? t("Done! Collect it.") : `${fmt(x.have)} / ${fmt(x.n)}`;
    const r = row({ pic: "", name: `${t(x.arc.name)}: ${taskName(x.step)}`, sub, end: amount("coins", x.step.coins),
      open: () => openQuestCard(game, x, { changed: repaint }) });
    r.querySelector(".gs-row-pic").append(keeper(x.arc.folk, 40));
    b.append(r);
  }
  if (!list.length) b.append(Object.assign(h(`<p class="gs-state muted"></p>`), { textContent: t("No quests just now. The Muffles will have more tomorrow.") }));
  at.append(b);
}

