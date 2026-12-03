// The page that turns the extension on for Disney+ (disney-setup.html; prototype "disney_plus"). Disney+ is an
// optional permission of the extension (manifest.json optional_host_permissions), so the browser itself asks,
// once, when the viewer presses Allow here; the background part (background.js followDisney) then adds the
// panel's scripts to disneyplus.com. "Stop" gives the permission back. Nothing here reads Disney's pages.
import { CONFIG } from "./config.js";

const DISNEY = "https://www.disneyplus.com";
const origins = CONFIG.disneyOrigins;
const $ = (id) => document.getElementById(id);

function button(label, primary, onclick) {
  const b = document.createElement("button");
  b.type = "button";
  if (primary) b.className = "primary";
  b.textContent = label;
  b.onclick = onclick;
  return b;
}

async function draw() {
  let on = false;
  try { on = await chrome.permissions.contains({ origins }); } catch { /* not answerable: off */ }
  const row = $("row");
  row.textContent = "";
  if (on) {
    $("say").textContent = "Tamkeen works on Disney+ in this browser. Open a title, turn on subtitles in the language you're learning in Disney+'s own menu, and the line on screen shows beside the player as words you can tap.";
    $("how").textContent = "A Disney+ tab that was already open needs reloading first. Tamkeen only reads the subtitle line and the title's name off the screen: it never controls Disney's player and downloads nothing.";
    const open = document.createElement("a");
    open.className = "btn primary";
    open.href = DISNEY;
    open.target = "_blank";
    open.rel = "noopener";
    open.textContent = "Open Disney+";
    row.append(open, button("Stop using Tamkeen on Disney+", false, async () => {
      try { await chrome.permissions.remove({ origins }); } catch { /* kept */ }
      draw();
    }));
  } else {
    $("say").textContent = "Show Disney+'s subtitles beside its player as words you can tap, the same way as Prime Video. Your browser asks once to let the Tamkeen extension onto disneyplus.com.";
    $("how").textContent = "Tamkeen only reads the subtitle line and the title's name off the screen: it never controls Disney's player, changes nothing on its pages and downloads nothing. Words you save go to your Vocab.";
    row.append(button("Allow on Disney+", true, async () => {
      try { await chrome.permissions.request({ origins }); } catch { /* refused */ }
      draw();
    }));
  }
}

chrome.permissions.onAdded.addListener(draw);
chrome.permissions.onRemoved.addListener(draw);
draw();
