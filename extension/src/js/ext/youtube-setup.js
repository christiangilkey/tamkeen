// The page that turns the extension on for YouTube (youtube-setup.html; prototype "extension_youtube"). YouTube is an
// optional permission of the extension (manifest.json optional_host_permissions), so the browser itself asks, once,
// when the learner presses Allow here; the background part (background.js followYouTube) then adds Tamkeen's button to
// YouTube's video pages. Opened with ?v=<video> (the web app's "Get the captions on YouTube"), it goes on to that
// video as soon as it is allowed. "Stop" gives the permission back. Nothing here reads YouTube's pages.
import { CONFIG } from "./config.js";
import { cleanVideoId } from "../extbridge.js";

const origins = CONFIG.youtubeOrigins;
const video = cleanVideoId(new URLSearchParams(location.search).get("v"));
const watch = video ? `${CONFIG.youtubeBase}/watch?v=${video}` : CONFIG.youtubeBase;
const $ = (id) => document.getElementById(id);

function button(label, primary, onclick) {
  const b = document.createElement("button");
  b.type = "button";
  if (primary) b.className = "primary";
  b.textContent = label;
  b.onclick = onclick;
  return b;
}
function link(label, href) {
  const a = document.createElement("a");
  a.className = "btn primary";
  a.href = href;
  a.textContent = label;
  return a;
}

async function draw() {
  let on = false, ready = false;
  try {
    on = await chrome.permissions.contains({ origins });
    ready = ((await chrome.storage.local.get("settings")).settings || {}).youtube_captions === true;
  } catch { /* not answerable: off */ }
  const row = $("row");
  row.textContent = "";
  $("how").textContent = "";
  if (!ready) { // (the prototype isn't on in the web app, or this browser hasn't opened it yet)
    $("say").textContent = "Open Tamkeen first, so it can tell the extension which language you're learning.";
    row.append(link("Open Tamkeen", CONFIG.webApp));
  } else if (on) {
    $("say").textContent = "Tamkeen works on YouTube in this browser. Open a video and press Add to Tamkeen to turn its captions into a lesson.";
    $("how").textContent = "A YouTube tab that was already open needs reloading first.";
    row.append(link(video ? "Open the video" : "Open YouTube", watch));
  } else {
    $("say").textContent = "Tamkeen can read a video's captions on YouTube's own page and turn them into a lesson. Your browser asks once to let the Tamkeen extension onto youtube.com.";
    $("how").textContent = "Tamkeen only reads the title and captions of a video when you add it. It downloads no video or sound.";
    row.append(button("Allow on YouTube", true, async () => {
      let yes = false;
      try { yes = await chrome.permissions.request({ origins }); } catch { /* refused */ }
      if (yes && video) { await chrome.runtime.sendMessage({ type: "yt-follow" }).catch(() => {}); location.href = watch; } else draw();
    }));
  }
  if (on) {
    row.append(button("Stop using Tamkeen on YouTube", false, async () => {
      try { await chrome.permissions.remove({ origins }); } catch { /* kept */ }
      draw();
    }));
  }
}

chrome.permissions.onRemoved.addListener(draw);
draw();
