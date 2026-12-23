// Reels: Instagram reels to study, one after another.
//
// Reels come only from the user (the owner, 2026-12-11): picked from their own Instagram saves (a
// collection, then tick the reels; app/reels_worker.py on the computer, reels-phone.js on the phone),
// shared to Tamkeen from Instagram, or pasted as a link. Only each reel's address and its words are kept. On the phone it is where they are watched: the reel plays from
// Instagram's own embed page in a window at the top (reel-embed.js runs inside it), and below is
// a bar split in two: the words on the left, the word popup on the right. When a reel ends the
// next one starts by itself.

import { api, esc, h, on, toast, platform, buzz, reelSurface, fmtDuration, openInstagramSignIn } from "../app.js";
import { voiceNewCard } from "../voiceplay.js";
import { icon } from "../icons.js";
import { lineBack, lineNext } from "../sentencestart.js";
import { t } from "../i18n.js";
import { feature } from "../prototype.js";
import { activeWordIndex, isPunctuated, spokenSentence, formatTime, EDGE_PUNCT } from "../wordlookup.js";
import { episodeLanguage, gap, joinWords, langInfo, regroupWords, vocabFromDefinition } from "../languages.js";
import { createWordBubble } from "../components/wordbubble.js";
import { getDefinition } from "../define-service.js";
import { wordFixer } from "../fixword.js";
import { lookupToggle } from "../components/lookupmode.js";
import { mediaFromEpisode, sendButton } from "../components/sendmedia.js";
import { markWord } from "../definer.js";
import { reward, trackStudy } from "../game/game.js";
import { watchSection } from "../libraryhome.js";
import { seenWords } from "../lexicon/seen.js";
import { readingsReady } from "../lexicon/readings.js";
import { wordHtml } from "../wordface.js";
import { displayWords, paintWords } from "../vowels.js";
import { clipEnded, wordClip } from "../wordclip.js";
import { phrasePicker } from "../components/phrasepick.js";
import { isPhrase, phraseText } from "../phrase.js";
import { actionHeld, buttonsMenu, controllerArea } from "../gamepad.js";
import { wordCursor } from "../padcursor.js";
import { pageGuide } from "../components/tour.js";
import { playerSteps } from "../components/guideart.js";
import { atEnd, markWatched, watchedIds } from "../watched.js";
import { playOrder } from "../libsort.js";
import { reelErrorStep } from "../reelerror.js";
import { allProgress } from "../progress.js";
import { arrowButtons, dictationButton, dictationOn, dictationPanel, realWords } from "../components/dictation.js";
import { sentencesFromWords, wordUnits } from "../dictation.js";
import { favButton } from "../components/favbutton.js";

export const REEL_TYPE = "video/instagram";
export const REELS_FEED = "local:reels";
export const isReel = (ep) => (ep.audio_type || "") === REEL_TYPE;
const embedUrl = (ep) => `https://www.instagram.com/reel/${encodeURIComponent(ep.guid)}/embed/`;
// Some reels (mostly ones with a song from Instagram's music library) have no video on their embed
// page. Instagram plays those only on the reel's ordinary page, to someone signed in. The computer
// marks such a reel by ending its address with "#signin"; one found out here is remembered too.
const pageUrl = (ep) => `https://www.instagram.com/reel/${encodeURIComponent(ep.guid)}/`;
export const needsSignIn = (ep) => String(ep.audio_url || "").endsWith("#signin");
const viaPage = new Set();
// Reels whose embed page was Instagram's "may be broken" page (reel-embed.js "novideo"): if their ordinary page shows no
// video either, they truly won't play. A reel sent to its ordinary page for any other reason (a music reel) that shows
// nothing there is not called broken (the owner, 2026-12-14, saw "won't play any more" on many reels that were fine).
const brokenOnEmbed = new Set();

/** The page the reel window opens for a reel: its embed page, or its ordinary one. */
const reelAddress = (ep) => (needsSignIn(ep) || viaPage.has(String(ep.id)) ? pageUrl(ep) : embedUrl(ep));

/** Shown in the bar's right half when Instagram wants a sign-in before it plays a reel. It goes
 * away by itself when another reel is shown (`counter` is the "3 / 10" label, which changes then). */
function askSignIn(host, counter, { retry, skip }) {
  host.querySelector("#reel-signin")?.remove();
  const box = h(`<div class="reel-signin" id="reel-signin">
    <p><strong>Sign in to Instagram to watch this reel.</strong></p>
    <p class="small muted">Instagram only plays this one to people who are signed in (because it uses a song from
    Instagram's music library, or because it is age-restricted). Sign in once, in Tamkeen's own browser: it closes by
    itself when you are signed in, and the reel starts. If you were signed in before, Instagram may have signed you out.</p>
    <div class="row"><button type="button" class="primary" data-a="in">Sign in</button>
      <button type="button" data-a="retry">Try again</button>${skip ? `<button type="button" class="ghost" data-a="skip">Skip</button>` : ""}</div>
  </div>`);
  box.querySelector('[data-a="in"]').onclick = () => openInstagramSignIn().catch((e) => toast(e.message, { error: true }));
  box.querySelector('[data-a="retry"]').onclick = retry;
  if (skip) box.querySelector('[data-a="skip"]').onclick = skip;
  host.prepend(box);
  // The sign-in browser says when the user is signed in (and closes itself): try the reel again then.
  const offSignedIn = on("instagram", (e) => { if (e && e.signed_in && box.isConnected) retry(); });
  const gone = new MutationObserver(() => { box.remove(); gone.disconnect(); offSignedIn(); });
  gone.observe(counter, { childList: true, characterData: true, subtree: true });
}

/** Shown in the same place when a reel couldn't be loaded just then (web-reels.js or reel-embed.js "unreachable", or a
 * reel's ordinary page that showed nothing in time): it is neither skipped nor called broken. `sure`: the reel is known
 * to be fine (Instagram offered its video). Goes away as above. */
function askAgain(host, counter, { why, retry, skip, sure = true }) {
  host.querySelector("#reel-signin")?.remove();
  const box = h(`<div class="reel-signin" id="reel-signin" role="status">
    <p><strong>Couldn't load this reel just now.</strong></p>
    <p class="small muted"></p>
    <div class="row"><button type="button" class="primary" data-a="retry">Try again</button>${skip ? `<button type="button" class="ghost" data-a="skip">Next reel</button>` : ""}</div>
  </div>`);
  box.querySelector(".muted").textContent = sure
    ? `${why ? `${why[0].toUpperCase()}${why.slice(1)}. ` : "Check your connection. "}The reel itself is fine.`
    : "Instagram didn't show it in time. It may still be loading, or it may have been removed.";
  box.querySelector('[data-a="retry"]').onclick = retry;
  if (skip) box.querySelector('[data-a="skip"]').onclick = skip;
  host.prepend(box);
  const gone = new MutationObserver(() => { box.remove(); gone.disconnect(); });
  gone.observe(counter, { childList: true, characterData: true, subtree: true });
}

/** Shown in the same place, in the web app, for a reel Instagram plays only on its own site or app: most reels with a
 * song from its music library (web-reels.js "music"), and reels whose embed page is Instagram's "may be broken" page
 * (reelerror.js "app"): age-restricted ones, which Instagram shows only to signed-in adults, look the same there as
 * removed ones. Neither is skipped or called broken: it can be opened on Instagram. Goes away as above. */
function askOnInstagram(host, counter, { link, skip, music }) {
  host.querySelector("#reel-signin")?.remove();
  const box = h(`<div class="reel-signin" id="reel-signin" role="status">
    <p><strong></strong></p>
    <p class="small muted"></p>
    <div class="row"><a class="btn primary" data-a="open" target="_blank" rel="noopener">Open on Instagram</a>${skip ? `<button type="button" class="ghost" data-a="skip">Next reel</button>` : ""}</div>
  </div>`);
  box.querySelector("strong").textContent = music ? t("This reel plays only on Instagram.") : t("Instagram only shows this reel in its own app.");
  box.querySelector(".muted").textContent = music
    ? t("It uses a song from Instagram's music library, so Instagram doesn't let other sites play it.")
    : t("It may be age-restricted (Instagram shows those only to signed-in adults), or it may have been removed.");
  box.querySelector('[data-a="open"]').href = link;
  if (skip) box.querySelector('[data-a="skip"]').onclick = skip;
  host.prepend(box);
  const gone = new MutationObserver(() => { box.remove(); gone.disconnect(); });
  gone.observe(counter, { childList: true, characterData: true, subtree: true });
}

/** The reels in the library, oldest first (the order they were found in). */
async function loadReels() {
  const feed = (await api("/feeds")).find((f) => f.url === REELS_FEED);
  if (!feed) return [];
  const data = await api(`/episodes?feed_id=${feed.id}&limit=500`);
  return data.items.filter((ep) => ep.status === "done").reverse();
}

/** The one list of the user's reels: Content's Reels tab (library.js), with watched and not watched. Every way out of
 * the reel player goes there (the owner, 2026-12-13), not to the Add reels page. */
export const YOUR_REELS = "#/library?show=reels";
let leftPlayerAt = 0; // when the reel player last closed

/** True when the Add reels page is being opened straight out of the reel player (back from an old history entry, or
 * a link that still says #/reels): that is a way out of the player, so it goes to Content's Reels tab instead. */
export function cameFromPlayer(closedAt, now = Date.now()) {
  return closedAt > 0 && now - closedAt < 1500;
}

export async function render(view, params) {
  if (params.play) return renderPlayer(view, params);
  if (cameFromPlayer(leftPlayerAt)) { leftPlayerAt = 0; location.replace(YOUR_REELS); return undefined; }
  return renderList(view);
}

// ------------------------------------------------------------------------------------- the list

/** How far the reel being added has got: a bar with its percentage (status.bar), as episodes show theirs. */
function reelBar(st) {
  return `<div class="reel-bar-progress" title="${st.left ? esc(st.left) : ""}"><div class="progress" role="progressbar" aria-label="Adding the reel"
    aria-valuemin="0" aria-valuemax="100" aria-valuenow="${st.bar}"><i style="width:${st.bar}%"></i></div></div>`;
}

async function renderList(view) {
  const phone = platform === "android";
  view.append(h(`
    <div class="page reels">
      <div class="disc-head">
        <a class="btn ghost" href="#/library?show=reels" title="Back to the library">←</a>
        <div class="meta">
          <h1>${icon("video", 26)} Reels</h1>
          <div class="small muted">Short Instagram videos in the language you're studying, with every word clickable.
          They play from Instagram itself; only the words are kept.</div>
        </div>
      </div>
      <div id="reel-get"></div>
      <div class="reel-yours"><a class="btn ghost" id="reel-yours" href="${YOUR_REELS}">Your reels</a></div>
    </div>`));
  const $ = (sel) => view.querySelector(sel);
  pageGuide("reels", view.querySelector(".reels"), [
    { target: "#reel-colls", title: "Choose a collection", text: "Pick one of your Instagram collections, or everything you saved." },
    { target: ".reel-picks", title: "Tick the reels you want", text: "Tick the reels to add. One that didn't work last time can be ticked again." },
    { target: "#reel-link", title: "Or paste a link", text: "Paste an Instagram reel's link to add just that reel." },
    { target: "#reel-find-tip", title: "Finding reels", text: "Find reels on Instagram: search for something in the language you're learning and save the reels you like to a collection. Then choose it here." },
    { target: "#reel-yours", title: "Your reels", text: "The reels you have are in Content's Reels tab, with what you've watched and what you haven't. Watch them from there." },
  ]); // the "?" in the top bar
  let info = null;
  let poll = 0;
  // "From my Instagram saves": the posts of the collection last looked at, and the ones ticked.
  let saved = { collection: "", posts: [], at: 0 };
  const picked = new Set();
  let choosing = "";   // the collection just chosen from the list, while Instagram is being read
  let lastAsk = null;  // the last thing asked of Instagram, to ask again once the user has signed in
  let askedForCollections = false;
  const loadSaved = async () => { try { saved = await api("/reels/saved"); } catch { /* keep what we had */ } };

  // No list of reels here (the owner, 2026-12-13: one list, Content's Reels tab, with its watched and not watched):
  // only how many there are, on the way to that list.
  async function drawCount() {
    let n = 0;
    try { n = (await loadReels()).length; } catch { /* the plain label */ }
    const link = $("#reel-yours");
    if (link) link.textContent = n ? `Your reels (${n}) →` : "Your reels →";
  }

  // ----- getting reels: from the user's Instagram saves, or a pasted link (the app on the computer and the phone) -----
  function drawGet() {
    const box = $("#reel-get");
    box.innerHTML = "";
    if (!info) return;
    if (info.web) { drawWeb(box); return; }
    if (info.computer_only) {
      box.append(h(`<p class="card small" role="note"></p>`));
      box.lastChild.textContent = info.computer_only;
      return;
    }
    if (!info.available) {
      box.append(h(`<p class="card small muted">${phone
        ? `To pick reels from your Instagram saves on this phone, with no computer, choose how their words are written down in
           <a href="#/settings?s=listening&show=who">Settings → Listening &amp; transcripts</a>: <strong>This device</strong>
           (Tamkeen's own listening model: free, no key, one download) or <strong>A cloud provider</strong> (your own Groq or OpenAI key).
           Reels found by Tamkeen on your computer also arrive here when both sync.`
        : "Getting reels works in the installed Tamkeen app on your computer (it needs its own Instagram window)."}</p>`));
      return;
    }
    const st = info.status || {};
    const busy = !!st.running;
    const card = h(`<div class="card reel-getcard">
      <strong>Reels from my Instagram saves</strong>
      <div class="reel-saved" id="reel-saved">
        <div class="row reel-collrow" id="reel-colls"></div>
        <div id="reel-picker"></div>
      </div>
      <p class="small muted reel-find-tip" id="reel-find-tip">To find ${esc(info.language_name)} reels,
        search Instagram for a word or hashtag in ${esc(info.language_name)} and save the reels you like to a collection. Then choose
        that collection above and tick them.</p>
      <div class="row">
        <button type="button" class="primary" id="reel-send" disabled></button>
        <button type="button" class="ghost" id="reel-stop" ${busy ? "" : "hidden"}>Stop</button>
        <button type="button" class="primary" id="reel-signin" ${st.needs_signin && !busy ? "" : "hidden"}>Sign in to Instagram</button>
        <span class="small muted" id="reel-status"></span>
      </div>
      ${busy && st.bar != null ? reelBar(st) : ""}
      <div class="reel-log" id="reel-log"></div>
      <form class="row reel-paste" id="reel-link">
        <input type="url" inputmode="url" placeholder="Paste an Instagram reel link" aria-label="Instagram reel link" ${busy ? "disabled" : ""}>
        <button type="submit" ${busy ? "disabled" : ""}>Add</button>
      </form>
      ${info.model_ready ? "" : `<p class="small" style="color:var(--danger)">Choose a transcription model first (Settings → Model): reels are listened to with it.</p>`}
    </div>`);
    box.append(card);
    const q = (sel) => card.querySelector(sel);
    drawSaved(card, busy);
    q("#reel-link").onsubmit = (e) => { e.preventDefault(); addLink(e.target.querySelector("input").value); };
    q("#reel-stop").onclick = () => api("/reels/cancel", { method: "POST" }).catch(() => {});
    // On the phone the sign-in is made in Tamkeen's own browser, which shares it with the reel window.
    q("#reel-signin").onclick = () => openInstagramSignIn().catch((e) => toast(e.message, { error: true }));
    q("#reel-status").textContent = st.state && st.state !== "idle" ? st.message || "" : "";
    const log = q("#reel-log");
    for (const item of (st.log || []).slice().reverse()) {
      const line = h(`<div class="reel-logline${item.kept ? " kept" : ""}"><span class="mark">${item.kept ? "✓" : "–"}</span>
        <span class="who">@${esc(item.creator)}</span> <span class="what" dir="auto"></span> <span class="why muted"></span></div>`);
      line.querySelector(".what").textContent = item.title;
      line.querySelector(".why").textContent = item.kept ? item.outcome : `skipped: ${item.outcome}`;
      log.append(line);
    }
  }

  // ----- the web app: add a public reel from its link -----
  function drawWeb(box) {
    const st = info.status || {};
    const busy = !!st.running;
    const card = h(`<div class="card stack reel-webcard">
      <strong>Add a reel</strong>
      <form class="row" id="reel-link" style="gap:8px">
        <input type="url" inputmode="url" placeholder="Paste an Instagram reel link" aria-label="Instagram reel link" style="flex:1" ${busy || !info.available ? "disabled" : ""}>
        <button class="primary" type="submit" ${!info.available ? "disabled" : ""} ${busy ? "hidden" : ""}>Add</button>
        <button type="button" id="reel-cancel" ${busy ? "" : "hidden"}>Cancel</button>
      </form>
      ${info.computer_only ? `<p class="small">${esc(info.computer_only)}</p>`
        : info.available ? "" : `<p class="small">First choose how a reel's words are written down, in
          <a href="#/settings?s=listening&show=who">Settings → Listening &amp; transcripts</a>: <strong>This device</strong>
          (Tamkeen's own listening model: free, no key, one download, then it works on this phone alone) or
          <strong>A cloud provider</strong> (your own Groq or OpenAI key; quicker on older phones).</p>`}
      <div class="small muted" id="reel-status" role="status" aria-live="polite"></div>
      ${busy && st.bar != null ? reelBar(st) : ""}
      <p class="small muted">In Instagram, tap Share on a reel, then Copy link, and paste it here.${feature("reel_share")
        ? " Or, with Tamkeen installed from your browser's menu, choose Tamkeen in that Share list and the reel is added by itself." : ""}
        A website can't open your Instagram saves (only Instagram's own pages can, while you're signed in there), so picking reels from
        your saves, and reels with a song from Instagram's music library, need the Tamkeen app on your phone or computer.
        Reels added there show up here after a sync.</p>
    </div>`);
    box.append(card);
    card.querySelector("#reel-status").textContent = st.state && st.state !== "idle" ? st.message || "" : "";
    card.querySelector("#reel-status").classList.toggle("reel-failed", !busy && st.state === "error");
    card.querySelector("#reel-cancel").onclick = (e) => { e.target.disabled = true; api("/reels/cancel", { method: "POST" }).then(onStatus).catch(() => {}); };
    // (one reel at a time here: the line above says what happened to it, so there is no list of reels under it)
    card.querySelector("#reel-link").onsubmit = (e) => {
      e.preventDefault();
      addLink(e.target.querySelector("input").value);
    };
  }

  // ----- "From my Instagram saves": choose a collection, then tick its reels -----
  const start = async (path, body) => {
    lastAsk = { path, body };
    try { info.status = await api(path, { method: "POST", body }); drawGet(); watchBatch(); }
    catch (e) { toast(e.message, { error: true }); }
  };
  // A pasted reel link: that one reel is added (as a ticked save is).
  const addLink = (text) => {
    const m = /instagram\.com\/(?:[\w.]+\/)?(?:reels?|p|tv)\/([A-Za-z0-9_-]{5,40})/.exec(String(text || "").trim());
    if (!m) { toast("Paste a link to an Instagram reel, like https://www.instagram.com/reel/…", { error: true }); return; }
    start("/reels/saved/send", { codes: [m[1]] });
  };
  function drawSaved(card, busy) {
    const q = (sel) => card.querySelector(sel);
    const colls = q("#reel-colls");
    const known = info.collections || [];
    // A drop-down list of the collections by name. While one is being read it shows the one asked for;
    // otherwise the one whose reels are listed below.
    const showing = busy && choosing ? choosing : saved.at ? saved.collection : "";
    const select = h(`<select id="reel-coll" aria-label="Your Instagram collections" ${busy ? "disabled" : ""}>
      <option value="">${known.length ? "Choose a collection…" : "Choose…"}</option></select>`);
    const option = (label, id) => {
      const o = document.createElement("option");
      o.value = id;
      o.textContent = label;
      o.selected = showing === id;
      select.append(o);
    };
    for (const c of known) option(c.name, c.id);
    option("Everything I've saved", "all");
    select.onchange = () => {
      if (!select.value) return;
      choosing = select.value;
      picked.clear();
      start("/reels/saved/list", { collection: select.value });
    };
    colls.append(select);
    const refresh = h(`<button type="button" class="${known.length ? "ghost" : "primary"}" id="reel-find" ${busy ? "disabled" : ""}
      title="Look through your Instagram saves${known.length ? " again" : ""} for your collections">${known.length ? "↻ Look again" : "Find my collections"}</button>`);
    refresh.onclick = () => { choosing = ""; start("/reels/collections"); };
    colls.append(refresh);
    // The first time this choice is opened, fetch the list of collections without being asked.
    if (!(info.collections || []).length && !busy && !askedForCollections) {
      askedForCollections = true;
      start("/reels/collections");
      return;
    }

    const box = q("#reel-picker");
    const send = q("#reel-send");
    const name = saved.collection === "all" ? "everything you've saved" : ((info.collections || []).find((c) => c.id === saved.collection) || {}).name;
    if (!saved.at || !name) {
      box.append(h(`<p class="small muted hint">${known.length ? "Choose one of your collections from the list above." : "Press “Find my collections” to fill the list with the names of your Instagram collections, then choose one."}
        Tamkeen reads it on Instagram and lists its reels here, for you to tick the ones you want.</p>`));
      send.textContent = info.phone ? "Get the ticked reels" : "Send the ticked reels to my phone";
      return;
    }
    // A reel that failed for a reason that may pass (`retry`, from the phone: a download that broke off…)
    // can be ticked again.
    const unusable = (p) => p.have || p.video === false || (!!p.skipped && !p.retry);
    const usable = saved.posts.filter((p) => !unusable(p));
    for (const code of [...picked]) if (!usable.some((p) => p.code === code)) picked.delete(code);
    const head = h(`<div class="reel-pickhead"><strong>2. Tick the reels you want</strong> <span class="muted small"></span>
      <span class="spacer"></span><label class="switch small"><input type="checkbox" id="reel-all" ${busy || !usable.length ? "disabled" : ""}> All</label></div>`);
    head.querySelector("span").textContent = `in “${name}” (${saved.posts.length})`;
    box.append(head);
    const list = h(`<div class="reel-picks"></div>`);
    const paint = () => {
      send.disabled = busy || !picked.size;
      const n = `${picked.size} reel${picked.size === 1 ? "" : "s"}`;
      send.textContent = busy ? "Working…" : info.phone ? (picked.size ? `Get ${n}` : "Get the ticked reels")
        : picked.size ? `Send ${n} to my phone` : "Send the ticked reels to my phone";
      head.querySelector("#reel-all").checked = usable.length > 0 && picked.size === usable.length;
    };
    for (const p of saved.posts) {
      const off = unusable(p);
      const row = h(`<label class="reel-pickrow${off ? " off" : ""}">
        <input type="checkbox" ${picked.has(p.code) ? "checked" : ""} ${off || busy ? "disabled" : ""}>
        ${p.thumb ? `<img src="${p.thumb.startsWith("data:image/") ? esc(p.thumb) : `/api/reels/thumb?u=${encodeURIComponent(p.thumb)}`}" alt="" loading="lazy">` : `<span class="ph">${icon("video", 20)}</span>`}
        <span class="txt"><span class="who">${p.user ? `@${esc(p.user)}` : "Instagram reel"}${p.seconds ? ` · ${p.seconds < 60 ? `${p.seconds} s` : fmtDuration(p.seconds)}` : ""}</span>
          <span class="cap" dir="auto"></span></span>
        <span class="tag small muted">${p.have ? "Already in your reels" : p.video === false ? "Not a video" : p.skipped && p.retry ? `Didn't work last time (${esc(p.skipped)}). Tick it to try again.` : p.skipped ? `Can't be used: ${esc(p.skipped)}` : ""}</span>
      </label>`);
      row.querySelector(".cap").textContent = p.caption || "";
      row.querySelector("img")?.addEventListener("error", (e) => { e.target.replaceWith(h(`<span class="ph">${icon("video", 20)}</span>`)); });
      row.querySelector("input").onchange = (e) => { e.target.checked ? picked.add(p.code) : picked.delete(p.code); paint(); };
      list.append(row);
    }
    if (!saved.posts.length) list.append(h(`<p class="small muted hint">Nothing is saved there yet.</p>`));
    box.append(list);
    box.append(h(`<p class="small muted hint">Your own saves are never skipped for their language, so reels that mix ${esc(info.language_name)} with
      English are kept too. A reel is only left out if it has no words at all; the list below says which. Some reels (mostly ones with a
      song from Instagram's music library) only play for people signed in to Instagram: those are kept too, and play on your phone once
      you have signed in to Instagram there.${info.phone ? ` Each reel's video is sent once to your cloud transcription provider, which writes
      down its words; a fraction of a cent a reel.` : ""}</p>`));
    head.querySelector("#reel-all").onchange = (e) => {
      picked.clear();
      if (e.target.checked) for (const p of usable) picked.add(p.code);
      list.querySelectorAll("input").forEach((box2, i) => { box2.checked = picked.has(saved.posts[i].code); });
      paint();
    };
    send.onclick = () => {
      const codes = saved.posts.map((p) => p.code).filter((c) => picked.has(c)); // in the collection's own order
      start("/reels/saved/send", { codes });
    };
    paint();
  }

  let lastKept = -1;
  function onStatus(st) {
    if (!info) return;
    const was = info.status && info.status.running;
    info.status = st;
    const scrolled = view.querySelector(".reel-picks")?.scrollTop || 0;
    drawGet();
    if (scrolled && view.querySelector(".reel-picks")) view.querySelector(".reel-picks").scrollTop = scrolled;
    if (st.kept !== lastKept || (was && !st.running)) { lastKept = st.kept; drawCount(); }
    if (was && !st.running) {
      choosing = "";
      picked.clear(); // what was ticked has been dealt with
      // The collections, the collection's reels and which are "already in your reels" may all have changed.
      Promise.all([api("/reels").then((v) => { info = v; }), loadSaved()]).then(() => drawGet()).catch(() => {});
      if (st.state === "error" || st.state === "stopped") toast(st.message, { error: st.state === "error" });
    }
  }
  function watchBatch() {
    clearInterval(poll); // a fallback for when live events aren't arriving
    poll = setInterval(async () => {
      try { const st = (await api("/reels")).status; onStatus(st); if (!st.running) clearInterval(poll); } catch { /* try again */ }
    }, 3000);
  }
  const offReels = on("reels", onStatus);
  const offFeeds = on("feeds", () => drawCount());
  // The other device's collections arrived with the library sync: show its list (and its choice).
  const offCollections = on("reels_collections", () => {
    if (!info || !info.available || (info.status && info.status.running)) return;
    api("/reels").then((v) => { info = v; drawGet(); }).catch(() => {});
  });
  // The phone's sign-in browser closes by itself once the user is signed in to Instagram, and says
  // so: whatever was asked for before (finding the collections, a collection's reels) is asked again.
  const offSignedIn = on("instagram", (e) => {
    const st = (info && info.status) || {};
    if (!e || !e.signed_in || !st.needs_signin || st.running) return;
    start(lastAsk ? lastAsk.path : "/reels/collections", lastAsk ? lastAsk.body : undefined);
  });

  try { info = await api("/reels"); } catch { info = { available: false }; }
  if (info.available) await loadSaved();
  drawGet();
  await drawCount();
  if (info.status && info.status.running) watchBatch();
  return () => { offReels(); offFeeds(); offCollections(); offSignedIn(); clearInterval(poll); };
}

// ------------------------------------------------------------------------------------ the player

/** The Filter choice kept for Content's Reels tab (library.js readChoice), for the player's order. */
function reelsChoice() {
  try { return JSON.parse(localStorage.getItem("libChoice:reels") || "null"); } catch { return null; }
}

async function renderPlayer(view, { query }) {
  // In the order Content's Reels tab shows them: not watched first, watched last (libsort.js playOrder). Read once, so a
  // reel watched now stays where it is until the player is opened again.
  const everyReel = playOrder(await loadReels(), reelsChoice(), new Map(allProgress().map((x) => [String(x.id), x])), watchedIds());
  // "Watch these reels" in the Library: only the ticked ones, in the order they were listed there.
  const only = (query.get("only") || "").split(",").filter(Boolean);
  const chosen = only.map((id) => everyReel.find((ep) => String(ep.id) === id)).filter(Boolean);
  const reels = chosen.length ? chosen : everyReel;
  const onlyParam = chosen.length ? `&only=${chosen.map((ep) => ep.id).join(",")}` : "";
  if (!reels.length) { location.replace("#/reels"); return undefined; } // (no reels yet: the page to add some)
  // A reel asked for by its id; with none ("▶ Watch all" in Content), the first not watched yet, so it carries on.
  const seenBefore = watchedIds();
  const asked = reels.findIndex((ep) => String(ep.id) === String(query.get("at")));
  let index = asked >= 0 ? asked : Math.max(0, reels.findIndex((ep) => !seenBefore.has(String(ep.id))));

  view.append(h(`
    <div class="reelplay">
      <div class="reel-top">
        <a class="btn ghost" href="${YOUR_REELS}" title="Back to your reels">←</a>
        <div class="reel-title"><span id="reel-n"></span> <span class="muted" id="reel-who"></span></div>
        <button type="button" class="ghost" id="reel-prev" title="Previous reel">‹</button>
        <button type="button" class="ghost" id="reel-next" title="Next reel">›</button>
      </div>
      <div class="reel-stage" id="reel-stage"></div>
      <div class="reel-bar">
        <div class="reel-words ar" id="reel-words" tabindex="0"></div>
        <div class="reel-pop" id="reel-pop"></div>
      </div>
      <div class="reel-controls" id="reel-controls">
        <div class="rc-seekrow">
          <span class="t" id="rc-cur">0:00</span>
          <input type="range" id="rc-seek" min="0" max="1" step="0.1" value="0" aria-label="Where in the reel">
          <span class="t" id="rc-dur">0:00</span>
        </div>
        <div class="rc-btnrow">
          <span class="rc-side" id="rc-left"></span>
          <span class="rc-mid">
            <button type="button" id="rc-back" class="by-line" title="Previous line" aria-label="Previous line">${icon("lineprev", 18)}</button>
            <button type="button" id="rc-play" class="play primary" title="Play / pause">▶</button>
            <button type="button" id="rc-fwd" class="by-line" title="Next line" aria-label="Next line">${icon("linenext", 18)}</button>
          </span>
          <span class="rc-side" id="rc-right"></span>
        </div>
      </div>
    </div>`));
  const $ = (sel) => view.querySelector(sel);
  const stage = $("#reel-stage");
  const wordsEl = $("#reel-words");
  const surface = reelSurface(); // null where reels can't be played (the computer)
  pageGuide("reel", view.querySelector(".reelplay"), playerSteps("reel")); // the "?" in the top bar
  if (!surface) view.querySelector(".reelplay").classList.add("no-video");

  // ----- the reel being shown -----
  let cur = null; // {ep, lang, starts, ends, segOf, texts, els}
  let seen = null; // which of this reel's words are new to the learner (they are drawn in purple)
  let curIdx = -1;
  let clipEnd = null;
  let clip = { from: 0, end: 0, at: 0, there: false }; // the word or sentence being played (wordclip.js clipEnded)
  let seenEnds = 0;
  const watchedNow = new Set(); // the reels marked watched while this player is open
  let seenNav = "";
  let loadedAt = 0;
  let skipping = false;
  let failsInRow = 0; // reels in a row that couldn't be played: when every one has failed, stop going round
  let playing = false;
  let disposed = false;
  let opened = false;
  let target = null; // the word the popup is about: {i, j, si, sj, text}

  // The reel window lies on top of the app's own page, so a menu the page opens (the list of
  // friends to send a reel to) would be hidden behind it: while a menu is open the reel window
  // waits below the screen, and comes back when the menu closes.
  const menu = document.getElementById("ctxmenu");
  const menuOpen = () => !!menu && !menu.hidden;
  const stageRect = () => {
    const r = stage.getBoundingClientRect();
    return { top: menuOpen() ? innerHeight + 50 : r.top, left: r.left, width: r.width, height: r.height };
  };

  // Words saved while this player is open (per reel), so a word's popup shows "Saved" again.
  const savedHere = new Set();
  const savedKey = (i, j) => `${cur.ep.id}:${i}-${j}`;

  const bubble = createWordBubble($("#reel-pop"), {
    noAudio: !surface,
    voiceless: true,
    fetch: (ctx, refresh, opts) => getDefinition(ctx, refresh, opts),
    // Misheard words, put right in this reel's words when a lookup finds them (fixword.js).
    onCorrect: async (def) => {
      const t = target;
      const done = cur && cur.fixer ? await cur.fixer.apply(t, def) : null;
      if (done && t === target) t.text = done.word;
      return done;
    },
    onUndoCorrect: async (fx) => {
      const t = target;
      const back = await cur.fixer.undo(t, fx.from);
      if (t === target) t.text = back.word;
      return back;
    },
    onPlayWord: () => target && playClip(...wordClip({ starts: cur.starts, ends: cur.ends, texts: cur.texts, i: target.i, j: target.j, lang: cur.lang })),
    onPlaySentence: () => target && playClip(cur.starts[target.si], cur.ends[target.sj]),
    onPlayFrom: () => { if (target && surface) { noClip(); surface.do("seek", cur.starts[target.i]); surface.do("play"); } },
    onSettings: () => (location.hash = "#/settings?s=words"),
    onSave: async (def) => {
      const t = target;
      try {
        const row = await api("/vocab", { method: "POST", body: {
          ...vocabFromDefinition(def, t.text, cur.lang), sentence: sentence(t.si, t.sj), episode_id: cur.ep.id,
          start: cur.starts[t.i], end: cur.ends[t.j], sent_start: cur.starts[t.si], sent_end: cur.ends[t.sj] } });
        voiceNewCard(row, "video/instagram");  // a reel's sound stays Instagram's: its voice, now (Settings → Card voices)
        savedHere.add(savedKey(t.i, t.j)); // no message: the popup's Save button says "Saved"
        reward({ type: "save" }, cur.els[t.i]);
        if (seen) seen.markSeen(t.i, t.j);
      } catch (e) {
        toast(e.message, { error: true });
        throw e;
      }
    },
  });
  // Quick or detailed lookup: with the reel's own controls where there are any (the phone), in
  // its compact form at the left end of the buttons row; in the top line on the computer, which
  // has no controls row.
  if (surface) $("#rc-left").append(lookupToggle({ compact: true }));
  else $("#reel-prev").before(lookupToggle());
  // Arabic reels: their vowels once the computer has made them (vowels.js). Showing them is Settings' switch: the
  // players' own button was taken out (the owner, 2026-11-18: "remove it").
  const redrawVowels = () => {
    if (cur) paintWords(cur.els, displayWords(cur.texts, cur.vowels, (i) => cur.segOf[i]));
  };
  // "Type what you hear" (dictation: components/dictation.js), beside it, where reels play (the phones and the web
  // app): the words bar gives way to a box, one word, sentence or few sentences of the reel play at a time, the
  // learner types them and then sees what was said above what they typed. After the last, Next reel carries on.
  let dict = null;
  let dictOn = false; // the learner is typing: a reel shown next opens with the box too
  let unArrow = () => {}; // the 5-second buttons as they were, once typing ends
  let dictWaiting = false; // ... and its first piece plays once the reel has loaded (not the whole reel by itself)
  const dictBtn = dictationButton(() => (dict ? dict.close() : openDictation(true)));
  const dictShown = surface && dictationOn(); // (not released yet: components/dictation.js)
  if (dictShown) $("#rc-left").append(dictBtn);
  function openDictation(autoplay) {
    if (dict || !cur || !dictShown || disposed) return;
    const reel = cur;
    const sentences = sentencesFromWords({ texts: reel.texts, starts: reel.starts, ends: reel.ends, segOf: reel.segOf, lang: reel.lang });
    if (!sentences.length) { toast("There are no sentences to type here yet."); return; }
    bubble.hide();
    if (cursor) cursor.hide();
    dictOn = true;
    dict = dictationPanel({
      words: wordUnits(reel), sentences, gist: true, lang: reel.lang, autoplay, from: autoplay && last ? last.t : 0,
      play: (u, mode) => (mode === "word"
        ? playClip(...wordClip({ starts: reel.starts, ends: reel.ends, texts: reel.texts, i: u.i, lang: reel.lang }), { always: true })
        : playClip(u.start, u.end, { always: true })),
      stop: () => { noClip(); if (last && !last.paused) surface.do("pause"); },
      end: reels.length > 1 ? { label: "Next reel", run: () => show(index + 1) } : null,
      // What was said, once checked: a tap on one of its words opens the popup (the owner, 2026-11-20), on the reel's
      // page, since the words bar it lives in is put away while typing.
      // Coloured as the reel's own words, and a drag across several looks the phrase up (the owner, 2026-12-13).
      onReal: (realEl, u) => realWords(realEl, u, {
        texts: reel.texts, lang: reel.lang, seen: cur === reel ? seen : null,
        onPick: (i, j, w) => {
          if (cur !== reel) return;
          const host = view.querySelector(".reelplay");
          if (getComputedStyle(host).position === "static") host.style.position = "relative"; // (it is placed in it)
          define(i, j, { host, anchor: w });
        },
      }),
      onClose: () => {
        bubble.hide();
        dict = null;
        dictOn = false;
        dictWaiting = false;
        if (disposed) return;
        view.querySelector(".reelplay").classList.remove("dictating");
        dictBtn.paint(false);
        unArrow();
      },
    });
    view.querySelector(".reelplay").classList.add("dictating");
    $("#reel-controls").before(dict.el);
    // The controls' buttons leave the box focused (the keyboard button puts it away, as before).
    dict.keepTyping([$("#reel-controls")], { except: [dictBtn] });
    dictBtn.paint(true);
    unArrow = arrowButtons($("#rc-back"), $("#rc-fwd")); // (back and forward step by the piece meanwhile)
  }
  const offVowels = on("vowels", async (d) => {
    const reel = cur;
    if (!reel || !d || String(d.episode_id) !== String(reel.ep.id)) return;
    try {
      const r = await api(`/episodes/${reel.ep.id}/vowels`);
      if (r && r.vowels && cur === reel) { reel.vowels = r.vowels; redrawVowels(); }
    } catch { /* shown next time */ }
  });
  // Send the reel being watched to a friend (components/sendmedia.js): the paper-airplane button
  // after the title. A function, because the reel changes with Next and Previous.
  $(".reel-title").after(sendButton(() => {
    const item = mediaFromEpisode(reels[index]);
    return item && { ...item, language: episodeLanguage(reels[index]) };
  }));
  // The favourite heart (prototype favourites): for the reel being watched, so a function too; drawn again by show().
  const fav = favButton(() => (reels[index] ? reels[index].id : null));
  if (fav) $(".reel-title").after(fav);
  // (The popup lives in the right half of the bar. The owner had the "Tap a word to see what it means."
  // hint that filled it while closed taken away.)

  const sentence = (a, b) => joinWords(cur.texts.slice(a, b + 1), cur.lang);

  // ----- the controls under the bar: always on screen, also while a word's popup is open -----
  let last = null;      // what the reel last said about itself
  let dragging = false; // a finger is on the slider
  // (A tapped word always stops the reel at its end, until Continue in its popup or Play here: the owner, 2026-11-23,
  // "It should just stop at the word when I click it, unless I press the continue playing button on the pop-up". So
  // the pause / keep-playing switch the other players have in their popup is no longer among these controls.)
  const jumpTo = (t) => {
    if (!surface || !last) return;
    noClip();
    surface.do("seek", Math.max(0, Math.min(t, Math.max(0, (last.d || t) - 0.3))));
  };
  // Play while Type what you hear is open does what its round button (the check mark) does, as in the other players
  // (the owner, 2026-11-21): the piece is shown, or the next one plays and stops at its end. Pause stays pause.
  $("#rc-play").onclick = () => {
    if (!surface) return;
    const playing = last && !last.paused;
    if (!playing && dict && dict.pressGo()) return;
    noClip();
    surface.do(playing ? "pause" : "play");
  };
  // Back and forward go by line where the reel has words (the owner, 2026-11-30: "back one would go to the line that
  // was shown previously, and forward one would show the next line"): Back to the start of the line being heard if
  // more than 1.5 s into it, else the line before; Forward to the next line, nothing after the last. A reel with no
  // words yet, 5 seconds as before. (Typing what you hear: by the piece.)
  /** The start of each of this reel's lines. */
  const lineStartsNow = () => {
    if (!cur) return [];
    const out = [];
    for (let k = 0; k < cur.starts.length; k++) if (k === 0 || cur.segOf[k] !== cur.segOf[k - 1]) out.push(cur.starts[k]);
    return out;
  };
  const stepBack = () => {
    if (!last) return;
    const ls = lineStartsNow();
    jumpTo(ls.length ? lineBack(ls, last.t) : last.t - 5);
  };
  const stepFwd = () => {
    if (!last) return;
    const ls = lineStartsNow();
    if (!ls.length) { jumpTo(last.t + 5); return; }
    const to = lineNext(ls, last.t);
    if (to !== null) jumpTo(to);
  };
  $("#rc-back").onclick = () => (dict ? dict.back() : stepBack());
  $("#rc-fwd").onclick = () => (dict ? dict.next() : stepFwd());
  /** The two buttons as this reel has them: line icons, or "5s" for a reel without words. */
  function paintSteps() {
    const byLine = !!(cur && cur.starts.length);
    const set = (b, html, title) => { b.innerHTML = html; b.title = title; b.setAttribute("aria-label", title); b.classList.toggle("by-line", byLine); };
    if (byLine) { set($("#rc-back"), icon("lineprev", 18), t("Previous line")); set($("#rc-fwd"), icon("linenext", 18), t("Next line")); }
    else { set($("#rc-back"), "⟲ 5s", t("Back 5 seconds")); set($("#rc-fwd"), "5s ⟳", t("Forward 5 seconds")); }
  }
  $("#rc-seek").addEventListener("input", (e) => { dragging = true; $("#rc-cur").textContent = formatTime(Number(e.target.value)); });
  $("#rc-seek").addEventListener("change", (e) => { dragging = false; jumpTo(Number(e.target.value)); });
  function paintControls(s) {
    last = s;
    $("#rc-play").textContent = s.paused ? "▶" : "❚❚";
    if (s.d) { $("#rc-seek").max = String(s.d); $("#rc-dur").textContent = formatTime(s.d); }
    if (!dragging) { $("#rc-seek").value = String(s.t); $("#rc-cur").textContent = formatTime(s.t); }
  }

  // Play a word or a sentence, then stop right after it. The reel's window stops it there itself ("stopAt", watched
  // closely inside it: reel-embed.js, reel-page.js, web-reels.js): the times the reel reports reach this page a moment
  // late, so a pause sent from here let the next words play (the owner: "It continues to play the whole sentence").
  // Those reports are still the backup (onState).
  function playClip(start, end, { always = false } = {}) {
    if (!surface) return;
    const after = always ? 0.15 : 0.08;
    clipEnd = end + after;
    clip = { from: Math.max(0, start - (always ? 0.08 : 0.05)), end: clipEnd, at: Date.now(), there: false };
    surface.do("seek", clip.from);
    surface.do("stopAt", clip.end);
    surface.do("play");
  }
  /** No word or sentence is being played any more: the reel does what it is told next (Play, Continue, a jump). */
  function noClip() {
    clipEnd = null;
    if (surface) surface.do("stopAt", 0);
  }

  /** Word i of the current reel, with its sentence: what a lookup is asked about. */
  function contextAt(i, j = i) {
    // The whole sentence it was heard in, across the reel's lines (wordlookup.js spokenSentence).
    const o = { starts: cur.starts, ends: cur.ends, punctuated: isPunctuated(cur.texts) };
    const [si, sj] = spokenSentence(cur.texts, cur.segOf, i, j, o);
    const prev = si > 0 ? spokenSentence(cur.texts, cur.segOf, si - 1, si - 1, o) : null;
    const next = sj < cur.texts.length - 1 ? spokenSentence(cur.texts, cur.segOf, sj + 1, sj + 1, o) : null;
    const word = phraseText(cur.texts, i, j, cur.lang);
    return { si, sj, word, ctx: {
      word, lang: cur.lang, marked: markWord(cur.texts.slice(si, sj + 1), i - si, j - si, cur.lang),
      before: prev ? sentence(prev[0], prev[1]) : "", after: next ? sentence(next[0], next[1]) : "",
      podcast: `@${cur.ep.description || "Instagram"}`, episode: cur.ep.title, phrase: isPhrase(i, j),
    } };
  }

  /** Look up words i..j (one word, or several dragged across together). `where`: {host, anchor} to show the popup
   *  somewhere else than the words bar (Type what you hear's panel, which the bar gives way to). */
  function define(i, j = i, where = null) {
    const { si, sj, word, ctx } = contextAt(i, j);
    target = { i, j, si, sj, text: word };
    buzz("tick");
    playClip(...wordClip({ starts: cur.starts, ends: cur.ends, texts: cur.texts, i, j, lang: cur.lang }));
    bubble.show(where ? where.anchor : cur.els[i], ctx, { saved: savedHere.has(savedKey(i, j)),
      host: where ? where.host : $("#reel-pop") });
    if (where) { // (a phone's popup is a sheet: it stops just above the controls, media.css)
      const top = $("#reel-controls").getBoundingClientRect().top;
      bubble.el.style.setProperty("--dock-bottom", `${Math.max(0, Math.round(innerHeight - top))}px`);
    }
    reward({ type: "word", key: `${cur.lang}:${word.toLowerCase()}` }, cur.els[i]);
    if (seen) seen.markSeen(i, j); // looked up: this word, in all its forms, is no longer new
  }
  wordsEl.addEventListener("click", (e) => {
    const el = e.target.closest(".w");
    if (el && cur) define(Number(el.dataset.i));
  });
  // Drag across words (mouse), or hold a word and slide on (touch): they are looked up together. A word
  // held and let go is marked known (or new again) without the popup.
  const picker = phrasePicker(wordsEl, {
    blockOf: (k) => (cur ? cur.segOf[k] : -1),
    elOf: (k) => (cur && cur.els[k]) || null,
    onPick: (i, j) => { if (cur) define(i, j); },
    onHold: (i) => { if (cur && !(seen && seen.toggleKnown(i))) define(i); },
  });

  function setActive(idx) {
    if (!cur || idx === curIdx) return;
    if (curIdx >= 0 && cur.els[curIdx]) cur.els[curIdx].classList.remove("cur");
    curIdx = idx;
    if (idx < 0) return;
    const el = cur.els[idx];
    el.classList.add("cur");
    // While a word's popup is open and the reel is stopped at it (or playing the word again), the words hold still as
    // long as the word is on screen: the tapped word stays where the finger left it. Otherwise they follow the reel,
    // and are left alone for a moment after a finger has slid them.
    if (bubble.open && (clipEnd !== null || !playing) && inSight(el)) return;
    if (Date.now() - slidAt < 3000) return;
    if (cursor && cursor.on) return;  // the controller's highlight is out: the words stay with it
    if (picker.busy) return;  // a hold or a drag is going on (and may be scrolling the words itself)
    keepInView(el);
  }
  /** Scroll the words so `el` (a word) is in view. Where reels play (the phones, the web app) the words show two lines
   *  (reels.css): `el`'s line is brought to the top, with the next line already under it, so the words move up one line
   *  at a time as the reel goes on (the owner: one line sliding along "is too fast"). */
  function keepInView(el) {
    const box = wordsEl.getBoundingClientRect();
    const r = el.getBoundingClientRect();
    if (surface) {
      const cs = getComputedStyle(wordsEl);
      const line = parseFloat(cs.lineHeight) || r.height;
      // The top of el's line, from the top of the words: its line's room above the word's own box (half the leading).
      const top = wordsEl.scrollTop + r.top - box.top - wordsEl.clientTop - (parseFloat(cs.paddingTop) || 0) - (line - r.height) / 2;
      const to = Math.round(Math.max(0, Math.min(top, wordsEl.scrollHeight - wordsEl.clientHeight)));
      if (Math.abs(to - wordsEl.scrollTop) > line / 3) wordsEl.scrollTo({ top: to, behavior: "smooth" });
      return;
    }
    if (r.top < box.top + 4 || r.bottom > box.bottom - 4) wordsEl.scrollTo({ top: wordsEl.scrollTop + r.top - box.top - box.height * 0.3, behavior: "smooth" });
  }
  /** Is word `el` on screen among the words? */
  function inSight(el) {
    const box = wordsEl.getBoundingClientRect();
    const r = el.getBoundingClientRect();
    const mid = (r.top + r.bottom) / 2;
    return mid > box.top && mid < box.bottom;
  }
  let slidAt = 0;
  let cursor = null;  // the controller's highlight in the words (made with the controller's buttons, below)
  for (const type of ["touchstart", "wheel"]) wordsEl.addEventListener(type, () => { slidAt = Date.now(); }, { passive: true });

  async function show(i) {
    if (disposed) return;
    index = (i + reels.length) % reels.length;
    const ep = reels[index];
    // The same reel once more (its ordinary page after the embed page, or "Try again"): its words
    // stay on screen as they are. Drawing them again made the bar flash, and their colours fade in again.
    const again = !!cur && cur.ep === ep;
    if (dict && !again) { dict.close(); dictOn = true; } // (opened again below, on this reel's sentences)
    bubble.hide();
    noClip();
    target = null;
    $("#reel-n").textContent = `${index + 1} / ${reels.length}`;
    $("#reel-who").textContent = `@${ep.description || ""}`;
    if (fav) fav.paint();
    history.replaceState(null, "", `#/reels/play?at=${ep.id}${onlyParam}`); // so "back" and a reopen land on this reel
    if (!again) {
      if (cursor) cursor.hide();  // another reel's words: the highlight starts again
      curIdx = -1;
      if (seen) { seen.close(); seen = null; } // the previous reel's words are leaving the screen
      wordsEl.innerHTML = `<p class="muted small">Loading the words…</p>`;
      let data;
      try { data = await api(`/episodes/${ep.id}/transcript`); } catch (e) { data = null; }
      if (disposed || reels[index] !== ep) return;
      const lang = episodeLanguage(ep);
      if (!data || !data.words.start.length) {
        cur = null;
        wordsEl.innerHTML = `<p class="muted small">This reel's words aren't on this device yet. Sync and try again.</p>`;
      } else {
        await readingsReady(lang); // Japanese and Chinese: the dictionary that splits them into words
        if (disposed || reels[index] !== ep) return;
        const segText = new Map(data.segments.map((s) => [s.idx, s.text]));
        const W = regroupWords(data.words, lang, true, (s) => segText.get(s));
        const shown = displayWords(W.text, data.vowels, (i) => W.seg[i]); // Arabic: drawn vowelled (vowels.js)
        const parts = [];
        let w = 0;
        for (const seg of data.segments) {
          parts.push(`<p class="seg">`);
          const first = w;
          while (w < W.start.length && W.seg[w] === seg.idx) {
            if (w > first) parts.push(gap(W.text[w - 1], W.text[w], lang));
            parts.push(`<span class="w" data-i="${w}">${wordHtml(shown[w], lang)}</span>`);
            w++;
          }
          parts.push("</p>");
        }
        wordsEl.innerHTML = parts.join("");
        wordsEl.scrollTop = 0;
        wordsEl.scrollLeft = 0;
        wordsEl.setAttribute("lang", lang);
        wordsEl.setAttribute("dir", langInfo(lang).dir);
        cur = { ep, lang, starts: Float64Array.from(W.start), ends: Float64Array.from(W.end), segOf: Int32Array.from(W.seg),
                texts: W.text, els: wordsEl.querySelectorAll(".w"), vowels: data.vowels || null, segments: data.segments };
        const reel = cur;
        cur.fixer = wordFixer({
          episodeId: ep.id, texts: W.text, editable: W === data.words, contextFor: contextAt,
          redraw: (first, last) => {
            for (let k = first; k <= last; k++) reel.els[k].textContent = reel.texts[k];
            if (seen && seen.analyze) seen.analyze();
          },
        });
        // The same colours as the other players: a word never tapped before is purple; a tap makes
        // every form of that word "seen" (js/lexicon/seen.js).
        seen = seenWords({ tokens: W.text, lang, els: cur.els });
      }
      // "You know about 85% of this" (prototype know_about; tapped: its useful new words)
      if (feature("know_about")) import("../components/knowabout.js").then((m) => m.headLine($(".reel-title"), ep, data)).catch((e) => console.warn(e));
      paintSteps(); // (before typing opens again: it keeps these to put back)
      if (dictOn && cur && !dict) { openDictation(false); dictWaiting = !!dict; } // (its first piece plays once the reel is loaded)
    }
    if (!surface) {
      stage.innerHTML = "";
      const card = h(`<div class="reel-nophone"><p>Reels play on your phone, in the Tamkeen app.</p>
        <p class="small muted">Here you can read this reel's words and look them up.</p>
        <a class="btn" target="_blank" rel="noopener">Open this reel on Instagram ↗</a></div>`);
      card.querySelector("a").href = ep.audio_url;
      stage.append(card);
      return;
    }
    seenEnds = 0;
    seenNav = "";
    skipping = false;
    loadedAt = Date.now();
    // Its kept cover (reelcover.js) shows while the reel loads (the web app's player; the apps show Instagram's page).
    if (!opened) { opened = true; await surface.open({ url: reelAddress(ep), el: stage, poster: ep.image || "", ...stageRect() }); }
    else await surface.load(reelAddress(ep), ep.image || "");
  }

  function onState(s) {
    if (disposed || !cur && !surface) return;
    const ep = reels[index];
    // Instagram may answer a signed-out visit to a reel's ordinary page with its sign-in page, whose address no longer names the reel.
    const signInPage = !!s && /^\/accounts\//.test(String(s.page || "")) && reelAddress(ep) !== embedUrl(ep);
    if (!s || !(signInPage || String(s.page || "").includes(ep.guid))) return; // the page for the previous reel is still showing
    const resumed = !playing && !s.paused;
    playing = !s.paused;
    paintControls(s);
    // Playing again brings the words back to the one being said, also after sliding them away while
    // paused (the owner: "bring the view to the currently highlighted word once audio is unpaused").
    if (resumed && cur && curIdx >= 0 && cur.els[curIdx]) { slidAt = 0; keepInView(cur.els[curIdx]); }
    if (s.ready) failsInRow = 0;
    if (s.ready && dictWaiting) { dictWaiting = false; if (dict) dict.again(); }
    if (s.nav && s.nav !== seenNav) {
      seenNav = s.nav;
      show(index + (s.nav.startsWith("prev") ? -1 : 1));
      return;
    }
    const step = skipping ? "" : reelErrorStep(s, reelAddress(ep) === embedUrl(ep) ? "embed" : "page", brokenOnEmbed.has(String(ep.id)) ? "novideo" : "");
    const next = reels.length > 1 ? () => show(index + 1) : null;
    if (step === "signin") { // Instagram wants a sign-in before it plays this one
      skipping = true;
      askSignIn($("#reel-pop"), $("#reel-n"), { retry: () => show(index), skip: next });
      return;
    }
    if (step === "again") { // couldn't be loaded just then: not called broken, not skipped
      skipping = true;
      askAgain($("#reel-pop"), $("#reel-n"), { why: s.why, retry: () => show(index), skip: next, sure: s.error === "unreachable" && !!s.web });
      return;
    }
    if (step === "music" || step === "app") { // the web app: Instagram shows it only on its own site or app (music, age limit)
      skipping = true;
      askOnInstagram($("#reel-pop"), $("#reel-n"), { link: pageUrl(ep), skip: next, music: step === "music" });
      return;
    }
    if (step === "page") { // no video on its embed page (music, or Instagram's "may be broken" page): its ordinary page may play it
      skipping = true;
      if (s.error === "novideo") brokenOnEmbed.add(String(ep.id));
      viaPage.add(String(ep.id));
      show(index);
      return;
    }
    if (step === "gone") {
      skipping = true;
      // Instagram's "may be broken" page, and its ordinary page has no video either, signed in (or the web app, which
      // has only the embed page): Instagram won't play it to this account (removed, made private, or age-restricted for
      // it). On to the next reel, if there is one that hasn't failed too.
      failsInRow++;
      if (reels.length > 1 && failsInRow < reels.length) {
        // (Said once for a run of them: the same message again for each reel skipped kept it on screen.)
        if (failsInRow === 1) toast("Instagram won't play that reel any more (removed, private or age-restricted). Skipping it.");
        show(index + 1);
      } else {
        toast(reels.length > 1 ? "Instagram won't play any of these reels right now." : "Instagram won't play this reel any more: it may have been removed, made private or be age-restricted.",
              { error: true });
      }
      return;
    }
    if (cur) {
      // The phone tells the reel's time a moment late: a report from before the jump back to a tapped word
      // must not end it before it has played (the owner: tapping a word should "play the sound of that word
      // and stop it"). wordclip.js clipEnded waits for a report from inside the clip.
      if (clipEnd !== null && clipEnded(clip, s.t)) { clipEnd = null; surface.do("pause"); }
      // Stopped with a word's popup open: that word stays lit. Its sound runs on a moment into the next word's time
      // (wordclip.js leaves a little room), and lighting the next word then looked as if the reel hadn't stopped at it.
      setActive(bubble.open && target && s.paused ? target.i : activeWordIndex(cur.starts, cur.ends, s.t, 1.5));
    }
    // Watched (the "Watched" label, and the bottom of the reel lists) once it has played into its last moments
    // (watched.js atEnd), not only when the video ends: a reel left with Next in its last second was watched, and
    // Instagram's ordinary reel page starts a reel over by itself, so its video may never end.
    if (!s.paused && atEnd(Number(s.t) || 0, Number(s.d) || 0) && !watchedNow.has(String(ep.id))) {
      watchedNow.add(String(ep.id));
      markWatched(ep.id);
    }
    if (s.ends > seenEnds) {
      seenEnds = s.ends;
      watchedNow.add(String(ep.id));
      markWatched(ep.id);
      // A reel that ended because a word was being replayed stays; otherwise the next one starts.
      if (clipEnd === null && !bubble.open && !dict && !menuOpen() && Date.now() - loadedAt > 1500) show(index + 1);
      else clipEnd = null;
    }
  }

  const offState = surface ? surface.onState(onState) : () => {};
  $("#reel-prev").onclick = () => show(index - 1);
  $("#reel-next").onclick = () => show(index + 1);
  const onResize = () => { if (surface && opened) surface.layout(stageRect()); };
  window.addEventListener("resize", onResize);
  const settle = setInterval(onResize, 1500); // the bar can change the stage's size (fonts loading, keyboard)
  const menuWatch = new MutationObserver(onResize); // a menu opened or closed: see stageRect
  if (menu) menuWatch.observe(menu, { attributes: true, attributeFilter: ["hidden"] });
  const stopStudy = trackStudy("listen", () => playing || !!(dict && dict.active()), null, "watch");
  const stopSection = watchSection("reels", () => playing || !!(dict && dict.active())); // (Content's Home: libraryhome.js)
  // (.modal-back: a box the popup opened, its folder menu or "Which meaning?")
  const onOutside = (e) => { if (bubble.open && !e.target.closest(".word-bubble") && !e.target.closest(".w") && !e.target.closest(".modal-back")) bubble.hide(); };
  document.addEventListener("pointerdown", onOutside);

  // ----- game controller (gamepad.js; Settings → Controller) -----
  const lineAt = (ls, t) => { let k = 0; while (k + 1 < ls.length && ls[k + 1] <= t + 0.05) k++; return k; };
  const wordNow = () => (!cur || !cur.starts.length ? -1
    : curIdx >= 0 ? curIdx : Math.max(0, activeWordIndex(cur.starts, cur.ends, (last ? last.t : 0) + 0.01, 1e9)));
  // The highlight moves through the reel's words (padcursor.js).
  cursor = wordCursor({
    count: () => (cur ? cur.els.length : 0),
    elsOf: (i) => [cur && cur.els[i]],
    startAt: wordNow,
    blockOf: (i) => (cur ? cur.segOf[i] : -1),
    onPick: (i, j) => { if (cur) define(i, j); },
    reveal: (el) => keepInView(el),
    onHide: () => { if (cur && curIdx >= 0 && cur.els[curIdx]) keepInView(cur.els[curIdx]); },
  });
  const moveCursor = (dir) => () => cursor.move(dir, actionHeld("lookUp"));
  const offPad = controllerArea("reels", {
    options: {
      can: () => !!view.querySelector("#rc-left button, #rc-right button"),
      run: () => buttonsMenu(view.querySelectorAll("#rc-left button, #rc-right button, #rc-left select, #rc-right select")),
    },
    wordLeft: moveCursor("left"),
    wordRight: moveCursor("right"),
    lineUp: moveCursor("up"),
    lineDown: moveCursor("down"),
    popupStep: (dir) => {
      const t = target || { i: wordNow(), j: wordNow() };
      if (t.i < 0) return;
      bubble.hide();
      if (cursor.stepOut(t.i, t.j, dir)) cursor.pick();
    },
    playPause: () => $("#rc-play").click(),
    // (the controller's LT / RT stay 5 seconds, as Settings → Controller says: line by line has its own buttons)
    back5: () => (dict ? dict.back() : last && jumpTo(last.t - 5)),
    fwd5: () => (dict ? dict.next() : last && jumpTo(last.t + 5)),
    prevLine: () => { const ls = lineStartsNow(); if (ls.length && last) jumpTo(ls[Math.max(0, lineAt(ls, last.t) - 1)]); },
    nextLine: () => { const ls = lineStartsNow(); const k = last ? lineAt(ls, last.t) + 1 : 0; if (k < ls.length) jumpTo(ls[k]); },
    replayLine: () => {
      if (dict) { dict.again(); return; }
      const ls = lineStartsNow();
      if (!ls.length || !last || !surface) return;
      jumpTo(ls[lineAt(ls, last.t)]);
      surface.do("play");
    },
    lookUp: () => {
      if (cursor.on) { cursor.pick(); return; }
      const i = wordNow();  // no highlight out: the word being said
      if (i >= 0) define(i);
    },
    saveWord: () => { const b = bubble.open && bubble.el.querySelector('[data-act="save"]:not([disabled])'); if (b) b.click(); },
    prevVideo: () => show(index - 1),
    nextVideo: () => show(index + 1),
    back: () => {
      if (bubble.open) { bubble.hide(); return true; }
      if (dict) { dict.close(); return true; }
      return cursor.hide();  // the highlight put away: the words follow the reel again
    },
  });

  await show(index);
  return () => {
    disposed = true;
    leftPlayerAt = Date.now(); // (see cameFromPlayer)
    if (dict) dict.close();
    offPad();
    offVowels();
    offState();
    stopStudy();
    stopSection();
    clearInterval(settle);
    menuWatch.disconnect();
    window.removeEventListener("resize", onResize);
    document.removeEventListener("pointerdown", onOutside);
    picker.destroy();
    bubble.hide();
    if (seen) seen.close();
    if (surface) surface.close();
  };
}
