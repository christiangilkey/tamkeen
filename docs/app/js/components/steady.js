// Nothing moves when you pick an answer.
//
// The owner, 2026-12-01, after a user wrote that "when you get the right answer, the 'Right!' moves the entire answer
// selection bit and it's slightly stressful": "I hate stuff like that", and "Fix all issues like this where things
// shift when selecting a response". A line that is hidden and then shown ("Right!", "Not quite") makes whatever holds
// it taller; in a box that is centred, or a sheet that sits on the bottom of a phone, everything above it then moves.
//
// So the line's place is kept from the start, exactly as tall as the tallest thing it will ever say, at the width and
// in the language it is shown in: every one of its possible lines lies in that place unseen (the "ghosts"), each in the
// look it would have, and the line that really speaks lies over them. Showing it, changing it or hiding it again moves
// nothing, by any number of pixels, whatever the words wrap to. (app.css: .steady)

/**
 * Keep the place of `line` (an element that is hidden for now and will be shown with some words).
 *   says   every thing it may come to say: [state, text] or [state, text, more], the state ("ok", "no") and any more
 *          class names being what the line will wear, after its own first class, when it says that (its size may
 *          differ: a gold "Right!" is larger than a quiet "Not quite"); the texts as they will be shown (translated).
 *          (The state alone, not "my-verdict no": the string finder would take that for a sentence to translate.)
 * The line stays the first thing in its place, so that a querySelector for its class still finds it and not a ghost.
 * Returns the place (a div.steady that has taken the line's spot).
 */
export function steady(line, says) {
  const place = document.createElement("div");
  place.className = "steady";
  const base = line.classList[0] || "";
  line.replaceWith(place);
  place.append(line);
  for (const [state, text, more] of says) {
    if (!text) continue;
    const ghost = document.createElement(line.tagName);
    ghost.className = [base, state, more, "steady-ghost"].filter(Boolean).join(" ");
    ghost.setAttribute("aria-hidden", "true");
    ghost.setAttribute("translate", "no"); // (already in the reader's language)
    ghost.textContent = text;
    place.append(ghost);
  }
  return place;
}

/**
 * Keep an element at least as tall as it is now, whatever it comes to say or hold (a line whose words change when an
 * answer is given and may become none; a row a button leaves). Call it once the element is on the page.
 */
export function holdHeight(el) {
  if (!el) return;
  const h = el.getBoundingClientRect().height;
  if (h > 0) el.style.minHeight = `${Math.ceil(h * 100) / 100}px`;
}

/**
 * One size of place for text of any length: step `el`'s text down a size until it fits (`data-fit` "", "1", "2", "3":
 * the stylesheet gives each step its size, and the last one cuts what still doesn't fit). `over()` says whether it
 * overflows as it is now.
 */
export function fitSteps(el, over, steps = 3) {
  el.dataset.fit = "";
  for (let n = 1; n <= steps && over(); n++) el.dataset.fit = String(n);
}

/**
 * One layout for a question whatever it says, so that the next question's answers are where this one's were: the
 * stylesheet gives the prompt's place and every answer's row one height, and text too long for its place steps down a
 * size (fitSteps). Call it once the question is on the page; it fits again when the fonts are in.
 *   prompt   the element holding the word or the meaning asked (or null)
 *   texts    the elements holding each answer's words, each inside its button (the whole answer becomes its title,
 *            for the rare one that is cut)
 */
export function fitQuestion(prompt, texts) {
  const fit = () => {
    if (prompt) fitSteps(prompt, () => prompt.scrollHeight > prompt.clientHeight + 1 || prompt.scrollWidth > prompt.clientWidth + 1);
    for (const text of texts) {
      const box = text.closest("button") || text.parentElement;
      const cs = getComputedStyle(box);
      const room = box.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom);
      text.title = text.textContent;
      fitSteps(text, () => text.scrollHeight > room + 1);
    }
  };
  fit();
  const one = prompt || texts[0];
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { if (one && one.isConnected) fit(); }).catch(() => {});
}

/**
 * A number that changes without changing its width (a clock, "32 left"): `el` shows `text` and is kept as wide as the
 * same text with every figure the widest one. The app's font has figures of different widths (1 is two thirds of 0;
 * `tabular-nums` does nothing in it), so whatever sat beside a counter moved a pixel or two each time it changed.
 * `never: "narrower"`: nor does it get narrower when the number loses a figure (10 → 9). `room: 2`: every number has
 * room for two figures from the start, so nothing moves when a count reaches 10. `el` must be able to take a width
 * (not a plain inline span: inline-block, or a flex item).
 */
export function holdFigures(el, text, { never = "", room = 1 } = {}) {
  const wide = text.replace(/\d+/g, (number) => "0".repeat(Math.max(number.length, room)));
  if (el.dataset.wide !== wide) {
    el.dataset.wide = wide;
    el.textContent = wide;
    const w = Math.ceil(el.getBoundingClientRect().width * 100) / 100;
    if (never !== "narrower" || w > (parseFloat(el.style.minWidth) || 0)) el.style.minWidth = `${w}px`;
  }
  el.textContent = text;
}

/**
 * Keep an element at least as wide and as tall as it is now, whatever it comes to hold (a button's place while the
 * button says "Adding…" and then becomes a shorter "Open"; a row whose words would wrap again). `width: false`: its
 * height only. Call it before changing what is in it.
 */
export function holdSize(el, { width = true } = {}) {
  if (!el || !el.isConnected) return;
  const r = el.getBoundingClientRect();
  if (width && r.width > (parseFloat(el.style.minWidth) || 0)) el.style.minWidth = `${Math.ceil(r.width * 100) / 100}px`;
  if (r.height > (parseFloat(el.style.minHeight) || 0)) el.style.minHeight = `${Math.ceil(r.height * 100) / 100}px`;
}

/**
 * The largest text size, no larger than `base`, at which a word `need` px wide at `base` fits in `room` px: on a grid
 * of `step` px, and never under `min` (below that the text is no longer read).
 */
export function wordSize(base, room, need, { min = 8, step = 0.25 } = {}) {
  if (!(base > 0) || !(need > 0) || !(room > 0) || need <= room) return base;
  return Math.max(min, Math.min(base, Math.floor((base * room) / need / step) * step));
}

/**
 * An element's width as layout made it, in px (0 when it isn't shown). Not the box it is drawn in: a review card being
 * turned over is drawn narrower than it is laid out, and at that moment its drawn width says nothing of the room in it.
 */
function laidWidth(el) {
  const w = parseFloat(getComputedStyle(el).width);
  return w > 0 ? w : 0;
}

/**
 * Names that never break inside a word, in boxes that keep their size (the owner's rule: text gets smaller to fit,
 * never cut off): `texts` are the elements holding each name, each inside its own box, all in `row`. One size for the
 * whole row, the largest at which every name's longest word fits its box, is set on the row as `--fit-size` (the
 * stylesheet uses it, and forbids breaks inside a word); nothing is set when everything fits as it is. A word that
 * wouldn't fit even at the smallest size `min` is given up: its name alone gets `data-fit="cut"`, where the stylesheet
 * lets it be divided (with a hyphen where the language has rules for one) rather than leave its box, and the other
 * names are not made tiny for its sake. Returns the size in px (0 when the row isn't shown).
 */
export function fitWords(row, texts, { min = 8 } = {}) {
  row.style.removeProperty("--fit-size");
  for (const el of texts) delete el.dataset.fit;
  if (!texts.length || !laidWidth(row)) return 0;
  const base = parseFloat(getComputedStyle(texts[0]).fontSize) || 0;
  const rooms = texts.map((el) => {
    const cs = getComputedStyle(el.parentElement), w = parseFloat(cs.width) || 0;
    return cs.boxSizing === "border-box" ? w - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight) - parseFloat(cs.borderLeftWidth) - parseFloat(cs.borderRightWidth) : w;
  });
  const longest = () => {  // (each name's longest word as it is now: the width the name takes when it wraps wherever it may)
    for (const el of texts) { el.style.width = "min-content"; el.style.maxWidth = "none"; }
    const needs = texts.map(laidWidth);
    for (const el of texts) { el.style.width = ""; el.style.maxWidth = ""; }
    return needs;
  };
  const lost = texts.map(() => false);  // (the names with a word that no size from `min` up can fit)
  let size = base;
  longest().forEach((need, i) => {
    if (!(need > rooms[i]) || !(rooms[i] > 0)) return;
    if ((base * rooms[i]) / need < min) lost[i] = true;
    else size = Math.min(size, wordSize(base, rooms[i], need, { min }));
  });
  for (let tries = 0; size < base && tries < 12; tries++) {  // (letters don't shrink exactly in step with the size: look again)
    row.style.setProperty("--fit-size", `${size}px`);
    const over = longest().map((need, i) => !lost[i] && need > rooms[i] + 0.05);
    if (!over.some(Boolean)) break;
    if (size <= min) { over.forEach((is, i) => { if (is) lost[i] = true; }); break; }
    size = Math.max(min, size - 0.25);
  }
  texts.forEach((el, i) => { if (lost[i]) el.dataset.fit = "cut"; });
  return size;
}

/** What a row of these names came to (the row's kind, the app's language, the names): the next card's row of the
 * same tools takes that size at once, with nothing measured, and the row's width is checked once it is laid out. */
const SIZES = new Map();

/**
 * fitWords, kept true: again whenever the row's width changes (a turned phone, the row first shown), a name changes
 * (the row is drawn again; the app's language arrives after the page is drawn) or a font comes in. `texts()` gives the
 * names' elements. A row whose names and width were fitted before (the same tools on the next card) takes the size
 * found then without measuring anything, so drawing a card costs no extra layout; a width that turns out different,
 * or a word that spills, is measured after all, in the same frame. Returns a function that lets everything go. A row
 * taken off the page with nobody calling it (a screen drawn again) is let go of by itself: it stops waiting for fonts
 * as it leaves, which was all that held it, and waits again if it comes back.
 */
export function keepWordsWhole(row, texts, opts) {
  if (!row) return () => {};
  let width = -1;      // the row's width when it was last measured
  let trusted = null;  // a remembered size put on the row whose width hasn't been checked yet
  const key = (els) => [row.className, typeof document !== "undefined" && document.documentElement ? document.documentElement.lang : "", ...els.map((el) => el.textContent)].join("\n");
  const fit = () => {
    const els = texts();
    trusted = null;
    if (!els.length) return;
    width = laidWidth(row);
    const size = fitWords(row, els, opts);
    if (!size) return;
    if (SIZES.size > 200) SIZES.clear();
    SIZES.set(key(els), { width, size: row.style.getPropertyValue("--fit-size"), cut: els.map((el) => el.dataset.fit === "cut") });
  };
  const named = () => {
    const els = texts();
    if (!els.length) return;
    const known = SIZES.get(key(els));
    if (!known || (width >= 0 && Math.abs(known.width - width) > 0.05)) return fit();
    if (known.size) row.style.setProperty("--fit-size", known.size); else row.style.removeProperty("--fit-size");
    els.forEach((el, i) => { if (known.cut[i]) el.dataset.fit = "cut"; else delete el.dataset.fit; });
    trusted = width < 0 ? known : null;
  };
  const sized = typeof ResizeObserver === "function" ? new ResizeObserver(() => {  // (after layout: reading here costs nothing)
    if (!row.isConnected) { width = -1; listen(false); return; }  // (off the page: nothing of ours holds it any more)
    listen(true);
    const now = laidWidth(row);
    if (Math.abs(now - width) <= 0.05) return;
    const known = trusted;
    trusted = null;
    if (known && Math.abs(known.width - now) <= 0.05 && !texts().some((el) => el.scrollWidth > el.clientWidth + 1)) { width = now; return; }
    fit();
  }) : null;
  if (sized) sized.observe(row);
  const watch = typeof MutationObserver === "function" ? new MutationObserver(named) : null;
  if (watch) watch.observe(row, { childList: true, subtree: true, characterData: true });
  const fonts = typeof document !== "undefined" && document.fonts && typeof document.fonts.addEventListener === "function" ? document.fonts : null;
  let listening = false;
  const listen = (on) => {
    if (!fonts || on === listening) return;
    listening = on;
    if (on) fonts.addEventListener("loadingdone", font); else fonts.removeEventListener("loadingdone", font);
  };
  const stop = () => {
    listen(false);
    if (sized) sized.disconnect();
    if (watch) watch.disconnect();
  };
  function font() {
    if (!row.isConnected) return stop();
    SIZES.clear();  // (the letters changed width: nothing remembered holds)
    fit();
  }
  listen(true);
  named();
  return stop;
}
