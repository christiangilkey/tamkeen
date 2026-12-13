// The browser's back (Android's back gesture in the web app) closes the game view on top, as the phone app's back
// button does (gamepad.js closeTopBox), instead of switching the tab under it or leaving the app (the owner, v0.92.0:
// "keeps kicking me from adventure mode and sending me to another tab"). While a game view is open (a battle, an
// Adventure run, fishing, the farm, a game sheet such as the Battle sheet or the door chooser) one history entry of
// ours sits on top, with the same address. Back takes it off: we close what is on top (the battle asks "Leave the
// run?" first) and, the game still open, put the entry back. When the game closes some other way, we take our entry
// off ourselves, so back afterwards goes where it did before.

export const GAME_VIEW = ".live-wrap, .battle-wrap, .game-sheet-wrap";
const MARK = "tamkeenGame";

/** The working part, with what it touches passed in (tests/js/gameback.test.mjs drives it without a page):
 *  `isOpen()` a game view is on screen; `closeTop()` close what is on top, as back would; `history` window.history;
 *  `later(fn)` run fn a moment later. Returns { sync, onPop }: call sync() when the page changes, onPop() on popstate. */
export function makeGameBack({ isOpen, closeTop, history, later = (fn) => setTimeout(fn, 30) }) {
  const ours = () => !!(history.state && history.state[MARK]);
  let pushed = false; // our entry is in the history
  let ownPops = 0; // backs we made ourselves, not yet arrived
  // (left over from before a reload: no game is open now, so it only marks a plain entry)
  if (ours() && !isOpen()) history.replaceState(null, "");
  function sync() {
    if (ownPops) return; // (wait for our own back to arrive first)
    if (isOpen()) {
      if (!pushed) { history.pushState({ [MARK]: true }, ""); pushed = true; }
    } else if (pushed && ours()) {
      pushed = false; ownPops++; history.back();
    }
  }
  function onPop() {
    if (ownPops) { ownPops--; sync(); return; } // (ours: the game had closed; one may have opened meanwhile)
    if (ours()) { sync(); return; } // (an entry above ours went, a review's say: ours is on top again)
    if (!pushed) return; // (not about a game)
    pushed = false; // back took our entry off
    if (!isOpen()) return;
    closeTop();
    later(sync); // still open (it asked first, or a box over it closed): the entry goes back
  }
  return { sync, onPop };
}

/** Start it on the page (the web app: mobile/src/js/app.js). */
export function startGameBack(closeTop) {
  if (typeof window === "undefined" || !window.history || typeof MutationObserver === "undefined") return;
  const isOpen = () => [...document.querySelectorAll(GAME_VIEW)].some((el) => el.getClientRects().length > 0);
  const gb = makeGameBack({ isOpen, closeTop, history: window.history });
  window.addEventListener("popstate", gb.onPop);
  new MutationObserver(gb.sync).observe(document.body, { childList: true }); // (game views go straight on the body)
  gb.sync();
}
