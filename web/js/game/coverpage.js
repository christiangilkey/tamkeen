/**
 * The page under a fight, put to sleep while the fight covers all of it.
 *
 * The owner, 2026-12-29: "super smooth, then randomly at times, it'll get like extremely laggy for like 5 seconds". The
 * fight's screen is one more layer over the page it was opened from (the word list with all its rows, the Games tab), and
 * the browser kept that page ready to be seen: with the style sheets' :has() rules, one changed word on a card made it
 * check the whole page again (at a phone's speed some 50 ms with 48 words, over 100 with 2,500). Asleep, its insides are
 * skipped; nothing of it can be seen under the fight anyway. Woken before the fight's screen goes, as it was, scrolled
 * where it was.
 */
const PARTS = "body > .topbar, body > #view, body > .tabbar";
let covers = 0, asleep = [];

/** Put the page to sleep; the function that comes back wakes it (once every fight that covers it has gone). */
export function coverPage(doc = document) {
  if (!covers++) {
    asleep = [...doc.querySelectorAll(PARTS)].filter((el) => el.clientWidth && el.clientHeight).map((el) => {
      const css = getComputedStyle(el), px = (v) => parseFloat(v) || 0;
      const was = { el, top: el.scrollTop, first: el.firstElementChild, size: el.style.containIntrinsicSize, seen: el.style.contentVisibility };
      const w = el.clientWidth - px(css.paddingLeft) - px(css.paddingRight), h = el.clientHeight - px(css.paddingTop) - px(css.paddingBottom);
      return { ...was, room: `${w}px ${h}px` }; // (its size without its insides: the parts keep their places)
    });
    for (const p of asleep) { p.el.style.containIntrinsicSize = p.room; p.el.style.contentVisibility = "hidden"; }
  }
  let done = false;
  return () => {
    if (done) return;
    done = true;
    if (--covers) return;
    for (const p of asleep) {
      p.el.style.contentVisibility = p.seen; p.el.style.containIntrinsicSize = p.size;
      if (p.top && p.el.firstElementChild === p.first && p.el.scrollTop !== p.top) p.el.scrollTop = p.top; // (another page by now: from its top)
    }
    asleep = [];
  };
}
