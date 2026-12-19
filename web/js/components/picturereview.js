// "Check my pictures" (prototype "picture_review"; Settings → Pictures on cards): the web pictures on cards that may not
// fit their word, each with its word and meaning, to tick the ones to take off. picturereview.js does the looking. Nothing
// starts ticked, nothing is taken off without a tick and a second question, and the last ones taken off can be put back
// while this is open. The check goes on when it's closed. Ones found while it's open join at the end (no row moves under
// a finger).

import { api, h, pictureUrl } from "../app.js";
import { icon } from "../icons.js";
import { t } from "../i18n.js";
import { detectLanguage, setLang } from "../languages.js";
import { cardPictureUnsafe } from "../picturecheck.js";
import { checkable, doubtful, keepPictures, onReview, putBack, removePictures, review, stopReview, unchecked } from "../picturereview.js";
import { shownPicture } from "./cardpic.js";
import { confirmBox, openModal } from "./modal.js";

const PAGE = 40;  // rows drawn at a time

export async function openPictureReview() {
  const cards = await api("/vocab");
  const ticked = new Set();
  let list = doubtful(cards).filter(shownPicture);
  let drawn = 0, busy = false, undo = null, lost = 0;

  const look = "IntersectionObserver" in window
    ? new IntersectionObserver((seen) => { for (const e of seen) if (e.isIntersecting) { look.unobserve(e.target); e.target.load(); } }, { rootMargin: "300px" })
    : null;
  let off = () => {};
  const m = openModal({ title: t("Check my pictures"), cls: "picrev-back", onClose: () => { off(); if (look) look.disconnect(); } });
  m.body.append(...h(`<div>
    <p class="picrev-state" role="status"></p>
    <button type="button" class="ghost picrev-go" hidden></button>
    <p class="picrev-undo" role="status" hidden><span></span> <button type="button" class="linkish">Undo</button></p>
    <ul class="picrev-list"></ul>
    <button type="button" class="ghost picrev-more" hidden>Show more</button>
  </div>`).children);
  const foot = h(`<div class="picrev-foot" hidden><button type="button" class="ghost picrev-keep"></button>
    <button type="button" class="danger picrev-remove"></button></div>`);
  m.body.after(foot);
  const $ = (s) => m.el.querySelector(s);

  function row(v) {
    const li = h(`<li><label class="picrev-row"><input type="checkbox"><span class="picrev-pic">${icon("image", 20)}</span>
      <span class="picrev-text"><span class="picrev-word"></span><span class="picrev-meaning" dir="auto"></span></span></label></li>`);
    const word = li.querySelector(".picrev-word"), box = li.querySelector("input"), pic = li.querySelector(".picrev-pic");
    word.textContent = v.text;
    setLang(word, v.language || detectLanguage(v.text));
    li.querySelector(".picrev-meaning").textContent = v.meaning || "";
    box.checked = ticked.has(v);
    box.onchange = () => { if (box.checked) ticked.add(v); else ticked.delete(v); buttons(); };
    li.load = async () => {
      const meta = shownPicture(v);
      try {
        const url = await pictureUrl(v, meta);
        if (await cardPictureUnsafe(v.uid || v.id, meta, url)) { leave([v]); return; }  // (hidden on its card too)
        const img = new Image();
        img.alt = "";
        img.onload = () => pic.replaceChildren(img);
        img.src = url;
      } catch { /* not on this device: its word and meaning are enough to decide */ }
    };
    if (look) look.observe(li); else li.load();
    return li;
  }
  function more() {
    const next = list.slice(drawn, drawn + PAGE);
    $(".picrev-list").append(...next.map(row));
    drawn += next.length;
    buttons();
  }
  function redraw() {
    $(".picrev-list").replaceChildren();
    const n = Math.max(PAGE, drawn);
    drawn = 0;
    do more(); while (drawn < Math.min(n, list.length));
  }
  function leave(gone) {
    for (const v of gone) ticked.delete(v);
    list = list.filter((v) => !gone.includes(v));
    drawn = Math.max(0, drawn - gone.length);
    redraw();
    say();
  }
  function buttons() {
    $(".picrev-more").hidden = drawn >= list.length;
    foot.hidden = !list.length;
    const remove = $(".picrev-remove"), keep = $(".picrev-keep");
    remove.textContent = ticked.size ? t("Remove ticked ({0})", ticked.size) : t("Remove ticked");
    remove.disabled = busy || !ticked.size;
    keep.textContent = ticked.size ? t("Keep the rest") : t("Keep all");
    keep.disabled = busy || ticked.size >= list.length;
  }

  // ---- how the check is going
  let state = { running: false, done: 0, total: 0, stopped: "" };
  function say() {
    const go = $(".picrev-go"), left = unchecked(cards).length;
    const found = list.length ? t("Pictures that may not fit their word: {0}. Tick the ones to remove.", list.length) : "";
    let text = found;
    if (state.running) text = [t("Checking pictures: {0} of {1}.", state.done, state.total), found].filter(Boolean).join(" ");
    else if (left) {
      text = [found, state.stopped === "down" ? t("Wikidata, where Tamkeen looks words up, isn't answering. Not checked yet: {0}. Try again later.", left)
        : t("Not checked yet: {0}.", left)].filter(Boolean).join(" ");
    } else if (!list.length) {
      text = checkable(cards).length || undo ? t("No doubtful pictures left.") : t("None of your cards has a picture from the web that Tamkeen chose.");
    }
    $(".picrev-state").textContent = text;
    go.hidden = !state.running && !left;
    go.textContent = state.running ? t("Stop") : t("Check the rest");
  }
  $(".picrev-go").onclick = () => { if (state.running) stopReview(); else review(cards); };
  $(".picrev-more").onclick = more;

  function undoLine() {
    const line = $(".picrev-undo"), can = undo && undo.some((r) => r.blob);
    line.hidden = !undo && !lost;
    line.querySelector("button").hidden = !can;
    line.querySelector("span").textContent = [undo ? t("Pictures removed: {0}.", undo.length) : "", lost ? t("Couldn't change: {0}. Try again.", lost) : ""].filter(Boolean).join(" ");
  }
  $(".picrev-undo button").onclick = async () => {
    if (busy || !undo) return;
    busy = true; buttons();
    const back = undo;
    lost = await putBack(back);
    undo = null;
    busy = false;
    list = [...list, ...doubtful(back.map((r) => r.card)).filter(shownPicture)];
    redraw(); undoLine(); say();
  };

  $(".picrev-remove").onclick = async () => {
    const chosen = list.filter((v) => ticked.has(v));
    if (busy || !chosen.length) return;
    if (!(await confirmBox(t("Remove these pictures? ({0})", chosen.length), t("The cards stay, without a picture. On this device, Tamkeen won't add another by itself."), { ok: t("Remove"), danger: true }))) return;
    busy = true; buttons();
    const r = await removePictures(chosen);
    busy = false;
    undo = r.removed.length ? r.removed : undo;
    lost = r.failed;
    leave(r.removed.map((x) => x.card));
    undoLine();
  };
  $(".picrev-keep").onclick = () => {
    const rest = list.filter((v) => !ticked.has(v));
    keepPictures(rest);
    leave(rest);
  };

  redraw();
  review(cards);
  off = onReview((p, card) => {
    state = p;
    // (the card the check holds may be from an earlier opening of this: find ours)
    const ours = card && cards.find((v) => (v.uid || v.id) === (card.uid || card.id));
    if (ours && !list.includes(ours) && shownPicture(ours)) {
      list.push(ours);
      if (drawn < PAGE) more(); else buttons();
    }
    say();
  });
}
