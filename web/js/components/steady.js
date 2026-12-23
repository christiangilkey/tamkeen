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
 * Names that never break inside a word, in boxes that keep their size (the owner's rule: text gets smaller to fit,
 * never cut off): `texts` are the elements holding each name, each inside its own box, all in `row`. One size for the
 * whole row, the largest at which every name's longest word fits its box, is set on the row as `--fit-size` (the
 * stylesheet uses it, and forbids breaks inside a word); nothing is set when everything fits as it is. Only when even
 * the smallest size is too large does the row get `data-fit="cut"`, where the stylesheet lets a word wrap rather than
 * leave its box. Returns the size in px (0 when the row isn't shown).
 */
export function fitWords(row, texts, { min = 8 } = {}) {
  row.style.removeProperty("--fit-size");
  delete row.dataset.fit;
  if (!texts.length || !row.getBoundingClientRect().width) return 0;
  const base = parseFloat(getComputedStyle(texts[0]).fontSize) || 0;
  const rooms = texts.map((el) => {
    const box = el.parentElement, cs = getComputedStyle(box);
    return box.getBoundingClientRect().width - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight) - parseFloat(cs.borderLeftWidth) - parseFloat(cs.borderRightWidth);
  });
  const longest = () => {  // (each name's longest word as it is now: the width the name takes when it wraps wherever it may)
    for (const el of texts) { el.style.width = "min-content"; el.style.maxWidth = "none"; }
    const needs = texts.map((el) => el.getBoundingClientRect().width);
    for (const el of texts) { el.style.width = ""; el.style.maxWidth = ""; }
    return needs;
  };
  let size = base;
  longest().forEach((need, i) => { size = Math.min(size, wordSize(base, rooms[i], need, { min })); });
  for (let tries = 0; size < base && tries < 12; tries++) {  // (letters don't shrink exactly in step with the size: look again)
    row.style.setProperty("--fit-size", `${size}px`);
    if (!longest().some((need, i) => need > rooms[i] + 0.05)) break;
    if (size <= min) { row.dataset.fit = "cut"; break; }
    size = Math.max(min, size - 0.25);
  }
  return size;
}

/**
 * fitWords, kept true: again whenever the row's width changes (a turned phone, the row first shown), a name changes
 * (the app's language arrives after the page is drawn) or a font comes in. `texts()` gives the names' elements.
 * Everything lets go once the row has left the page.
 */
export function keepWordsWhole(row, texts, opts) {
  if (!row) return;
  let width = -1;
  const fit = () => { width = row.getBoundingClientRect().width; fitWords(row, texts(), opts); };
  const sized = typeof ResizeObserver === "function" ? new ResizeObserver(() => { if (Math.abs(row.getBoundingClientRect().width - width) > 0.05) fit(); }) : null;
  if (sized) sized.observe(row);
  const named = typeof MutationObserver === "function" ? new MutationObserver(fit) : null;
  if (named) named.observe(row, { childList: true, subtree: true, characterData: true });
  const fonts = typeof document !== "undefined" && document.fonts && typeof document.fonts.addEventListener === "function" ? document.fonts : null;
  const font = () => {
    if (row.isConnected) return fit();
    fonts.removeEventListener("loadingdone", font);
    if (sized) sized.disconnect();
    if (named) named.disconnect();
  };
  if (fonts) fonts.addEventListener("loadingdone", font);
  fit();
}
