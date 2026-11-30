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
//                           language's Frequency words, at the next Frequency list to learn, ready to add words from
// The box wears the Keep playing box's arcade look, over the plain reviewer too (the owner, the same day: "I want the
// popup it brings up to fit our games styling, specifically the styling of the continue playing screen"): the pixel
// font, the stepped gold-rim panel on the game's night colour, a gold badge for its title, and the practice box's own
// raised pixel buttons (.rp-opt) with gold number keys (.rp-key); 1 and 2 on the keyboard choose.

import { h } from "../app.js";
import { openModal } from "../components/modal.js";
import { t } from "../i18n.js";
import { icon as gameIcon } from "../game/render.js";

/** Where "Find words in Content" goes: Content's Words (the Frequency words), on the next Frequency list (coursepanel.js openNext). */
export const CONTENT_WORDS = "#/library?show=courses&unit=next";

/** Whether the reviewer's end screen offers it: on "All caught up" (no card answered this time), with the prototype on. */
export const moreWordsShown = (on, studied) => Boolean(on) && !studied;

/**
 * The box. `chooseFolder()`: opens the folder picker (null: that row is left out); `inGame`: the reviewer is under a
 * game (its folder row says what the games' word choice does); `findWords()`: leaves for CONTENT_WORDS.
 * Returns the modal.
 */
export function openMoreWords({ chooseFolder = null, inGame = false, findWords }) {
  const onKey = (e) => {  // (the number keys, as in the Keep playing box; only while this box is the one on top)
    const open = document.querySelectorAll(".modal-back");
    if (open[open.length - 1] !== m.el || e.ctrlKey || e.metaKey || e.altKey) return;
    const b = m.body.querySelector(`.mw-opt[data-key="${e.key}"]`);
    if (!b) return;
    e.preventDefault();
    e.stopPropagation();
    b.click();
  };
  const m = openModal({ title: t("Get more words"), cls: "mw-back", onClose: () => document.removeEventListener("keydown", onKey, true) });
  m.el.querySelector(".modal-head h2").insertAdjacentHTML("afterbegin", gameIcon("type_spark", 16)); // (the badge's spark)
  const n = chooseFolder ? 2 : 1;
  m.body.append(h(`<div class="mw">
    ${chooseFolder ? `<button type="button" class="rp-opt mw-opt" data-go="folder" data-key="1"><span class="rp-key" translate="no">1</span>
      <span class="mw-text"><strong>Choose another folder</strong>
        ${inGame ? `<span>Pick the words the games ask: a folder, your newest words or the ones due.</span>`
          : `<span>Review the words in a different folder.</span>`}</span>
    </button>` : ""}
    <button type="button" class="rp-opt mw-opt" data-go="content" data-key="${n}"><span class="rp-key" translate="no">${n}</span>
      <span class="mw-text"><strong>Find words in Content</strong>
        <span>Look in the Frequency lists, native content or any of your uploads. Add the ones you want to learn.</span></span>
    </button>
  </div>`));
  const folder = m.body.querySelector('[data-go="folder"]');
  if (folder) folder.onclick = () => { m.close(); chooseFolder(); };
  m.body.querySelector('[data-go="content"]').onclick = () => { m.close(); findWords(); };
  document.addEventListener("keydown", onKey, true);
  m.body.querySelector(".mw-opt").focus({ preventScroll: true }); // (for the keyboard and the controller)
  return m;
}
