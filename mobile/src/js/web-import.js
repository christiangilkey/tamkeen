// Importing a page into the web app, which can't put a button on someone else's website (a web page
// can only draw inside its own tab). So the web app takes pages two ways instead:
//  1. "Share → Tamkeen": once the web app is installed on an Android phone, Chrome's Share menu lists
//     it (the manifest's share_target, webapp/build-web.mjs). Sharing opens the web app at
//     ./?share_url=…&share_text=…&share_title=…, and boot() in app.js hands that to importShared.
//  2. A round teal import button on the "Read the web" page (web-sites.js), where a learner comes
//     back after opening a site: it imports the article address they copied in the other tab.

import { api, h, toast } from "./app.js";
import { icon } from "./icons.js";
import { importUrl } from "./pageimport.js";
import { feature } from "./prototype.js";
import { firstAddress, sharedPage, withoutShare } from "./share-target.js";
import { reelCode } from "./web-reels.js";
import { isYouTubeAddress, videoId } from "./ytcaptions.js";

let importing = false;

/** Import one page by its address and open it in the reader. Resolves to true when it worked. */
export async function importAddress(url) {
  if (importing) return false;
  importing = true;
  toast("Importing the page…");
  try {
    const ep = await importUrl(url);
    toast(`Imported “${ep.title}”.`);
    location.hash = `#/episode/${ep.id}`;
    return true;
  } catch (e) {
    toast(e.message || "Couldn't import that page.", { error: true });
    return false;
  } finally {
    importing = false;
  }
}

/** Called once at start: a page shared to the web app ("Share → Tamkeen") is imported and opened.
 *  `ready` is false before a language has been chosen (the welcome page is showing). */
export async function importShared(ready) {
  const { shared, url } = sharedPage(location.search);
  if (!shared) return;
  history.replaceState(history.state, "", withoutShare(location.href));
  if (!url) { toast("What was shared has no web address in it, so there is nothing to import.", { error: true }); return; }
  if (!ready) { toast("Choose the language you're learning first, then share the page to Tamkeen again.", { error: true }); return; }
  if (feature("reel_share") && /(^|\.)instagram\.com$/i.test(hostOf(url)) && reelCode(url)) { await addSharedReel(reelCode(url)); return; }
  if (isYouTubeAddress(url)) { await openSharedYouTube(url); return; }
  await importAddress(url);
}

/** A YouTube link shared from the YouTube app or a browser: a video opens with its captions as words, as when tapped on
 * the YouTube page (it went to the article importer before, which made a page of YouTube's own page); a channel or
 * any other YouTube page opens that page's videos on the YouTube page. */
export async function openSharedYouTube(url) {
  const id = videoId(url);
  if (!id) { location.hash = `#/youtube?u=${encodeURIComponent(url.replace(/^https:\/\/(m|music)\./, "https://www."))}`; return; }
  const busy = toast("Getting captions…");
  const done = () => { if (busy && busy.remove) busy.remove(); };
  try {
    const { watchVideo } = await import("./youtube.js");
    await watchVideo(id, null, { beforeOffer: done });
  } catch (e) {
    // (turned down in the popup that offers another way: quiet, as on the YouTube page)
    if (!e.quiet) toast(e.message || "Couldn't open this video.", { error: true, fix: false });
  } finally {
    done();
  }
}

const hostOf = (url) => { try { return new URL(url).hostname; } catch { return ""; } };

/** A reel shared from the Instagram app (prototype reel_share): the Reels page opens and adds it at once, with its progress
 *  bar there. If nothing on this device can write a reel's words down yet, the Reels page says how to set that up.
 *  The Android app's Share menu comes here too (app.js openSharedText). */
export async function addSharedReel(code) {
  try { await api("/reels/saved/send", { method: "POST", body: { codes: [code] } }); }
  catch (e) { toast(e.message || "Couldn't add that reel.", { error: true, timeout: 9000 }); }
  location.hash = "#/reels";
}

/** The round teal import button for the "Read the web" page. `input` is the page's address box:
 *  with nothing copied, the button puts the learner there instead. */
export function importButton(input) {
  const button = h(`<button type="button" class="add-fab web-import-fab" aria-label="Import to Tamkeen">${icon("import", 28)}</button>`);
  button.title = "Import to Tamkeen: the article address you copied";
  button.onclick = async () => {
    let copied = "";
    try { copied = firstAddress(await navigator.clipboard.readText()); } catch { /* not allowed, or nothing there */ }
    if (copied) {
      if (input) input.value = copied;
      button.disabled = true;
      try { await importAddress(copied); } finally { button.disabled = false; }
      return;
    }
    if (input) { input.focus(); input.scrollIntoView({ block: "center", behavior: "smooth" }); }
    toast("Copy the article's address in the other tab (or share it to Tamkeen from there), then tap this button again.",
      { timeout: 8000 });
  };
  return button;
}
