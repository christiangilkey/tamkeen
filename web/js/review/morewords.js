// "Get more words" on the reviewer's "All caught up" (prototype "more_words"; the owner, 2026-11-29, with a phone
// picture of the pond's review sheet: "on the screen for the all caught up, there should be an option, a button to get
// more words. So like it would ask them to choose another folder or to find words in the content tab. Which could,
// you know, open up by default the frequency word list").
//
// The button only opens this small box of two ways; it never adds a word by itself (the owner said no to topping the
// queue up with new words when it runs dry: see HANDOFF "no auto-refill").
//   Choose another folder   the folder picker for where the reviewer is: on the Vocab page its folders (the reviewer
//                           asks the open folder's words); under a game the games' word choice (battle-ui.js
//                           openWordChoice: the words battles and fishing ask)
//   Find words in Content   the reviewer goes (and the game page under it), and Content opens on Words, the study
//                           language's Frequency words, at the next unit to learn, ready to add words from

import { h } from "../app.js";
import { openModal } from "../components/modal.js";
import { t } from "../i18n.js";
import { icon } from "../icons.js";

/** Where "Find words in Content" goes: Content's Words (the Frequency words), on the next unit (coursepanel.js openNext). */
export const CONTENT_WORDS = "#/library?show=courses&unit=next";

/** Whether the reviewer's end screen offers it: on "All caught up" (no card answered this time), with the prototype on. */
export const moreWordsShown = (on, studied) => Boolean(on) && !studied;

/**
 * The box. `chooseFolder()`: opens the folder picker (null: that row is left out); `inGame`: the reviewer is under a
 * game (its folder row says what the games' word choice does); `findWords()`: leaves for CONTENT_WORDS.
 * Returns the modal.
 */
export function openMoreWords({ chooseFolder = null, inGame = false, findWords }) {
  const m = openModal({ title: t("Get more words"), cls: "gw-back mw-back" });
  m.body.append(h(`<div class="gw">
    ${chooseFolder ? `<button type="button" class="gw-opt" data-go="folder">
      <span class="gw-text"><strong>Choose another folder</strong>
        ${inGame ? `<span>Pick the words the games ask: a folder, your newest words or the ones due.</span>`
          : `<span>Review the words in a different folder.</span>`}</span>
      ${icon("chevron", 20)}
    </button>` : ""}
    <button type="button" class="gw-opt" data-go="content">
      <span class="gw-text"><strong>Find words in Content</strong>
        <span>Opens Frequency words, the words you'll meet most, on your next unit. Add the ones you want to learn.</span></span>
      ${icon("chevron", 20)}
    </button>
  </div>`));
  const folder = m.body.querySelector('[data-go="folder"]');
  if (folder) folder.onclick = () => { m.close(); chooseFolder(); };
  m.body.querySelector('[data-go="content"]').onclick = () => { m.close(); findWords(); };
  m.body.querySelector(".gw-opt").focus({ preventScroll: true }); // (for the keyboard and the controller)
  return m;
}
