// "Get more words": a small box of two ways to more words, the same choices in the same order with the same words and
// the same actions wherever it opens, in one of two looks (the owner, 2026-11-30, of the Vocab page's box: "it should
// match exactly what the get more words button pulls up in the minigames but just in the more professional style").
//   - the reviewer's "All caught up" (the owner, 2026-11-29, with a phone picture of the pond's review sheet: "there
//     should be an option, a button to get more words. So like it would ask them to choose another folder or to find
//     words in the content tab. Which could, you know, open up by default the frequency word list"): the game's look;
//   - the Vocab page's Review banner, when no new words are left for the goal ("Find words", its openGetWords): the
//     app's plain look.
//
// It never adds a word by itself (the owner said no to topping the queue up with new words when it runs dry: see
// HANDOFF "no auto-refill"). The two ways (moreWordsChoices):
//   Choose another folder   the folder picker for where the box opened: on the Vocab page its folders (the reviewer
//                           asks the open folder's words); under a game the games' word choice (battle-ui.js
//                           openWordChoice: the words battles and fishing ask)
//   Find words in Content   the reviewer goes (and the game page under it), and Content opens on Words, the study
//                           language's Frequency words, at the next Frequency list to learn, ready to add words from
// Each way has its picture (the owner, 2026-11-30: "The selections here should have Icons, a Folder for the top one and
// a TV for the bottom one"): `icon`, the same name for both looks (game-art/icon/<name>.png, drawn in Aseprite to
// match the game's icons, and icons.js's line icon).
// The looks:
//   "game"   the Keep playing box's arcade look, over the plain reviewer too (the owner, 2026-11-29: "I want the popup it
//            brings up to fit our games styling, specifically the styling of the continue playing screen"): the pixel
//            font, the stepped gold-rim panel on the game's night colour, a gold badge for its title, and the practice
//            box's own raised pixel buttons (.rp-opt); the pixel icon leads each, its gold number key (.rp-key) on its corner
//   "plain"  the app's own modal (DESIGN.md): rows on the plain surface, a line between them, the line icon first and
//            a chevron last
// In both, 1 and 2 on the keyboard choose.

import { h } from "../app.js";
import { openModal } from "../components/modal.js";
import { t } from "../i18n.js";
import { icon as lineIcon } from "../icons.js";
import { icon as gameIcon } from "../game/render.js";

/** Where "Find words in Content" goes: Content's Words (the Frequency words), on the next Frequency list (coursepanel.js openNext). */
export const CONTENT_WORDS = "#/library?show=courses&unit=next";

/** Whether the reviewer's end screen offers it: on "All caught up" (no card answered this time), with the prototype on. */
export const moreWordsShown = (on, studied) => Boolean(on) && !studied;

/**
 * The ways, in order, for both looks: [{ go, icon, title, text, act }] (translated). `chooseFolder()`: opens the folder
 * picker (null: that way is left out); `inGame`: under a game (the folder way says what the games' word choice does);
 * `findWords()`: leaves for CONTENT_WORDS.
 */
export function moreWordsChoices({ chooseFolder = null, inGame = false, findWords }) {
  return [
    ...(chooseFolder ? [{
      go: "folder", icon: "folder", act: chooseFolder, title: t("Choose another folder"),
      text: inGame ? t("Pick the words the games ask: a folder, your newest words or the ones due.") : t("Review the words in a different folder."),
    }] : []),
    { go: "content", icon: "tv", act: findWords, title: t("Find words in Content"),
      text: t("Look in the Frequency lists, native content or any of your uploads. Add the ones you want to learn.") },
  ];
}

/** The box, in `look` "game" or "plain" (see above), with moreWordsChoices' ways. Returns the modal. */
export function openMoreWords({ chooseFolder = null, inGame = false, findWords, look = "game" }) {
  const game = look !== "plain";
  const onKey = (e) => {  // (the number keys, as in the Keep playing box; only while this box is the one on top)
    const open = document.querySelectorAll(".modal-back");
    if (open[open.length - 1] !== m.el || e.ctrlKey || e.metaKey || e.altKey) return;
    const b = m.body.querySelector(`.mw-opt[data-key="${e.key}"]`);
    if (!b) return;
    e.preventDefault();
    e.stopPropagation();
    b.click();
  };
  const m = openModal({ title: t("Get more words"), cls: game ? "mw-back" : "gw-back", onClose: () => document.removeEventListener("keydown", onKey, true) });
  if (game) m.el.querySelector(".modal-head h2").insertAdjacentHTML("afterbegin", gameIcon("type_spark", 16)); // (the badge's spark)
  const box = h(`<div class="${game ? "mw" : "gw"}"></div>`);
  moreWordsChoices({ chooseFolder, inGame, findWords }).forEach((c, i) => {
    const b = h(game
      ? `<button type="button" class="rp-opt mw-opt" data-go="${c.go}" data-key="${i + 1}"><span class="mw-ic">${gameIcon(c.icon, 32)}<span class="rp-key" translate="no">${i + 1}</span></span>
          <span class="mw-text"><strong></strong><span></span></span></button>`
      : `<button type="button" class="gw-opt mw-opt" data-go="${c.go}" data-key="${i + 1}"><span class="gw-ic">${lineIcon(c.icon, 24)}</span>
          <span class="gw-text"><strong></strong><span></span></span>${lineIcon("chevron", 20)}</button>`);
    b.querySelector("strong").textContent = c.title;
    b.querySelector("strong + span").textContent = c.text;
    b.onclick = () => { m.close(); c.act(); };
    box.append(b);
  });
  m.body.append(box);
  document.addEventListener("keydown", onKey, true);
  m.body.querySelector(".mw-opt").focus({ preventScroll: true }); // (for the keyboard and the controller)
  return m;
}
