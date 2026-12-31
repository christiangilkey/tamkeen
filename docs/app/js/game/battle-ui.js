// The Battle screen: the game sheet's "battle" section (shop.js openShop draws its head, its "?" and the X back to
// Home, with a switch to its Friends side, friends-game.js). Laid out in blocks like the other game screens: your team,
// quick battles (wild, rental), the gym leaders as a path (gyms-ui.js), which words battles ask, and your record. The
// explanations live behind the "?" (battleHelp), not on the screen; what it shows is worked out in battlescreen.js.
// Also here: choosing a rental team, a friend's challenge, and small parts other battle screens share (a move in a
// few words, a creature's portrait). The battle itself is live (livebattle-ui.js shows it, livebattle.js runs it).

import { api, esc, h, state, toast } from "../app.js";
import * as social from "../social.js";
import { commonWords } from "../commonwords.js";
import { studyLanguage } from "../languages.js";
import { installedMeanings } from "../meanings.js";
import { dictionaryChoices } from "./dictwords.js";
import { plan, states } from "../review/deck.js";
import { dayNumber } from "../review/fsrs.js";
import { sortFolders } from "../review/vocabedit.js";
import { NONE, livePicks, pickList, picksName } from "../review/folderpicks.js";
import { openModal } from "../components/modal.js";
import { steady } from "../components/steady.js";
import { BADGES, BATTLE_UNLOCK_WORDS, LIVE_FORMS, LIVE_STYLE_TEXT, MOVE_STYLES, liveNow, powerNow, said } from "./data.js";
import { kindName, kindOrName } from "./beastnames.js";
import { describe, stageOf } from "./genome.js";
import { t } from "../i18n.js";
import {
  LAST_WORDS, MIN_SET, battlePicks, battleWordsFor, checkBadges, knownWords, markDue, pickQuestion, quizzable, retention, reviewSummary, setBattlePicks, setWords,
  weekNumber, weeklyRule,
} from "./rules.js";
import { WORD_MODES, fighters, friendTeam, placeInParty, rentalPool, setParty, wildTeam } from "./battle.js";
import { cardScale } from "./livebattle.js";
import { CHALLENGE_MIN, challengeWords, folderWords } from "./challenge.js";
import { LIMITS, cleanName, cleanProfile } from "./remote.js";
import { FRAME, animatePortrait, composeCreature, eggFile, icon } from "./render.js";
import { startWords } from "../review/startwords.js";
import { feature } from "../prototype.js";
import { said as onward } from "./waywords.js";
import { loadImage } from "./render.js";
import { hatchFirst } from "./firstegg-ui.js";
import { icon as lineIcon } from "../icons.js";
import { getGame, saveGame } from "./game.js";
import { answerSwitch } from "./answersay.js";
import { runLiveBattle } from "./livebattle-ui.js";
import { startAdventure, savedRun } from "./adventure-ui.js";
import { newRunBox, whereOf } from "./advresume-ui.js";
import { sheet as helpSheet } from "./info.js";
import { feedFirst, hungryButton, hungrySignHtml } from "./hunger-ui.js";
import { isHungry } from "./idle.js";
import { elementBadge } from "./movesui.js";
import { ROLES, moveTag } from "./movepick.js";
import { gymsBlock, leaderPortrait } from "./gyms-ui.js";
import { wildMeet } from "./movemeet.js";
import { giftWaiting } from "./movegift-ui.js";
import { rankedBlock, startRankedBattle } from "./ranked-ui.js";
import { block, details, fact, fmt, row, switcher, tile } from "./screenparts.js";
import { battleGate, nextGym, rentalLeft, teamOf, teamSlots, toggleRental, wildSetup, wordChoice } from "./battlescreen.js";
import { GYM_COUNT, LEADERS, gymProgress } from "./gyms.js";
import { raidBossName, raidBossOfDay, raidVersion } from "./raid.js";
import { bossPicture } from "./raidpic.js";

const ART = new URL("../../game-art/", import.meta.url).href;
const MODE_NAME = { last100: `Last ${LAST_WORDS} words`, unlimited: "All-time", due: "Flashcards due", folder: "A folder" };

/** A move in a few words, each translated on its own: "Strike · Power 45 · Shot" (how it works in a live
 * battle: livebattle.js, data.liveMove). `extra` replaces the power for moves that don't attack. */
export function moveLine(m, extra = null) {
  const form = liveNow(m).form;
  const what = m.kind === "attack" ? t("Power {0}", powerNow(m)) : extra || "";
  return [t(MOVE_STYLES[m.style].name), what, form === "self" ? "" : t(LIVE_FORMS[form].name)].filter(Boolean).join(" · ");
}
/** A move's label (prototype "move_labels"), each piece translated: "ATK · Beam · Long" (`short`, for the battle's
 * buttons and the narrow slots) or "Attack · Beam · Long range"; a move on the user itself has no range. */
export function moveTagText(m, short = false) {
  const g = moveTag(m);
  const role = ROLES[g.role];
  return [t(short ? role.tag : role.name), t(g.shape), g.range ? t(short ? g.range.tag : g.range.name) : ""].filter(Boolean).join(" · ");
}
/** What a move does and how it reaches, in full (for a tooltip). */
export const moveHelp = (m) => {
  const form = liveNow(m).form;
  return `${t(LIVE_STYLE_TEXT[m.style] || MOVE_STYLES[m.style].text)} ${t(LIVE_FORMS[form].name)}: ${t(LIVE_FORMS[form].text)}`;
};

/** A small picture of a creature (a canvas element), or of its egg until it has hatched: half as wide again as a creature's square
 * would show it, for an egg is small (EGG_BOX: the part of the square that is shown, from its foot up). */
const EGG_BOX = 64;
export function portrait(genome, size = 72) {
  const look = describe(genome), box = look.stage === "egg" ? EGG_BOX : FRAME;
  const c = h(`<canvas class="portrait" width="${box}" height="${box}" style="width:${size}px;height:${size}px"></canvas>`);
  composeCreature(look, { eyes: "open", mouth: "smile" }).then((frame) => {
    const ctx = c.getContext("2d");
    ctx.imageSmoothingEnabled = false;
    if (frame) ctx.drawImage(frame, (box - FRAME) / 2, box - FRAME);
    animatePortrait(c, frame, look); // (a colouring earned by a feat moves: its particles, ripple or shine)
  });
  return c;
}

let folderList = []; // the Vocab page's folders ({uid, name}, in its order), for battles from one folder

/** The saved words, and how many of them the owner knows (remembered in the flashcards, or well
 * known from battles). The count is kept in the game, so friends' all-time battles can use it. The list
 * also notes which words the flashcards have due for review now (rules.js markDue), for "due" battles. */
export async function loadWords(game) {
  let vocab = [];
  let log = {};
  try { vocab = await api("/vocab"); } catch { /* shown as zero words */ }
  try { log = (await api("/reviews")).reviews || {}; } catch { /* counted from battles only */ }
  try { folderList = sortFolders(await api("/vocab/folders")); } catch { folderList = []; }
  const cards = states(log);
  const learned = new Set([...cards].filter(([, card]) => card && card.known).map(([uid]) => uid));
  game.known = knownWords(game, vocab, learned);
  game.cards = vocab.length; // an all-time battle scales with every card saved (livebattle.js cardScale)
  // (due: the reviewer's own "due", the words whose wait is over; words never reviewed aren't among them)
  markDue(vocab, new Set(plan(vocab, cards, dayNumber(), 0).due.map((v) => String(v.uid || v.id))));
  return vocab;
}

/** Facts in labelled cells, two to a row (the shared .gs-facts look): [[label, value markup]]. */
function factCells(list) {
  const box = h(`<div class="gs-facts"></div>`);
  for (const [label, value] of list) {
    const cell = h(`<div class="gs-fact"><span class="gs-label"></span><span class="gs-fact-v">${value}</span></div>`);
    cell.querySelector(".gs-label").textContent = label;
    box.append(cell);
  }
  return box;
}

/**
 * How to challenge a friend (challenge.js): battle their team with my words as usual, or challenge them on one of my
 * folders (only when we study the same language, `same`). The folder's words go to them in a message; then my battle
 * starts. Resolves { words, folder } for a folder challenge (already sent), {} for a usual battle, null if closed.
 */
export function challengeChoice(friend, name, same) {
  return new Promise((resolve) => {
    let done = false;
    const finish = (v) => { if (!done) { done = true; resolve(v); } };
    const m = openModal({ title: t("Challenge {0}", name), cls: "bt-folder-back", onClose: () => finish(null) });
    const list = h(`<div class="bt-folder-list"></div>`);
    const option = (iconName, title, sub) => {
      const b = h(`<button type="button" class="bt-folder bt-choice">${lineIcon(iconName, 18)}<span class="bt-folder-name"><strong></strong><span class="bt-choice-sub"></span></span></button>`);
      b.querySelector("strong").textContent = title;
      b.querySelector(".bt-choice-sub").textContent = sub;
      list.append(b);
      return b;
    };
    option("game", t("Battle their team"), t("With your battle words, as usual.")).onclick = () => { finish({}); m.close(); };
    const fold = option("folder", t("Challenge them on a folder"), same
      ? t("Pick one of your folders: you both battle with its words. They get the words in your chat.")
      : t("Only with a friend who studies the same language as you."));
    fold.disabled = !same;
    fold.onclick = async () => {
      fold.disabled = true;
      const game = getGame();
      const vocab = await loadWords(game);
      list.replaceChildren();
      m.setTitle(t("Challenge {0} on which folder?", name));
      const note = h(`<p class="bt-folder-note muted"></p>`);
      note.textContent = folderList.length ? t("A folder needs at least {0} words with a meaning.", CHALLENGE_MIN)
        : t("No folders yet. Make one on the Vocab page and put at least {0} words in it.", CHALLENGE_MIN);
      for (const f of folderList) {
        const words = folderWords(vocab, f.uid);
        const ok = words.length >= CHALLENGE_MIN;
        const b = h(`<button type="button" class="bt-folder">${lineIcon("folder", 18)}<span class="bt-folder-name"></span><span class="bt-folder-n"></span></button>`);
        b.querySelector(".bt-folder-name").textContent = f.name;
        b.querySelector(".bt-folder-n").textContent = ok ? t("{0} words", fmt(words.length)) : t("{0} of {1} words", fmt(words.length), fmt(CHALLENGE_MIN));
        b.disabled = !ok;
        b.onclick = async () => {
          for (const x of list.querySelectorAll("button")) x.disabled = true;
          try {
            await social.sendChallenge(friend.id, { folder: f.name, words, language: studyLanguage() });
          } catch (e) {
            toast(e.message, { error: true });
            for (const x of list.querySelectorAll("button")) x.disabled = false;
            return;
          }
          toast(t("Challenge sent: {0} can battle your team with “{1}”.", name, f.name));
          finish({ words, folder: f.name });
          m.close();
        };
        list.append(b);
      }
      list.before(note);
      list.querySelector(".bt-folder:not(:disabled)")?.focus({ preventScroll: true });
    };
    m.body.append(list);
    list.querySelector(".bt-folder:not(:disabled)")?.focus({ preventScroll: true }); // (for the controller)
  });
}

/** Where the questions come from, in a few words (wordChoice's answer `w`; `n`: how many folders are picked). */
const fromWords = (w, n) => (w.all ? t("All {0} words", fmt(w.questions))
  : w.set === "due" && !w.short ? t("{0} due for review", fmt(w.questions))
  : w.set === "folder" && !w.short ? (n > 1 ? t("{0} in the folders", fmt(w.questions)) : t("{0} in the folder", fmt(w.questions)))
  : t("Newest {0}", fmt(w.questions)));

/** What the games ask now, for the Words tile on Home: { text, own } (`own`: the folders' names, the learner's
 * own words, not to be translated). Resolves to null when the words can't be loaded. */
export async function wordChoiceLine(game = getGame()) {
  let vocab;
  try { vocab = await loadWords(game); } catch { return null; }
  const meanings = quizzable(vocab).length;
  const picks = pickList(livePicks(battlePicks(game), folderList));
  const due = vocab.reviewDue || null;
  const set = game.battleMode === "due" || game.battleMode === "folder";
  const size = set ? setWords(vocab, game.battleMode, { due, folder: picks }).length : 0;
  const w = wordChoice(game.battleMode, { meanings, scale: cardScale(game.cards || 0), setSize: size });
  if (w.set === "folder" && !w.short) {
    const nameOf = (uid) => (folderList.find((f) => f.uid === uid) || {}).name;
    return { text: picksName(picks, nameOf, t("Not in a folder")), own: true };
  }
  return { text: fromWords(w, picks.length), own: false };
}

/** The games' words, in a box of their own (the Words tile on Home; the owner: "the words folder picker should be
 * here as a button", one choice for battles and fishing). `changed()` runs after a change.
 * With prototype "word_play" (the owner, 2026-12-01: "The game words that comes when selecting get more words, it
 * should have a play button on each which allows the user to jump back into the game. It also needs to be redesigned
 * for our new style") the four choices are rows in the app's plain look, each with its own Play: it picks that set
 * and the box closes, then `play(uids)` runs with the words the games will ask (under the pond and the farm the
 * practice round starts on them: reviewplay.js); without a `play` (the Words tile on Home) Play only closes the box,
 * back on the game's Home. */
export function openWordChoice({ changed = () => {}, play = null, closed = null } = {}) { // (closed: once it's gone, Adventure's words between areas)
  if (hatchFirst()) return;
  const game = getGame();
  if (feature("practice_cards") && !play) return import("./changewords.js").then((c) => c.openChangeWords({ picked: changed, closed: closed || undefined, extra: answerSwitch(game, saveGame) })); // (the games ask flashcards)
  const rows = feature("word_play");
  const scene = feature("game_menus"); // (the creature out in the arena, and one Play: gamemenus.js)
  const m = openModal({ title: t("Game words"), cls: scene ? "gs-game gm-back gm-words" : rows ? "wp-back" : "bt-words-back", onClose: closed || undefined });
  const wait = h(`<p class="gs-state muted">Loading your words…</p>`);
  m.body.append(wait);
  loadWords(game).then((vocab) => {
    if (!wait.isConnected) return;
    if (scene) {
      const go = (uids) => { m.close(); if (play) play(uids); };
      import("./gamemenus.js").then((look) => wait.replaceWith(wordModePicker(game, changed, { vocab, folders: folderList, play: go, scene: { look, m, go: !!play } })));
      return;
    }
    if (rows) {
      const go = (uids) => { m.close(); if (play) play(uids); };
      wait.replaceWith(wordModePicker(game, changed, { vocab, folders: folderList, play: go }));
      m.body.append(answerSwitch(game, saveGame)); // (Hear answers in a sentence: prototype answer_sentence, answersay.js)
      return;
    }
    wait.replaceWith(wordModePicker(game, changed, { vocab, folders: folderList }),
      h(`<p class="bt-words-note muted">Battles and fishing both ask these words.</p>`));
    m.body.append(answerSwitch(game, saveGame));
  }).catch(() => { wait.textContent = t("Your words couldn't be loaded. Try again."); });
  return m;
}

/** The choice of words for battles: a switch of four (the newest 100, all-time, the words due for review in the
 * flashcards, folders'), and what the one chosen means, in facts that keep their place. The folders picked (one or
 * several, and "Not in a folder" among them) count once MIN_SET of their words together have a meaning (the owner:
 * "the folder must contain at least 20 words"); until then battles ask the newest words, and a line says so.
 * `vocab`: the saved words (loadWords: with the ones due marked); `folders`: the Vocab page's, in its order.
 * `play(uids)` (prototype "word_play", openWordChoice): the four as rows, each with a Play that picks it and then
 * calls it with the words the games will ask. */
export function wordModePicker(game, onChange = () => {}, { vocab = [], folders = [], battle = true, play = null, scene = null } = {}) {
  const box = h(`<div class="bt-words"></div>`);
  const meanings = quizzable(vocab).length;
  const due = vocab.reviewDue || null;
  const picked = () => pickList(livePicks(battlePicks(game), folders)); // (a folder since deleted drops out)
  const sizeOf = (mode, folder = picked()) => setWords(vocab, mode, { due, folder }).length;
  const nameOf = (uid) => (folders.find((f) => f.uid === uid) || {}).name;
  let then = null; // (a Play waiting for its choice: a folder's may wait for the folders to be picked)
  const choose = (mode) => {
    game.battleMode = mode; saveGame(); paint(); onChange();
    const go = then;
    then = null;
    if (go) go(battleWordsFor(vocab, game).map((v) => String(v.uid || v.id)));
  };

  /** The folders to choose from ("Not in a folder" first), each with how many of its words can be asked. A tap
   * ticks one or takes it off; their words together (each once) are counted live under the list, and "Use these
   * folders" turns on once they reach MIN_SET. */
  function pickFolder() {
    const m = openModal({ title: t("Game words from a folder"), cls: "bt-folder-back" });
    const list = h(`<div class="bt-folder-list"></div>`);
    const note = h(`<p class="bt-folder-note muted"></p>`);
    note.textContent = t("Pick one or more. Together they need at least {0} words with a meaning.", MIN_SET);
    const foot = h(`<div class="bt-folder-foot"><span class="bt-folder-total"></span><button type="button" class="primary bt-folder-use">Use these folders</button></div>`);
    const total = foot.querySelector(".bt-folder-total");
    const use = foot.querySelector(".bt-folder-use");
    let picks = picked();
    const dueWords = new Set(setWords(vocab, "due", { due })); // (the words the flashcards have due now)
    const dueIn = (words) => words.filter((v) => dueWords.has(v)).length;
    const count = () => {
      const n = picks.length ? sizeOf("folder", picks) : 0;
      // (the owner, 2026-11-29: "81 of 20 words" read oddly: how many are chosen, and how many the games need)
      total.textContent = n === 1 ? t("1 word chosen · {0} needed", fmt(MIN_SET)) : t("{0} words chosen · {1} needed", fmt(n), fmt(MIN_SET));
      total.classList.toggle("ok", n >= MIN_SET);
      use.disabled = n < MIN_SET;
    };
    const row = (uid, name, own) => {
      const on = picks.includes(uid);
      const b = h(`<button type="button" class="bt-folder${on ? " on" : ""}" aria-pressed="${on}"><span class="pick-box${on ? " on" : ""}" aria-hidden="true">${lineIcon("check", 14)}</span><span class="bt-folder-name"></span><span class="bt-folder-due" hidden></span><span class="bt-folder-n"></span></button>`);
      const label = b.querySelector(".bt-folder-name");
      label.textContent = name;
      if (own) label.setAttribute("translate", "no"); // (a folder's name is the learner's)
      const words = setWords(vocab, "folder", { folder: [uid] });
      b.querySelector(".bt-folder-n").textContent = words.length === 1 ? t("1 word") : t("{0} words", fmt(words.length));
      // How many of them the flashcards have due now, in the brand's purple before the count; nothing when none (the
      // owner, 2026-11-29: "the amount due for review in our brand's purple to the left like '8 due' … If none are due
      // then put nothing")
      const dueHere = dueIn(words);
      if (dueHere) Object.assign(b.querySelector(".bt-folder-due"), { hidden: false, textContent: t("{0} due", fmt(dueHere)) });
      b.onclick = () => {
        picks = picks.includes(uid) ? picks.filter((x) => x !== uid) : [...picks, uid];
        const now = picks.includes(uid);
        b.classList.toggle("on", now);
        b.setAttribute("aria-pressed", String(now));
        b.querySelector(".pick-box").classList.toggle("on", now);
        count();
      };
      list.append(b);
    };
    row(NONE, "Not in a folder", false);
    for (const f of folders) row(f.uid, f.name, true);
    use.onclick = () => { setBattlePicks(game, picks); m.close(); choose("folder"); };
    count();
    m.body.append(note, list, foot);
    (list.querySelector(".bt-folder.on") || list.querySelector(".bt-folder"))?.focus({ preventScroll: true }); // (for the controller)
  }

  const paint = () => (scene ? paintScene() : play ? paintRows() : paintSwitch());
  /**
   * The line that says the choice has too few words ("Only 3 words are due for review..."), in a place of its own
   * that is there whichever choice is made: the line each short choice would bring lies in it unseen, so picking a
   * choice never makes the box taller or shorter (the owner, 2026-12-01: "Fix all issues like this where things shift
   * when selecting a response"). No choice short: no place, and no room taken.
   */
  function shortLine(w, cls, look) {
    const dueNow = sizeOf("due");
    const folder = picked().length ? picksName(picked(), nameOf, t("Not in a folder")) : "";
    const dueSays = dueNow ? t("Only {0} words are due for review. The games need {1}, so until then they ask your newest words.", fmt(dueNow), fmt(MIN_SET))
      : t("No words are due for review right now. The games need {0}, so until then they ask your newest words.", fmt(MIN_SET));
    const folderSays = folder ? t("“{0}” has fewer than {1} words with a meaning now, so the games ask your newest words.", folder, fmt(MIN_SET))
      : t("Choose a folder with at least {0} words.", fmt(MIN_SET));
    const line = h(`<p class="${cls} ${look}"></p>`);
    line.hidden = !w.short;
    if (w.short) line.textContent = w.set === "due" ? dueSays : folderSays;
    return steady(line, [dueNow < MIN_SET ? [look, dueSays] : null, folder && sizeOf("folder") < MIN_SET ? [look, folderSays] : null].filter(Boolean));
  }
  // (prototype "word_play") Each choice a row: its line icon, its name and what it holds, and its own Play. A tap on
  // the row picks it, as the switch did (a folder: the folders' list when none is ready, or to change them); Play
  // picks it and goes. Under the rows what the choice means, as plain facts, and the line about both games.
  const ROW_ICON = { last100: "recent", unlimited: "book", due: "calendar", folder: "folder" };
  const folderReady = () => picked().length > 0 && sizeOf("folder") >= MIN_SET;
  const words = (n) => (n === 1 ? t("1 word") : t("{0} words", fmt(n)));
  const holds = (id) => {
    if (id === "last100") return words(Math.min(LAST_WORDS, meanings));
    if (id === "unlimited") return words(meanings);
    if (id === "due") { const n = sizeOf("due"); return n ? t("{0} due", fmt(n)) : t("None due right now"); }
    const name = picksName(picked(), nameOf, t("Not in a folder"));
    return name ? `${name} · ${words(sizeOf("folder"))}` : t("Choose a folder");
  };
  /**
   * (prototype "game_menus", the owner's pick of 2026-12-19: "Your creature is ready") The creature out in the arena
   * with how many words the games will ask and their strength beside it; the four choices under it, a tap picks one; one
   * button plays with what is picked (opened with nothing to play: "Done"). The scene and the switch are made once, so
   * a pick redraws only the rows.
   */
  let stage = null;
  function paintScene() {
    const { look, m, go } = scene;
    const set = game.battleMode === "due" || game.battleMode === "folder";
    const w = wordChoice(game.battleMode, { meanings, scale: cardScale(game.cards || 0), setSize: set ? sizeOf(game.battleMode) : 0 });
    if (!stage) {
      stage = look.wordsScene(m, game.creature ? portrait(game.creature, 128) : null);
      const rows = h(`<div class="gm-rows"></div>`);
      const foot = h(`<div class="gm-buttons"><button type="button" class="gm-main"></button></div>`);
      box.className = "gm-cook gm-words-box";
      box.append(stage.el, rows, answerSwitch(game, saveGame), foot);
      Object.assign(stage, { rows, button: foot.firstChild });
      stage.button.onclick = () => {
        then = play;
        if (game.battleMode === "folder" && !folderReady()) { pickFolder(); return; }
        choose(wordChoice(game.battleMode, { meanings }).mode);
      };
    }
    const has = { last100: Math.min(LAST_WORDS, meanings), unlimited: meanings, due: sizeOf("due"), folder: picked().length ? sizeOf("folder") : 0 };
    const focus = [...stage.rows.querySelectorAll(".gm-row")].indexOf(document.activeElement);
    stage.rows.replaceChildren(...WORD_MODES.map((id) => look.wordsRow({
      name: MODE_NAME[id], count: has[id], on: w.mode === id, opens: id === "folder",
      sub: id === "folder" ? picksName(picked(), nameOf, t("Not in a folder")) || t("Choose a folder") : "", own: id === "folder" && picked().length > 0,
      pick: () => {
        then = null;
        if (id === "folder" && (w.mode === id || !folderReady())) { pickFolder(); return; }
        if (w.mode !== id) choose(id);
      },
    })), shortLine(w, "gm-note", "gm-warn"));
    if (focus >= 0) stage.rows.querySelectorAll(".gm-row")[focus]?.focus({ preventScroll: true });
    const asks = battleWordsFor(vocab, game).length;
    stage.set(asks, battle && w.all ? `×${w.strength.toFixed(2)}` : null);
    stage.button.textContent = !go ? t("Done") : asks === 1 ? t("Play with 1 word") : t("Play with {0} words", fmt(asks));
  }
  function paintRows() {
    const set = game.battleMode === "due" || game.battleMode === "folder";
    const w = wordChoice(game.battleMode, { meanings, scale: cardScale(game.cards || 0), setSize: set ? sizeOf(game.battleMode) : 0 });
    box.className = "wp";
    const list = h(`<div class="wp-list"></div>`);
    for (const id of WORD_MODES) {
      const on = w.mode === id;
      const row = h(`<div class="wp-row${on ? " on" : ""}"><button type="button" class="wp-pick" aria-pressed="${on}">${lineIcon(ROW_ICON[id], 22)}<span class="wp-text"><strong></strong><span></span></span><span class="wp-check">${lineIcon("check", 18)}</span></button><button type="button" class="wp-play">${lineIcon("play", 16)}<span>Play</span></button></div>`);
      row.querySelector("strong").textContent = MODE_NAME[id];
      const sub = row.querySelector(".wp-text > span");
      sub.textContent = holds(id);
      if (id === "folder" && picked().length) sub.setAttribute("translate", "no"); // (folder names are the learner's)
      row.querySelector(".wp-pick").onclick = () => {
        then = null;
        if (id === "folder" && (on || !folderReady())) { pickFolder(); return; }
        if (!on) choose(id);
      };
      row.querySelector(".wp-play").onclick = () => {
        then = play;
        if (id === "folder" && !folderReady()) { pickFolder(); return; }
        choose(id);
      };
      list.append(row);
    }
    const facts = h(`<dl class="wp-facts"></dl>`);
    const add = (label, value) => {
      const d = h(`<div><dt></dt><dd></dd></div>`);
      d.querySelector("dt").textContent = t(label);
      d.querySelector("dd").textContent = value;
      facts.append(d);
    };
    add("Questions from", fromWords(w, picked().length));
    if (battle) add("Strength", w.all ? `×${w.strength.toFixed(2)}` : t("Same for all"));
    add("Words due", fmt(reviewSummary(game, battleWordsFor(vocab, game)).due));
    const parts = [list, facts, shortLine(w, "wp-note", "wp-warn")];
    parts.push(h(`<p class="wp-note">Battles and fishing both ask these words.</p>`));
    box.replaceChildren(...parts);
  }
  function paintSwitch() {
    const set = game.battleMode === "due" || game.battleMode === "folder";
    const w = wordChoice(game.battleMode, { meanings, scale: cardScale(game.cards || 0), setSize: set ? sizeOf(game.battleMode) : 0 });
    const sw = switcher(WORD_MODES.map((id) => ({ id, word: MODE_NAME[id] })), w.mode, (id) => {
      // A folder chosen before (with enough words) comes straight back; else the list of folders opens.
      if (id === "folder" && !(picked().length && sizeOf("folder") >= MIN_SET)) { pickFolder(); return; }
      choose(id);
    }, "bt-seg");
    const parts = [sw];
    const folder = w.set === "folder" ? picksName(picked(), nameOf, t("Not in a folder")) : "";
    {
      // (The folder's row is there whichever choice is made, unseen and out of reach unless Folder is chosen: it used
      // to come in under the switch and push the facts down, and go again with the next choice.)
      const pick = h(`<button type="button" class="bt-folder-pick" title="Choose other folders">${lineIcon("folder", 18)}<span></span>${lineIcon("chevron", 16)}</button>`);
      const label = pick.querySelector("span");
      label.textContent = folder || t("Choose a folder");
      if (folder) label.setAttribute("translate", "no"); // (folder names are the learner's; "Not in a folder" came translated)
      pick.onclick = pickFolder;
      if (w.set !== "folder") { pick.classList.add("bt-away"); pick.disabled = true; pick.setAttribute("aria-hidden", "true"); }
      parts.push(pick);
    }
    const from = fromWords(w, picked().length);
    parts.push(factCells([
      fact("Questions from", esc(from)),
      ...(battle ? [fact("Strength", w.all ? `×${w.strength.toFixed(2)}` : t("Same for all"))] : []), // (how strong creatures fight)
      fact("Words due", fmt(reviewSummary(game, battleWordsFor(vocab, game)).due)),
    ]));
    parts.push(shortLine(w, "bt-words-note", "muted"));
    if (!battle) parts.push(h(`<p class="bt-words-note muted">Battles and fishing both ask these words.</p>`));
    box.replaceChildren(...parts);
  }
  paint();
  return box;
}

/** Open the Battle screen (the home card's Battle tile, "Battle again" after a battle). `changed()` runs when
 * something there changes the game; `waiting` > 0 puts that number on the Friends switch (gifts and challenges
 * waiting); `focus` = "gyms" scrolls to the gym leaders. */
export function openBattleMenu({ changed = () => {}, waiting = 0, focus = null } = {}) {
  return import("./shop.js").then((m) => m.openShop("battle", changed, { counts: { friends: Math.max(0, Number(waiting) || 0) }, focus }));
}

/**
 * Fill `body` with the Battle screen. Battles open once 20 words are saved: they are made of your own words. `go`
 * turns the sheet to another section (a team member opens Creatures); `close` closes the sheet (before a battle);
 * `focus` = "gyms" scrolls to the gym leaders once they are drawn.
 */
export function battlePanel(body, game, changed, go, close, focus = null) {
  const page = h(`<div class="bt-page"></div>`);
  const wait = block();
  wait.append(h(`<p class="gs-state muted">Loading your words…</p>`));
  page.append(wait);
  body.append(page);
  // The flashcards over everything, then back here: with the first words just added, and for an egg still to hatch.
  const cards = () => {
    close();
    import("../review/reviewhere.js").then((m) => m.reviewHere({ onClose: () => openBattleMenu({ changed }) })).catch(() => {});
  };
  const ctx = { changed, go, close, cards, again: () => draw() };
  const draw = () => loadWords(game).then((vocab) => {
    if (!page.isConnected) return; // closed, or turned to Friends meanwhile
    for (const id of checkBadges(game, { words: vocab.length })) badgeToast(id);
    saveGame();
    if (feature("battle_sheet_v2")) { sheetV2(page, body, game, vocab, ctx, focus === "gyms" ? "champions" : null); return; }
    page.replaceChildren(...battleBlocks(game, vocab, ctx));
    const gyms = focus === "gyms" && page.querySelector(".bt-gyms");
    if (gyms) {
      body.scrollTop = Math.max(0, gyms.offsetTop - page.offsetTop - 4);
      (gyms.querySelector(".bt-gym.open") || gyms.querySelector(".bt-gym"))?.focus({ preventScroll: true }); // (for the controller)
    }
  });
  draw();
}

// ---------- the Battle screen laid out anew (prototype "battle_sheet_v2") ----------
// The owner (2026-12-12): cleaner, less clutter, in a clear order. Your team at the top, shown simply; then one row for
// each kind of battle, in his order: Adventure, Quick battles, Champions (the gym leaders' new name), Raid boss,
// Ranked. A row opens that kind's own page (its tiles, as before) with a way back; your record at the foot.

/** Draw the new Battle screen in `page` (inside the sheet's scrolling `body`): the list, or kind `view`'s page
 * ("adventure", "quick", "champions", "raid" or "ranked"). */
function sheetV2(page, body, game, vocab, ctx, view = null) {
  const gate = battleGate({ words: vocab.length, meanings: quizzable(vocab).length, canAsk: !!pickQuestion(game, vocab), hatched: teamOf(game).length });
  if (gate) { page.replaceChildren(gateBlock(game, gate, ctx)); return; }
  const show = (v) => {
    const from = view;
    view = v;
    paint();
    body.scrollTop = 0;
    const back = v ? page.querySelector(".bt-back") : from && page.querySelector(`.bt-kind[data-kind="${from}"]`);
    back?.focus({ preventScroll: true }); // (for the controller and the keyboard: where they were)
  };
  const paint = () => {
    page.classList.toggle("bt-in", !!view);
    page.replaceChildren(...(view ? kindPage(view) : [teamBlock(game, ctx.go, true), kindsBlock(game, show), recordBlock(game)]));
  };
  function kindPage(v) {
    const back = h(`<button type="button" class="ghost bt-back">${lineIcon("chevronLeft", 18)}<span>Battle</span></button>`);
    back.onclick = () => show(null);
    const blocks = {
      adventure: () => adventureBlock(vocab, ctx.close),
      quick: () => quickBlock(game, vocab, ctx.close),
      champions: () => gymsBlock(game, vocab, ctx.close),
      raid: () => raidPage(() => paint()),
      ranked: () => rankedBlock(game, vocab, ctx.close, (match, refresh) => startRankedBattle(match, vocab, refresh)),
    };
    return [back, (blocks[v] || blocks.quick)() || block()];
  }
  paint();
  if (view === "champions") (page.querySelector(".bt-gym.open") || page.querySelector(".bt-gym"))?.focus({ preventScroll: true }); // ("Battle again")
}

/** The kinds of battle, a row each (only those that are on), in the owner's order. `show(kind)` opens one. */
function kindsBlock(game, show) {
  const b = block();
  b.classList.add("bt-kinds");
  const add = (kind, pic, name, sub) => {
    const r = row({ pic: "", name: t(name), sub: "", end: `<span class="gs-chev">${lineIcon("chevron", 18)}</span>`, open: () => show(kind) });
    r.classList.add("bt-kind");
    r.dataset.kind = kind;
    const p = r.querySelector(".gs-row-pic");
    if (typeof pic === "string") p.innerHTML = pic; else p.append(pic);
    r.querySelector(".gs-row-sub").textContent = sub;
    b.append(r);
  };
  if (feature("adventure")) {
    add("adventure", `<span class="bt-kind-art ${feature("adv_boss_places") ? "bt-kind-road" : "bt-kind-waystone"}"></span>`, "Adventure",
      feature("adv_resume") && savedRun() ? t("Continue run · {0}", whereOf(savedRun()).area) : savedRun() ? t(onward("Carry on from the last Waystone")) : t("A run through the fog"));
    const road = b.querySelector(".bt-kind-road"); if (road) loadImage("adventure/things/signpost.png").then((img) => { if (img) road.append(img.cloneNode()); }); // (prototype adv_boss_places: a signpost, no Waystone)
  }
  add("quick", portrait(wildTeam(Math.random, 1)[0], 48), "Quick battles", t("A wild encounter or a rental duel"));
  const { beaten } = gymProgress(game);
  const next = nextGym(game);
  add("champions", leaderPortrait(LEADERS[next >= 0 ? next : LEADERS.length - 1], 48), "Champions",
    giftWaiting(game) ? t("A free attack is waiting") // (prototype "move_meet": the pick for a first win, movegift-ui.js)
    : next < 0 ? t("All ten beaten") : beaten ? t("{0} of {1} beaten · next, {2}", fmt(beaten), fmt(GYM_COUNT), LEADERS[next].name) : t("Ten to beat, one after another"));
  if (feature("raid_live")) {
    const boss = raidBossOfDay(new Date());
    const pic = h(`<span class="bt-kind-art bt-kind-boss"></span>`);
    bossPicture(pic, boss, raidVersion(boss)); // (as it will be fought)
    add("raid", pic, "Raid boss", t("Today: {0}", t(raidBossName(boss))));
  }
  if (feature("ranked")) add("ranked", icon("trophy", 40), "Ranked", t("Live against another player"));
  return b;
}

/** The raid's page: the live raid block (raid-ui.js), once it is known who is signed in (it says what is missing). */
function raidPage(again) {
  const holder = block();
  holder.append(h(`<p class="gs-state muted">${t("Loading…")}</p>`));
  social.currentUser().catch(() => null).then(async (me) => {
    if (!holder.isConnected) return;
    const { raidLiveBlock } = await import("./raid-ui.js");
    holder.replaceWith(raidLiveBlock(me || null, again) || block());
  });
  return holder;
}

/** The screen's blocks, or the one block saying what keeps battles closed. */
function battleBlocks(game, vocab, ctx) {
  const team = teamOf(game);
  const gate = battleGate({ words: vocab.length, meanings: quizzable(vocab).length, canAsk: !!pickQuestion(game, vocab), hatched: team.length });
  if (gate) return [gateBlock(game, gate, ctx)];
  return [
    teamBlock(game, ctx.go),
    quickBlock(game, vocab, ctx.close),
    adventureBlock(vocab, ctx.close), // (prototype "adventure": null without it)
    gymsBlock(game, vocab, ctx.close),
    rankedBlock(game, vocab, ctx.close, (match, refresh) => startRankedBattle(match, vocab, refresh)), // (prototype "ranked": null without it)
    recordBlock(game),
  ].filter(Boolean);
}

// ---------- when battles are still closed ----------

/** What keeps battles closed, with the way on. `ctx`: {cards, again}: open the flashcards and come back; draw again. */
function gateBlock(game, gate, ctx) {
  const b = block();
  const box = h(`<div class="gs-empty bt-gate"><span class="bt-gate-pic"></span><strong class="bt-gate-title"></strong></div>`);
  const title = box.querySelector(".bt-gate-title");
  const pic = box.querySelector(".bt-gate-pic");
  if (gate.id === "words" && !gate.have) {
    // (no words at all, a new learner: the ready-made list, then its cards, whose first day hatches the egg)
    pic.innerHTML = icon("battle", 48);
    title.textContent = t("Battles open at {0} saved words", fmt(gate.need));
    box.append(h(`<span>${esc(t("They are made of your own words. A ready-made list is enough to open them."))}</span>`),
      startWords({ cls: "primary", leave: (hash) => { ctx.close(); location.hash = hash; }, onStart: () => {
        if (!b.isConnected) return;
        if (teamOf(game).length) ctx.again(); else ctx.cards();
      } }));
  } else if (gate.id === "words") {
    pic.innerHTML = icon("battle", 48);
    title.textContent = t("Battles open at {0} saved words", fmt(gate.need));
    box.append(factCells([fact("Saved", fmt(gate.have)), fact("Still to save", fmt(gate.need - gate.have))]),
      h(`<span class="cr-bar bt-gate-bar"><i style="width:${Math.round(Math.min(1, gate.have / gate.need) * 100)}%"></i></span>`),
      h(`<span>Save words with ★ while you listen and read.</span>`));
  } else if (gate.id === "meanings") {
    pic.innerHTML = icon("hint", 48);
    title.textContent = t("Your words need meanings");
    box.append(factCells([fact("Saved", fmt(gate.need)), fact("With a meaning", fmt(gate.have))]),
      h(`<span>Questions need meanings: fill some in on the Vocab page.</span>`),
      h(`<a class="btn primary" href="#/vocab" data-close>Open Vocab</a>`));
  } else {
    pic.innerHTML = `<img class="cr-egg" alt="" width="64" height="64" src="${ART}${eggFile(game.creature)}">`;
    title.textContent = t("Your egg hasn't hatched yet");
    box.append(h(`<span>${feature("one_streak") ? "Finish today's flashcards to hatch it, then come back to battle." : "Reach today's goal to hatch it, then come back to battle."}</span>`));
    const go = h(`<button type="button" class="primary">${esc(t("Review"))}</button>`);
    go.onclick = ctx.cards;
    box.append(go);
  }
  b.append(box);
  return b;
}

// ---------- your team ----------

const nameOf = kindOrName; // (prototype "creature_names_new": beastnames.js)

/** The creatures that fight for you, in a row like a party, numbered in the order they come out (the owner: switching
 * them was "really cumbersome and doesn't allow you to choose which order they come out"). Tap one to swap another
 * creature into its place (or to add one to an empty place); the arrows under it move it earlier or later. The choice
 * is saved (battle.js setParty) and every battle uses it: wild, gyms, friends' challenges (and what friends see). */
function teamBlock(game, go, simple = false) {
  const b = block("Your team");
  if (simple) b.classList.add("bt-team-simple"); // (the new Battle screen: picture, name and number only; a tap swaps or reorders)
  const row = h(`<div class="bt-team"></div>`);
  const slots = teamSlots(game);
  const team = slots.filter((i) => i !== null).map((i) => game.roster[i].seed);
  const hatched = game.roster.filter((g) => stageOf(g.growth || 0).id !== "egg");
  const save = (seeds) => { setParty(game, seeds); saveGame(); b.replaceWith(teamBlock(game, go, simple)); };
  slots.forEach((i, k) => {
    const cell = h(`<div class="bt-slot"></div>`);
    if (i === null) {
      if (hatched.length > team.length) {
        const add = h(`<button type="button" class="bt-member empty"><span class="bt-order">${k + 1}</span>${lineIcon("plus", 22)}<span>Add</span></button>`);
        add.onclick = () => partyPicker(game, team, k, save, go);
        cell.append(add);
      } else cell.append(h(`<div class="bt-member empty"><span class="bt-order">${k + 1}</span><span>Empty</span></div>`));
      row.append(cell);
      return;
    }
    const g = game.roster[i];
    const m = h(`<button type="button" class="cr-tile bt-member"><span class="bt-order">${k + 1}</span><span class="cr-tile-pic"></span><strong></strong></button>`);
    m.querySelector(".cr-tile-pic").append(portrait(g, simple ? 56 : 72));
    const name = m.querySelector("strong");
    name.textContent = nameOf(g);
    if (g.name) name.setAttribute("translate", "no"); // a name its owner gave it
    if (!simple) m.append(elementBadge(g.type));
    m.title = t("Swap");
    m.onclick = () => partyPicker(game, team, k, save, go);
    cell.append(m);
    if (isHungry(g)) cell.append(hungryButton(game, g, () => b.replaceWith(teamBlock(game, go, simple)), { word: false })); // (prototype "hunger")
    if (team.length > 1 && !simple) {
      const arrows = h(`<div class="bt-move">
        <button type="button" class="ghost icon" data-dir="-1" title="Move earlier" aria-label="Move earlier">${lineIcon("chevronLeft", 18)}</button>
        <button type="button" class="ghost icon" data-dir="1" title="Move later" aria-label="Move later">${lineIcon("chevron", 18)}</button></div>`);
      for (const a of arrows.querySelectorAll("button")) {
        const to = k + Number(a.dataset.dir);
        a.disabled = to < 0 || to >= team.length;
        a.onclick = () => save(placeInParty(team, to, team[k]));
      }
      cell.append(arrows);
    }
    row.append(cell);
  });
  b.append(row);
  return b;
}

/** Choose who goes in place `k` of the team: every hatched creature, those in the team with their number. A creature
 * already in the team swaps places with the one there. Moves are chosen on the Creatures screen. */
function partyPicker(game, team, k, save, go) {
  const grid = h(`<div class="bt-rentals"></div>`);
  for (const g of game.roster) {
    if (stageOf(g.growth || 0).id === "egg") continue;
    const at = team.indexOf(g.seed);
    const c = h(`<button type="button" class="cr-tile bt-rental"><span class="cr-tile-pic"></span><strong></strong></button>`);
    if (at >= 0) c.prepend(h(`<span class="bt-order">${at + 1}</span>`));
    c.classList.toggle("on", at === k);
    c.querySelector(".cr-tile-pic").append(portrait(g, 64));
    const name = c.querySelector("strong");
    name.textContent = nameOf(g);
    if (g.name) name.setAttribute("translate", "no");
    c.append(elementBadge(g.type));
    if (isHungry(g)) c.append(h(hungrySignHtml(g))); // (prototype "hunger")
    c.onclick = () => { d.close(); if (at !== k) save(placeInParty(team, k, g.seed)); };
    grid.append(c);
  }
  const d = details(() => ({
    title: [t("Who comes out first?"), t("Who comes out second?"), t("Who comes out third?")][k] || t("Choose a creature"),
    more: grid,
    buttons: [
      { word: "Choose moves", run: () => { d.close(); go("creatures"); } },
      { word: "Close", primary: true, run: () => d.close() },
    ],
  }));
  setTimeout(() => grid.querySelector(".on, button")?.focus({ preventScroll: true }), 0); // (for the controller)
}

// ---------- quick battles ----------

/** Two big tiles: a wild encounter (your team against wild creatures) and a rental duel (three of the week's six). */
function quickBlock(game, vocab, close) {
  const b = block("Quick battles");
  const grid = h(`<div class="gs-grid bt-two"></div>`);
  const wild = tile({ pic: "", name: "Wild encounter", sub: "Your team", open: () => wildBattle(game, vocab, close) });
  wild.querySelector(".gs-tile-pic").append(portrait(wildTeam(Math.random, 1)[0], 64));
  const pool = rentalPool(weekNumber());
  const rental = tile({ pic: "", name: "Rental duel", sub: "Even fight", open: () => rentalBox(game, vocab, close) });
  rental.querySelector(".gs-tile-pic").append(portrait(pool[0], 64));
  grid.append(wild, rental);
  b.append(grid);
  return b;
}

/** Adventure mode (prototype "adventure", game/ADVENTURE-PLAN.md): a run through an area of the Muffles' land. */
function adventureBlock(vocab, close) {
  if (!feature("adventure")) return null;
  const b = block("Adventure");
  const g = h(`<div class="gs-grid bt-two"></div>`);
  const run = tile({ pic: "", name: "New run", sub: "A run through the fog", open: () => startAdventure(vocab, { close }) });
  run.querySelector(".gs-tile-pic").innerHTML = icon("battle", 48);
  g.append(run);
  const saved = savedRun();
  if (saved && feature("adv_resume")) { // (the owner, 2026-12-25: "you could have like a continue run here")
    g.prepend(continueTile(saved, () => startAdventure(vocab, { close, resume: true })));
    run.onclick = async () => { const go = await newRunBox(); if (go) startAdventure(vocab, { close, resume: go === "go" }); };
  } else if (saved) { // (stopped at a Waystone: carry on from there)
    const on = tile({ pic: "", name: "Carry on", sub: onward("From the last Waystone"), open: () => startAdventure(vocab, { close, resume: true }) });
    on.querySelector(".gs-tile-pic").innerHTML = icon("battle", 48);
    g.prepend(on);
  }
  // the village gate on Lantern Cove's south side (the owner's pick, 2026-12-12): walk there and out; where the cove
  // isn't open yet (habitat.js doesn't take it), the run starts straight away. Not with prototype adventure_one_start
  // (the owner, 2026-12-12: "it should only be new run"): the gate is still there to walk to in the cove itself.
  if (!feature("adventure_one_start")) {
    const gate = tile({ pic: "", name: "Walk to the gate", sub: "Out through Lantern Cove", open: () => {
      close();
      const ask = { handled: false };
      window.dispatchEvent(new CustomEvent("tamkeen-go-gate", { detail: ask }));
      if (!ask.handled) startAdventure(vocab, { resume: !!savedRun() });
    } });
    gate.querySelector(".gs-tile-pic").innerHTML = icon("battle", 48); // (as the run's own tiles; the Battle sheet redesign chat fits it to the new layout)
    g.prepend(gate);
  }
  const book = tile({ pic: "", name: "Item book", sub: "Everything your runs have found", open: async () => { const { openItemBook } = await import("./advbook-ui.js"); openItemBook(getGame(), { back: "Battle" }); } });
  book.querySelector(".gs-tile-pic").innerHTML = icon("adventure/ui/book", 48); // (the items art brief's book, 16 px drawn 3x)
  g.append(book);
  b.append(g);
  return b;
}

/** (prototype adv_resume) "Continue run", across both tiles' width: the creature that was out, the area, the Waystone's
 * cards and the loose letters. */
function continueTile(saved, open) {
  const w = whereOf(saved), game = getGame();
  const who = game.roster.find((g) => g && g.seed === w.out) || game.roster[teamOf(game)[0]] || null;
  const b = h(`<button type="button" class="gs-tile bt-continue"><span class="gs-tile-pic"></span><span class="bt-continue-text"><strong></strong><span dir="auto"></span><small dir="auto"></small></span></button>`);
  if (who) b.querySelector(".gs-tile-pic").append(portrait(who, 64)); else b.querySelector(".gs-tile-pic").innerHTML = icon("battle", 48);
  b.querySelector("strong").textContent = t("Continue run");
  b.querySelector(".bt-continue-text > span").textContent = `${w.area} · ${w.line}`;
  b.querySelector("small").textContent = t("{0} loose letters", w.letters);
  b.onclick = open;
  return b;
}

function wildBattle(game, vocab, close) {
  close();
  const rand = Math.random;
  const mine = fighters(game, teamOf(game).map((i) => game.roster[i]), { wild: true, fed: new Date(), vsGame: true });
  const wild = wildTeam(rand, mine.length);
  const theirs = fighters(null, feature("move_meet") ? wildMeet(wild, { v2: feature("battle_moves_v2") }) : wild); // (prototype "move_meet": some wild creatures use an attack that moves, movemeet.js)
  runLiveBattle({ ...wildSetup(rand), mode: "wild", mine, theirs, cards: { me: vocab.length } }, vocab);
}

/** A rental duel: the week's six shared creatures in a box; choose three (a tap chooses or puts back), and your rival
 * fights with the other three. */
function rentalBox(game, vocab, close) {
  const pool = rentalPool(weekNumber());
  let chosen = new Set();
  const grid = h(`<div class="bt-rentals"></div>`);
  const cards = pool.map((g, i) => {
    const c = h(`<button type="button" class="cr-tile bt-rental"><span class="cr-tile-pic"></span><strong></strong><span class="bt-pick" hidden>${lineIcon("check", 14)}</span></button>`);
    c.querySelector(".cr-tile-pic").append(portrait(g, 64));
    c.querySelector("strong").textContent = kindName(describe(g).beast);
    c.append(elementBadge(g.type));
    c.onclick = () => { chosen = toggleRental(chosen, i); d.redraw(); };
    grid.append(c);
    return c;
  });
  const d = details(() => {
    cards.forEach((c, i) => {
      c.classList.toggle("on", chosen.has(i));
      c.setAttribute("aria-pressed", chosen.has(i) ? "true" : "false");
      const pick = c.querySelector(".bt-pick");
      pick.hidden = !chosen.has(i);
      pick.textContent = chosen.has(i) ? String([...chosen].indexOf(i) + 1) : ""; // the order they come out: the order chosen
    });
    const left = rentalLeft(chosen);
    return {
      title: "Rental duel",
      text: "Choose three, in the order they come out. Your rival fights with the other three.",
      more: grid,
      note: left ? t("Choose {0} more", left) : "",
      buttons: [
        { word: "Close", run: () => d.close() },
        { word: "Start the duel", primary: true, disabled: left > 0, run: () => {
          d.close();
          close();
          const mine = fighters(null, [...chosen].map((i) => pool[i])); // (in the order they were chosen)
          const theirs = fighters(null, pool.filter((_, i) => !chosen.has(i)));
          runLiveBattle({ mine, theirs, mode: "rental", foeForm: 0.7, rival: { id: null, name: "Rival", rating: game.rating } }, vocab);
        } },
      ],
    };
  });
}

// ---------- words and record ----------

/** Your record, like a trainer's card: skill, wins, how many answers were right lately, words known. */
function recordBlock(game) {
  const acc = retention(game);
  const b = block("Your record");
  b.append(factCells([
    fact("Skill", `${icon("rating")}${fmt(game.rating)}`),
    fact("Wins", fmt(game.stats.wins)),
    fact("Right lately", acc === null ? "–" : `${Math.round(acc * 100)}%`),
    fact("Words known", fmt(game.known)),
  ]));
  return b;
}

// ---------- the "?": how battles work ----------

/** A part of an explanation: a heading, then its points (markup). (Points as arguments, not in a list: the
 * translation finder passes over a string that opens a list.) */
function helpPart(title, ...items) {
  const part = h(`<div><strong></strong><ul class="info-list"></ul></div>`);
  part.querySelector("strong").textContent = title;
  for (const it of items) part.querySelector("ul").append(h(`<li>${it}</li>`));
  return part;
}

/** How battles work, over the Battle screen (its "?"). The explanations that used to sit on the screen are here. */
export function battleHelp(game, go, opts = {}) {
  const { body } = helpSheet("How battles work", "battle", opts);
  body.append(
    helpPart("A battle",
      `A battle is a review of your own vocab: each move you make is powered by a question about one of your saved words, and your rival answers from theirs. It takes about ${BATTLE_UNLOCK_WORDS} words for the questions to stay fresh. Save words with ★ while you listen and read.`,
      "Battles are live: walk your creature round the arena with the controller's stick, the keys, a click or your finger, and use a move with its button. Each move asks about one of your words while the battle waits: answer within 5 seconds or the move fails. The ground matters: some of it makes you faster, tougher or stronger."),
    helpPart("Your team", "Your first three hatched creatures fight, in the order of the Creatures page. Tap one to see it and choose its moves."),
    helpPart("Wild encounter",
      "Your own creatures against wild ones. Their age gives yours a small edge here only.",
      "A win may leave you an egg, while you have fewer than six creatures."),
    helpPart("Rental duel", "Pick three of this week's six shared creatures; your rival gets the rest. Always an even fight. Counts for your skill rating."),
    helpPart("Champions",
      "Ten champions, each harder than the last: they react faster, dodge more, aim where you are going and give you less time for each question. Beat one to open the next.",
      "The first win against each one pays coins and XP on top. Champions don't change your skill rating."),
    helpPart("Which words?",
      `Questions come from the ${LAST_WORDS} words you saved most recently, and every creature fights at the same level: the fairest fight for everyone.`,
      `Questions can be any word you have saved in this language, so they are harder. Your creatures grow stronger with every card you have: you have ${game.cards || 0}, so they fight at ×${cardScale(game.cards || 0).toFixed(2)} (×2 at most).`),
    helpPart("Your record",
      "Skill goes up when you win rental duels and friend battles, and down when you lose them.",
      "Right lately: how many of your answers in battles were right this week."),
  );
}

/**
 * Challenge a friend's team. They aren't there: their creatures fight with the moves they chose,
 * and answer as accurately as their owner usually answers their own words. You answer yours.
 * In an all-time battle each side is as strong as the cards its owner has saved.
 */
export async function startFriendBattle(friend, row, { words = null, folder = null } = {}) {
  if (hatchFirst()) return;
  const game = getGame();
  // Their team came from their device: only the checked copy fights (remote.js), whoever called this.
  const profile = cleanProfile(row) || cleanProfile({});
  const rivalName = cleanName(friend && friend.username, LIMITS.username) || "A friend";
  const rule = weeklyRule();
  const vocab = await loadWords(game);
  saveGame();
  if (vocab.length < BATTLE_UNLOCK_WORDS) { toast(`Battles unlock at ${BATTLE_UNLOCK_WORDS} saved words. You have ${vocab.length}.`); return; }
  // A folder challenge (challenge.js): its words, the player's own copy of each where they have one
  const set = words ? challengeWords(words, vocab) : null;
  if (set && set.length < CHALLENGE_MIN) { toast(t("This challenge has fewer than {0} words with a meaning.", CHALLENGE_MIN)); return; }
  if (!set && !pickQuestion(game, vocab)) { toast("Your words need meanings before they can be asked. Fill some in on the Vocab page."); return; }
  const mineIdx = teamOf(game, rule);
  if (!mineIdx.length) { toast(`None of your creatures fit this week's rule (${rule.name}).`); return; }
  const theirTeam = friendTeam(profile, rule);
  if (!theirTeam.length) { toast(`${rivalName} has no creatures that fit this week's rule (${rule.name}).`); return; }
  // (hungry ones, prototype "hunger": fed first if the owner wants, else they fight at less strength)
  if (!(await feedFirst(game, mineIdx.map((i) => game.roster[i])))) return;
  const mine = fighters(game, mineIdx.map((i) => game.roster[i]), { rule, fed: new Date() });
  const theirs = fighters(null, theirTeam, { rule });
  // (a friend on an older version shares how many words they know, not their cards: those count instead)
  const theirCards = Number(theirTeam[0].cards ?? theirTeam[0].known) || 0;
  for (const f of theirs) f.name = f.name || rivalName;
  runLiveBattle({ mine, theirs, mode: "friend", rule, foeForm: Number(profile.form) || 0.7, cards: { me: vocab.length, foe: Math.min(100000, theirCards) },
    rival: { id: friend.id, name: rivalName, rating: profile.rating }, ...(set ? { words: set, folder: String(folder || "").slice(0, 80) } : {}) }, vocab);
}

export function badgeToast(id) {
  const b = BADGES.find((x) => x.id === id);
  if (b) toast(`Badge earned: ${said(b, "name")}`).prepend(h(icon("badge")));
}

// ---------- the questions' wrong answers ----------
// The language's common words with their dictionary meanings, made once per language a session.
const dictLists = new Map();
/** One wrong answer in each question from the built-in dictionary, when the language's is downloaded
 * (dictwords.js); null when it isn't. */
export async function battleDictionary(lang = studyLanguage()) {
  if (!dictLists.has(lang)) {
    dictLists.set(lang, (async () => {
      const files = await installedMeanings(lang);
      return files ? dictionaryChoices(await commonWords(lang), files, lang) : null;
    })().catch(() => null).then((list) => { if (!list) dictLists.delete(lang); return list; }));
  }
  const words = await dictLists.get(lang);
  if (!words || words.length < 20) return null;
  const meanings = (state.status && state.status.settings && state.status.settings.definer_language) || "English";
  return { words, forward: /^english$/i.test(meanings) };
}
