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
