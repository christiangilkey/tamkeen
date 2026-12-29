/**
 * What the page on screen holds, as classes on <body>, for the few rules about the bars and the messages that depend on it
 * (libraryhome.css, media.css): page-fab (the round + button), page-doors (Content's front door), page-video (a video or
 * Reels), page-reel, page-yt, page-over (a box or the walkthrough open over the page).
 *
 * These were body:has(…) rules. Such a rule on <body> makes the browser look through the whole page again at every change
 * anywhere, a word on a card in a fight too, and it goes on doing so until the app is opened anew: some 10 ms each time at
 * a phone's speed, many times a second (measured 2026-12-29, with the lag in fights). So: no :has() on body or html
 * (tests/js/pagefacts.test.mjs).
 */
const FACTS = {
  "page-fab": ".add-fab",
  "page-doors": ".library.as-doors",
  "page-video": ".reelplay, .player.video",
  "page-reel": ".reelplay",
  "page-yt": ".player.yt",
};

/** Start watching; the classes are right before anything is painted. */
export function watchPage(doc = document, Watcher = globalThis.MutationObserver) {
  const view = doc.getElementById("view"), body = doc.body;
  if (!view || !Watcher) return;
  const say = (name, on) => { if (body.classList.contains(name) !== on) body.classList.toggle(name, on); };
  const page = () => { for (const [name, what] of Object.entries(FACTS)) say(name, !!view.querySelector(what)); };
  const over = () => say("page-over", !!doc.querySelector("body > .modal-back, body > .tour"));
  new Watcher(page).observe(view, { childList: true, subtree: true });
  new Watcher(over).observe(body, { childList: true });
  page();
  over();
}
if (typeof document !== "undefined" && document.getElementById) watchPage();
